import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { paymentMode, merchantKey, signingKey } from "../config/payments.js";
import { Job, Payment, Wallet, Transaction } from "../models/Marketplace.js";
import { requireRole } from "../middleware/auth.js";
import { AppError } from "../utils/AppError.js";
import { atomic, check, id, notify } from "./common.js";

const sandbox = paymentMode === "sandbox";
const merchant = paymentMode === "mock" ? "local-mock" : merchantKey;
const environment = sandbox ? "sandbox" : "production";
const api = sandbox
  ? "https://sandbox.api.getsafepay.com"
  : "https://api.getsafepay.com";
const checkout = sandbox
  ? api + "/checkout"
  : "https://getsafepay.com/checkout";

// Safepay v1 uses decimal rupees. Keep ledger comparisons in integer paisa.
function decimal(amount: number) {
  return Math.floor(amount / 100) + "." + String(amount % 100).padStart(2, "0");
}
function paisa(value: string | number) {
  const [whole, fraction = ""] = z
    .string()
    .regex(/^\d{1,14}(?:\.\d{1,2})?$/)
    .parse(String(value))
    .split(".");
  return z
    .number()
    .int()
    .positive()
    .parse(Number(whole + fraction.padEnd(2, "0")));
}
async function trackerFor(amount: number) {
  if (paymentMode === "mock") return "mock_" + randomUUID();
  const rupees = Number(decimal(amount));
  check(paisa(rupees) === amount, 400, "Unsupported payment amount");
  try {
    const response = await fetch(api + "/order/v1/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: merchant,
        environment,
        currency: "PKR",
        amount: rupees,
      }),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!response.ok) throw new Error();
    return z
      .object({ data: z.object({ token: z.string().min(1) }) })
      .parse(await response.json()).data.token;
  } catch {
    throw new AppError(
      502,
      "Safepay checkout could not be started. Please retry.",
    );
  }
}

// Safepay signs the serialized data object, not the outer envelope.
function digest(data: unknown) {
  check(signingKey && paymentMode !== "disabled", 503, "Payments unavailable");
  return createHmac("sha512", signingKey).update(JSON.stringify(data)).digest();
}
const paid = z.object({
  token: z.string().min(1),
  client_id: z.string().min(1),
  notification: z.object({
    tracker: z.string().min(1),
    state: z.literal("PAID"),
    currency: z.literal("PKR"),
    amount: z.union([z.string(), z.number()]),
  }),
});
async function receive(data: unknown, signature?: string) {
  check(
    signature &&
      /^[a-f0-9]{128}$/i.test(signature) &&
      timingSafeEqual(digest(data), Buffer.from(signature, "hex")),
    401,
    "Invalid payment signature",
  );
  if (z.object({ type: z.string() }).parse(data).type !== "payment:created")
    return;
  const { token, client_id, notification: n } = paid.parse(data);
  check(client_id === merchant, 403, "Wrong merchant");
  const amount = paisa(n.amount);
  await atomic(async () => {
    check(paymentMode !== "disabled", 503, "Payments disabled");
    const payment = await Payment.findOne({
      tracker: n.tracker,
      mode: paymentMode,
    });
    check(payment);
    check(
      payment.amount === amount && payment.currency === n.currency,
      409,
      "Payment mismatch",
    );
    if (payment.status !== "pending") return;
    const job = await Job.findOneAndUpdate(
      {
        _id: payment.jobId,
        agreedPrice: amount,
        funding: "unfunded",
        status: "in_progress",
      },
      { $set: { funding: "held", paymentMode } },
    );
    check(job, 409, "Job cannot be funded");
    payment.status = "held";
    payment.heldAt = new Date();
    payment.eventToken = token;
    await payment.save();
    const userId = job.influencerId;
    const wallet = (await Wallet.findOne({ userId })) ?? new Wallet({ userId });
    check(
      Number.isSafeInteger(
        wallet.pending + wallet.reserved + wallet.balance + amount,
      ),
      409,
      "Wallet limit exceeded",
    );
    wallet.pending += amount;
    await wallet.save();
    await Transaction.create({
      userId,
      type: "credit",
      amount,
      jobId: job._id,
      idempotencyKey: "job:" + job.id,
    });
    await notify(
      userId,
      "payment_pending",
      "Job funded. You can submit content",
      job._id,
    );
    await notify(
      job.businessId,
      "payment",
      "Payment received and held",
      job._id,
    );
  });
}

export const webhook: RequestHandler = async (req, res) => {
  check(paymentMode === "sandbox" || paymentMode === "live");
  const { data } = z
    .object({ data: z.record(z.string(), z.unknown()) })
    .parse(req.body);
  await receive(data, req.get("x-sfpy-signature"));
  res.json({ received: true });
};

export const payments = Router();
payments.post("/jobs/:id/pay", requireRole("business"), async (req, res) => {
  check(paymentMode !== "disabled", 503, "Payments disabled");
  const job = await Job.findOne({
    _id: id.parse(req.params.id),
    businessId: req.user!._id,
  }).lean();
  check(job);
  check(
    job.status === "in_progress" && job.funding === "unfunded",
    409,
    "Job cannot be funded",
  );
  let payment = await Payment.findOne({ jobId: job._id });
  if (!payment) {
    // Only the persisted tracker can reach the browser, including on concurrent retries.
    const tracker = await trackerFor(job.agreedPrice);
    payment = await Payment.findOneAndUpdate(
      { jobId: job._id },
      {
        $setOnInsert: {
          tracker,
          amount: job.agreedPrice,
          currency: "PKR",
          mode: paymentMode,
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true },
    );
  }
  check(
    payment &&
      payment.mode === paymentMode &&
      payment.status === "pending" &&
      payment.amount === job.agreedPrice,
    409,
    "Checkout unavailable",
  );
  if (paymentMode === "mock") {
    const data = {
      token: randomUUID(),
      type: "payment:created",
      client_id: merchant,
      notification: {
        tracker: payment.tracker,
        currency: "PKR",
        amount: decimal(job.agreedPrice),
        state: "PAID",
      },
    };
    await receive(data, digest(data).toString("hex"));
    res.json({ mode: paymentMode, status: "held" });
    return;
  }
  const url = new URL("/business/campaign.html", env.clientUrl);
  url.searchParams.set("id", String(job.campaignId));
  const params = new URLSearchParams({
    beacon: payment.tracker,
    order_id: String(job._id),
    source: "custom",
    env: environment,
    webhooks: "true",
    redirect_url: url.href,
    cancel_url: url.href,
  });
  res.json({ mode: paymentMode, checkoutUrl: checkout + "?" + params });
});

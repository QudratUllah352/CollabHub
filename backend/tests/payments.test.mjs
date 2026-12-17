import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHmac, randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

test("Safepay checkout and signed callbacks with simulated gateway transport", async (t) => {
  const secret = randomUUID();
  Object.assign(process.env, {
    NODE_ENV: "test",
    PAYMENT_MODE: "sandbox",
    JWT_SECRET: randomUUID(),
    SAFEPAY_API_KEY: "sec_test",
    SAFEPAY_WEBHOOK_SECRET: secret,
    CLIENT_URL: "http://localhost:5173",
  });
  const { createApp } = await import("../dist/app.js");
  const { signJwt } = await import("../dist/utils/tokens.js");
  const { User } = await import("../dist/models/User.js");
  const { Job, Payment, Wallet, Transaction } =
    await import("../dist/models/Marketplace.js");
  const db = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary:
      process.platform === "win32"
        ? { version: process.env.MONGOMS_VERSION || "7.0.14" }
        : {},
  });
  const server = createApp().listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await mongoose.disconnect();
    await db.stop();
  });
  await once(server, "listening");
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const user = await User.create({
    role: "business",
    name: "Studio",
    email: "studio@example.org",
    passwordHash: "test",
    isEmailVerified: true,
  });
  const job = await Job.create({
    businessId: user._id,
    influencerId: new mongoose.Types.ObjectId(),
    campaignId: new mongoose.Types.ObjectId(),
    agreedPrice: 12345,
  });
  const local = globalThis.fetch;
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls++;
    assert.equal(url, "https://sandbox.api.getsafepay.com/order/v1/init");
    assert.deepEqual(JSON.parse(options.body), {
      amount: 123.45,
      currency: "PKR",
      client: "sec_test",
      environment: "sandbox",
    });
    return Response.json({ data: { token: "track_test" } });
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const pay = () =>
    local(base + "jobs/" + job.id + "/pay", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + signJwt({ sub: user.id, role: user.role }),
      },
    });
  const url = new URL((await (await pay()).json()).checkoutUrl);
  assert.equal(url.hostname, "sandbox.api.getsafepay.com");
  assert.equal(url.searchParams.get("webhooks"), "true");
  assert.equal(url.searchParams.get("beacon"), "track_test");
  assert.equal((await pay()).status, 200);
  assert.equal(calls, 1);
  const data = {
    token: "event_1",
    client_id: "sec_test",
    type: "payment:created",
    notification: {
      tracker: "track_test",
      amount: "123.45",
      currency: "PKR",
      state: "PAID",
    },
  };
  async function send(payload, signature) {
    const sig =
      signature ??
      createHmac("sha512", secret)
        .update(JSON.stringify(payload))
        .digest("hex");
    const response = await local(base + "payments/safepay/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-sfpy-signature": sig },
      body: JSON.stringify({ data: payload }),
    });
    return response.status;
  }
  assert.equal(await send(data, "0".repeat(128)), 401);
  assert.equal(await send({ ...data, client_id: "other" }), 403);
  for (const [key, value, status] of [
    ["amount", "123.44", 409],
    ["currency", "USD", 400],
    ["tracker", "other", 404],
    ["state", "FAILED", 400],
  ]) {
    assert.equal(
      await send({
        ...data,
        notification: { ...data.notification, [key]: value },
      }),
      status,
    );
  }
  assert.equal(await Wallet.countDocuments(), 0);
  assert.equal((await Job.findById(job.id)).funding, "unfunded");
  assert.deepEqual(await Promise.all([send(data), send(data)]), [200, 200]);
  assert.equal((await Payment.findOne()).status, "held");
  assert.equal((await Wallet.findOne()).balance, 0);
  assert.equal((await Wallet.findOne()).pending, 12345);
  assert.equal(await Transaction.countDocuments(), 1);
  assert.equal((await pay()).status, 409);
  await Job.updateOne(
    { _id: job._id },
    {
      $set: {
        status: "submitted",
        submission: { url: "https://example.org/content" },
      },
    },
  );
  const approve = await local(base + "jobs/" + job.id + "/approve", {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + signJwt({ sub: user.id, role: user.role }),
    },
  });
  assert.equal(approve.status, 200);
  assert.equal(await send(data), 200);
  assert.equal((await Payment.findOne()).status, "released");
  assert.equal((await Wallet.findOne()).balance, 12345);
  assert.equal((await Wallet.findOne()).pending, 0);
  assert.equal(await Transaction.countDocuments(), 1);
});

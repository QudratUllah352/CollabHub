import { display } from "./display.js";
import { Router } from "express";
import { z } from "zod";
import {
  Job,
  Transaction,
  Wallet,
  Review,
  Payment,
} from "../models/Marketplace.js";
import { paymentMode } from "../config/payments.js";
import { requireRole } from "../middleware/auth.js";
import { id, atomic, check, notify, page, link, note } from "./common.js";
export const jobs = Router();
jobs.get("/jobs", requireRole("business", "influencer"), async (req, res) => {
  const rows = await Job.find(
    {
      [req.user!.role + "Id"]: req.user!._id,
      ...(req.query.campaignId
        ? { campaignId: id.parse(req.query.campaignId) }
        : {}),
    },
    null,
    page(req.query),
  )
    .populate("disputeId", "reason status decision createdAt")
    .sort({ _id: -1 })
    .lean();
  const reviewed = new Set(
    (
      await Review.distinct("jobId", {
        fromUser: req.user!._id,
        jobId: { $in: rows.map((r) => r._id) },
      })
    ).map(String),
  );
  res.json(
    await display(
      rows.map((r) => ({
        ...r,
        checkoutMode: paymentMode,
        reviewed: reviewed.has(String(r._id)),
      })),
    ),
  );
});
jobs.post("/jobs/:id/submit", requireRole("influencer"), async (req, res) => {
  const submission = z
    .object({ url: link, screenshots: z.array(link).max(20).default([]) })
    .parse(req.body);
  res.json(
    await atomic(async () => {
      check(paymentMode !== "disabled", 503, "Payments disabled");
      const job = await Job.findOneAndUpdate(
        {
          _id: id.parse(req.params.id),
          influencerId: req.user!._id,
          disputeOpen: { $ne: true },
          funding: "held",
          paymentMode,
          status: { $in: ["in_progress", "revision"] },
        },
        { $set: { submission, status: "submitted" } },
        { returnDocument: "after", runValidators: true },
      );
      check(job, 409, "Job cannot be submitted");
      await notify(job.businessId, "submission", "Content submitted", job._id);
      return job;
    }),
  );
});
for (const action of ["approve", "request-revision"]) {
  jobs.patch(
    "/jobs/:id/" + action,
    requireRole("business"),
    async (req, res) => {
      const approve = action === "approve";
      const revisionNote = approve
        ? undefined
        : note.parse(req.body?.message ?? "");
      res.json(
        await atomic(async () => {
          check(paymentMode !== "disabled", 503, "Payments disabled");
          const job = await Job.findOneAndUpdate(
            {
              _id: id.parse(req.params.id),
              businessId: req.user!._id,
              disputeOpen: { $ne: true },
              funding: "held",
              paymentMode,
              status: "submitted",
            },
            {
              $set: {
                status: approve ? "completed" : "revision",
                funding: approve ? "released" : "held",
                revisionNote,
              },
            },
            { returnDocument: "after" },
          );
          check(job, 409, "A submitted job is required");
          const { influencerId: userId, agreedPrice: amount } = job;
          if (approve) {
            check(
              await Payment.findOneAndUpdate(
                { jobId: job._id, amount, status: "held", mode: paymentMode },
                { $set: { status: "released", releasedAt: new Date() } },
              ),
              409,
              "Verified payment required",
            );
            check(
              await Transaction.findOneAndUpdate(
                {
                  jobId: job._id,
                  userId,
                  amount,
                  type: "credit",
                  status: "pending",
                },
                { $set: { status: "completed" } },
              ),
              409,
              "Pending credit missing",
            );
            check(
              await Wallet.findOneAndUpdate(
                {
                  userId,
                  pending: { $gte: amount },
                  balance: { $lte: Number.MAX_SAFE_INTEGER - amount },
                },
                { $inc: { pending: -amount, balance: amount } },
              ),
              409,
              "Balance mismatch",
            );
            await notify(userId, "payment", "Earnings available", job._id);
          }
          await notify(
            userId,
            approve ? "approval" : "revision",
            approve ? "Content approved" : "Revision requested",
            job._id,
          );
          return job;
        }),
      );
    },
  );
}

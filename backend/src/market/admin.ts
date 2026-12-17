import { Router } from "express";
import { z } from "zod";
import { Types } from "mongoose";
import { User } from "../models/User.js";
import {
  Campaign,
  Job,
  Transaction,
  Payment,
  Dispute,
  AdminAction,
  InfluencerProfile,
  BusinessProfile,
} from "../models/Marketplace.js";
import { paymentMode } from "../config/payments.js";
import { requireRole } from "../middleware/auth.js";
import { atomic, check, id, notify, page } from "./common.js";
import { display } from "./display.js";

export const administration = Router();
const admin = Router();
administration.use("/admin", requireRole("admin"), admin);
const reason = z.string().trim().min(1).max(2000);
const search = (v: unknown) => {
  const q = z.string().trim().max(100).default("").parse(v);
  return new RegExp(
    q.replace(/[^a-zA-Z0-9 ]/g, (c) => String.fromCharCode(92) + c),
    "i",
  );
};
const userFields =
  "name email role isSuspended isEmailVerified isInfluencerVerified verificationRequestedAt createdAt";
admin.get("/stats", async (_, res) => {
  const [
    businesses,
    influencers,
    verified,
    suspended,
    active,
    blocked,
    withdrawals,
    disputes,
    totals,
  ] = await Promise.all([
    User.countDocuments({ role: "business" }),
    User.countDocuments({ role: "influencer" }),
    User.countDocuments({ role: "influencer", isInfluencerVerified: true }),
    User.countDocuments({ isSuspended: true }),
    Campaign.countDocuments({
      status: "active",
      moderation: { $ne: "blocked" },
    }),
    Campaign.countDocuments({ moderation: "blocked" }),
    Transaction.countDocuments({ status: "pending", type: "withdrawal" }),
    Dispute.countDocuments({ status: "open", mode: paymentMode }),
    Payment.aggregate([
      { $match: { mode: paymentMode } },
      { $group: { _id: "$status", amount: { $sum: "$amount" } } },
    ]),
  ]);
  res.json({
    businesses,
    influencers,
    verified,
    suspended,
    active,
    blocked,
    withdrawals,
    disputes,
    paymentMode,
    held: totals.find((t) => t._id === "held")?.amount ?? 0,
    released: totals.find((t) => t._id === "released")?.amount ?? 0,
  });
});
admin.get("/users", async (req, res) => {
  const q = search(req.query.q);
  const role = z
    .enum(["business", "admin", "influencer"])
    .optional()
    .parse(req.query.role);
  const users = await User.find(
    {
      ...(role ? { role } : {}),
      ...(req.query.review === "pending"
        ? { verificationRequestedAt: { $ne: null } }
        : {}),
      $or: [{ name: q }, { email: q }],
    },
    userFields,
    page(req.query),
  )
    .sort({ _id: -1 })
    .lean();
  const filter = { userId: { $in: users.map((u) => u._id) } };
  const [people, brands] = await Promise.all([
    InfluencerProfile.find(filter).lean(),
    BusinessProfile.find(filter).lean(),
  ]);
  const profiles = new Map(
    [...people, ...brands].map((p) => [String(p.userId), p]),
  );
  res.json(users.map((u) => ({ ...u, profile: profiles.get(String(u._id)) })));
});
admin.patch("/users/:id", async (req, res) => {
  const { action } = z
    .object({
      action: z.enum(["ban", "unban", "verify", "unverify", "decline"]),
    })
    .parse(req.body);
  const subjectId = id.parse(req.params.id);
  const verification =
    action === "verify" || action === "unverify" || action === "decline";
  const updated = await atomic(async () => {
    const target = await User.findOneAndUpdate(
      {
        _id: subjectId,
        role: verification ? "influencer" : { $ne: "admin" },
        ...(action === "decline"
          ? {
              verificationRequestedAt: { $ne: null },
              isInfluencerVerified: false,
            }
          : {}),
        ...(action === "verify"
          ? { isEmailVerified: true, isSuspended: false }
          : {}),
      },
      {
        ...(verification ? { $unset: { verificationRequestedAt: 1 } } : {}),
        $set: verification
          ? { isInfluencerVerified: action === "verify" }
          : { isSuspended: action === "ban" },
      },
      { returnDocument: "after" },
    ).select(userFields);
    check(target, 409, "Account is ineligible for this action");
    await AdminAction.create({ adminId: req.user!._id, subjectId, action });
    if (verification)
      await notify(
        subjectId,
        "verification",
        action === "verify"
          ? "Creator verification granted"
          : action === "decline"
            ? "Verification declined. Review your social accounts before reapplying."
            : "Creator verification removed",
        subjectId,
      );
    return target;
  });
  if (action === "ban")
    req.app.get("io")?.in(String(subjectId)).disconnectSockets(true);
  res.json(updated);
});
admin.get("/campaigns", async (req, res) => {
  const q = search(req.query.q);
  res.json(
    await display(
      await Campaign.find(
        {
          title: q,
          ...(req.query.blocked === "true"
            ? { moderation: "blocked" as const }
            : {}),
        },
        null,
        page(req.query),
      )
        .sort({ _id: -1 })
        .lean(),
    ),
  );
});
admin.patch("/campaigns/:id", async (req, res) => {
  const { action, reason: message } = z
    .object({ action: z.enum(["block", "restore"]), reason })
    .parse(req.body);
  const subjectId = id.parse(req.params.id);
  res.json(
    await atomic(async () => {
      const c = await Campaign.findByIdAndUpdate(
        subjectId,
        {
          $set: {
            moderation: action === "block" ? "blocked" : "allowed",
            moderationReason: message,
          },
        },
        { returnDocument: "after" },
      );
      check(c);
      await AdminAction.create({
        adminId: req.user!._id,
        subjectId,
        action,
        reason: message,
      });
      await notify(
        c.businessId,
        "moderation",
        c.title + " · " + (action === "block" ? "Blocked" : "Restored"),
        subjectId,
      );
      return c;
    }),
  );
});
admin.get("/transactions", async (req, res) => {
  const type = z
    .enum(["withdrawal", "credit", "debit"])
    .optional()
    .parse(req.query.type);
  const status = z
    .enum(["completed", "failed", "pending"])
    .optional()
    .parse(req.query.status);
  const rows = await Transaction.find(
    { ...(type ? { type } : {}), ...(status ? { status } : {}) },
    "-idempotencyKey",
    page(req.query),
  )
    .sort({ _id: -1 })
    .lean();
  res.json(await display(rows));
});
administration.post(
  "/jobs/:id/disputes",
  requireRole("business", "influencer"),
  async (req, res) => {
    const jobId = id.parse(req.params.id),
      openedBy = req.user!._id;
    const message = reason.parse(req.body?.reason);
    check(paymentMode !== "disabled", 409, "Payments unavailable");
    res.status(201).json(
      await atomic(async () => {
        const _id = new Types.ObjectId();
        check(paymentMode !== "disabled", 409, "Payments unavailable");
        const job = await Job.findOneAndUpdate(
          {
            _id: jobId,
            paymentMode,
            funding: "held",
            disputeOpen: { $ne: true },
            $or: [{ businessId: openedBy }, { influencerId: openedBy }],
          },
          { $set: { disputeId: _id, disputeOpen: true } },
        );
        check(job, 409, "An undisputed funded job is required");
        const dispute = await Dispute.create({
          _id,
          jobId,
          openedBy,
          reason: message,
          mode: paymentMode,
        });
        await notify(
          job.businessId.equals(openedBy) ? job.influencerId : job.businessId,
          "dispute",
          "Job paused for dispute review",
          jobId,
        );
        return dispute;
      }),
    );
  },
);
admin.get("/disputes", async (req, res) => {
  const status = z
    .enum(["open", "resolved"])
    .default("open")
    .parse(req.query.status);
  const rows = await Dispute.find(
    { mode: paymentMode, status },
    null,
    page(req.query),
  )
    .sort({ _id: status === "open" ? 1 : -1 })
    .lean();
  const jobs = await display(
    await Job.find({ _id: { $in: rows.map((r) => r.jobId) } }).lean(),
  );
  res.json(
    rows.map((row) => ({
      ...row,
      job: jobs.find((j) => String(j._id) === String(row.jobId)),
    })),
  );
});
admin.patch("/disputes/:id", async (req, res) => {
  const decision = reason.parse(req.body?.decision);
  res.json(
    await atomic(async () => {
      const d = await Dispute.findOneAndUpdate(
        { _id: id.parse(req.params.id), mode: paymentMode, status: "open" },
        {
          $set: {
            status: "resolved",
            decision,
            resolvedBy: req.user!._id,
            resolvedAt: new Date(),
          },
        },
        { returnDocument: "after" },
      );
      check(d, 409, "Open dispute required");
      const job = await Job.findOneAndUpdate(
        { _id: d.jobId, disputeId: d._id, disputeOpen: true, funding: "held" },
        { $set: { disputeOpen: false } },
      );
      check(job, 409, "Job is no longer on hold");
      for (const participant of [job.businessId, job.influencerId])
        await notify(
          participant,
          "dispute",
          "Dispute resolved. Review the decision on your job",
          job._id,
        );
      return d;
    }),
  );
});

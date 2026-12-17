import { display } from "./display.js";
import { paymentMode } from "../config/payments.js";
import { Router } from "express";
import { z } from "zod";
import {
  Payment,
  Job,
  Campaign,
  Offer,
  Transaction,
  Wallet,
  Notification,
  Review,
  InfluencerProfile,
} from "../models/Marketplace.js";
import { requireRole } from "../middleware/auth.js";
import {
  id,
  atomic,
  check,
  notify,
  page,
  money,
  label,
  note,
} from "./common.js";
import { User } from "../models/User.js";
export const accounts = Router();
const admin = requireRole("admin");
const creator = requireRole("influencer");
accounts.get(
  "/dashboard",
  requireRole("business", "influencer"),
  async (req, res) => {
    const userId = req.user!._id;
    const business = req.user!.role === "business";
    const party = business ? { businessId: userId } : { influencerId: userId };
    const months = Array.from({ length: 6 }, (_, index) => {
      const now = new Date();
      return new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
      )
        .toISOString()
        .slice(0, 7);
    });
    const [stages, offers, campaigns, wallet, completed, history, progress] =
      await Promise.all([
        Job.aggregate([
          { $match: party },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Offer.countDocuments({
          ...party,
          status: business ? "countered" : "pending",
          deadline: { $gt: new Date() },
        }),
        business
          ? Campaign.countDocuments({
              businessId: userId,
              moderation: { $ne: "blocked" },
              status: "active",
            })
          : null,
        business ? null : Wallet.findOne({ userId }),
        Job.aggregate([
          {
            $match: {
              ...party,
              status: "completed",
              paymentMode,
              funding: "released",
            },
          },
          { $group: { _id: null, total: { $sum: "$agreedPrice" } } },
        ]),
        Job.aggregate([
          {
            $match: {
              ...party,
              status: "completed",
              paymentMode,
              funding: "released",
            },
          },
          {
            $lookup: {
              from: Payment.collection.name,
              localField: "_id",
              foreignField: "jobId",
              as: "payment",
            },
          },
          { $unwind: "$payment" },
          {
            $match: {
              "payment.mode": paymentMode,
              "payment.status": "released",
              "payment.releasedAt": {
                $gte: new Date(months[0] + "-01T00:00:00Z"),
              },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m", date: "$payment.releasedAt" },
              },
              amount: { $sum: "$payment.amount" },
              count: { $sum: 1 },
            },
          },
        ]),
        business
          ? Campaign.aggregate([
              {
                $match: {
                  businessId: userId,
                  status: "active",
                  moderation: { $ne: "blocked" },
                },
              },
              { $sort: { deadline: 1, _id: 1 } },
              { $limit: 3 },
              {
                $lookup: {
                  from: Job.collection.name,
                  localField: "_id",
                  foreignField: "campaignId",
                  pipeline: [
                    { $match: { businessId: userId } },
                    {
                      $group: {
                        _id: null,
                        total: { $sum: 1 },
                        done: {
                          $sum: {
                            $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
                          },
                        },
                      },
                    },
                  ],
                  as: "work",
                },
              },
              {
                $project: {
                  title: 1,
                  deadline: 1,
                  total: { $ifNull: [{ $first: "$work.total" }, 0] },
                  done: { $ifNull: [{ $first: "$work.done" }, 0] },
                },
              },
            ])
          : [],
      ]);
    res.json({
      progress,
      stages: Object.fromEntries(stages.map((row) => [row._id, row.count])),
      history: months.map((month) => {
        const row = history.find((entry) => entry._id === month);
        return { month, amount: row?.amount ?? 0, count: row?.count ?? 0 };
      }),
      jobs: stages.reduce(
        (n, row) => (row._id === "completed" ? n : n + row.count),
        0,
      ),
      paymentMode,
      offers,
      campaigns,
      balance: wallet?.balance ?? 0,
      pending: wallet?.pending ?? 0,
      completed: completed[0]?.total ?? 0,
    });
  },
);
accounts.get("/wallet", creator, async (req, res) => {
  const type = z
    .enum(["credit", "withdrawal", "debit"])
    .optional()
    .parse(req.query.type);
  const userId = req.user!._id;
  const wallet = await Wallet.findOne({ userId });
  res.json({
    paymentMode,
    balance: wallet?.balance ?? 0,
    pending: wallet?.pending ?? 0,
    reserved: wallet?.reserved ?? 0,
    transactions: await Transaction.find(
      { userId, ...(type ? { type } : {}) },
      null,
      page(req.query),
    ).sort({ _id: -1 }),
  });
});
accounts.post("/withdrawals", creator, async (req, res) => {
  check(paymentMode !== "disabled", 503, "Payments disabled");
  const { amount, idempotencyKey } = z
    .object({ amount: money, idempotencyKey: label })
    .parse(req.body);
  const userId = req.user!._id;
  res.status(201).json(
    await atomic(async () => {
      check(
        await Wallet.findOneAndUpdate(
          { userId, balance: { $gte: amount } },
          { $inc: { balance: -amount, reserved: amount } },
        ),
        409,
        "Insufficient available balance",
      );
      return Transaction.create({
        userId,
        amount,
        type: "withdrawal",
        idempotencyKey: "withdraw:" + idempotencyKey,
      });
    }),
  );
});
accounts.get("/admin/withdrawals", admin, async (req, res) => {
  const rows = await Transaction.find(
    { type: "withdrawal", status: "pending" },
    "-idempotencyKey",
    page(req.query),
  )
    .sort({ _id: 1 })
    .lean();
  const eligible = await User.find({
    _id: { $in: rows.map((r) => r.userId) },
    isSuspended: false,
  })
    .select("_id")
    .lean();
  const activeIds = new Set(eligible.map((user) => String(user._id)));
  res.json(
    await display(
      rows.map((t) => ({
        ...t,
        paymentMode,
        canApprove: activeIds.has(String(t.userId)),
      })),
    ),
  );
});
accounts.patch("/admin/withdrawals/:id", admin, async (req, res) => {
  const { action } = z
    .object({ action: z.enum(["approve", "reject"]) })
    .parse(req.body);
  res.json(
    await atomic(async () => {
      const tx = await Transaction.findOneAndUpdate(
        { _id: id.parse(req.params.id), type: "withdrawal", status: "pending" },
        {
          $set: {
            decidedBy: req.user!._id,
            decidedAt: new Date(),
            status: action === "approve" ? "completed" : "failed",
          },
        },
        { returnDocument: "after" },
      );
      check(tx, 409, "Pending withdrawal required");
      if (action === "approve")
        check(
          await User.exists({ _id: tx.userId, isSuspended: false }),
          409,
          "Cannot approve a suspended account",
        );
      check(
        await Wallet.findOneAndUpdate(
          { userId: tx.userId, reserved: { $gte: tx.amount } },
          {
            $inc: {
              reserved: -tx.amount,
              balance: action === "reject" ? tx.amount : 0,
            },
          },
        ),
        409,
        "Reserved funds missing",
      );
      await notify(
        tx.userId,
        "payment",
        action === "approve" ? "Withdrawal approved" : "Withdrawal returned",
        tx._id,
      );
      return tx;
    }),
  );
});
accounts.get("/notifications", async (req, res) => {
  res.json(
    await Notification.find(
      {
        userId: req.user!._id,
        ...(req.query.unread === "true" ? { read: false } : {}),
      },
      null,
      page(req.query),
    ).sort({ _id: -1 }),
  );
});
accounts.patch("/notifications/:id/read", async (req, res) => {
  const item = await Notification.findOneAndUpdate(
    { _id: id.parse(req.params.id), userId: req.user!._id },
    { $set: { read: true } },
    { returnDocument: "after" },
  );
  check(item);
  res.json(item);
});
accounts.post(
  "/jobs/:id/reviews",
  requireRole("business", "influencer"),
  async (req, res) => {
    const data = z
      .object({
        rating: z.number().int().min(1).max(5),
        comment: note.optional(),
      })
      .parse(req.body);
    const fromUser = req.user!._id;
    res.status(201).json(
      await atomic(async () => {
        const job = await Job.findOne({
          _id: id.parse(req.params.id),
          status: "completed",
          $or: [{ businessId: fromUser }, { influencerId: fromUser }],
        });
        check(job, 409, "Completed job required");
        const toUser = job.businessId.equals(fromUser)
          ? job.influencerId
          : job.businessId;
        const review = await Review.create({
          ...data,
          fromUser,
          toUser,
          jobId: job._id,
        });
        if (toUser.equals(job.influencerId)) {
          const [summary] = await Review.aggregate([
            { $match: { toUser } },
            { $group: { _id: null, rating: { $avg: "$rating" } } },
          ]);
          await InfluencerProfile.updateOne(
            { userId: toUser },
            { $set: { rating: summary.rating }, $inc: { __v: 1 } },
          );
        }
        await notify(toUser, "review", "New review", job._id);
        return review;
      }),
    );
  },
);
accounts.get("/users/:id/reviews", async (req, res) => {
  res.json(
    await Review.find(
      { toUser: id.parse(req.params.id) },
      null,
      page(req.query),
    ).sort({ _id: -1 }),
  );
});

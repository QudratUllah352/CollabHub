import { Router } from "express";
import { z } from "zod";
import { requireRole } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { InfluencerProfile } from "../models/Marketplace.js";
import { id, check } from "./common.js";

export const members = Router();
const brands = requireRole("business");
members.get("/favorites", brands, async (req, res) => {
  const account = await User.findById(req.user!._id)
    .select("savedCreators")
    .lean();
  res.json(account?.savedCreators ?? []);
});
members.put("/favorites", brands, async (req, res) => {
  const { ids } = z
    .object({ ids: z.array(id).min(1).max(100) })
    .parse(req.body);
  const profiles = await InfluencerProfile.distinct("userId", {
    userId: { $in: ids },
  });
  const valid = await User.distinct("_id", {
    _id: { $in: profiles },
    role: "influencer",
    isEmailVerified: true,
    isSuspended: false,
  });
  if (ids.length === 1 && !req.body.importing)
    check(valid.length, 404, "Creator unavailable");
  const account = await User.findByIdAndUpdate(
    req.user!._id,
    { $addToSet: { savedCreators: { $each: valid } } },
    { returnDocument: "after" },
  ).select("savedCreators");
  res.json(account?.savedCreators ?? []);
});
members.delete("/favorites/:id", brands, async (req, res) => {
  const account = await User.findByIdAndUpdate(
    req.user!._id,
    { $pull: { savedCreators: id.parse(req.params.id) } },
    { returnDocument: "after" },
  ).select("savedCreators");
  res.json(account?.savedCreators ?? []);
});
members.post("/verification", requireRole("influencer"), async (req, res) => {
  const userId = req.user!._id;
  check(
    await InfluencerProfile.exists({
      userId,
      "socialAccounts.0": { $exists: true },
    }),
    400,
    "Add a social account to your profile first.",
  );
  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      isInfluencerVerified: { $ne: true },
      verificationRequestedAt: null,
    },
    { $set: { verificationRequestedAt: new Date() } },
    { returnDocument: "after" },
  );
  check(updated, 409, "Verification is already requested or granted.");
  res.status(201).json({ requestedAt: updated.verificationRequestedAt });
});

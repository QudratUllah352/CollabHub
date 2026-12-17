import { Types } from "mongoose";
import { User } from "../models/User.js";
import {
  Campaign,
  InfluencerProfile,
  BusinessProfile,
} from "../models/Marketplace.js";

type Row = {
  businessId?: Types.ObjectId;
  influencerId?: Types.ObjectId;
  userId?: Types.ObjectId;
  participants?: Types.ObjectId[];
  campaignId?: Types.ObjectId;
};
// Resolve labels in batches, without replacing the IDs used by existing clients.
export async function display<T extends Row>(rows: T[]) {
  if (!rows.length) return [];
  const ids = rows
    .flatMap((r) => [
      r.businessId,
      r.influencerId,
      r.userId,
      ...(r.participants ?? []),
    ])
    .filter((v) => v !== undefined);
  const filter = { userId: { $in: ids } };
  const [users, brands, creators, campaigns] = await Promise.all([
    User.find({ _id: { $in: ids } })
      .select("name")
      .lean(),
    BusinessProfile.find(filter).select("userId businessName").lean(),
    InfluencerProfile.find(filter).select("userId displayName").lean(),
    Campaign.find({
      _id: {
        $in: rows.map((r) => r.campaignId).filter((v) => v !== undefined),
      },
    })
      .select("title")
      .lean(),
  ]);
  const names = new Map(users.map((u) => [String(u._id), u.name]));
  for (const b of brands) names.set(String(b.userId), b.businessName);
  for (const c of creators)
    if (c.displayName) names.set(String(c.userId), c.displayName);
  const titles = new Map(campaigns.map((c) => [String(c._id), c.title]));
  return rows.map((r) => ({
    ...r,
    campaignTitle: titles.get(String(r.campaignId)),
    businessName: names.get(String(r.businessId)),
    influencerName: names.get(String(r.influencerId)),
    userName: names.get(String(r.userId)),
    participantNames: r.participants?.map((p) => names.get(String(p))),
  }));
}

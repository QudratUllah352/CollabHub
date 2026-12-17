import { Router, type Request, type Response } from "express";
import multer from "multer";
import { v2 as cloud } from "cloudinary";
import { z } from "zod";
import { BusinessProfile, InfluencerProfile } from "../models/Marketplace.js";
import { requireRole } from "../middleware/auth.js";
import { check, label, link, note, tags, id, paging } from "./common.js";
const count = z.number().int().nonnegative();
const short = z.string().trim().max(120);
const business = z
  .strictObject({
    businessName: label,
    city: short,
    description: note,
    logo: link,
    website: z.union([link, z.literal("")]),
    category: short,
    address: short,
    instagram: short,
    facebook: short,
    audienceAge: short,
    audienceGender: short,
    preferredPlatforms: tags,
    budgetRange: z.object({ min: count, max: count }),
  })
  .partial();
const creator = z
  .strictObject({
    displayName: label,
    city: short,
    bio: note,
    gender: short,
    age: count.max(120),
    avatar: link,
    niches: tags,
    portfolio: z.array(link).max(12),
    pricing: z.object({ post: count, story: count, reel: count }).partial(),
    socialAccounts: z
      .array(z.object({ platform: label, username: label, followers: count }))
      .max(20),
  })
  .partial();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
});
export const profiles = Router();
for (const role of ["business", "influencer"] as const) {
  const path = "/" + role + "/profile";
  profiles.get(path, requireRole(role), async (req, res) => {
    const filter = { userId: req.user!._id };
    res.json({
      profile:
        role === "business"
          ? await BusinessProfile.findOne(filter)
          : await InfluencerProfile.findOne(filter),
    });
  });
  profiles.put(path, requireRole(role), async (req, res) => {
    const user = req.user!;
    const filter = { userId: user._id };
    if (role === "business") {
      const doc =
        (await BusinessProfile.findOne(filter)) ??
        new BusinessProfile({ ...filter, businessName: user.name });
      doc.set(business.parse(req.body));
      res.json({ profile: await doc.save() });
    } else {
      const doc =
        (await InfluencerProfile.findOne(filter)) ??
        new InfluencerProfile({ ...filter, displayName: user.name });
      doc.set(creator.parse(req.body));
      res.json({ profile: await doc.save() });
    }
  });
  profiles.post(
    path + "/upload",
    requireRole(role),
    upload.single("image"),
    async (req, res) => {
      const file = req.file;
      check(file, 400, "Image required");
      const b = file.buffer;
      check(
        b.subarray(0, 3).toString("hex") === "ffd8ff" ||
          b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ||
          (b.toString("ascii", 0, 4) === "RIFF" &&
            b.toString("ascii", 8, 12) === "WEBP"),
        400,
        "Use JPEG, PNG or WebP",
      );
      const {
        CLOUDINARY_CLOUD_NAME: cloud_name,
        CLOUDINARY_API_KEY: api_key,
        CLOUDINARY_API_SECRET: api_secret,
      } = process.env;
      check(
        cloud_name && api_key && api_secret,
        503,
        "Cloudinary is not configured",
      );
      cloud.config({ cloud_name, api_key, api_secret });
      const url = await new Promise<string>((resolve, reject) => {
        cloud.uploader
          .upload_stream(
            {
              folder: "collabhub/" + req.user!.id,
              resource_type: "image",
              allowed_formats: ["jpg", "png", "webp"],
            },
            (error, image) =>
              image ? resolve(image.secure_url) : reject(error),
          )
          .end(b);
      });
      res.status(201).json({ url });
    },
  );
}
export const discovery = Router();
const number = z.coerce.number().int().nonnegative();
const filters = paging.extend({
  search: label.optional(),
  verified: z.literal("true").optional(),
  city: label.optional(),
  niche: label.optional(),
  platform: label.optional(),
  minFollowers: number.optional(),
  maxPrice: number.optional(),
  sort: z.enum(["followers", "price", "rating", "newest"]).default("newest"),
});
discovery.get(["/influencers", "/influencers/:id"], browse);
profiles.get("/recommendations", requireRole("business"), browse);
async function browse(req: Request, res: Response) {
  const brand = req.user
    ? await BusinessProfile.findOne({ userId: req.user._id }).lean()
    : null;
  const single = req.params.id;
  const q = filters.parse(single ? {} : req.query);
  const text = q.search
    ? new RegExp(
        q.search.replace(/[^a-zA-Z0-9 ]/g, (c) => String.fromCharCode(92) + c),
        "i",
      )
    : null;
  const prices = ["$pricing.post", "$pricing.reel", "$pricing.story"];
  const match: Record<string, unknown> = {};
  if (single) match.userId = id.parse(single);
  if (q.city) match.city = q.city;
  if (q.niche) match.niches = q.niche;
  if (q.platform || q.minFollowers !== undefined)
    match.socialAccounts = {
      $elemMatch: {
        ...(q.platform && { platform: q.platform }),
        followers: { $gte: q.minFollowers ?? 0 },
      },
    };
  if (q.maxPrice !== undefined)
    match.$or = prices.map((p) => ({ [p.slice(1)]: { $lte: q.maxPrice } }));
  const sort: Record<string, 1 | -1> =
    q.sort === "price"
      ? { minPrice: 1 }
      : q.sort === "followers"
        ? { "socialAccounts.followers": -1 }
        : q.sort === "rating"
          ? { rating: -1 }
          : { createdAt: -1 };
  const ranking: Record<string, 1 | -1> = brand
    ? { affinity: -1, verified: -1, rating: -1 }
    : sort;
  const [data] = await InfluencerProfile.aggregate([
    { $match: match },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        pipeline: [
          {
            $match: {
              role: "influencer",
              isEmailVerified: true,
              isSuspended: false,
            },
          },
          { $project: { name: 1, isInfluencerVerified: 1 } },
        ],
        as: "account",
      },
    },
    { $unwind: "$account" },
    {
      $set: {
        ...(brand
          ? {
              affinity: {
                $add: [
                  brand.city
                    ? {
                        $cond: [
                          { $eq: ["$city", { $literal: brand.city }] },
                          1,
                          0,
                        ],
                      }
                    : 0,
                  brand.category
                    ? {
                        $cond: [
                          { $in: [{ $literal: brand.category }, "$niches"] },
                          3,
                          0,
                        ],
                      }
                    : 0,
                  {
                    $cond: [
                      {
                        $gt: [
                          {
                            $size: {
                              $setIntersection: [
                                { $literal: brand.preferredPlatforms ?? [] },
                                { $ifNull: ["$socialAccounts.platform", []] },
                              ],
                            },
                          },
                          0,
                        ],
                      },
                      2,
                      0,
                    ],
                  },
                ],
              },
            }
          : {}),
        verified: { $ifNull: ["$account.isInfluencerVerified", false] },
        name: { $ifNull: ["$displayName", "$account.name"] },
        minPrice: { $ifNull: [{ $min: prices }, Number.MAX_SAFE_INTEGER] },
      },
    },
    {
      $match: {
        ...(q.verified ? { verified: true } : {}),
        ...(text
          ? {
              $or: [
                { name: text },
                { niches: text },
                { "socialAccounts.username": text },
              ],
            }
          : {}),
      },
    },
    {
      $facet: {
        items: [
          { $sort: { ...ranking, _id: 1 } },
          { $skip: (q.page - 1) * q.limit },
          { $limit: q.limit },
          {
            $project: {
              _id: "$userId",
              userId: 1,
              name: 1,
              verified: 1,
              city: 1,
              bio: 1,
              niches: 1,
              socialAccounts: 1,
              pricing: 1,
              rating: 1,
              portfolio: 1,
              avatar: 1,
            },
          },
        ],
        counts: [{ $count: "total" }],
      },
    },
  ]).collation({ locale: "en", strength: 2 });
  if (single) {
    check(data.items[0]);
    res.json(data.items[0]);
    return;
  }
  res.json({
    items: data.items,
    total: data.counts[0]?.total ?? 0,
    page: q.page,
    limit: q.limit,
  });
}

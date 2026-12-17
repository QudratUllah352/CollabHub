import { display } from "./display.js";
import { Router } from "express";
import { z } from "zod";
import { Campaign, Application, Offer, Job } from "../models/Marketplace.js";
import { requireRole } from "../middleware/auth.js";
import { check, id, label, note, tags, money, page, atomic } from "./common.js";
export const campaigns = Router();
const owner = requireRole("business");
const fields = z
  .strictObject({
    title: label,
    description: note,
    goal: z.string().trim().max(120),
    platforms: tags,
    contentTypes: tags,
    budget: money,
    deadline: z.coerce.date(),
    targetNiches: tags,
    status: z.enum(["draft", "active", "paused", "completed", "cancelled"]),
    visibility: z.enum(["public", "private"]),
  })
  .partial();
import { User } from "../models/User.js";
export async function openCampaign() {
  return {
    status: "active" as const,
    visibility: "public" as const,
    businessId: {
      $nin: (
        await User.find({ role: "business", isSuspended: true })
          .select("_id")
          .lean()
      ).map((u) => u._id),
    },
    moderation: { $ne: "blocked" as const },
    deadline: { $gt: new Date() },
  };
}

const filters = z.object({
  search: z.string().trim().max(120).optional(),
  platform: z.string().trim().max(120).optional(),
  status: fields.shape.status,
  visibility: fields.shape.visibility,
  sort: z.enum(["deadline", "budget", "newest"]).optional(),
});
function listOptions(input: unknown, ownerView = false) {
  const { search, platform, status, visibility, sort } = filters.parse(input);
  const literal = (s: string) =>
    new RegExp(s.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"), "i");
  const match = {
    ...(search
      ? { $or: [{ title: literal(search) }, { targetNiches: literal(search) }] }
      : {}),
    ...(platform ? { platforms: literal(platform) } : {}),
    ...(ownerView && status ? { status } : {}),
    ...(ownerView && visibility ? { visibility } : {}),
  };
  const order: Record<string, 1 | -1> =
    sort === "budget"
      ? { budget: -1, _id: -1 }
      : sort === "deadline" || (!sort && !ownerView)
        ? { deadline: 1, _id: 1 }
        : { _id: -1 };
  return { match, order };
}
campaigns.get(
  "/campaigns/explore",
  requireRole("influencer"),
  async (req, res) => {
    const { match, order } = listOptions(req.query);
    res.json(
      await display(
        await Campaign.find(
          { ...match, ...(await openCampaign()) },
          null,
          page(req.query),
        )
          .sort(order)
          .lean(),
      ),
    );
  },
);
campaigns.get("/campaigns", owner, async (req, res) => {
  const { match, order } = listOptions(req.query, true);
  res.json(
    await display(
      await Campaign.find(
        {
          ...match,
          businessId: req.user!._id,
          ...(req.query.available === "true"
            ? {
                moderation: { $ne: "blocked" as const },
                status: "active" as const,
                deadline: { $gt: new Date() },
              }
            : {}),
        },
        null,
        page(req.query),
      )
        .sort(order)
        .lean(),
    ),
  );
});
campaigns.post("/campaigns", owner, async (req, res) => {
  res.status(201).json(
    await Campaign.create({
      ...fields.parse(req.body),
      businessId: req.user!._id,
    }),
  );
});
campaigns.get(
  "/campaigns/:id",
  requireRole("business", "influencer"),
  async (req, res) => {
    const doc = await Campaign.findOne({
      _id: id.parse(req.params.id),
      ...(req.user!.role === "business"
        ? { businessId: req.user!._id }
        : await openCampaign()),
    });
    check(doc);
    const application =
      req.user!.role === "influencer"
        ? await Application.findOne({
            campaignId: doc._id,
            influencerId: req.user!._id,
          }).select("status")
        : null;
    res.json({
      ...(await display([doc.toObject()]))[0],
      applicationStatus: application?.status,
    });
  },
);
campaigns.put("/campaigns/:id", owner, async (req, res) => {
  const doc = await Campaign.findOne({
    _id: id.parse(req.params.id),
    businessId: req.user!._id,
  });
  check(doc);
  const edits = fields
    .extend({
      budget: money.nullable().optional(),
      deadline: z.coerce.date().nullable().optional(),
    })
    .parse(req.body);
  for (const [key, value] of Object.entries(edits))
    doc.set(key, value ?? undefined);
  res.json(await doc.save());
});
campaigns.delete("/campaigns/:id", owner, async (req, res) => {
  const campaignId = id.parse(req.params.id);
  await atomic(async () => {
    check(
      await Campaign.findOneAndDelete({
        _id: campaignId,
        businessId: req.user!._id,
      }),
    );
    check(
      !(await Job.exists({ campaignId })) &&
        !(await Offer.exists({ campaignId })) &&
        !(await Application.exists({ campaignId })),
      409,
      "Cancel campaigns with activity instead",
    );
  });
  res.sendStatus(204);
});

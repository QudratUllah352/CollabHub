import type { Types } from "mongoose";
import { display } from "./display.js";
import { Router } from "express";
import { z } from "zod";
import {
  Campaign,
  Application,
  Offer,
  Job,
  Conversation,
} from "../models/Marketplace.js";
import { User } from "../models/User.js";
import { requireRole } from "../middleware/auth.js";
import { check, id, note, money, page, atomic, notify } from "./common.js";
export const deals = Router();
const business = requireRole("business");
const creator = requireRole("influencer");
const either = requireRole("business", "influencer");
const offerFields = z.object({
  campaignId: id,
  influencerId: id,
  price: money,
  deadline: z.coerce.date().refine((d) => d > new Date()),
  message: note.optional(),
});
const applicationFields = z.object({
  proposedPrice: money,
  message: note.optional(),
});
export async function thread(
  a: Types.ObjectId,
  b: Types.ObjectId,
  campaignId?: Types.ObjectId,
) {
  const pairKey = [a.toString(), b.toString()].sort().join("-");
  return (
    (await Conversation.findOne({ pairKey, campaignId: campaignId ?? null })) ??
    (await Conversation.create({ participants: [a, b], campaignId }))
  );
}
// Touch the campaign so closure and deletion serialize with applications and acceptance.
async function active(campaignId: Types.ObjectId, businessId?: Types.ObjectId) {
  const doc = await Campaign.findOneAndUpdate(
    {
      _id: campaignId,
      status: "active",
      moderation: { $ne: "blocked" },
      deadline: { $gt: new Date() },
      ...(businessId ? { businessId } : { visibility: "public" }),
    },
    { $inc: { __v: 1 } },
  );
  check(doc, 409, "Campaign unavailable");
  check(
    await User.exists({ _id: doc.businessId, isSuspended: false }),
    409,
    "Business unavailable",
  );
  return doc;
}
async function engage(
  campaignId: Types.ObjectId,
  businessId: Types.ObjectId,
  influencerId: Types.ObjectId,
  agreedPrice: number,
) {
  check(
    await User.exists({ _id: influencerId, isSuspended: false }),
    409,
    "Influencer unavailable",
  );
  const job = await Job.create({
    campaignId,
    businessId,
    influencerId,
    agreedPrice,
  });
  await notify(businessId, "funding", "Fund your new job", job._id);
  await notify(
    influencerId,
    "funding",
    "Job accepted. Awaiting payment",
    job._id,
  );
  return job;
}
deals.post("/offers", business, async (req, res) => {
  const data = offerFields.parse(req.body);
  const { campaignId, influencerId } = data;
  const businessId = req.user!._id;
  res.status(201).json(
    await atomic(async () => {
      await active(campaignId, businessId);
      check(
        await User.exists({
          _id: influencerId,
          role: "influencer",
          isEmailVerified: true,
          isSuspended: false,
        }),
      );
      check(
        !(await Job.exists({ campaignId, influencerId })),
        409,
        "Already hired",
      );
      const offer = await Offer.create({ ...data, businessId });
      const conversation = await thread(businessId, influencerId, campaignId);
      await notify(influencerId, "offer", "New offer", offer._id);
      return { ...offer.toObject(), conversationId: conversation._id };
    }),
  );
});
deals.get("/offers", either, async (req, res) => {
  res.json(
    await display(
      await Offer.find(
        {
          [req.user!.role + "Id"]: req.user!._id,
          ...(req.query.campaignId
            ? { campaignId: id.parse(req.query.campaignId) }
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
deals.patch("/offers/:id", either, async (req, res) => {
  const { action, price, message } = z
    .object({
      action: z.enum(["accept", "decline", "counter"]),
      price: money.optional(),
      message: note.optional(),
    })
    .parse(req.body);
  const owner = req.user!.role === "business";
  res.json(
    await atomic(async () => {
      const offer = await Offer.findOne({
        _id: id.parse(req.params.id),
        [owner ? "businessId" : "influencerId"]: req.user!._id,
      });
      check(offer);
      const { campaignId, businessId, influencerId } = offer;
      check(
        offer.status === (owner ? "countered" : "pending") &&
          offer.deadline > new Date(),
        409,
        "Offer unavailable",
      );
      if (action === "counter") {
        check(
          !owner && price,
          400,
          "Provide a counter price as the influencer",
        );
        offer.counterPrice = price;
        offer.counterMessage = message;
      }
      offer.status =
        action === "accept"
          ? "accepted"
          : action === "counter"
            ? "countered"
            : "declined";
      await offer.save();
      if (action !== "decline") await active(campaignId, businessId);
      const job =
        action === "accept"
          ? await engage(
              campaignId,
              businessId,
              influencerId,
              owner ? offer.counterPrice! : offer.price,
            )
          : undefined;
      await notify(
        owner ? influencerId : businessId,
        "offer",
        "Offer " + offer.status,
        offer._id,
      );
      return { offer, job };
    }),
  );
});
deals.post("/campaigns/:id/apply", creator, async (req, res) => {
  const campaignId = id.parse(req.params.id),
    influencerId = req.user!._id;
  const data = applicationFields.parse(req.body);
  res.status(201).json(
    await atomic(async () => {
      const campaign = await active(campaignId);
      check(
        !(await Job.exists({ campaignId, influencerId })),
        409,
        "Already hired",
      );
      const app = await Application.create({
        ...data,
        campaignId,
        influencerId,
      });
      await notify(
        campaign.businessId,
        "application",
        "New application",
        app._id,
      );
      return app;
    }),
  );
});
deals.get("/campaigns/:id/applications", business, async (req, res) => {
  const campaignId = id.parse(req.params.id);
  check(await Campaign.exists({ _id: campaignId, businessId: req.user!._id }));
  res.json(
    await display(
      await Application.find({ campaignId }, null, page(req.query))
        .sort({
          _id: -1,
        })
        .lean(),
    ),
  );
});
deals.get("/applications", creator, async (req, res) => {
  res.json(
    await display(
      await Application.find(
        { influencerId: req.user!._id },
        null,
        page(req.query),
      )
        .sort({ _id: -1 })
        .lean(),
    ),
  );
});
deals.patch("/applications/:id", either, async (req, res) => {
  const { action } = z
    .object({ action: z.enum(["accept", "decline", "withdraw"]) })
    .parse(req.body);
  const user = req.user!;
  res.json(
    await atomic(async () => {
      const application = await Application.findById(id.parse(req.params.id));
      check(application);
      const { campaignId, influencerId, proposedPrice } = application;
      const campaign = await Campaign.findById(campaignId);
      check(campaign);
      const { businessId } = campaign;
      const withdraw = action === "withdraw";
      check(
        (withdraw ? influencerId : businessId).equals(user._id),
        403,
        "Not authorized",
      );
      check(
        application.status === "pending",
        409,
        "Application already processed",
      );
      application.status = withdraw
        ? "withdrawn"
        : action === "accept"
          ? "accepted"
          : "declined";
      await application.save();
      if (action === "accept") await active(campaignId);
      const job =
        action === "accept"
          ? await engage(campaignId, businessId, influencerId, proposedPrice)
          : undefined;
      await notify(
        withdraw ? businessId : influencerId,
        "application",
        "Application " + application.status,
        application._id,
      );
      return { application, job };
    }),
  );
});

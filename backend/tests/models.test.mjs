import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
process.env.NODE_ENV = "test";
process.env.PAYMENT_MODE = "mock";
const M = await import("../dist/models/Marketplace.js");

test("marketplace schemas and unique indexes", async t => {
  const db = await MongoMemoryServer.create({
    binary: process.platform === "win32" ? { version: process.env.MONGOMS_VERSION || "7.0.14" } : {},
  });
  t.after(async () => {
    await mongoose.disconnect();
    await db.stop();
  });
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(M).map(m => m.init()));
  const businessId = new mongoose.Types.ObjectId();
  const influencerId = new mongoose.Types.ObjectId();
  const userId = influencerId;
  const duplicate = { code: 11000 };
  const invalid = { name: "ValidationError" };
  const profile = { userId: businessId, businessName: "Studio" };
  await assert.rejects(M.BusinessProfile.create({ ...profile, budgetRange: { min: 5, max: 1 } }), invalid);
  await M.BusinessProfile.create(profile);
  await assert.rejects(M.BusinessProfile.create(profile), duplicate);
  await M.InfluencerProfile.create({ userId, niches: ["food"] });
  await assert.rejects(M.InfluencerProfile.create({ userId }), duplicate);
  const draft = await M.Campaign.create({ businessId, title: "Launch" });
  assert.equal(draft.status, "draft");
  draft.status = "active";
  await assert.rejects(draft.save(), invalid);
  const deadline = new Date(Date.now() + 86400000);
  draft.set({ deadline, description: "Demo", goal: "Reach", platforms: ["Instagram"], contentTypes: ["post"], budget: 50000 });
  await draft.save();
  const campaignId = draft._id;
  const application = { campaignId, influencerId, proposedPrice: 10000 };
  await M.Application.create(application);
  await assert.rejects(M.Application.create(application), duplicate);
  const parties = { campaignId, influencerId, businessId };
  const offer = await M.Offer.create({ ...parties, deadline, price: 10000 });
  assert.equal(offer.status, "pending");
  const job = await M.Job.create({ ...parties, agreedPrice: offer.price });
  job.status = "submitted";
  await assert.rejects(job.save(), invalid);
  job.submission = { url: "https://example.org/post" };
  await job.save();
  const participants = [businessId, influencerId];
  const thread = await M.Conversation.create({ participants });
  await assert.rejects(M.Conversation.create({ participants: [userId, businessId] }), duplicate);
  await M.Conversation.create({ participants, campaignId });
  await assert.rejects(M.Conversation.create({ participants: [userId, userId] }), invalid);
  const message = { conversationId: thread._id, sender: userId };
  await assert.rejects(M.Message.create({ ...message, text: "  " }), invalid);
  await M.Message.create({ ...message, text: "Hello" });
  assert.equal((await M.Wallet.create({ userId })).balance, 0);
  await assert.rejects(M.Wallet.create({ userId }), duplicate);
  const entry = { userId, type: "credit", idempotencyKey: "test", amount: 10000 };
  for (const amount of [-1, 0, 1.5, 2 ** 53]) {
    await assert.rejects(M.Transaction.create({ ...entry, amount }), invalid);
  }
  await M.Transaction.create(entry);
  await assert.rejects(M.Transaction.create(entry), duplicate);
  const review = { jobId: job._id, fromUser: businessId, toUser: userId, rating: 5 };
  await assert.rejects(M.Review.create({ ...review, rating: 6 }), invalid);
  await assert.rejects(M.Review.create({ ...review, fromUser: userId }), invalid);
  await M.Review.create(review);
  await assert.rejects(M.Review.create(review), duplicate);
  assert.equal((await M.Notification.create({ userId, type: "review", title: "New review" })).read, false);
});

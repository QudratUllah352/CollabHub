import { Schema, model } from "mongoose";
import { paymentMode } from "../config/payments.js";
const options = { timestamps: true } as const;
const embedded = { _id: false } as const;
const ref = (name: string, required = true) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required,
});
const user = () => ref("User");
const campaign = () => ref("Campaign");
const text = { type: String, trim: true };
const requiredText = { ...text, required: true };
const url = { ...text, match: /^https?:\/\/[^\s]+$/i };
const count = { type: Number, min: 0, validate: Number.isSafeInteger };
const price = { ...count, min: 1, required: true };
const deadline = { type: Date, required: true };
const state = <T extends string>(...values: T[]) => ({
  type: String,
  enum: values,
  default: values[0],
  required: true,
});
const range = new Schema(
  {
    min: { ...count, required: true },
    max: { ...count, required: true },
  },
  embedded,
);
range.pre("validate", function () {
  if (this.min > this.max)
    this.invalidate("max", "Budget maximum is below minimum");
});
export const BusinessProfile = model(
  "BusinessProfile",
  new Schema(
    {
      userId: { ...user(), unique: true },
      businessName: requiredText,
      logo: url,
      address: text,
      instagram: text,
      facebook: text,
      audienceAge: text,
      audienceGender: text,
      preferredPlatforms: [requiredText],
      category: text,
      city: text,
      description: text,
      website: url,
      budgetRange: range,
    },
    options,
  ),
);
const socialAccount = new Schema(
  {
    platform: requiredText,
    username: requiredText,
    followers: { ...count, required: true },
  },
  embedded,
);
const influencer = new Schema(
  {
    userId: { ...user(), unique: true },
    displayName: text,
    gender: text,
    age: count,
    bio: text,
    avatar: url,
    city: text,
    niches: [requiredText],
    socialAccounts: [socialAccount],
    pricing: { post: count, story: count, reel: count },
    portfolio: [url],
    rating: { type: Number, min: 1, max: 5 },
  },
  options,
);
influencer.set("collation", { locale: "en", strength: 2 });
influencer.index({ niches: 1, city: 1 });
for (const field of [
  "city",
  "pricing.post",
  "pricing.story",
  "pricing.reel",
  "socialAccounts.followers",
  "rating",
])
  influencer.index({ [field]: 1 });
influencer.index({
  "socialAccounts.platform": 1,
  "socialAccounts.followers": -1,
});
export const InfluencerProfile = model("InfluencerProfile", influencer);
const campaigns = new Schema(
  {
    businessId: user(),
    title: requiredText,
    description: text,
    goal: text,
    platforms: [requiredText],
    contentTypes: [requiredText],
    budget: { ...count, min: 1 },
    deadline: Date,
    targetNiches: [requiredText],
    moderation: state("allowed", "blocked"),
    moderationReason: text,
    status: state("draft", "active", "paused", "completed", "cancelled"),
    visibility: state("public", "private"),
  },
  options,
);
campaigns.pre("validate", function () {
  if (this.status !== "active") return;
  for (const field of [
    "description",
    "goal",
    "budget",
    "deadline",
    "platforms",
    "contentTypes",
  ] as const) {
    const value = this[field];
    if (!value || (Array.isArray(value) && !value.length))
      this.invalidate(field, "Required to publish");
  }
});
campaigns.index({ businessId: 1, status: 1, createdAt: -1 });
campaigns.index({ visibility: 1, status: 1, deadline: 1 });
export const Campaign = model("Campaign", campaigns);
const applications = new Schema(
  {
    campaignId: campaign(),
    influencerId: user(),
    proposedPrice: price,
    message: text,
    status: state("pending", "accepted", "declined", "withdrawn"),
  },
  options,
);
applications.index({ campaignId: 1, influencerId: 1 }, { unique: true });
applications.index({ influencerId: 1, status: 1 });
export const Application = model("Application", applications);
const parties = () => ({
  campaignId: campaign(),
  businessId: user(),
  influencerId: user(),
});
const offers = new Schema(
  {
    ...parties(),
    counterPrice: count,
    counterMessage: text,
    price,
    deadline,
    message: text,
    status: state("pending", "accepted", "declined", "countered"),
  },
  options,
);
offers.index({ influencerId: 1, status: 1, createdAt: -1 });
offers.index({ businessId: 1, campaignId: 1 });
export const Offer = model("Offer", offers);
const jobs = new Schema(
  {
    ...parties(),
    revisionNote: text,
    agreedPrice: price,
    disputeId: ref("Dispute", false),
    disputeOpen: { type: Boolean, default: false },
    funding: state("unfunded", "held", "released"),
    paymentMode: { type: String, enum: ["mock", "sandbox", "live"] },
    status: state("in_progress", "submitted", "revision", "completed"),
    submission: new Schema(
      { url: { ...url, required: true }, screenshots: [url] },
      embedded,
    ),
  },
  options,
);
jobs.pre("validate", function () {
  if (this.status !== "in_progress" && !this.submission)
    this.invalidate("submission", "Submission required");
});
jobs.index({ campaignId: 1, influencerId: 1 }, { unique: true });
jobs.index({ influencerId: 1, status: 1 });
jobs.index({ businessId: 1, status: 1 });
export const Job = model("Job", jobs);
const conversations = new Schema(
  {
    participants: [user()],
    campaignId: ref("Campaign", false),
    pairKey: { type: String, required: true, select: false },
  },
  options,
);
conversations.pre("validate", function () {
  const ids = (this.participants ?? []).map((p) => String(p?._id)).sort();
  if (ids.length !== 2 || ids[0] === ids[1])
    this.invalidate("participants", "Two distinct users required");
  this.pairKey = ids.join("-");
});
conversations.index({ pairKey: 1, campaignId: 1 }, { unique: true });
conversations.index({ participants: 1, updatedAt: -1 });
export const Conversation = model("Conversation", conversations);
export const ChatFile = model(
  "ChatFile",
  new Schema(
    {
      conversationId: ref("Conversation"),
      data: { type: Buffer, required: true },
    },
    { timestamps: true },
  ),
);
const messages = new Schema(
  {
    conversationId: ref("Conversation"),
    sender: user(),
    text,
    attachments: [url],
    file: new Schema(
      {
        id: ref("ChatFile"),
        name: requiredText,
        kind: requiredText,
        size: price,
      },
      embedded,
    ),
    readAt: Date,
  },
  options,
);
messages.pre("validate", function () {
  if (!this.text && !this.attachments?.length && !this.file)
    this.invalidate("text", "Provide text or an attachment");
});
messages.index({ conversationId: 1, createdAt: -1 });
export const Message = model("Message", messages);
const payments = new Schema(
  {
    jobId: { ...ref("Job"), unique: true },
    mode: { ...requiredText, enum: ["mock", "sandbox", "live"] },
    amount: price,
    currency: { ...requiredText, enum: ["PKR"] },
    tracker: { ...requiredText, unique: true },
    eventToken: { type: String, unique: true, sparse: true },
    status: state("pending", "held", "released"),
    heldAt: Date,
    releasedAt: Date,
  },
  options,
);
export const Payment = model("Payment", payments);
// Never allow legacy, mock or gateway test earnings to fund live payouts.
export const Wallet = model(
  "Wallet",
  new Schema(
    {
      reserved: { ...count, default: 0, required: true },
      userId: { ...user(), unique: true },
      pending: { ...count, default: 0, required: true },
      balance: { ...count, default: 0, required: true },
    },
    options,
  ),
  "wallets_" + paymentMode,
);
const transactions = new Schema(
  {
    userId: user(),
    type: { ...requiredText, enum: ["credit", "debit", "withdrawal"] },
    amount: price,
    status: state("pending", "completed", "failed"),
    jobId: ref("Job", false),
    decidedBy: ref("User", false),
    decidedAt: Date,
    idempotencyKey: requiredText,
  },
  options,
);
transactions.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
transactions.index({ userId: 1, createdAt: -1 });
export const Transaction = model(
  "Transaction",
  transactions,
  "transactions_" + paymentMode,
);
const reviews = new Schema(
  {
    jobId: ref("Job"),
    fromUser: user(),
    toUser: user(),
    comment: text,
    rating: { ...count, min: 1, max: 5, required: true },
  },
  options,
);
reviews.pre("validate", function () {
  if (this.fromUser?.equals(this.toUser))
    this.invalidate("toUser", "Cannot review yourself");
});
reviews.index({ jobId: 1, fromUser: 1 }, { unique: true });
reviews.index({ toUser: 1, createdAt: -1 });
export const Review = model("Review", reviews);
const notifications = new Schema(
  {
    pushAt: Date,
    attempts: { type: Number, default: 0 },
    resourceId: Schema.Types.ObjectId,
    userId: user(),
    type: requiredText,
    title: requiredText,
    read: { type: Boolean, default: false },
  },
  options,
);
notifications.index({ pushAt: 1 }, { sparse: true });
notifications.index({ userId: 1, read: 1, createdAt: -1 });
export const Notification = model("Notification", notifications);

const disputes = new Schema(
  {
    jobId: ref("Job"),
    openedBy: user(),
    reason: requiredText,
    status: state("open", "resolved"),
    decision: text,
    resolvedBy: ref("User", false),
    resolvedAt: Date,
    mode: requiredText,
  },
  options,
);
disputes.index(
  { jobId: 1 },
  { unique: true, partialFilterExpression: { status: "open" } },
);
disputes.index({ mode: 1, status: 1, createdAt: -1 });
export const Dispute = model("Dispute", disputes);
export const AdminAction = model(
  "AdminAction",
  new Schema(
    {
      adminId: user(),
      action: requiredText,
      subjectId: { type: Schema.Types.ObjectId, required: true },
      reason: text,
    },
    options,
  ),
);

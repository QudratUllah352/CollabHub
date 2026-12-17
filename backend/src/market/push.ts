import { Router } from "express";
import { Schema, model } from "mongoose";
import * as webpush from "web-push";
import { z } from "zod";
import { Notification } from "../models/Marketplace.js";
import { User } from "../models/User.js";
import { check } from "./common.js";
const {
  VAPID_PUBLIC_KEY: pub,
  VAPID_PRIVATE_KEY: priv,
  VAPID_SUBJECT: subject,
} = process.env;
export const enabled = !!(pub && priv && subject);
if (pub && priv && subject) webpush.setVapidDetails(subject, pub, priv);
const Device = model(
  "PushDevice",
  new Schema({
    userId: { type: Schema.Types.ObjectId, index: true, required: true },
    endpoint: { type: String, unique: true, required: true },
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
    since: Date,
  }),
);
export const push = Router();
const endpoint = z
  .string()
  .max(2400)
  .url()
  .refine((s) => {
    const u = new URL(s);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
        u.hostname,
      )
    );
  });
push.get("/push", (_, res) => {
  res.json({ publicKey: enabled ? pub : null });
});
push.post("/push", async (req, res) => {
  check(enabled, 503, "Push disabled");
  const data = z
    .object({
      endpoint,
      keys: z.object({
        auth: z.string().regex(/^[\w-]{22}$/),
        p256dh: z.string().regex(/^[\w-]{87}$/),
      }),
    })
    .parse(req.body);
  await Device.updateOne(
    { endpoint: data.endpoint },
    { $set: { userId: req.user!._id, ...data.keys, since: new Date() } },
    { upsert: true },
  );
  res.json({ ok: true });
});
push.delete("/push", async (req, res) => {
  await Device.deleteOne({
    userId: req.user!._id,
    endpoint: endpoint.parse(req.body?.endpoint),
  });
  res.json({ ok: true });
});
// Only committed notifications become visible to this worker.
export async function deliver(send = webpush.sendNotification) {
  const n = await Notification.findOneAndUpdate(
    { pushAt: { $lte: new Date() }, read: false },
    { $inc: { attempts: 1 }, $set: { pushAt: new Date(Date.now() + 120000) } },
    { sort: { pushAt: 1 }, returnDocument: "after" },
  );
  if (!n) return;
  const user = await User.findOne({
    _id: n.userId,
    isSuspended: false,
    isEmailVerified: true,
  });
  let retry = false;
  if (user)
    await Promise.all(
      (
        await Device.find({ userId: user._id, since: { $lte: n.createdAt } })
      ).map(async (d) => {
        try {
          await send(
            { endpoint: d.endpoint, keys: { auth: d.auth, p256dh: d.p256dh } },
            n.type === "message"
              ? "/messages.html"
              : "/" + user.role + "/dashboard.html",
            { TTL: 600, timeout: 8000 },
          );
        } catch (e) {
          if (
            e instanceof webpush.WebPushError &&
            [404, 410].includes(e.statusCode)
          )
            await Device.deleteOne({ _id: d._id });
          else retry = true;
        }
      }),
    );
  if (!retry || n.attempts >= 3)
    await Notification.updateOne({ _id: n._id }, { $unset: { pushAt: 1 } });
}
export function startPush() {
  if (!enabled) return;
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await deliver();
    } catch {
      console.error("Push delivery failed");
    } finally {
      running = false;
    }
  }, 2000).unref();
}

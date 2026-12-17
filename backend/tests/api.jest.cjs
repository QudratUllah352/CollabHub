const request = require("supertest");
const { randomUUID } = require("node:crypto");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const webpush = require("web-push");
const keys = webpush.generateVAPIDKeys();
let app, db, auth, deliver, User, notify, user;
beforeAll(async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    PAYMENT_MODE: "mock",
    JWT_SECRET: randomUUID(),
    CLIENT_URL: "https://app.example.com",
    SMTP_HOST: "",
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_KEY: keys.privateKey,
    VAPID_SUBJECT: "mailto:test@example.com",
  });
  db = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: process.platform === "win32" ? { version: "7.0.14" } : {},
  });
  await mongoose.connect(db.getUri());
  app = (await import("../dist/app.js")).createApp();
  User = (await import("../dist/models/User.js")).User;
  deliver = (await import("../dist/market/push.js")).deliver;
  notify = (await import("../dist/market/common.js")).notify;
  user = await User.create({
    name: "Studio",
    role: "business",
    isEmailVerified: true,
    email: "studio@example.com",
    passwordHash: "test",
  });
  auth =
    "Bearer " +
    (await import("../dist/utils/tokens.js")).signJwt({
      sub: user.id,
      role: user.role,
    });
}, 60000);
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
test("origin allowlist covers authentication and API routes", async () => {
  await request(app)
    .post("/api/auth/login")
    .set("Origin", "https://wrong.example.com")
    .expect(403);
  await request(app)
    .get("/api/health")
    .set("Origin", process.env.CLIENT_URL)
    .expect("access-control-allow-origin", process.env.CLIENT_URL)
    .expect(200);
});
test("access checks", async () => {
  await request(app).get("/api/jobs").expect(401);
  await request(app)
    .get("/api/admin/users")
    .set("Authorization", auth)
    .expect(403);
  await request(app)
    .get("/api/dashboard")
    .set("Authorization", auth)
    .expect(200);
});
test("campaign ownership is server assigned", async () => {
  await request(app)
    .post("/api/campaigns")
    .set("Authorization", auth)
    .send({ title: "Draft", businessId: "spoof" })
    .expect(400);
  const r = await request(app)
    .post("/api/campaigns")
    .set("Authorization", auth)
    .send({ title: "Draft" })
    .expect(201);
  expect(r.body.businessId).toBe(user.id);
});
test("push subscriptions validate destination and remove unsubscribed devices", async () => {
  const api = () => request(app).post("/api/push").set("Authorization", auth);
  const body = {
    endpoint: "https://fcm.googleapis.com/fcm/send/example",
    keys: { auth: "a".repeat(22), p256dh: "b".repeat(87) },
  };
  await api()
    .send({ ...body, endpoint: "https://localhost/test" })
    .expect(400);
  await api().send(body).expect(200);
  const spy = jest.fn().mockResolvedValue({});
  await notify(user._id, "message", "Private title", user._id);
  await deliver(spy);
  expect(spy).toHaveBeenCalledWith(
    expect.anything(),
    "/messages.html",
    expect.anything(),
  );
  await request(app)
    .delete("/api/push")
    .set("Authorization", auth)
    .send({ endpoint: body.endpoint })
    .expect(200);
  await notify(user._id, "message", "Another title", user._id);
  await deliver(spy);
  expect(spy).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});

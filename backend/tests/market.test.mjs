import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { io as client } from "socket.io-client";
import { v2 as cloud } from "cloudinary";
import { Writable } from "node:stream";

test(
  "marketplace from onboarding to withdrawal",
  { timeout: 90000 },
  async (t) => {
    process.env.JWT_SECRET = randomUUID();
    process.env.NODE_ENV = "test";
    process.env.PAYMENT_MODE = "mock";
    const { createApp } = await import("../dist/app.js");
    const { attachChat } = await import("../dist/market/chat.js");
    const { signJwt } = await import("../dist/utils/tokens.js");
    const { User } = await import("../dist/models/User.js");
    const db = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      binary:
        process.platform === "win32"
          ? { version: process.env.MONGOMS_VERSION || "7.0.14" }
          : {},
    });
    const app = createApp(),
      server = createServer(app),
      io = attachChat(server);
    app.set("io", io);
    const sockets = [];
    t.after(async () => {
      sockets.forEach((s) => s.disconnect());
      await io.close();
      await mongoose.disconnect();
      await db.stop();
    });
    await mongoose.connect(db.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    async function account(role) {
      const u = await User.create({
        role,
        email: randomUUID() + "@example.org",
        name: role,
        isEmailVerified: true,
        passwordHash: "test",
      });
      return { id: u.id, token: signJwt({ sub: u.id, role }) };
    }
    const b = await account("business"),
      i = await account("influencer"),
      x = await account("business"),
      admin = await account("admin");
    async function api(user, path, method = "GET", data, status = 200) {
      const response = await fetch(base + "/api/" + path, {
        method,
        headers: {
          ...(user && { Authorization: "Bearer " + user.token }),
          ...(!(data instanceof FormData) && {
            "content-type": "application/json",
          }),
        },
        body: data instanceof FormData ? data : JSON.stringify(data),
      });
      const body = await response.text();
      assert.equal(response.status, status, method + " " + path + " " + body);
      return body && JSON.parse(body);
    }
    await api(null, "wallet", "GET", undefined, 401);
    await api(i, "business/profile", "PUT", {}, 403);
    const form = new FormData();
    form.append("image", new Blob(["no image"]), "file.jpg");
    await api(i, "influencer/profile/upload", "POST", form, 400);
    Object.assign(process.env, {
      CLOUDINARY_CLOUD_NAME: "test",
      CLOUDINARY_API_SECRET: "test",
      CLOUDINARY_API_KEY: "test",
    });
    const secure_url =
      "https://res.cloudinary.com/test/image/upload/avatar.png";
    t.mock.method(cloud.uploader, "upload_stream", (options, callback) => {
      assert.equal(options.folder, "collabhub/" + i.id);
      return new Writable({
        write(chunk, encoding, done) {
          done();
        },
        final(done) {
          callback(null, { secure_url });
          done();
        },
      });
    });
    const photo = new FormData();
    photo.append(
      "image",
      new Blob([Buffer.from("89504e470d0a1a0a", "hex")], { type: "image/png" }),
      "avatar.png",
    );
    assert.equal(
      (await api(i, "influencer/profile/upload", "POST", photo, 201)).url,
      secure_url,
    );
    await api(b, "business/profile", "PUT", { businessName: "Studio" });
    await api(i, "influencer/profile", "PUT", {
      niches: ["Food"],
      city: "Lahore",
      pricing: { post: 2500 },
      socialAccounts: [
        { platform: "Instagram", username: "sample", followers: 30 },
        { platform: "TikTok", username: "sample", followers: 500 },
      ],
    });
    assert.equal(
      (
        await api(
          null,
          "influencers?city=lahore&niche=food&platform=instagram&minFollowers=40",
        )
      ).total,
      0,
    );
    assert.equal(
      (
        await api(
          null,
          "influencers?city=lahore&niche=food&platform=instagram&minFollowers=25&maxPrice=3000&sort=price",
        )
      ).total,
      1,
    );
    assert.equal((await api(null, "influencers/" + i.id)).email, undefined);
    assert.deepEqual(await api(b, "favorites", "PUT", { ids: [i.id] }), [i.id]);
    assert.deepEqual(await api(b, "favorites", "PUT", { ids: [i.id] }), [i.id]);
    assert.deepEqual(await api(x, "favorites"), []);
    await api(i, "favorites", "GET", undefined, 403);
    assert.deepEqual(await api(b, "favorites/" + i.id, "DELETE"), []);
    assert.equal(
      (await api(b, "recommendations?search=SAM")).items[0].userId,
      i.id,
    );
    assert.equal((await api(null, "influencers?search=.%2A")).total, 0);
    await api(i, "verification", "POST", {}, 201);
    await api(i, "verification", "POST", {}, 409);
    assert.equal((await api(admin, "admin/users?review=pending"))[0]._id, i.id);
    await api(admin, "admin/users/" + i.id, "PATCH", { action: "decline" });
    assert.deepEqual(await api(admin, "admin/users?review=pending"), []);
    await api(i, "verification", "POST", {}, 201);
    const deadline = new Date(Date.now() + 86400000);
    const fields = {
      title: "Demo",
      description: "Food",
      platforms: ["Instagram"],
      goal: "Reach",
      contentTypes: ["post"],
      status: "active",
      budget: 10000,
      deadline,
    };
    const c = await api(b, "campaigns", "POST", fields, 201);

    for (const route of [
      "stats",
      "users",
      "campaigns",
      "transactions",
      "withdrawals",
      "disputes",
    ])
      await api(b, "admin/" + route, "GET", undefined, 403);
    const users = await api(admin, "admin/users?role=influencer");
    assert.equal(users[0]._id, i.id);
    assert.equal(users[0].passwordHash, undefined);
    assert.equal(users[0].profile.city, "Lahore");
    const moderateUser = (id, action, status = 200) =>
      api(admin, "admin/users/" + id, "PATCH", { action }, status);
    await moderateUser(admin.id, "ban", 409);
    await moderateUser(b.id, "verify", 409);
    await moderateUser(i.id, "verify");
    assert.equal((await api(null, "influencers?verified=true")).total, 1);
    assert.deepEqual(await api(admin, "admin/users?review=pending"), []);
    assert.equal((await api(null, "influencers/" + i.id)).verified, true);
    await moderateUser(i.id, "unverify");
    assert.equal((await api(null, "influencers/" + i.id)).verified, false);
    await moderateUser(i.id, "ban");
    await api(i, "wallet", "GET", undefined, 403);
    await api(null, "influencers/" + i.id, "GET", undefined, 404);
    await moderateUser(i.id, "unban");
    const moderation = "admin/campaigns/" + c._id;
    await api(admin, moderation, "PATCH", {
      action: "block",
      reason: "Check brief",
    });
    assert.equal((await api(admin, "admin/campaigns?blocked=true")).length, 1);
    await api(b, "campaigns/" + c._id, "PUT", { status: "active" });
    assert.equal((await api(i, "campaigns/explore")).length, 0);
    await api(
      i,
      "campaigns/" + c._id + "/apply",
      "POST",
      { proposedPrice: 100 },
      409,
    );
    await api(admin, moderation, "PATCH", {
      action: "restore",
      reason: "Reviewed",
    });
    const privateCampaign = await api(
      b,
      "campaigns",
      "POST",
      { ...fields, visibility: "private" },
      201,
    );
    await api(x, "campaigns/" + c._id, "PUT", { title: "Other" }, 404);
    assert.equal((await api(i, "campaigns/explore")).length, 1);
    await api(
      i,
      "campaigns/" + privateCampaign._id + "/apply",
      "POST",
      { proposedPrice: 20 },
      409,
    );
    const offer = await api(
      b,
      "offers",
      "POST",
      {
        campaignId: privateCampaign._id,
        influencerId: i.id,
        price: 1000,
        deadline,
      },
      201,
    );
    const conversationId = offer.conversationId;
    assert.equal(
      (
        await api(i, "conversations/" + conversationId)
      ).participantNames.includes("Studio"),
      true,
    );
    await api(x, "conversations/" + conversationId, "GET", undefined, 404);
    assert.equal((await api(i, "offers"))[0].campaignTitle, fields.title);
    const history = "conversations/" + conversationId + "/messages";
    await api(x, history, "GET", undefined, 404);
    async function connect(user) {
      const socket = client(base, {
        auth: { token: user.token },
        transports: ["websocket"],
        reconnection: false,
      });
      sockets.push(socket);
      await once(socket, "connect", { signal: AbortSignal.timeout(5000) });
      return socket;
    }
    const first = await connect(b);
    const event = (name) =>
      once(first, name, { signal: AbortSignal.timeout(5000) });
    const presence = (async () => {
      let p;
      do {
        [p] = await event("presence");
      } while (!p.online);
      return [p];
    })();
    const second = await connect(i);
    assert.equal((await presence)[0].online, true);
    const typing = event("typing");
    second.emit("typing", { conversationId, typing: true });
    assert.equal((await typing)[0].userId, i.id);
    const received = event("message");
    second.emit("message", { conversationId, text: "Hi" });
    assert.equal((await received)[0].text, "Hi");
    assert.equal((await api(b, history)).length, 1);
    await api(b, history, "POST", { text: "Welcome" }, 201);
    const invalid = new FormData();
    invalid.append("file", new Blob(["not an image"]), "avatar.jpg");
    await api(i, history, "POST", invalid, 400);
    const pdf = new FormData();
    pdf.append("file", new Blob(["%PDF-1.4\n%%EOF"]), "brief.pdf");
    const sent = await api(b, history, "POST", pdf, 201);
    const privatePath =
      "conversations/" + conversationId + "/files/" + sent.file.id;
    await api(x, privatePath, "GET", undefined, 404);
    const fileResponse = await fetch(base + "/api/" + privatePath, {
      headers: { Authorization: "Bearer " + i.token },
    });
    assert.equal(await fileResponse.text(), "%PDF-1.4\n%%EOF");
    assert.match(fileResponse.headers.get("content-disposition"), /attachment/);
    await api(i, "conversations/" + conversationId + "/read", "PATCH", {});
    await api(i, "offers/" + offer._id, "PATCH", {
      action: "counter",
      price: 1500,
    });
    const accepted = await api(b, "offers/" + offer._id, "PATCH", {
      action: "accept",
    });
    assert.equal(accepted.job.agreedPrice, 1500);
    const application = await api(
      i,
      "campaigns/" + c._id + "/apply",
      "POST",
      { proposedPrice: 2000 },
      201,
    );
    const accept = "applications/" + application._id;
    const { job } = await api(b, accept, "PATCH", { action: "accept" });
    assert.equal((await api(i, "dashboard")).jobs, 2);
    assert.equal(
      (await api(i, "campaigns/" + c._id)).applicationStatus,
      "accepted",
    );
    assert.equal((await api(b, "jobs?campaignId=" + c._id)).length, 1);
    await api(b, accept, "PATCH", { action: "accept" }, 409);
    const path = "jobs/" + job._id + "/";
    assert.equal((await api(i, "wallet")).pending, 0);
    await api(
      i,
      path + "submit",
      "POST",
      { url: "https://example.org/demo" },
      409,
    );
    await api(i, path + "pay", "POST", {}, 403);
    await api(x, path + "pay", "POST", {}, 404);
    await api(null, "payments/safepay/webhook", "POST", {}, 404);
    await api(b, "jobs/" + accepted.job._id + "/pay", "POST", {});
    await api(b, path + "pay", "POST", { amount: 1, status: "released" });
    await api(b, path + "pay", "POST", {}, 409);
    assert.equal((await api(i, "wallet")).balance, 0);
    await api(
      i,
      "withdrawals",
      "POST",
      { amount: 1, idempotencyKey: "early" },
      409,
    );
    assert.equal((await api(i, "wallet")).pending, 3500);
    await api(b, path + "approve", "PATCH", {}, 409);
    await api(b, path + "reviews", "POST", { rating: 4 }, 409);
    const submit = () =>
      api(i, path + "submit", "POST", { url: "https://example.org/demo" });
    await submit();

    await api(x, path + "disputes", "POST", { reason: "Invalid" }, 409);
    const dispute = await api(
      i,
      path + "disputes",
      "POST",
      { reason: "Review delivery" },
      201,
    );
    await api(b, path + "disputes", "POST", { reason: "Duplicate" }, 409);
    assert.equal((await api(admin, "admin/stats")).disputes, 1);
    assert.equal((await api(admin, "admin/disputes"))[0].job._id, job._id);
    assert.equal(
      (await api(i, "jobs?campaignId=" + c._id))[0].disputeId.reason,
      "Review delivery",
    );
    await api(b, path + "approve", "PATCH", {}, 409);
    await api(b, path + "request-revision", "PATCH", {}, 409);
    const resolve = "admin/disputes/" + dispute._id;
    await api(i, resolve, "PATCH", { decision: "No" }, 403);
    await api(admin, resolve, "PATCH", { decision: "Request edits" });
    await api(admin, resolve, "PATCH", { decision: "Duplicate" }, 409);
    assert.equal(
      (await api(admin, "admin/disputes?status=resolved")).length,
      1,
    );
    assert.equal((await api(i, "wallet")).balance, 0);
    await api(x, path + "approve", "PATCH", {}, 409);
    await api(b, path + "request-revision", "PATCH", {
      message: "Please update",
    });
    await submit();
    const approvals = await Promise.all(
      [1, 2].map(() =>
        fetch(base + "/api/" + path + "approve", {
          method: "PATCH",
          headers: { Authorization: "Bearer " + b.token },
        }),
      ),
    );
    assert.deepEqual(approvals.map((r) => r.status).sort(), [200, 409]);
    await api(b, path + "reviews", "POST", { rating: 4 }, 201);
    await api(b, path + "reviews", "POST", { rating: 5 }, 409);
    assert.equal((await api(null, "influencers/" + i.id)).rating, 4);
    assert.equal((await api(i, "wallet")).balance, 2000);
    const request = { amount: 900, idempotencyKey: "one" };
    const withdrawal = await api(i, "withdrawals", "POST", request, 201);
    await api(i, "withdrawals", "POST", request, 409);
    assert.equal((await api(i, "wallet")).balance, 1100);
    assert.equal((await api(i, "wallet")).reserved, 900);
    await api(
      i,
      "withdrawals",
      "POST",
      { ...request, idempotencyKey: "two", amount: 1200 },
      409,
    );
    const decision = "admin/withdrawals/" + withdrawal._id;
    await api(b, decision, "PATCH", { action: "approve" }, 403);

    await moderateUser(i.id, "ban");
    assert.equal((await api(admin, "admin/withdrawals"))[0].canApprove, false);
    await api(admin, decision, "PATCH", { action: "approve" }, 409);
    await moderateUser(i.id, "unban");
    await api(admin, decision, "PATCH", { action: "reject" });
    assert.equal((await api(i, "wallet")).balance, 2000);
    const w = await api(
      i,
      "withdrawals",
      "POST",
      { ...request, idempotencyKey: "three" },
      201,
    );
    await api(admin, "admin/withdrawals/" + w._id, "PATCH", {
      action: "approve",
    });
    assert.equal((await api(i, "wallet")).reserved, 0);
    assert.equal((await api(i, "wallet")).balance, 1100);

    const payouts = await api(
      admin,
      "admin/transactions?type=withdrawal&status=completed",
    );
    assert.equal(payouts.length, 1);
    assert.equal(payouts[0].decidedBy, admin.id);
    assert.equal((await api(admin, "admin/stats")).released, 2000);
    const events = await api(i, "notifications");
    for (const type of ["offer", "message", "approval", "payment"])
      assert.ok(events.some((e) => e.type === type));
  },
);

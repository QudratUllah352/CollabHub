import multer from "multer";
import type { Types } from "mongoose";
import type { Server as HttpServer } from "node:http";
import { display } from "./display.js";
import { Router } from "express";
import cookieParser from "cookie-parser";
import { Server } from "socket.io";
import { z } from "zod";
import {
  ChatFile,
  Conversation,
  Message,
  Campaign,
  Offer,
  Job,
  Application,
} from "../models/Marketplace.js";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { AUTH_COOKIE, verifyJwt } from "../utils/tokens.js";
import { thread } from "./deals.js";
import { id, atomic, check, notify, page, link, note } from "./common.js";
export const chat = Router();
const content = z.object({
  text: note.optional(),
  attachments: z.array(link).max(10).default([]),
});
async function member(user: Types.ObjectId, key: unknown) {
  const conversation = await Conversation.findOne({
    _id: id.parse(key),
    participants: user,
  });
  check(conversation);
  return conversation;
}
async function send(
  io: Server | undefined,
  user: Types.ObjectId,
  key: unknown,
  body: unknown,
  file?: Express.Multer.File,
) {
  const data = content.parse(body);
  const { message, participants } = await atomic(async () => {
    const c = await member(user, key);
    let metadata;
    if (file) {
      const b = file.buffer;
      const ext =
        b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
          ? "png"
          : b.subarray(0, 3).toString("hex") === "ffd8ff"
            ? "jpg"
            : b.subarray(0, 5).toString() === "%PDF-"
              ? "pdf"
              : b.subarray(0, 4).toString() === "RIFF" &&
                  b.subarray(8, 12).toString() === "WEBP"
                ? "webp"
                : "";
      check(ext, 400, "Use a JPEG, PNG, WebP or PDF file.");
      const name =
        file.originalname
          .replace(/\.[^.]*$/, "")
          .replace(/[^a-zA-Z0-9 _-]/g, "_")
          .trim()
          .slice(0, 90) || "attachment";
      const stored = await ChatFile.create({ conversationId: c._id, data: b });
      metadata = {
        id: stored._id,
        kind: ext,
        name: name + "." + ext,
        size: b.length,
      };
    }
    const message = await Message.create({
      file: metadata,
      ...data,
      sender: user,
      conversationId: c._id,
    });
    await Conversation.updateOne(
      { _id: c._id },
      { $currentDate: { updatedAt: true } },
    );
    await notify(
      c.participants.find((p) => !p.equals(user))!,
      "message",
      "New message",
      c._id,
    );
    return { message, participants: c.participants };
  });
  io?.to(participants.map(String)).emit("message", message);
  return message;
}
chat.get("/conversations", async (req, res) => {
  res.json(
    await display(
      await Conversation.find(
        { participants: req.user!._id },
        null,
        page(req.query),
      )
        .sort({ updatedAt: -1, _id: -1 })
        .lean(),
    ),
  );
});
chat.post("/conversations", async (req, res) => {
  const { participantId, campaignId } = z
    .object({ participantId: id, campaignId: id.optional() })
    .parse(req.body);
  const user = req.user!;
  check(
    !participantId.equals(user._id) &&
      (await User.exists({
        _id: participantId,
        isSuspended: false,
        isEmailVerified: true,
        role: { $ne: "admin" },
      })),
  );
  if (campaignId) {
    const c = await Campaign.findById(campaignId);
    check(c && [user._id, participantId].some((p) => c.businessId.equals(p)));
    const pair = {
      campaignId,
      influencerId: c.businessId.equals(user._id) ? participantId : user._id,
    };
    check(
      (c.moderation !== "blocked" &&
        c.visibility === "public" &&
        c.status === "active") ||
        (await Offer.exists(pair)) ||
        (await Job.exists(pair)) ||
        (await Application.exists(pair)),
    );
  }
  res.status(201).json(await thread(user._id, participantId, campaignId));
});
chat.get("/conversations/:id", async (req, res) => {
  const conversation = await member(req.user!._id, req.params.id);
  res.json((await display([conversation.toObject()]))[0]);
});
chat.get("/conversations/:id/messages", async (req, res) => {
  const c = await member(req.user!._id, req.params.id);
  res.json(
    await Message.find({ conversationId: c._id }, null, page(req.query)).sort({
      _id: -1,
    }),
  );
});
chat.get("/conversations/:id/files/:fileId", async (req, res) => {
  const c = await member(req.user!._id, req.params.id);
  const key = id.parse(req.params.fileId);
  const doc = await ChatFile.findOne({ _id: key, conversationId: c._id });
  const msg = await Message.findOne({ conversationId: c._id, "file.id": key });
  check(doc && msg?.file);
  res.attachment(msg.file.name).type("application/octet-stream").send(doc.data);
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 2, fieldSize: 20000 },
});
chat.post(
  "/conversations/:id/messages",
  upload.single("file"),
  async (req, res) => {
    res
      .status(201)
      .json(
        await send(
          req.app.get("io"),
          req.user!._id,
          req.params.id,
          req.file
            ? {
                text: req.body.text,
                attachments: req.body.url ? [req.body.url] : [],
              }
            : req.body,
          req.file,
        ),
      );
  },
);
chat.patch("/conversations/:id/read", async (req, res) => {
  const c = await member(req.user!._id, req.params.id);
  const result = await Message.updateMany(
    { conversationId: c._id, sender: { $ne: req.user!._id }, readAt: null },
    { $set: { readAt: new Date() } },
  );
  if (result.modifiedCount) {
    const sender = c.participants.find((p) => !p.equals(req.user!._id));
    if (sender)
      req.app
        .get("io")
        ?.to(sender.toString())
        .emit("messagesRead", { conversationId: c.id });
  }
  res.json(result);
});
export function attachChat(server: HttpServer) {
  const io = new Server(server, {
    cors: { origin: env.clientUrl, credentials: true },
    allowRequest: (req, done) =>
      done(null, !req.headers.origin || req.headers.origin === env.clientUrl),
  });
  io.engine.use(cookieParser());
  async function authenticate(token: string) {
    const user = id.parse(verifyJwt(token).sub);
    check(
      await User.exists({
        _id: user,
        isEmailVerified: true,
        isSuspended: false,
        role: { $ne: "admin" },
      }),
    );
    return user;
  }
  io.use(async (socket, next) => {
    try {
      const token =
        (
          socket.request as typeof socket.request & {
            cookies: Record<string, string>;
          }
        ).cookies[AUTH_COOKIE] ?? socket.handshake.auth.token;
      socket.data.user = await authenticate(token);
      socket.data.token = token;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    const user: Types.ObjectId = socket.data.user;
    const room = user.toString();
    socket.join(room);
    const online = (key: string) => !!io.sockets.adapter.rooms.get(key)?.size;
    async function presence() {
      const contacts = await Conversation.distinct("participants", {
        participants: user,
      });
      for (const other of contacts.map(String).filter((k) => k !== room)) {
        io.to(other).emit("presence", { userId: room, online: online(room) });
        socket.emit("presence", { userId: other, online: online(other) });
      }
    }
    void presence().catch(console.error);
    const sessionCheck = setInterval(() => {
      authenticate(socket.data.token).catch(() => socket.disconnect(true));
    }, 60000);
    socket.on("disconnect", () => {
      clearInterval(sessionCheck);
      void presence().catch(console.error);
    });
    socket.use(async (_, next) => {
      try {
        await authenticate(socket.data.token);
        next();
      } catch {
        socket.disconnect();
      }
    });
    socket.on("message", async (payload, ack) => {
      try {
        const message = await send(io, user, payload?.conversationId, payload);
        if (typeof ack === "function") ack({ message });
      } catch {
        if (typeof ack === "function") ack({ error: "Message rejected" });
      }
    });
    socket.on("typing", async (payload) => {
      try {
        const c = await member(user, payload?.conversationId);
        const other = c.participants.find((p) => !p.equals(user))!;
        io.to(String(other)).emit("typing", {
          conversationId: c.id,
          userId: room,
          typing: payload.typing === true,
        });
      } catch {
        socket.emit("chatError", "Conversation unavailable");
      }
    });
  });
  return io;
}

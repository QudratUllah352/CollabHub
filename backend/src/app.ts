import { members } from "./market/members.js";
import { push } from "./market/push.js";
import { administration } from "./market/admin.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import { errorHandler, notFound } from "./middleware/error.js";
import {
  requireAuth,
  requireVerified,
  requireRole,
} from "./middleware/auth.js";
import { discovery, profiles } from "./market/profiles.js";
import { campaigns } from "./market/campaigns.js";
import { deals } from "./market/deals.js";
import { jobs } from "./market/jobs.js";
import { chat } from "./market/chat.js";
import { accounts } from "./market/accounts.js";
import { payments, webhook } from "./market/payments.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use((req, res, next) => {
    if (env.isProd && !req.secure && req.path !== "/api/health")
      return res.status(403).json({ message: "HTTPS required" });
    if (req.headers.origin && req.headers.origin !== env.clientUrl)
      return res.status(403).json({ message: "Invalid origin" });
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRoutes);
  app.post("/api/payments/safepay/webhook", webhook);
  app.use("/api", discovery);
  app.use(
    "/api",
    requireAuth,
    requireVerified,
    push,
    administration,
    members,
    profiles,
    campaigns,
    deals,
    payments,
    jobs,
    accounts,
    requireRole("business", "influencer"),
    chat,
  );

  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}

import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import * as auth from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Brute-force protection on credential and email-sending endpoints.
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in a few minutes." },
});

router.post("/register", strictLimiter, auth.register);
router.post("/login", strictLimiter, auth.login);
router.post("/logout", auth.logout);
router.get("/me", requireAuth, auth.me);
router.post("/verify-email", auth.verifyEmail);
router.post("/resend-verification", strictLimiter, auth.resendVerification);
router.post("/forgot-password", strictLimiter, auth.forgotPassword);
router.post("/reset-password", strictLimiter, auth.resetPassword);

export default router;

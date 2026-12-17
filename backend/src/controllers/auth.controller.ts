import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User, toPublicUser, type Role } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { clearAuthCookie, createOneTimeToken, hashToken, setAuthCookie, signJwt } from "../utils/tokens.js";
import { emailDelivery, sendPasswordResetEmail, sendVerificationEmail } from "../utils/email.js";
import {
  emailOnlySchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from "../utils/validation.js";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

export async function register(req: Request, res: Response) {
  const { name, email, password, role } = registerSchema.parse(req.body);

  if (await User.exists({ email })) {
    throw new AppError(409, "An account with this email already exists");
  }

  const verify = createOneTimeToken();
  const user = await User.create({
    name,
    email,
    role,
    passwordHash: await bcrypt.hash(password, 12),
    emailVerifyTokenHash: verify.hash,
    emailVerifyExpires: new Date(Date.now() + DAY),
  });

  await sendVerificationEmail(user.email, user.name, verify.raw);
  res.status(201).json({ message: "Account created. Check your email to verify it.", email: user.email, emailDelivery });
}

export async function verifyEmail(req: Request, res: Response) {
  const { token } = tokenSchema.parse(req.body);
  const user = await User.findOne({
    emailVerifyTokenHash: hashToken(token),
    emailVerifyExpires: { $gt: new Date() },
  });
  if (!user) throw new AppError(400, "This verification link is invalid or has expired");

  user.isEmailVerified = true;
  user.emailVerifyTokenHash = undefined;
  user.emailVerifyExpires = undefined;
  await user.save();

  // Sign the user in straight away.
  setAuthCookie(res, signJwt({ sub: user.id, role: user.role as Role }));
  res.json({ message: "Email verified", user: toPublicUser(user) });
}

export async function resendVerification(req: Request, res: Response) {
  const { email } = emailOnlySchema.parse(req.body);
  const user = await User.findOne({ email });

  // Same response whether or not the account exists (prevents email enumeration).
  if (user && !user.isEmailVerified) {
    const verify = createOneTimeToken();
    user.emailVerifyTokenHash = verify.hash;
    user.emailVerifyExpires = new Date(Date.now() + DAY);
    await user.save();
    await sendVerificationEmail(user.email, user.name, verify.raw);
  }
  res.json({ message: "If that account needs verifying, we've sent a new link.", emailDelivery });
}

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "Incorrect email or password");
  }
  if (user.isSuspended) throw new AppError(403, "Your account is suspended");
  if (!user.isEmailVerified) {
    throw new AppError(403, "Please verify your email before signing in", "EMAIL_NOT_VERIFIED");
  }

  setAuthCookie(res, signJwt({ sub: user.id, role: user.role as Role }));
  res.json({ user: toPublicUser(user) });
}

export function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ message: "Signed out" });
}

export function me(req: Request, res: Response) {
  res.json({ user: toPublicUser(req.user!) });
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = emailOnlySchema.parse(req.body);
  const user = await User.findOne({ email });

  if (user) {
    const reset = createOneTimeToken();
    user.passwordResetTokenHash = reset.hash;
    user.passwordResetExpires = new Date(Date.now() + HOUR);
    await user.save();
    await sendPasswordResetEmail(user.email, user.name, reset.raw);
  }
  res.json({ message: "If an account exists for that email, we've sent a reset link.", emailDelivery });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = resetPasswordSchema.parse(req.body);
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) throw new AppError(400, "This reset link is invalid or has expired");

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  // Clicking the emailed link also proves ownership of the email.
  user.isEmailVerified = true;
  user.emailVerifyTokenHash = undefined;
  user.emailVerifyExpires = undefined;
  await user.save();

  res.json({ message: "Password updated. You can sign in now." });
}

import type { Request, Response, NextFunction } from "express";
import { AUTH_COOKIE, verifyJwt } from "../utils/tokens.js";
import { User, type Role, type UserDoc } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

declare global {
  namespace Express {
    interface Request {
      user?: UserDoc;
    }
  }
}

/** Reads the JWT from the httpOnly cookie (or a Bearer header) and loads the user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = req.cookies?.[AUTH_COOKIE] ?? (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
  if (!token) throw new AppError(401, "Not signed in");

  let userId: string;
  try {
    userId = verifyJwt(token).sub;
  } catch {
    throw new AppError(401, "Session expired, please sign in again");
  }

  const user = await User.findById(userId);
  if (!user) throw new AppError(401, "Account not found");
  if (user.isSuspended) throw new AppError(403, "Your account is suspended");

  req.user = user;
  next();
}

export function requireVerified(req: Request, _res: Response, next: NextFunction) {
  if (!req.user?.isEmailVerified) throw new AppError(403, "Please verify your email first", "EMAIL_NOT_VERIFIED");
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role as Role)) {
      throw new AppError(403, "You don't have access to this");
    }
    next();
  };
}

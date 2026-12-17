import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { MulterError } from "multer";
import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: "Not found" });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof SyntaxError && "status" in err && err.status === 400)
    return res.status(400).json({ message: "Invalid JSON" });
  if (
    err instanceof MulterError ||
    err instanceof mongoose.Error.ValidationError ||
    err instanceof mongoose.Error.CastError
  )
    return res.status(400).json({ message: err.message });
  if (err instanceof mongoose.mongo.MongoServerError && err.code === 11000)
    return res.status(409).json({ message: "Record already exists" });
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ message: err.message, code: err.code });
  }
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] ??= issue.message;
    }
    return res
      .status(400)
      .json({ message: "Please check the highlighted fields", fieldErrors });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
}

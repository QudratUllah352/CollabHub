import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { AppError } from "../utils/AppError.js";
import { Notification } from "../models/Marketplace.js";

mongoose.set("transactionAsyncLocalStorage", true);
export function atomic<T>(work: () => Promise<T>) {
  return mongoose.connection.transaction(work);
}
export function check(
  value: unknown,
  status = 404,
  message = "Not found",
): asserts value {
  if (!value) throw new AppError(status, message);
}
export const id = z
  .string()
  .regex(/^[a-f\d]{24}$/i)
  .transform((v) => new Types.ObjectId(v));
export const label = z.string().trim().min(1).max(120);
export const note = z.string().trim().max(4000);
export const tags = z.array(label).max(30);
export const money = z.number().int().positive();
export const link = z.url({ protocol: /^https?$/ }).max(2048);
export const paging = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export function page(query: unknown) {
  const { page, limit } = paging.parse(query);
  return { skip: (page - 1) * limit, limit };
}
export async function notify(
  userId: Types.ObjectId,
  type: string,
  title: string,
  resourceId: Types.ObjectId,
) {
  await Notification.create({
    pushAt: process.env.VAPID_PUBLIC_KEY ? new Date() : undefined,
    userId,
    type,
    title,
    resourceId,
  });
}

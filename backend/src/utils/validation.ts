import { z } from "zod";

const email = z.email("Enter a valid email").trim().toLowerCase();
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email,
  password,
  // Admins are never self-registered.
  role: z.enum(["business", "influencer"], { error: "Choose Business or Influencer" }),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const emailOnlySchema = z.object({ email });
export const tokenSchema = z.object({ token: z.string().length(64, "Invalid link") });
export const resetPasswordSchema = z.object({ token: z.string().length(64, "Invalid link"), password });

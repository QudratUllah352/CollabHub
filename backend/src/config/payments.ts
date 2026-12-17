import "dotenv/config";
import { randomBytes } from "node:crypto";
import { z } from "zod";
const production = process.env.NODE_ENV === "production";
export const paymentMode = z
  .enum(["disabled", "mock", "sandbox", "live"])
  .parse(process.env.PAYMENT_MODE || (production ? "disabled" : "mock"));
if (production && paymentMode === "mock")
  throw new Error("Mock payments are disabled in production");
export const merchantKey = process.env.SAFEPAY_API_KEY?.trim();
export const signingKey =
  paymentMode === "mock"
    ? randomBytes(32)
    : process.env.SAFEPAY_WEBHOOK_SECRET?.trim();
if (paymentMode === "sandbox" || paymentMode === "live") {
  if (!merchantKey || !signingKey)
    throw new Error("Safepay merchant and webhook keys are required");
  if (
    paymentMode === "live" &&
    (!production ||
      !process.env.CLIENT_URL?.startsWith("https://") ||
      !process.env.MONGODB_URI)
  )
    throw new Error(
      "Live payments require production, HTTPS CLIENT_URL and persistent MongoDB",
    );
}

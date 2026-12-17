import {
  Schema,
  model,
  type InferSchemaType,
  type HydratedDocument,
} from "mongoose";
export const ROLES = ["business", "influencer", "admin"] as const;
export type Role = (typeof ROLES)[number];
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    isEmailVerified: { type: Boolean, default: false },
    isInfluencerVerified: { type: Boolean, default: false },
    savedCreators: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      select: false,
      default: undefined,
    },
    verificationRequestedAt: Date,
    isSuspended: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  { timestamps: true },
);
/** Shape safe to send to the client. */
export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserAttrs>;
/** Shape safe to send to the client. */
export function toPublicUser(u: UserDoc) {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    verificationRequestedAt: u.verificationRequestedAt,
    isInfluencerVerified: u.isInfluencerVerified,
    isEmailVerified: u.isEmailVerified,
    createdAt: u.createdAt,
  };
}
export const User = model("User", userSchema);

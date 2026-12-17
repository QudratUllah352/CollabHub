/** Usage: npm run seed:admin -w backend -- admin@example.com "StrongPass123" "Admin Name" */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";

const [email, password, name = "Admin"] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run seed:admin -w backend -- <email> <password> ["Name"]');
  process.exit(1);
}
if (!env.mongoUri) {
  console.error("Set MONGODB_URI in backend/.env first (the in-memory DB can't be seeded).");
  process.exit(1);
}

await mongoose.connect(env.mongoUri);
const passwordHash = await bcrypt.hash(password, 12);
await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { name, email: email.toLowerCase(), passwordHash, role: "admin", isEmailVerified: true },
  { upsert: true, new: true }
);
console.log(`✓ Admin ready: ${email}`);
await mongoose.disconnect();

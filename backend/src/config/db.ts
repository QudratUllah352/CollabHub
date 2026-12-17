import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDB() {
  let uri = env.mongoUri;

  if (!uri) {
    if (env.isProd) throw new Error("MONGODB_URI is required in production");
    // Dev fallback: temporary in-memory MongoDB (data is wiped on restart).
    const { MongoMemoryReplSet } = await import("mongodb-memory-server");
    const mem = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      binary: process.platform === "win32" ? { version: process.env.MONGOMS_VERSION || "7.0.14" } : {},
    });
    uri = mem.getUri("collabhub");
    console.warn("⚠  MONGODB_URI not set — using in-memory MongoDB. Data will be lost on restart.");
  }

  // Respect an explicit database name, including for replica-set URIs.
  const database = uri.split("?")[0].split("/")[3];
  await mongoose.connect(uri, database ? {} : { dbName: "collabhub" });
  console.log("✓ MongoDB connected");
}

import { startPush } from "./market/push.js";
import { createServer } from "node:http";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { attachChat } from "./market/chat.js";
import {
  Dispute,
  Payment,
  Transaction,
  Wallet,
  Job,
} from "./models/Marketplace.js";

async function main() {
  await connectDB();
  await Promise.all([
    Dispute.init(),
    Payment.init(),
    Transaction.init(),
    Wallet.init(),
    Job.init(),
  ]);
  const app = createApp();
  startPush();
  const server = createServer(app);
  app.set("io", attachChat(server));
  server.listen(env.port, () =>
    console.log(`✓ API running on http://localhost:${env.port}`),
  );
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

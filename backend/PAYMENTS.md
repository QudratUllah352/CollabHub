# Payments and withdrawals

## Try the workflow locally

Use a development database with replica set support or leave MONGODB_URI empty for temporary storage. Start both apps with npm run dev. Development defaults to mock when PAYMENT_MODE is blank. Production defaults to disabled and rejects mock mode.

1. Accept an offer or application. Open the job from the business dashboard or campaign page.
2. Click **Mock payment**. The server creates a local tracker, signs a simulated event and runs the payment verifier. No card details or outside requests are involved.
3. Check the creator wallet. The agreed amount appears as pending. Submit content as the creator. Revisions keep the hold in place.
4. Approve as the business. The same database transaction completes the job, releases the hold and moves pending earnings into the available balance.
5. Request a withdrawal from the creator wallet. The amount moves to reserved. On the admin account page, simulate a payout or reject to restore the balance. Never send funds for test withdrawals.

## Safepay configuration

Set PAYMENT_MODE=sandbox in backend/.env and supply SAFEPAY_API_KEY (merchant client ID) and SAFEPAY_WEBHOOK_SECRET from the same sandbox account. Keep the keys on the server. Set CLIENT_URL to the frontend origin. Restart the backend. Register the public HTTPS endpoint /api/payments/safepay/webhook for payment:created in the merchant dashboard. The API must be reachable by Safepay, including during sandbox verification.

The implementation follows the [Safepay Node checkout protocol](https://github.com/getsafepay/safepay-node) and [webhook signature algorithm](https://github.com/getsafepay/safepay-node/blob/master/src/resources/verify.ts). The server creates a PKR tracker via /order/v1/init and returns the hosted checkout URL. Repeated attempts reuse the saved tracker. Both redirect URLs simply open the campaign. The server checks the HMAC over the serialized data object, merchant ID, tracker, event type, PAID state, currency and exact amount. Duplicate callbacks cannot release or credit funds twice.

Run npm run test:payments for simulated gateway and webhook tests. Run npm run test:market and the frontend npm run test:auth for mock funding, approvals and withdrawals. Before live use, verify checkout, cancellation, webhook delivery, and settlement against your own sandbox account.

## Deployment and reconciliation

Live mode requires PAYMENT_MODE=live, NODE_ENV=production, HTTPS CLIENT_URL, persistent transaction-capable MongoDB and live Safepay credentials. Use different databases and credentials for development, sandbox and production. Payment records bind a tracker and environment to a job. Changing modes does not convert an existing checkout. Wallets and transactions use mode-specific collections. Existing unsuffixed collections are preserved and excluded from payouts. Reconcile old balances, open jobs and withdrawals against actual receipts before migrating them. Jobs without a funding field require manual reconciliation.

The hold is an internal accounting restriction on captured funds. CollabHub does not provide a segregated escrow account. Confirm that the provider agreement and payout arrangements support the intended marketplace before accepting real funds. Live withdrawals require an administrator to verify the recipient, pay externally and confirm payment once. There is no automated bank transfer, refund, chargeback or expired tracker recovery. Reconcile those cases against the provider dashboard before releasing or paying out affected funds.

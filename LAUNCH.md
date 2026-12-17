# CollabHub launch guide

The repository contains two independently built Node 24 projects. The production targets are Vercel, Railway and a MongoDB Atlas replica set. Use app and API subdomains under the same site so browsers can send the secure session cookie. The examples below use placeholders.

## Backend

Deploy the backend directory as a single Railway service. Use backend/railway.json as the config file when deploying from a monorepo. Install build dependencies including TypeScript. The service listens on the injected PORT and checks /api/health after database startup. Keep one instance for in-memory Socket.IO presence.

Set these service variables in the hosting dashboard. Keep all backend values out of the frontend bundle and source control.

- NODE_ENV=production
- CLIENT_URL=https://app.example.com with no trailing slash. This is the single allowed browser origin.
- MONGODB_URI from the intended Atlas database. Use a database-scoped user and configure Atlas network access for the service egress IP. Include the database name.
- JWT_SECRET generated from at least 32 random bytes. Keep a stable value across deployments.
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and EMAIL_FROM for a verified sending domain.
- VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT. Use a fresh production pair generated with web-push.generateVAPIDKeys() in a secure environment. Use a monitored mailto address for the subject. Preserve the key pair across releases.
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET for uploads.
- PAYMENT_MODE=disabled until the sandbox checklist in backend/PAYMENTS.md is complete. Mock payments cannot run in production.

Attach the API domain, enable HTTPS and confirm that the proxy forwards HTTPS and supports /socket.io. Verify GET https://api.example.com/api/health. Confirm the target database before provisioning any production admin.

## Frontend

Deploy the frontend directory to Vercel with frontend/vercel.json. Set VITE_API_URL=https://api.example.com/api at build time. Attach the HTTPS frontend domain matching CLIENT_URL. A different preview domain requires a separate backend configuration. Rebuild after changing the API URL.

## Local checks

Run npm ci in each directory. In backend run npm run test:api and node --test tests/models.test.mjs tests/market.test.mjs tests/payments.test.mjs. In frontend run npm test, npm run test:auth and npm run test:browser. For checkpoints after building, run node tests/browser.mjs --manual from frontend. Chrome must be installed. The workflows use disposable MongoDB instances and mock payments.

For local push, run node setupPush.mjs in backend once and restart the backend. Use the production frontend build with npm run preview -- --port 5173 to match the default CLIENT_URL. Install from the homepage or account page. Opt in under Account. The worker caches public pages and bundled files. External photos and private pages can require connectivity.

## Launch verification

Check email verification with test accounts, then run a sandbox offer through approval and review. Test notification receipt on a real subscribed device, log out and confirm delivery stops. Test offline FAQ navigation, the private-page fallback, and rejection of a foreign Origin. Confirm that the API, Socket.IO and browser requests all use HTTPS or WSS before inviting users.

## Marketplace launch checks

- Review the draft terms and privacy policy in frontend/src/landing/Policies.jsx with the operator. Add the operator identity, support and privacy contacts, retention periods, and applicable cancellation and dispute terms before publication.
- Creator verification is manual. In Admin → Users, filter reviews to pending, inspect the profile and linked social handles, then approve or decline. The badge records administrator approval.
- Chat accepts one JPEG, PNG, WebP or PDF of up to 5 MiB per message. Allow room for multipart form overhead on the proxy. Files live in MongoDB and require conversation membership to download. File signatures are checked. Malware scanning, storage quotas and automatic expiry are not configured.
- A business opening Discover imports its browser's previous favorites into its account. Test migration with a pre-existing account and check the same account from a second device.

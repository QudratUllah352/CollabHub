# CollabHub marketplace API

Run npm install and npm run dev in backend and frontend separately. Use Node 24. Copy backend/.env.example to backend/.env for a new installation and set JWT_SECRET and CLIENT_URL. Use a MongoDB replica set or Atlas for transactions. Development with an empty MONGODB_URI starts a temporary single-node replica set and loses data on exit. For production, proxy /api and /socket.io including WebSocket upgrades. Use one server process for in-memory presence.

All routes below start with /api. Discovery is public. Other endpoints require a verified, active account using the login cookie or a Bearer token. Send JSON except for uploads. Dates are ISO timestamps. Amounts are integer paisa, so PKR 100 is 10000. IDs for people are User IDs. Lists support page and limit, starting at 1 with 20 results by default, maximum 100.

## Profiles and discovery

- GET and PUT /business/profile or /influencer/profile return {profile}. GET returns null for a missing profile. PUT creates or updates only supplied profile fields. See [profile validators](src/market/profiles.ts) for exact fields.
- POST to the same path with /upload appended. Send one multipart file named image, JPEG, PNG or WebP, up to 5 MiB. Save the returned url via PUT as logo, avatar or an entry in portfolio. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server.
- GET /influencers accepts niche, city, platform, minFollowers, maxPrice, sort, page and limit. Platform and follower count match the same account. Price matches any rate. Sort by newest, followers, rating or price. Returns items, total, page and limit.
- GET /influencers/:id returns the public profile.

## Campaigns and hiring

- GET /dashboard returns open job and actionable offer counts, completed work value, and role-specific active campaign counts or wallet totals.
- List responses include display names and campaign titles where relevant. GET /jobs and GET /offers accept campaignId. Jobs include a reviewed flag. GET /campaigns?available=true lists active campaigns with future deadlines for the offer form. Campaign details include applicationStatus for the signed-in creator.

- Business GET and POST /campaigns. GET, PUT and DELETE /campaigns/:id. A draft needs a title. Publishing requires status active, description, goal, platforms, contentTypes, budget and deadline. Visibility accepts public or private. Cancel campaigns with activity instead of deleting them.
- Influencer GET /campaigns/explore and GET /campaigns/:id show public active campaigns before deadline.
- Business POST /offers with campaignId, influencerId, price, deadline and optional message. Returns the offer plus conversationId. GET /offers lists offers for either party.
- PATCH /offers/:id with action accept, decline or counter. An influencer counter includes price and optional message. The business accepts or declines that counter.
- Influencer POST /campaigns/:id/apply with proposedPrice and optional message. GET /applications lists own applications. Businesses use GET /campaigns/:id/applications.
- PATCH /applications/:id with action accept or decline as owner, or withdraw as applicant. Both acceptance paths return the updated record and job.
- GET /jobs lists own jobs. Influencer POST /jobs/:id/submit with url and optional screenshots array. Business PATCH /jobs/:id/request-revision with optional message, or PATCH /jobs/:id/approve. Revisions require resubmission.

## Conversations

- GET /conversations/:id returns the thread with participantNames in the same order as participants. Only participants can read it.

- GET /conversations or POST with participantId and optional campaignId. GET /conversations/:id/messages returns newest first. POST there with text and/or attachments (array of URLs). PATCH /conversations/:id/read marks received messages read.
- Connect Socket.IO at the server origin with credentials or auth.token. The server joins a private room per account. Emit message with conversationId and the same fields as REST. The acknowledgement includes message or error. Listen for message on both sides and deduplicate by _id. Emit typing with conversationId and a boolean typing. Listen for typing and presence events carrying userId and typing or online respectively.

## Earnings and feedback

- Business POST /jobs/:id/pay starts checkout for the agreed price. Only a verified payment event creates pending credit. See [payment setup and testing](PAYMENTS.md).
- Influencer GET /wallet returns paymentMode, pending, balance (available), reserved and transactions. Approval releases held earnings. Payouts are processed manually.
- POST /withdrawals with amount and a unique idempotencyKey. Funds move to reserved immediately. Admin GET /admin/withdrawals lists pending requests. PATCH /admin/withdrawals/:id with action approve after manual payout or reject to restore available funds.
- GET /notifications supports unread=true. PATCH /notifications/:id/read marks one read.
- POST /jobs/:id/reviews with rating (1–5) and optional comment. Each party can review once after completion. GET /users/:id/reviews lists reviews.

## Checks

Run npm run test:market and npm run test:models in backend. In frontend run npm test and npm run test:auth. These use disposable databases or mock sessions. Upload tests simulate Cloudinary.

## Administration

Sign in with the seeded admin account at /auth/login.html. Admins land on /account.html. Hash links open #users, #campaigns, #transactions, #withdrawals or #disputes. The overview shows marketplace accounts, campaign status, open cases, held funds and released earnings. Financial and dispute figures use the configured payment environment.

All /admin routes require a verified, active admin session. Requests use the /api prefix. Paginated lists accept page and limit.

| Method and path | Purpose |
| --- | --- |
| GET /admin/stats | Overview totals |
| GET /admin/users | Search by q (email or name) and optional role. Includes account and profile information |
| PATCH /admin/users/:id | Send action ban, unban, verify or unverify. Admin accounts cannot be changed here. Creator verification is independent of email verification |
| GET /admin/campaigns | Filter by title using q or set blocked=true |
| PATCH /admin/campaigns/:id | Send action block or restore with a reason. A block prevents discovery and new hiring without deleting the campaign or changing existing jobs |
| GET /admin/transactions | Filter by type and status. Includes withdrawal decision timestamps and admin IDs |
| GET /admin/withdrawals | Pending queue. A suspended account cannot receive approval |
| PATCH /admin/withdrawals/:id | Send action approve after manual payout, or reject to return reserved funds |
| GET /admin/disputes | Defaults to open cases. Use status=resolved for past decisions |
| PATCH /admin/disputes/:id | Send decision to close the case and resume the normal job workflow |

Either party can POST /jobs/:id/disputes with a reason while funding is held. The reason and resolution are visible to both parties. During review, submission, revision and approval are paused. Resolution does not transfer money or issue a refund.

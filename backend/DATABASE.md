# Marketplace database design

MongoDB with Mongoose. Every document has an ObjectId and timestamps. All business, influencer, sender, participant and reviewer IDs reference User directly. Profiles can be created after signup without changing those IDs.

| Model | Data and relationships | Constraints and access |
| --- | --- | --- |
| User | Existing identity, passwordHash, role, isEmailVerified and recovery tokens | Unique email |
| BusinessProfile | userId, businessName, logo, category, city, description, website, budgetRange with min and max | One per user |
| InfluencerProfile | userId, bio, avatar, city, niches, embedded social accounts, pricing, portfolio URLs and average rating | One per user, discover by niche and city. Missing rating means unrated |
| Campaign | businessId, title, description, goal, platforms, contentTypes, budget, deadline, targetNiches, status, visibility | Owner dashboard and public feed. Drafts can be incomplete |
| Application | campaignId, influencerId, proposedPrice, message, status | One per influencer per campaign |
| Offer | campaignId, businessId, influencerId, price, deadline, message, status | Store counterPrice and counterMessage on the original offer. The business decides the counter |
| Job | campaignId, businessId, influencerId, agreedPrice, status, embedded submission URL and screenshots | One engagement per creator per campaign |
| Conversation | Two distinct participants, optional campaignId | One direct thread per pair and campaign, including a general thread. Sort IDs into a scalar key for uniqueness |
| Message | conversationId, sender, text, attachment URLs, readAt | Separate documents for paginated history. Only the recipient marks a message read |
| Payment | jobId, mode, tracker, amount, currency, eventToken, status, heldAt, releasedAt | Unique job and tracker. Unique signed event token when present. A verified payment moves from pending to held, then approval releases it |
| Wallet | userId, pending, balance, reserved | One per user per payment environment. Available balance excludes pending earnings and reserved withdrawals |
| Transaction | userId, type, amount, status, optional jobId, idempotencyKey | Unique operation key per user. Deposits and withdrawals can be independent of jobs |
| Review | jobId, fromUser, toUser, integer rating 1–5, comment | One per author per job |
| Notification | userId, type, title, read | Query unread items newest first |

## Write rules

Use integer PKR minor units (100 paisa per rupee), converting at the UI boundary. Post each ledger entry and wallet change atomically on a transaction-capable MongoDB deployment. Guard debits against insufficient balance and never edit posted amounts.

Job funding moves from unfunded to held to released. Job acceptance creates no earnings. Only the verified payment handler records a hold and pending credit. Wallet and transaction collections have separate suffixes for each payment mode. See [payment migration notes](PAYMENTS.md) before changing modes.

Validate references, roles, ownership, visibility and conversation membership on the server. Mongoose refs do not enforce foreign keys. Accept an application or offer and create its job atomically after checking the campaign owner and agreed terms. Allow only in_progress → submitted → completed or submitted → revision → submitted using conditional writes. Only job parties can review each other after completion. Recompute the creator average from reviews.

Use document validation for cross-field rules. Query updates bypass document hooks. Build indexes before allowing writes. The model tests use a disposable database. See [marketplace endpoints](API.md).

## Administration

User.isSuspended blocks authenticated access. User.isInfluencerVerified controls the public creator badge independently of email verification. Campaign.moderation overrides discovery and new hiring even when the owner changes the publication status.

AdminAction records the administrator, action, subject, timestamp and campaign moderation reason. Withdrawal decisions store decidedBy and decidedAt on the transaction. Dispute records the job, opener, payment mode, reason, status, decision and resolver. A partial unique index permits only one open dispute per job. The job stores disputeOpen and its most recent disputeId. Changes to both records share a transaction so approval and dispute opening cannot both succeed.

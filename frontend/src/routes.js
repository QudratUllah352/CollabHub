export const routes = {
  "/terms.html": { title: "Terms of use | CollabHub", load: () => import("./landing/Policies.jsx") },
  "/privacy.html": { title: "Privacy policy | CollabHub", load: () => import("./landing/Policies.jsx") },
  "/how-it-works.html": {
    title: "How it Works | CollabHub",
    load: () => import("./landing/HowItWorks.jsx"),
  },
  "/for-businesses.html": {
    title: "For Businesses | CollabHub",
    load: () => import("./landing/Businesses.jsx"),
  },
  "/for-influencers.html": {
    title: "For Influencers | CollabHub",
    load: () => import("./landing/Influencers.jsx"),
  },
  "/pricing.html": {
    title: "Pricing | CollabHub",
    load: () => import("./landing/Pricing.jsx"),
  },
  "/faq.html": { title: "FAQ | CollabHub", load: () => import("./landing/FAQ.jsx") },
  "/account.html": { title: "CollabHub — Account", load: () => import("./auth/Account.jsx") },
  "/auth/inbox.html": { title: "CollabHub — Check Your Inbox", load: () => import("./auth/Inbox.jsx") },
  "/auth/login.html": { title: "CollabHub — Login", load: () => import("./auth/Login.jsx") },
  "/auth/onboarding.html": { title: "CollabHub — Onboarding", load: () => import("./auth/Onboarding.jsx") },
  "/auth/password.html": { title: "CollabHub — Set New Password", load: () => import("./auth/Password.jsx") },
  "/auth/reset.html": { title: "CollabHub — Forgot Password", load: () => import("./auth/Reset.jsx") },
  "/auth/role.html": { title: "CollabHub — Role Selection", load: () => import("./auth/Role.jsx") },
  "/auth/signup.html": { title: "CollabHub — Sign Up", load: () => import("./auth/Signup.jsx") },
  "/auth/splash.html": { title: "CollabHub — Splash Screen", load: () => import("./auth/Splash.jsx") },
  "/auth/verify.html": { title: "CollabHub — Verify Your Email", load: () => import("./auth/Verify.jsx") },
  "/business/campaign.html": {
    title: "CollabHub — Campaign Detail",
    load: () => import("./business/Campaign.jsx"),
  },
  "/business/campaigns.html": {
    title: "CollabHub — My Campaigns",
    load: () => import("./business/Campaigns.jsx"),
  },
  "/business/create.html": {
    title: "CollabHub — Create Campaign",
    load: () => import("./business/Create.jsx"),
  },
  "/business/creator.html": {
    title: "CollabHub — Influencer Public Profile",
    load: () => import("./business/Creator.jsx"),
  },
  "/business/dashboard.html": {
    title: "CollabHub — Business Dashboard",
    load: () => import("./business/Dashboard.jsx"),
  },
  "/business/discover.html": {
    title: "CollabHub — Discover Influencers",
    load: () => import("./business/Discover.jsx"),
  },
  "/business/offer.html": { title: "CollabHub — Send Offer", load: () => import("./business/Offer.jsx") },
  "/business/profile.html": {
    title: "CollabHub — Business Profile Setup",
    load: () => import("./business/Profile.jsx"),
  },
  "/index.html": {
    title: "CollabHub — Connect with Trusted Influencers",
    load: () => import("./landing/Landing.jsx"),
  },
  "/influencer/campaign.html": {
    title: "CollabHub — Campaign Detail (Influencer)",
    load: () => import("./influencer/Campaign.jsx"),
  },
  "/influencer/dashboard.html": {
    title: "CollabHub — Influencer Dashboard",
    load: () => import("./influencer/Dashboard.jsx"),
  },
  "/influencer/explore.html": {
    title: "CollabHub — Explore Campaigns",
    load: () => import("./influencer/Explore.jsx"),
  },
  "/influencer/jobs.html": { title: "CollabHub — My Jobs", load: () => import("./influencer/Jobs.jsx") },
  "/influencer/offers.html": {
    title: "CollabHub — Offers & Applications",
    load: () => import("./influencer/Offers.jsx"),
  },
  "/influencer/profile.html": {
    title: "CollabHub — Influencer Profile Setup",
    load: () => import("./influencer/Profile.jsx"),
  },
  "/influencer/wallet.html": {
    title: "CollabHub — Earnings & Wallet",
    load: () => import("./influencer/Wallet.jsx"),
  },
  "/messages.html": { title: "Messages | CollabHub", load: () => import("./messages/Messages.jsx") },
  "/mobile.html": {
    title: "CollabHub — Connect with Trusted Influencers",
    load: () => import("./landing/Landing.jsx"),
  },
}

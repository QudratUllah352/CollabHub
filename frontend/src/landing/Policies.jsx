import SiteLayout from "./SiteLayout.jsx"
const terms = [
  [
    "Your account",
    "Use accurate details, protect your sign-in credentials and keep your contact information current. Only represent a business or creator if you have permission to do so. Do not misrepresent your audience, identity or past work.",
  ],
  [
    "Campaigns and offers",
    "Agree on deliverables, deadlines, price, revisions and content usage before accepting an offer or application. Acceptance creates a job. A verification badge shows that an administrator approved the creator profile. It does not guarantee reach, performance or payment.",
  ],
  [
    "Content and conduct",
    "Only upload or share material you have permission to use. Agree in writing on publication rights, advertising usage, credit and disclosure. Do not send spam, harmful files or deceptive links, impersonate others, or harass participants. Administrators can block campaigns or suspend accounts.",
  ],
  [
    "Funding and withdrawals",
    "Check the payment mode shown in the app. Test payments have no cash value. Wait for confirmed funding before starting work. Approval releases held job funds to the creator’s wallet. Withdrawal requests reserve the requested amount for administrator review.",
  ],
  [
    "Problems with a job",
    "Discuss changes in the conversation or request a revision before approval. For eligible funded jobs, open a dispute from the job and describe the issue. Both parties can see the reason. An open dispute pauses submissions and approval until an administrator records a decision.",
  ],
  [
    "Reviews",
    "Review work you actually completed. Give honest feedback about the collaboration and keep personal information out of reviews.",
  ],
]
const privacy = [
  [
    "Account information",
    "CollabHub stores your name, email, role, password hash and verification status. It uses this information to sign you in, send verification and recovery emails, and manage accounts.",
  ],
  [
    "What other people can see",
    "Creator discovery can display your profile name, city, bio, avatar, niches, social handles, follower counts, prices, portfolio, rating and verification badge. Public campaign details are available to creators. A private campaign is excluded from public exploration.",
  ],
  [
    "Collaboration records",
    "CollabHub stores offers, applications, messages, uploaded files, submissions, reviews and disputes. Conversation participants can download shared files. Administrators can review profiles, campaign information, dispute materials and transaction records. Avoid sharing sensitive personal details in uploads and links.",
  ],
  [
    "Discovery and payments",
    "Saved creators are associated with the business account. Recommendations use profile category, platform preferences and city, with verification and ratings used for ranking. Wallet entries, withdrawal decisions and payment references support job funding and payouts.",
  ],
  [
    "Devices and services",
    "A session cookie keeps you signed in. Your browser can store theme preferences and cache public pages. Enabling notifications registers a push subscription. Depending on configuration, the service uses hosting, database, email, image storage and payment providers. Opening external links or loading an external preview connects your browser to that provider.",
  ],
  [
    "Your controls",
    "Edit your profile to change what you share. Remove favorites in Discover, manage push notifications from Account settings and log out on shared devices. Removing information from a profile does not erase transaction records or copies already shared with others.",
  ],
]
export default function Policies() {
  const isPrivacy = location.pathname === "/privacy.html"
  return (
    <SiteLayout>
      <article className="policy">
        <small>CollabHub · Draft for review</small>
        <h1>{isPrivacy ? "Privacy policy" : "Terms of use"}</h1>
        {(isPrivacy ? privacy : terms).map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <a href={isPrivacy ? "/terms.html" : "/privacy.html"}>
          {isPrivacy ? "Read the terms of use" : "Read the privacy policy"} →
        </a>
      </article>
    </SiteLayout>
  )
}

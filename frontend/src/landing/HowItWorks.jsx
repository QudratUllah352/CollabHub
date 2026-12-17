import SiteLayout from "./SiteLayout.jsx"
import { useState } from "react"
export function Steps({ role, Heading = "h2" }) {
  const [selected, setSelected] = useState("business")
  const audience = role || selected
  return (
    <section
      id="how-it-works"
      className="max-w-7xl mx-auto px-xl md:px-3xl py-3xl md:py-4xl flex flex-col gap-2xl"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-lg">
        <div className="flex flex-col gap-xs">
          <Heading className="font-headline text-headline-md md:text-headline-lg text-light-on-surface">
            {role === "influencer"
              ? "How to work with brands"
              : role === "business"
                ? "Your first campaign"
                : "How CollabHub Works"}
          </Heading>
          <p className="font-body text-body-md text-light-on-surface-muted">
            {role === "influencer"
              ? "From your creator profile to your first payout."
              : "From your first brief to a reviewed submission."}
          </p>
        </div>
        {!role && (
          <div className="grid grid-cols-2 gap-xs bg-light-surface-low p-xs rounded-md w-full md:w-80">
            {["business", "influencer"].map((value) => (
              <button
                key={value}
                type="button"
                data-hiw-tab={value}
                aria-controls={"hiw-" + value}
                aria-pressed={value === audience}
                onClick={() => setSelected(value)}
                className={
                  value === audience
                    ? "h-11 rounded-sm bg-light-surface text-primary font-label text-label-sm shadow-sm"
                    : "h-11 rounded-sm text-light-on-surface-muted font-label text-label-sm"
                }
              >
                {value === "business" ? "For Businesses" : "For Influencers"}
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        id="hiw-business"
        hidden={audience !== "business"}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-lg"
      >
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
            <i data-lucide="file-plus" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">1. Create campaign</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Set your goals, deliverables, budget, and deadline in minutes.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
            <i data-lucide="search" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">2. Find influencers</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Filter creators by niche, city, follower count, and price.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
            <i data-lucide="shield-check" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">3. Collaborate & pay safely</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Discuss terms in chat and fund the agreed job before submission.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-accent-container text-on-accent-container flex items-center justify-center">
            <i data-lucide="trending-up" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">4. Get results</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Review submissions, request revisions and leave a rating after approval.
          </p>
        </article>
      </div>

      <div
        id="hiw-influencer"
        hidden={audience !== "influencer"}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-lg"
      >
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
            <i data-lucide="user-check" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">1. Build your profile</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            List your social channels, set your rates, and showcase your best work.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
            <i data-lucide="compass" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">2. Discover & apply</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Browse brand briefs matching your niche or receive direct offers.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-accent-container text-on-accent-container flex items-center justify-center">
            <i data-lucide="video" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">3. Deliver content</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Create Reels, Stories, or reviews and submit links right inside the app.
          </p>
        </article>
        <article className="bg-light-surface rounded-lg p-xl border border-light-outline shadow-sm flex flex-col gap-md">
          <span className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
            <i data-lucide="wallet" className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className="font-title text-title-md text-light-on-surface">4. Request a payout</h3>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Request a withdrawal from your wallet for manual review.
          </p>
        </article>
      </div>
    </section>
  )
}
export default function HowItWorks() {
  return (
    <SiteLayout>
      <Steps Heading="h1" />
      <div className="flex flex-wrap justify-center gap-xl pb-3xl font-label text-primary">
        <a href="/for-businesses.html">Explore business features &rarr;</a>
        <a href="/for-influencers.html">Explore creator features &rarr;</a>
      </div>
    </SiteLayout>
  )
}

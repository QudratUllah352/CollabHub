import SiteLayout from "./SiteLayout.jsx"
import { Steps } from "./HowItWorks.jsx"
export function Features({ Heading = "h2" }) {
  return (
    <section id="features" className="bg-light-surface border-y border-light-outline">
      <div className="max-w-7xl mx-auto px-xl md:px-3xl py-3xl md:py-4xl flex flex-col gap-2xl">
        <div className="flex flex-col gap-xs max-w-xl">
          <Heading className="font-headline text-headline-md md:text-headline-lg text-light-on-surface">
            Everything you need to run creator campaigns
          </Heading>
          <p className="font-body text-body-md text-light-on-surface-muted">
            Built for transparency, speed, and peace of mind on both sides.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
              <i data-lucide="sliders-horizontal" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">Smart Search & Filters</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Narrow down creators by platform, niche, city, follower count, and PKR budget.
            </p>
          </article>
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
              <i data-lucide="badge-check" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">Verified Influencers</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Look for the creator badge granted by an administrator. Follower counts are self-reported.
            </p>
          </article>
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
              <i data-lucide="message-square" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">In-app Chat</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Discuss briefs, share scripts, and send offers without leaving CollabHub.
            </p>
          </article>
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <i data-lucide="lock" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">Job funding</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              See when a job is funded and when earnings are released.
            </p>
          </article>
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-primary-container text-primary flex items-center justify-center">
              <i data-lucide="check-circle-2" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">Campaign Tracking</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Follow every milestone from Accepted to In Progress, Submitted, and Completed.
            </p>
          </article>
          <article className="bg-light-background rounded-lg p-xl border border-light-outline flex flex-col gap-sm">
            <span className="w-11 h-11 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center">
              <i data-lucide="star" className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">Ratings & Reviews</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Read verified reviews from real brands and creators before you collaborate.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
export default function Businesses() {
  return (
    <SiteLayout role="business">
      <Features Heading="h1" />
      <Steps role="business" />
    </SiteLayout>
  )
}

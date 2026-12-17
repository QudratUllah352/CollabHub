import SiteLayout from "./SiteLayout.jsx"
import { Steps } from "./HowItWorks.jsx"
export function Creators() {
  return (
    <>
      <section id="influencers" className="max-w-7xl mx-auto px-xl md:px-3xl py-3xl flex flex-col gap-lg">
        <h2 className="font-headline text-headline-md text-light-on-surface">Creator niches</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-md">
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="utensils" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Food</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="shirt" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Fashion</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="sparkles" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Beauty</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="cpu" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Tech</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="dumbbell" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Fitness</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="plane" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Travel</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="book-open" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Education</span>
          </div>
          <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col items-center gap-xs text-center">
            <i data-lucide="gamepad-2" className="w-5 h-5 text-primary" aria-hidden="true" />
            <span className="font-label text-label-lg text-light-on-surface">Gaming</span>
          </div>
        </div>
      </section>
    </>
  )
}
export default function Influencers() {
  return (
    <SiteLayout role="influencer">
      <Steps role="influencer" Heading="h1" />
      <div className="bg-light-surface border-y border-light-outline mb-3xl">
        <Creators />
      </div>
    </SiteLayout>
  )
}

import SiteLayout from "./SiteLayout.jsx"
export function Plans({ Heading = "h2" }) {
  return (
    <section id="pricing" className="max-w-7xl mx-auto px-xl md:px-3xl py-3xl">
      <Heading className="font-headline text-headline-lg">How pricing works</Heading>
      <div className="grid md:grid-cols-3 gap-lg mt-xl">
        {[
          [
            "Set a budget",
            "Businesses list a campaign budget in PKR. Creators can publish individual rates for posts, stories and reels.",
          ],
          [
            "Agree on a price",
            "Creators can propose a price when applying or counter a direct offer. Acceptance sets the job amount.",
          ],
          [
            "Review and release",
            "When payments are available, the business funds the job before submission. Approval moves the held amount into the creator’s available balance.",
          ],
        ].map(([title, copy], i) => (
          <article key={title} className="mk-card">
            <strong className="text-primary">0{i + 1}</strong>
            <h3 className="font-title text-title-lg">{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
export default function Pricing() {
  return (
    <SiteLayout>
      <Plans Heading="h1" />
    </SiteLayout>
  )
}

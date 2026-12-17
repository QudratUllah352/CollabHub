import SiteLayout from "./SiteLayout.jsx"

const questions = [
  [
    "How does funding work?",
    "An accepted offer or application creates a job. When payments are enabled, the business funds it before the creator submits work.",
  ],
  [
    "What if there is a disagreement?",
    "Either party can open a dispute while payment is held. Submissions and approvals pause during review.",
  ],
  [
    "What does the verified badge mean?",
    "An administrator granted the creator badge. Social account details and follower counts are self-reported.",
  ],
  [
    "How do I set a price?",
    "Businesses set a budget in PKR. Creators can propose a rate or counter an offer.",
  ],
  [
    "Who can see my campaign?",
    "Active public campaigns appear in Explore until the deadline. Private campaigns stay out of Explore.",
  ],
  [
    "How do withdrawals work?",
    "Creators request a withdrawal from available earnings. An administrator reviews each request. Test balances cannot be withdrawn as real money.",
  ],
]

export function Questions({ Heading = "h2" }) {
  return (
    <section id="faq" className="max-w-4xl mx-auto px-xl md:px-3xl py-3xl md:py-4xl flex flex-col gap-xl">
      <Heading className="font-headline text-headline-md md:text-headline-lg text-light-on-surface text-center">
        Frequently Asked Questions
      </Heading>
      <div className="flex flex-col gap-md">
        {questions.map(([title, answer], index) => (
          <details
            key={title}
            open={index === 0}
            className="bg-light-surface rounded-lg p-lg border border-light-outline"
          >
            <summary className="font-title text-title-md text-light-on-surface cursor-pointer list-none flex items-center justify-between gap-md">
              <span>{title}</span>
              <i
                data-lucide="chevron-down"
                className="w-5 h-5 text-light-on-surface-muted shrink-0"
                aria-hidden="true"
              />
            </summary>
            <p className="font-body text-body-md text-light-on-surface-muted pt-md">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
export default function FAQ() {
  return (
    <SiteLayout>
      <Questions Heading="h1" />
      <p className="text-center pb-3xl">
        <a className="text-primary font-label" href="/pricing.html">
          Compare plans and pricing &rarr;
        </a>
      </p>
    </SiteLayout>
  )
}

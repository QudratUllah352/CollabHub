import { useState, useRef } from "react"
const slides = [
  [
    "Find creators for your brand",
    "Explore creators by niche, city and platform. Compare their work and rates before reaching out.",
  ],
  ["Collaborate on a brief", "Agree on a price, share feedback in messages and review each submission."],
  [
    "Follow each payment",
    "Check funding before starting work. Once a business approves the submission, earnings move into the creator’s wallet.",
  ],
]
export default function AuthOnboarding() {
  const [step, setStep] = useState(0)
  const tabs = useRef([])
  const last = step === slides.length - 1
  function move(event) {
    const target = {
      ArrowLeft: (step + slides.length - 1) % slides.length,
      ArrowRight: (step + 1) % slides.length,
      Home: 0,
      End: slides.length - 1,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    setStep(target)
    tabs.current[target].focus()
  }
  return (
    <main className="w-full mx-auto flex flex-col">
      <header className="flex items-center justify-between">
        <a href="/" className="flex items-center gap-sm font-headline">
          <img src="/icon-192.png" width="36" height="36" alt="" />
          CollabHub
        </a>
        <a id="skipBtn" href="role.html" hidden={last} className="text-primary py-sm">
          Skip
        </a>
      </header>
      <div aria-live="polite">
        {slides.map(([title, description], i) => (
          <section
            key={title}
            role="tabpanel"
            aria-labelledby={"slide-tab-" + i}
            id={"slide-" + i}
            hidden={i !== step}
            className="flex flex-col items-center text-center gap-xl"
          >
            <div className="w-full aspect-[4/3] rounded-lg overflow-hidden">
              <div className="slide-photo" />
            </div>
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">{title}</h1>
            <p className="font-body text-body-md text-light-on-surface-muted text-pretty">{description}</p>
          </section>
        ))}
      </div>
      <footer className="flex flex-col gap-md">
        <div role="tablist" aria-label="Onboarding slides" className="slide-tabs" onKeyDown={move}>
          {slides.map(([title], i) => (
            <button
              key={title}
              id={"slide-tab-" + i}
              role="tab"
              type="button"
              ref={(el) => {
                tabs.current[i] = el
              }}
              data-slide-dot={i}
              aria-label={title}
              aria-selected={step === i}
              aria-controls={"slide-" + i}
              tabIndex={step === i ? 0 : -1}
              onClick={() => setStep(i)}
            />
          ))}
        </div>
        <button
          id="nextBtn"
          type="button"
          className="w-full inline-flex items-center justify-center gap-sm h-12 rounded-md bg-primary text-on-primary font-label text-label-lg"
          onClick={() => (last ? location.assign("role.html") : setStep(step + 1))}
        >
          <span id="nextBtnLabel">{last ? "Get Started" : "Next"}</span>
          <i data-lucide="arrow-right" aria-hidden="true" />
        </button>
      </footer>
    </main>
  )
}

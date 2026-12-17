import { navigate } from "../shared/navigation.js"
import { useLayoutEffect } from "react"
export default function AuthRole() {
  useLayoutEffect(() => {
    const cards = document.querySelectorAll("[data-role]")
    function selectRole(selectedRole) {
      cards.forEach((card) => {
        const isSelected = card.getAttribute("data-role") === selectedRole
        card.setAttribute("aria-checked", isSelected ? "true" : "false")
        const check = card.querySelector("[data-role-check]")
        if (isSelected) {
          card.className =
            "bg-primary-container/50 rounded-lg p-xl border-2 border-primary shadow-sm flex items-center gap-lg cursor-pointer transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          check.className =
            "w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0"
        } else {
          card.className =
            "bg-light-surface rounded-lg p-xl border border-light-outline-strong shadow-sm flex items-center gap-lg cursor-pointer hover:border-primary transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          check.className =
            "w-7 h-7 rounded-full border-2 border-light-outline-strong bg-transparent text-transparent flex items-center justify-center shrink-0"
        }
      })
    }

    cards.forEach((card) => {
      card.addEventListener("click", () => selectRole(card.getAttribute("data-role")))
      card.addEventListener("keydown", (e) => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault()
          const next = cards[0] === card ? cards[1] : cards[0]
          selectRole(next.dataset.role)
          next.focus()
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          selectRole(card.getAttribute("data-role"))
        }
      })
    })
  }, [])
  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col justify-between px-2xl py-2xl">
        <header className="flex flex-col gap-md pt-md">
          <div className="flex items-center gap-sm">
            <span className="w-8 h-8 rounded-sm bg-primary text-on-primary flex items-center justify-center">
              <i data-lucide="megaphone" className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-title text-title-md text-light-on-surface">CollabHub</span>
          </div>
          <div className="flex flex-col gap-xs pt-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Who are you?</h1>
            <p className="font-body text-body-md text-light-on-surface-muted text-pretty">
              Pick how you'll use CollabHub so we can tailor your workspace.
            </p>
          </div>
        </header>

        <section
          className="flex flex-col gap-lg my-auto py-2xl"
          role="radiogroup"
          aria-label="Select your role"
        >
          <div
            id="role-business"
            role="radio"
            aria-checked="true"
            tabIndex="0"
            data-role="business"
            className="bg-primary-container/50 rounded-lg p-xl border-2 border-primary shadow-sm flex items-center gap-lg cursor-pointer transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="w-14 h-14 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
              <i data-lucide="store" className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex-1 flex flex-col gap-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">I'm a Business</h2>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Find influencers to promote my brand
              </p>
            </div>
            <div
              data-role-check=""
              className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0"
            >
              <i data-lucide="check" className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>

          <div
            id="role-influencer"
            role="radio"
            aria-checked="false"
            tabIndex="0"
            data-role="influencer"
            className="bg-light-surface rounded-lg p-xl border border-light-outline-strong shadow-sm flex items-center gap-lg cursor-pointer hover:border-primary transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="w-14 h-14 rounded-md bg-accent-container text-on-accent-container flex items-center justify-center shrink-0">
              <i data-lucide="camera" className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex-1 flex flex-col gap-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">I'm an Influencer</h2>
              <p className="font-body text-body-sm text-light-on-surface-muted">Get paid to promote brands</p>
            </div>
            <div
              data-role-check=""
              className="w-7 h-7 rounded-full border-2 border-light-outline-strong bg-transparent text-transparent flex items-center justify-center shrink-0"
            >
              <i data-lucide="check" className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
        </section>

        <footer className="flex flex-col items-center gap-lg">
          <button
            data-next="signup"
            id="continueBtn"
            type="button"
            className="w-full inline-flex items-center justify-center gap-sm h-12 px-2xl rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 active:scale-95 transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            onClick={navigate}
          >
            <span>Continue</span>
          </button>

          <p className="font-body text-body-sm text-light-on-surface-muted">
            Already have an account?
            <a href="login.html" className="font-label text-primary hover:underline ml-xs">
              Log in
            </a>
          </p>
        </footer>
      </main>
    </>
  )
}

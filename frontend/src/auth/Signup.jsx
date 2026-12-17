import { useAuthForm } from "./useAuthForm.jsx"
import { navigate } from "../shared/navigation.js"
import { useState } from "react"
export default function AuthSignup() {
  const { submit, pending, feedback } = useAuthForm("register")
  const [checks, setChecks] = useState([])
  const [visible, setVisible] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [isBusiness, setBusiness] = useState(
    () => new URLSearchParams(location.search).get("role") !== "influencer",
  )
  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col gap-xl px-2xl py-2xl">
        <header className="flex items-center justify-between gap-md">
          <button
            data-go="role.html"
            type="button"
            aria-label="Go back"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong hover:bg-light-surface-low transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={navigate}
          >
            <i data-lucide="arrow-left" className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            id="roleChip"
            aria-label={
              isBusiness ? "Business account. Switch to influencer" : "Influencer account. Switch to business"
            }
            disabled={pending}
            type="button"
            onClick={() => setBusiness(!isBusiness)}
            className={
              isBusiness
                ? "inline-flex items-center gap-sm h-11 px-lg rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90 transition duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                : "inline-flex items-center gap-sm h-11 px-lg rounded-full bg-accent-container text-on-accent-container font-label text-label-sm hover:opacity-90 transition duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            }
          >
            <i id="roleChipIcon" data-lucide="store" className="w-4 h-4" aria-hidden="true" />
            <span id="roleChipText">{isBusiness ? "Business" : "Influencer"} · Change</span>
          </button>
        </header>

        <section className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">Create your account</h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            {isBusiness
              ? "Post campaigns and find creators for your brand."
              : "Build your portfolio and apply to campaigns."}
          </p>
        </section>

        <form
          data-account={isBusiness ? "business" : "influencer"}
          className="flex flex-col gap-lg"
          onSubmit={submit}
        >
          <label className="flex flex-col gap-sm">
            <span className="font-label text-label-lg text-light-on-surface">Full name</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-lg text-light-on-surface-muted pointer-events-none"
              >
                <i data-lucide="user" className="w-5 h-5" />
              </span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="Ayesha Khan"
                className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
              />
            </div>
          </label>

          <label className="flex flex-col gap-sm">
            <span className="font-label text-label-lg text-light-on-surface">Email</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-lg text-light-on-surface-muted pointer-events-none"
              >
                <i data-lucide="mail" className="w-5 h-5" />
              </span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="ayesha@studiobloom.pk"
                inputMode="email"
                className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
              />
            </div>
          </label>

          <div className="flex flex-col gap-sm">
            <label htmlFor="signup-password" className="font-label text-label-lg text-light-on-surface">
              Password
            </label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-lg text-light-on-surface-muted pointer-events-none"
              >
                <i data-lucide="lock" className="w-5 h-5" />
              </span>
              <input
                id="signup-password"
                aria-describedby="password-help"
                onChange={(e) => {
                  const value = e.target.value
                  setChecks([value.length >= 8, /[a-zA-Z]/.test(value), /[0-9]/.test(value)])
                }}
                name="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                type={visible ? "text" : "password"}
                placeholder="Create a password"
                className="w-full h-12 pl-4xl pr-4xl rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
              />
              <button
                type="button"
                data-toggle-pw="signup-password"
                onClick={() => setVisible(!visible)}
                aria-label={(visible ? "Hide" : "Show") + " password"}
                className="absolute right-xs w-11 h-11 flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface rounded-md"
              >
                <i data-lucide="eye" className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="password-help" id="password-help" aria-live="polite">
              {["8+ characters", "Letter", "Number"].map((rule, i) => (
                <span key={rule} data-met={!!checks[i]}>
                  {checks[i] ? "✓ " : "○ "}
                  {rule}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-sm">
            <label
              htmlFor="signup-confirm-password"
              className="font-label text-label-lg text-light-on-surface"
            >
              Confirm password
            </label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-lg text-light-on-surface-muted pointer-events-none"
              >
                <i data-lucide="shield-check" className="w-5 h-5" />
              </span>
              <input
                id="signup-confirm-password"
                name="confirm"
                required
                autoComplete="new-password"
                type={confirmVisible ? "text" : "password"}
                placeholder="Re-enter your password"
                className="w-full h-12 pl-4xl pr-4xl rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
              />
              <button
                type="button"
                data-toggle-pw="signup-confirm-password"
                onClick={() => setConfirmVisible(!confirmVisible)}
                aria-label={(confirmVisible ? "Hide" : "Show") + " confirm password"}
                className="absolute right-xs w-11 h-11 flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface rounded-md"
              >
                <i data-lucide="eye" className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <label className="flex items-center gap-md min-h-11 cursor-pointer">
            <input
              type="checkbox"
              required
              className="w-5 h-5 rounded-sm border-light-outline-strong text-primary focus:ring-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface-muted">
              I agree to{" "}
              <a href="/terms.html" target="_blank" rel="noopener" className="text-primary">
                Terms of use
              </a>{" "}
              and{" "}
              <a href="/privacy.html" target="_blank" rel="noopener" className="text-primary">
                Privacy policy
              </a>
            </span>
          </label>

          {feedback}
          <button
            disabled={pending}
            type="submit"
            className="w-full inline-flex items-center justify-center gap-sm h-12 px-2xl rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 active:scale-95 transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span>Sign Up</span>
          </button>
        </form>
        <footer className="text-center pt-sm">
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

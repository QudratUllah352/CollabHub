import { useAuthForm } from "./useAuthForm.jsx"
import { navigate } from "../shared/navigation.js"
import { useState } from "react"
export default function AuthPassword() {
  const { submit, pending, feedback } = useAuthForm("reset-password")
  const [visible, setVisible] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)

  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col justify-between px-2xl py-2xl">
        <header className="flex items-center justify-between">
          <button
            data-go="reset.html"
            type="button"
            aria-label="Go back"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong hover:bg-light-surface-low transition duration-state-change"
            onClick={navigate}
          >
            <i data-lucide="arrow-left" className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
            Step 3 of 3
          </span>
        </header>

        <section className="flex flex-col gap-2xl my-auto py-xl">
          <div className="w-16 h-16 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
            <i data-lucide="shield-check" className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Set new password</h1>
            <p className="font-body text-body-md text-light-on-surface-muted text-pretty">
              Choose a strong password you haven't used before on CollabHub.
            </p>
          </div>

          <form className="flex flex-col gap-lg" onSubmit={submit}>
            <div className="flex flex-col gap-sm">
              <label htmlFor="reset-pw" className="font-label text-label-lg text-light-on-surface">
                New password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-lg text-light-on-surface-muted pointer-events-none"
                >
                  <i data-lucide="lock" className="w-5 h-5" />
                </span>
                <input
                  id="reset-pw"
                  name="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  type={visible ? "text" : "password"}
                  placeholder="At least 8 characters"
                  className="w-full h-12 pl-4xl pr-4xl rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
                />
                <button
                  type="button"
                  data-toggle-pw="reset-pw"
                  onClick={() => setVisible(!visible)}
                  aria-label={(visible ? "Hide" : "Show") + " password"}
                  className="absolute right-xs w-11 h-11 flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface rounded-md"
                >
                  <i data-lucide="eye" className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-sm">
              <label htmlFor="reset-confirm-pw" className="font-label text-label-lg text-light-on-surface">
                Confirm new password
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-lg text-light-on-surface-muted pointer-events-none"
                >
                  <i data-lucide="lock" className="w-5 h-5" />
                </span>
                <input
                  id="reset-confirm-pw"
                  name="confirm"
                  required
                  autoComplete="new-password"
                  type={confirmVisible ? "text" : "password"}
                  placeholder="Re-enter new password"
                  className="w-full h-12 pl-4xl pr-4xl rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
                />
                <button
                  type="button"
                  data-toggle-pw="reset-confirm-pw"
                  onClick={() => setConfirmVisible(!confirmVisible)}
                  aria-label={(confirmVisible ? "Hide" : "Show") + " confirm password"}
                  className="absolute right-xs w-11 h-11 flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface rounded-md"
                >
                  <i data-lucide="eye" className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="bg-light-surface rounded-lg p-lg border border-light-outline flex flex-col gap-sm">
              <div className="flex items-center gap-sm text-secondary-text">
                <i data-lucide="check-circle-2" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-body text-body-sm">Minimum 8 characters</span>
              </div>
              <div className="flex items-center gap-sm text-light-on-surface-muted">
                <i data-lucide="circle" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-body text-body-sm">Include a letter and a number</span>
              </div>
            </div>

            {feedback}
            <button
              disabled={pending}
              type="submit"
              className="w-full inline-flex items-center justify-center gap-sm h-12 px-2xl rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 active:scale-95 transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span>Update Password</span>
            </button>
          </form>
          <a className="text-primary" href="/auth/reset.html">
            Request a new reset link
          </a>
        </section>

        <div className="h-6" aria-hidden="true" />
      </main>
    </>
  )
}

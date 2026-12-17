import { useAuthForm } from "./useAuthForm.jsx"
import { navigate } from "../shared/navigation.js"
export default function AuthReset() {
  const { submit, pending, feedback } = useAuthForm("forgot-password")
  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col justify-between px-2xl py-2xl">
        <header className="flex items-center justify-between">
          <button
            data-go="login.html"
            type="button"
            aria-label="Back to login"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong hover:bg-light-surface-low transition duration-state-change"
            onClick={navigate}
          >
            <i data-lucide="arrow-left" className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
            Step 1 of 3
          </span>
        </header>

        <section className="flex flex-col gap-2xl my-auto py-xl">
          <div className="w-16 h-16 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
            <i data-lucide="key-round" className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Forgot password?</h1>
            <p className="font-body text-body-md text-light-on-surface-muted text-pretty">
              Enter the email linked to your CollabHub account and we'll send a reset link.
            </p>
          </div>

          <form className="flex flex-col gap-lg" onSubmit={submit}>
            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-lg text-light-on-surface">Email address</span>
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

            {feedback}
            <button
              disabled={pending}
              type="submit"
              className="w-full inline-flex items-center justify-center gap-sm h-12 px-2xl rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 active:scale-95 transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span>Send Reset Link</span>
            </button>
          </form>
        </section>

        <footer className="text-center">
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Remembered your password?
            <a href="login.html" className="font-label text-primary hover:underline ml-xs">
              Back to Log in
            </a>
          </p>
        </footer>
      </main>
    </>
  )
}

import { useAuthForm } from "./useAuthForm.jsx"
import { useState } from "react"
export default function AuthLogin() {
  const { submit, pending, feedback } = useAuthForm("login")
  const [visible, setVisible] = useState(false)

  return (
    <>
      <main className="min-h-[884px] w-full max-w-md mx-auto flex flex-col justify-between px-2xl py-3xl">
        <header className="flex flex-col items-start gap-xl pt-md">
          <div className="flex items-center gap-sm">
            <div className="w-11 h-11 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <svg
                className="w-6 h-6"
                viewBox="0 0 56 56"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M16 24.5L38 14V38L16 27.5V24.5Z"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M19 20.5H14.5C11.4624 20.5 9 22.9624 9 26C9 29.0376 11.4624 31.5 14.5 31.5H19"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">CollabHub</span>
          </div>

          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">Welcome back</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Log in to manage your campaigns and creator messages.
            </p>
          </div>
        </header>

        <section className="flex flex-col gap-xl my-auto py-xl">
          <form className="flex flex-col gap-lg" onSubmit={submit}>
            {new URLSearchParams(location.search).get("reset") === "success" && (
              <p role="status">Password updated. Sign in with your new password.</p>
            )}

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
                  className="w-full h-12 pl-4xl pr-lg rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
                />
              </div>
            </label>

            <div className="flex flex-col gap-sm">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="font-label text-label-lg text-light-on-surface">
                  Password
                </label>
                <a href="reset.html" className="font-label text-label-sm text-primary hover:underline py-xs">
                  Forgot password?
                </a>
              </div>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-lg text-light-on-surface-muted pointer-events-none"
                >
                  <i data-lucide="lock" className="w-5 h-5" />
                </span>
                <input
                  id="login-password"
                  name="password"
                  required
                  autoComplete="current-password"
                  type={visible ? "text" : "password"}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-4xl pr-4xl rounded-md bg-light-surface text-light-on-surface border border-light-outline-strong font-body text-body-md placeholder:text-light-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition duration-state-change"
                />
                <button
                  id="toggleLoginPw"
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={(visible ? "Hide" : "Show") + " password"}
                  className="absolute right-xs w-11 h-11 flex items-center justify-center text-light-on-surface-muted hover:text-light-on-surface rounded-md"
                >
                  <i data-lucide="eye" className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {feedback}
            <button
              disabled={pending}
              type="submit"
              className="w-full inline-flex items-center justify-center gap-sm h-12 px-2xl rounded-md bg-primary text-on-primary font-label text-label-lg shadow-sm hover:opacity-95 active:scale-95 transition duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span>Log In</span>
            </button>
          </form>
        </section>

        <footer className="text-center">
          <p className="font-body text-body-sm text-light-on-surface-muted">
            Don't have an account?
            <a href="role.html" className="font-label text-primary hover:underline ml-xs">
              Sign up
            </a>
          </p>
        </footer>
      </main>
    </>
  )
}

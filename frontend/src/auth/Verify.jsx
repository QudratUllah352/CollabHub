import { useAuthForm } from "./useAuthForm.jsx"

export default function EmailLink({ reset = false }) {
  const verify = !reset && !!new URLSearchParams(location.search).get("token")
  const action = verify ? "verify-email" : reset ? "resend-reset" : "resend-verification"
  const { submit, pending, feedback } = useAuthForm(action)
  const email = window.sessionStorage.getItem(reset ? "resetEmail" : "verifyEmail") || ""
  const consoleMode = !verify && window.sessionStorage.getItem("emailDelivery") === "console"
  return (
    <main className="min-h-screen max-w-md mx-auto flex flex-col justify-center gap-xl px-2xl py-3xl text-center">
      <div className="mx-auto rounded-full p-xl bg-primary-container text-primary">
        <i data-lucide="mail-check" className="w-8 h-8" aria-hidden="true" />
      </div>
      <h1 className="font-headline text-headline-lg">
        {verify ? "Verify your email" : consoleMode ? "Check the backend terminal" : "Check your inbox"}
      </h1>
      <p className="text-light-on-surface-muted">
        {verify
          ? "Confirm your email address to sign in and finish setting up your profile."
          : consoleMode
            ? "Email delivery is off in development. Open the latest link printed by the backend for this address."
            : reset
              ? "If an account exists, the password reset link will arrive by email. It expires in one hour."
              : "Open the verification link in your email to activate your account. The link expires in 24 hours."}
      </p>
      <form className="flex flex-col gap-lg" onSubmit={submit}>
        {!verify && (
          <label className="flex flex-col gap-sm text-left">
            Email address
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={email}
              className="rounded-md border-light-outline-strong h-12 px-lg"
            />
          </label>
        )}
        {feedback}
        <button disabled={pending} className="h-12 rounded-md bg-primary text-on-primary font-label">
          {verify ? "Verify email" : reset ? "Resend reset link" : "Resend verification link"}
        </button>
      </form>
      {verify && (
        <a href="/auth/verify.html" className="text-primary">
          Request a new verification link
        </a>
      )}
      <a href="/auth/login.html" className="text-primary">
        Back to login
      </a>
    </main>
  )
}

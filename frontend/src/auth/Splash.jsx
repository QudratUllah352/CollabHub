export default function AuthSplash() {
  return (
    <>
      <main
        className="min-h-[884px] w-full bg-gradient-to-b from-primary via-primary to-primary-soft flex flex-col items-center justify-between px-2xl py-4xl"
      >
        <div className="w-full h-8" aria-hidden="true" />

        <section className="flex flex-col items-center text-center gap-lg">
          <div className="w-24 h-24 rounded-xl bg-light-surface/20 border border-on-primary/30 flex items-center justify-center shadow-lg">
            <svg
              className="w-14 h-14 text-on-primary"
              viewBox="0 0 56 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="CollabHub logo"
            >
              <path
                d="M16 24.5L38 14V38L16 27.5V24.5Z"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M20 29.5L22.5 39.5C22.8 40.7 23.9 41.5 25.1 41.5H26.5C27.9 41.5 29 40.2 28.7 38.8L27 32"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M19 20.5H14.5C11.4624 20.5 9 22.9624 9 26C9 29.0376 11.4624 31.5 14.5 31.5H19"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <path
                d="M43 21C44.8 22.5 45.8 24.2 45.8 26C45.8 27.8 44.8 29.5 43 31"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="43.5" cy="15.5" r="2.5" fill="currentColor" />
            </svg>
          </div>

          <div className="flex flex-col items-center gap-xs">
            <h1 className="font-display text-display-lg-mobile text-on-primary tracking-tight">CollabHub</h1>
            <p className="font-body text-body-md text-on-primary bg-primary px-lg py-xs rounded-full">
              Connect. Collaborate. Grow.
            </p>
          </div>
        </section>

        <footer className="flex flex-col items-center gap-md w-full max-w-xs">
          <div
            className="inline-flex items-center gap-md bg-light-surface text-primary px-lg py-sm rounded-full shadow-sm"
            role="status"
            aria-label="Loading CollabHub"
          >
            <span className="flex items-center gap-xs" aria-hidden="true">
              <span
                className="w-2 h-2 rounded-full bg-primary animate-bounce"
                style={{ animationDelay: "0ms" }}
              />
              <span
                className="w-2 h-2 rounded-full bg-primary/75 animate-bounce"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="w-2 h-2 rounded-full bg-primary/50 animate-bounce"
                style={{ animationDelay: "300ms" }}
              />
            </span>
            <span className="font-label text-label-sm text-primary">
              <a href="onboarding.html">Preparing your marketplace</a>
            </span>
          </div>
        </footer>
      </main>
    </>
  )
}

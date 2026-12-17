import { Theme } from "../shared/Theme.jsx"
import { useState } from "react"

const links = [
  ["/how-it-works.html", "How it Works"],
  ["/for-businesses.html", "For Businesses"],
  ["/for-influencers.html", "For Influencers"],
  ["/pricing.html", "Pricing"],
  ["/faq.html", "FAQ"],
]

function MenuLinks({ compact = false }) {
  return links.map(([href, nav]) => {
    const active = location.pathname === href
    const size = compact ? "mobile-nav-link h-11 flex items-center" : "transition duration-state-change"
    const color = active ? "text-primary" : compact ? "text-light-on-surface" : "text-light-on-surface-muted"
    return (
      <a
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={size + " font-label text-label-lg hover:text-primary " + color}
      >
        {nav}
      </a>
    )
  })
}

export default function SiteLayout({ children, role, mobile = true }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline">
        <div className="max-w-7xl mx-auto px-xl md:px-3xl h-20 flex items-center justify-between gap-lg">
          <a href="/" className="flex items-center gap-sm shrink-0">
            <span className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface">CollabHub</span>
          </a>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-2xl">
            <MenuLinks />
          </nav>

          <div className="hidden lg:flex items-center gap-md">
            <a
              href="auth/login.html"
              className="h-11 px-lg rounded-md text-light-on-surface font-label text-label-lg inline-flex items-center justify-center hover:bg-light-surface-low transition duration-state-change"
            >
              Log in
            </a>
            <a
              href="auth/splash.html"
              className="h-11 px-xl rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center shadow-sm hover:opacity-95 transition duration-state-change"
            >
              Get Started
            </a>
          </div>

          <button
            id="mobileMenuBtn"
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-controls="mobileMenu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="lg:hidden w-11 h-11 rounded-md bg-light-surface-low text-light-on-surface flex items-center justify-center"
          >
            <i data-lucide="menu" className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div
          id="mobileMenu"
          hidden={!open}
          className="lg:hidden bg-light-surface border-t border-light-outline px-xl py-lg flex flex-col gap-md"
        >
          <MenuLinks compact />
          <div className="grid grid-cols-2 gap-md pt-sm border-t border-light-outline">
            <a
              href="auth/login.html"
              className="h-11 rounded-md bg-light-surface-low text-light-on-surface font-label text-label-lg flex items-center justify-center"
            >
              Log in
            </a>
            <a
              href="auth/splash.html"
              className="h-11 rounded-md bg-primary text-on-primary font-label text-label-lg flex items-center justify-center"
            >
              Get Started
            </a>
          </div>
        </div>
      </header>
      <main id="top" className="flex-1">
        {children}
        <section className="max-w-7xl mx-auto px-xl md:px-3xl pb-3xl">
          <div className="rounded-xl bg-gradient-to-br from-on-primary-container to-primary text-on-primary p-2xl md:p-4xl text-center flex flex-col items-center gap-lg shadow-sm">
            <h2
              className={
                mobile
                  ? "font-headline text-headline-md md:text-headline-lg text-on-primary text-balance"
                  : "font-headline text-headline-lg text-on-primary text-balance"
              }
            >
              {role === "influencer" ? "Ready to work with brands?" : "Ready to start your first campaign?"}
            </h2>
            <p className="font-body text-body-md text-on-primary max-w-xl">
              Create a business or creator account to start collaborating.
            </p>
            <a
              href={role ? "/auth/signup.html?role=" + role : "/auth/splash.html"}
              className="h-12 px-2xl rounded-md bg-light-surface text-primary font-label text-label-lg inline-flex items-center justify-center shadow-sm hover:opacity-95 transition duration-state-change"
            >
              {role === "influencer"
                ? "Join as Creator"
                : role === "business"
                  ? "Create a Business Account"
                  : "Get Started Free"}
            </a>
          </div>
        </section>
      </main>
      <footer className="bg-light-surface border-t border-light-outline">
        <div className="max-w-7xl mx-auto px-xl md:px-3xl py-2xl flex flex-col gap-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-lg">
            <div className="flex flex-col gap-xs max-w-sm">
              <span className="font-headline text-headline-sm text-light-on-surface">CollabHub</span>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Connecting local businesses with verified social media influencers across Pakistan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-lg">
              <a
                href="/how-it-works.html"
                className="font-body text-body-sm text-light-on-surface-muted hover:text-primary"
              >
                About
              </a>
              <a href="/pricing.html">Pricing</a>
              <a
                href="/faq.html"
                className="font-body text-body-sm text-light-on-surface-muted hover:text-primary"
              >
                Help
              </a>
            </div>
          </div>

          <div className="pt-lg border-t border-light-outline flex flex-wrap flex-col sm:flex-row items-center justify-between gap-md">
            <a href="/terms.html">Terms</a>
            <a href="/privacy.html">Privacy</a>
            <Theme />
            <span className="font-body text-body-sm text-light-on-surface-muted">
              © 2026 CollabHub. All rights reserved.
            </span>

            <a href="/auth/login.html" className="text-primary">
              Sign in
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

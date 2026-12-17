import { setupTheme, Access } from "./shared/Theme.jsx"
import "@fontsource/inter/latin-400.css"
import "@fontsource/inter/latin-500.css"
import "@fontsource/inter/latin-600.css"
import "@fontsource/inter/latin-700.css"
import "@fontsource/poppins/latin-600.css"
import "@fontsource/poppins/latin-700.css"
import "./base.css"
import "./icons.js"
import "./pwa.js"
import "./auth/admin.css"
import { createRoot } from "react-dom/client"
import { useLayoutEffect } from "react"
import { routes } from "./routes.js"
import { auth, dashboard } from "./auth/api.js"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import "./shared/market.css"
import "./messages/messages.css"
import "./shared/polish.css"
import "./shared/studio.css"
import "./shared/redesign.css"
import "./shared/insights.css"
import "./shared/navigation.css"
import "./shared/campaigns.css"
import "./shared/experience.css"
import "./shared/theme.css"

const aliases = {
  "/": "/index.html",
  "/verify-email": "/auth/verify.html",
  "/reset-password": "/auth/password.html",
}
const path = aliases[location.pathname] || location.pathname
const route = routes[path]

function App({ Page, user }) {
  useLayoutEffect(() => {
    window.lucide?.createIcons()

    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView?.()
    if (path === "/auth/splash.html") {
      const timer = window.setTimeout(() => location.replace("onboarding.html"), 1500)
      return () => window.clearTimeout(timer)
    }
  }, [])
  if (path.startsWith("/auth/") && path !== "/auth/splash.html")
    return (
      <Access>
        <Page user={user} />
      </Access>
    )
  if (path.endsWith("/profile.html"))
    return (
      <div className="profile-setup">
        <Page user={user} />
      </div>
    )
  return <Page user={user} mobile={path === "/mobile.html"} />
}

async function start() {
  setupTheme()
  if (path === "/index.html" && window.matchMedia?.("(max-width: 640px)").matches) {
    location.replace("mobile.html" + location.search + location.hash)
    return
  }
  const root = createRoot(document.getElementById("root"))
  if (!route) {
    root.render(
      <main>
        Page not found. <a href="/">Return home</a>
      </main>,
    )
    return
  }
  document.title = route.title
  document.documentElement.classList.toggle(
    "scroll-smooth",
    path === "/index.html" || path === "/mobile.html",
  )
  if (path === "/auth/splash.html")
    document.body.className = "bg-primary text-on-primary font-body antialiased"
  const requiredRole = path.match(/^\/(business|influencer)\//)?.[1]
  let user
  if (requiredRole || path === "/messages.html" || path === "/account.html") {
    try {
      user = (await auth("me")).user
      if (requiredRole && user.role !== requiredRole) return location.replace(dashboard(user))
    } catch (error) {
      if (error.status === 401 || error.status === 403) return location.replace("/auth/login.html")
      root.render(
        <main className="p-xl">
          <p role="alert">{error.message}</p>
          <button className="text-primary" onClick={() => location.reload()}>
            Try again
          </button>
        </main>,
      )
      return
    }
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) location.reload()
    })
  }
  const { default: Page } = await route.load()
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: false } } })
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) {
      root.unmount()
      client.clear()
    }
  })
  root.render(
    <QueryClientProvider client={client}>
      <App Page={Page} user={user} />
    </QueryClientProvider>,
  )
}

start()

import { Theme } from "./Theme.jsx"
import { toast } from "./feedback.js"
import { useState, useLayoutEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { base } from "../auth/api.js"
import { SignOut } from "../auth/useAuthForm.jsx"

export const money = (n) =>
  n == null ? "Rate on request" : "PKR " + (n / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })
export const date = (s) =>
  s
    ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "No deadline"
export const param = (name) => new URLSearchParams(location.search).get(name)
export const recordId = () => {
  const id = param("id")
  return /^[a-f0-9]{24}$/i.test(id) ? id : null
}
export const fields = (e) => {
  e.preventDefault()
  return Object.fromEntries(new window.FormData(e.currentTarget))
}
export const paisa = (v) => Math.round(Number(v) * 100)
export const go = (href) => location.assign(href)
export async function request(path, method = "GET", body, signal) {
  const response = await window.fetch(base + "/" + path, {
    method,
    credentials: "include",
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
    ...(body instanceof window.FormData
      ? { body }
      : body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  })
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (response.status === 401) location.replace("/auth/login.html")
  if (!response.ok || !data)
    throw new Error(
      Object.values(data?.fieldErrors || {}).join(". ") ||
        data?.message ||
        "Unable to reach CollabHub. Please try again.",
    )
  return data
}
export function useData(path, options = {}) {
  return useQuery({
    queryKey: ["market", path],
    queryFn: ({ signal }) => request(path, "GET", undefined, signal),
    enabled: !!path,
    ...options,
  })
}
export function useAction() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ path, method = "POST", body }) => request(path, method, body),
    onSuccess: (_, { path, method }) => {
      toast(
        method === "DELETE"
          ? "Deleted successfully"
          : path.endsWith("/messages")
            ? "Message sent"
            : path.endsWith("/reviews")
              ? "Review submitted"
              : "Changes saved",
      )
      return client.invalidateQueries({ queryKey: ["market"] })
    },
  })
}
export function Feedback({ action, success }) {
  return action.isError ? (
    <p role="alert">{action.error.message}</p>
  ) : action.isPending ? (
    <p role="status">Saving…</p>
  ) : action.isSuccess && success ? (
    <p role="status">{success}</p>
  ) : null
}
export function Result({ query, children, empty }) {
  if (query.isPending)
    return (
      <div className="mk-loading" role="status" aria-label="Loading">
        <i />
        <i />
        <i />
      </div>
    )
  if (query.isError)
    return (
      <div className="mk-card" role="alert">
        {query.error.message}
        <button onClick={() => query.refetch()}>Try again</button>
      </div>
    )
  if (empty && (!query.data || query.data.length === 0 || query.data.items?.length === 0))
    return <p className="mk-empty">{empty}</p>
  return children(query.data)
}
export function List({ path, empty, children, size = 10, select = (data) => data }) {
  const [page, setPage] = useState(1)
  const q = useData(path + (path.includes("?") ? "&" : "?") + "limit=" + size + "&page=" + page, {
    select,
    refetchInterval: (query) =>
      path.startsWith("jobs") &&
      query.state.data?.some((job) => job.funding === "unfunded" && job.checkoutMode !== "disabled")
        ? 10000
        : false,
  })
  return (
    <>
      <Result query={q} empty={empty}>
        {(rows) => rows.map((row) => <div key={row._id}>{children(row)}</div>)}
      </Result>
      <Pager page={page} setPage={setPage} more={q.data?.length === size} />
    </>
  )
}
export function Pager({ page, setPage, more }) {
  return page > 1 || more ? (
    <div className="mk-row">
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      Page {page}
      <button disabled={!more} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  ) : null
}
export function Badge({ value }) {
  return <span className={"mk-badge " + value}>{value?.replaceAll("_", " ")}</span>
}
export function Missing({ href, label }) {
  return (
    <div className="mk-empty">
      <a href={href}>{label}</a>
    </div>
  )
}
export function MessageButton({ participantId, campaignId }) {
  const action = useAction()
  return (
    <>
      <button
        disabled={action.isPending}
        onClick={() =>
          action.mutate(
            { path: "conversations", body: { participantId, campaignId } },
            { onSuccess: (c) => go("/messages.html?id=" + c._id) },
          )
        }
      >
        Message
      </button>
      <Feedback action={action} />
    </>
  )
}
const nav = {
  business: [
    ["dashboard", "Home", "home"],
    ["discover", "Discover", "compass"],
    ["campaigns", "Campaigns", "megaphone"],
  ],
  influencer: [
    ["dashboard", "Home", "home"],
    ["explore", "Explore", "compass"],
    ["jobs", "Jobs", "briefcase"],
  ],
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const [page, setPage] = useState(1)
  const unread = useData("notifications?unread=true", { refetchInterval: 60000 })
  const history = useData(open && all ? "notifications?limit=10&page=" + page : null)
  const action = useAction()
  const count = unread.data?.length || 0
  const query = all ? history : unread
  return (
    <>
      <button className="bell-trigger" popoverTarget="alerts-panel" aria-label="Notifications">
        <i data-lucide="bell" />
        {count > 0 && <span>{count === 20 ? "20+" : count}</span>}
      </button>
      <section
        popover="auto"
        id="alerts-panel"
        className="workspace-panel"
        aria-label="Notifications"
        onToggle={(e) => setOpen(e.newState === "open")}
      >
        <div className="panel-title">
          <h2>Notifications</h2>
          <button aria-label="Close notifications" popoverTarget="alerts-panel" popoverTargetAction="hide">
            <i data-lucide="x" />
          </button>
        </div>
        <div className="alert-options">
          {["Unread", "All"].map((name, index) => (
            <button
              key={name}
              aria-pressed={all === !!index}
              onClick={() => {
                setPage(1)
                setAll(!!index)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {open && (
          <Result query={query} empty={all ? "No notifications on this page." : "You’re all caught up."}>
            {(rows) => (
              <ul>
                {rows.map((row) => (
                  <li key={row._id} className={row.read ? "" : "new-alert"}>
                    <div>
                      <strong>{row.title}</strong>
                      <small>{date(row.createdAt)}</small>
                    </div>
                    {!row.read && (
                      <button
                        disabled={action.isPending}
                        onClick={() =>
                          action.mutate({ path: "notifications/" + row._id + "/read", method: "PATCH" })
                        }
                      >
                        Mark read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Result>
        )}
        {all && <Pager page={page} setPage={setPage} more={history.data?.length === 10} />}
        <Feedback action={action} />
      </section>
    </>
  )
}
function AccountMenu({ user, root }) {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  return (
    <>
      <button popoverTarget="account-panel" aria-label="Account menu" className="account-trigger">
        <span>{initials}</span>
        <i data-lucide="chevron-down" />
      </button>
      <section popover="auto" id="account-panel" className="workspace-panel" aria-label="Account options">
        <div className="panel-title">
          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button aria-label="Close account menu" popoverTarget="account-panel" popoverTargetAction="hide">
            <i data-lucide="x" />
          </button>
        </div>
        {user.role === "influencer" && (
          <>
            <a href={root + "offers.html"}>
              <i data-lucide="mail" />
              Offers & applications
            </a>
            <a href={root + "wallet.html"}>
              <i data-lucide="wallet" />
              Wallet
            </a>
          </>
        )}
        <a href={root + "profile.html"}>
          <i data-lucide="user" />
          Edit profile
        </a>
        <a href="/account.html">
          <i data-lucide="settings" />
          Account settings
        </a>
        <a href="/faq.html">
          <i data-lucide="circle-help" />
          Help & FAQ
        </a>
        <Theme />
        <SignOut />
      </section>
    </>
  )
}
export function Page({ user, title, children, back }) {
  const root = "/" + user.role + "/"
  const current = location.pathname
  useLayoutEffect(() => {
    window.lucide?.createIcons()
  }, [])
  return (
    <div className="mk workspace">
      <header>
        {back && (
          <a href={back} aria-label="Back">
            ←
          </a>
        )}
        <div className="mk-grow">
          <a href="/account.html">{user.role === "business" ? "Business" : "Creator"} account</a>
          <h1>{title}</h1>
        </div>
        <Notifications />
        <AccountMenu user={user} root={root} />
      </header>
      <main>{children}</main>
      <nav aria-label="Primary navigation">
        <a className="rail-logo" href={root + "dashboard.html"}>
          <img src="/icon-192.png" alt="" />
          CollabHub
        </a>
        {[
          ...nav[user.role],
          ...(user.role === "influencer"
            ? [
                ["offers", "Offers", "mail"],
                ["wallet", "Wallet", "wallet"],
              ]
            : []),
          ["messages", "Inbox", "message-circle"],
          ["profile", "Profile", "user"],
        ].map(([path, label, icon]) => {
          const href = path === "messages" ? "/messages.html" : root + path + ".html"
          return (
            <a
              className={
                user.role === "influencer" && ["offers", "wallet", "profile"].includes(path)
                  ? "rail-extra"
                  : ""
              }
              key={path}
              href={href}
              aria-current={
                current === href ||
                (path === "campaigns" && /\/(create|campaign)\.html/.test(current)) ||
                (path === "discover" && /\/(creator|offer)\.html/.test(current)) ||
                (path === "explore" && current.endsWith("/campaign.html"))
                  ? "page"
                  : undefined
              }
            >
              <i data-lucide={icon} />
              {label}
            </a>
          )
        })}
        {user.role === "influencer" && (
          <button
            className="mobile-more"
            popoverTarget="account-panel"
            aria-label="More options"
            data-active={/\/(offers|wallet|profile)\.html/.test(current)}
          >
            <i data-lucide="ellipsis" />
            More
          </button>
        )}
        <a className="rail-settings" href="/account.html">
          <i data-lucide="settings" />
          Settings
        </a>
        <a className="rail-help" href="/faq.html">
          <i data-lucide="circle-help" />
          Help
        </a>
      </nav>
    </div>
  )
}

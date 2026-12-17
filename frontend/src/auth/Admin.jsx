import { Theme } from "../shared/Theme.jsx"
import { confirmAction } from "../shared/feedback.js"
import { useState, useEffect } from "react"
import { List, Result, Feedback, useAction, useData, fields, money, date, Badge } from "../shared/market.jsx"
import { SignOut } from "./useAuthForm.jsx"

const sections = {
  overview: "Overview",
  users: "Users",
  campaigns: "Campaigns",
  transactions: "Transactions",
  withdrawals: "Withdrawals",
  disputes: "Disputes",
}
function current() {
  const hash = location.hash.slice(1)
  return Object.hasOwn(sections, hash) ? hash : "overview"
}
function Overview({ stats }) {
  const metrics = [
    ["Marketplace users", stats.businesses + stats.influencers, "users"],
    ["Verified creators", stats.verified, "users"],
    ["Active campaigns", stats.active, "campaigns"],
    ["Blocked campaigns", stats.blocked, "campaigns"],
    ["Payments held", money(stats.held), "transactions"],
    ["Released earnings", money(stats.released), "transactions"],
  ]
  return (
    <>
      <section className="mk-card mk-hero">
        <h2>Needs review</h2>
        <div className="mk-row">
          <a href="#withdrawals">{stats.withdrawals} pending withdrawals →</a>
          <a href="#disputes">{stats.disputes} open disputes →</a>
        </div>
      </section>
      <div className="admin-metrics">
        {metrics.map(([label, value, tab]) => (
          <a className="mk-card" href={"#" + tab} key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </a>
        ))}
      </div>
      <section className="mk-card">
        <h2>Accounts</h2>
        <div className="role-bar" aria-hidden="true">
          {stats.businesses + stats.influencers > 0 && (
            <>
              <span style={{ flex: stats.businesses }} />
              <span style={{ flex: stats.influencers }} />
            </>
          )}
        </div>
        <div className="mk-row">
          <span>{stats.businesses} businesses</span>
          <span>{stats.influencers} influencers</span>
          <span>{stats.suspended} suspended</span>
        </div>
      </section>
    </>
  )
}
function Member({ item: u }) {
  const action = useAction()
  async function change(choice) {
    if (await confirmAction(choice.charAt(0).toUpperCase() + choice.slice(1) + " · " + u.email + "?"))
      action.mutate({ method: "PATCH", path: "admin/users/" + u._id, body: { action: choice } })
  }
  const p = u.profile
  return (
    <article className="mk-card">
      <div className="mk-row">
        <h3>{u.name}</h3>
        <Badge value={u.isSuspended ? "suspended" : u.role} />
      </div>
      <p>{u.email}</p>
      <small>
        {u.isEmailVerified ? "Email verified" : "Email pending"} · Joined {date(u.createdAt)} · {u._id}
      </small>
      {u.verificationRequestedAt && (
        <strong>Verification requested · {date(u.verificationRequestedAt)}</strong>
      )}
      {u.isInfluencerVerified && <strong>Verified creator</strong>}
      <details>
        <summary>View profile</summary>
        {!p ? (
          <p>No profile yet.</p>
        ) : (
          <div className="mk-stack">
            <strong>
              {p.businessName || p.displayName} · {p.city}
            </strong>
            <p>{p.description || p.bio}</p>
            <span>{p.category || p.niches?.join(", ")}</span>
            {p.socialAccounts?.map((s, i) => (
              <p key={i}>
                {s.platform} · {s.username} · {s.followers} followers
              </p>
            ))}
            {p.website && (
              <a target="_blank" rel="noreferrer" href={p.website}>
                Website →
              </a>
            )}
            <div className="mk-row">
              {p.portfolio?.map((link, i) => (
                <a href={link} key={i} target="_blank" rel="noreferrer">
                  Portfolio {i + 1} →
                </a>
              ))}
            </div>
          </div>
        )}
      </details>
      {u.role !== "admin" && (
        <div className="mk-row">
          <button
            className={u.isSuspended ? "" : "danger"}
            disabled={action.isPending}
            onClick={() => change(u.isSuspended ? "unban" : "ban")}
          >
            {u.isSuspended ? "Unban" : "Ban"}
          </button>
          {u.verificationRequestedAt && (
            <button disabled={action.isPending} onClick={() => change("decline")}>
              Decline request
            </button>
          )}
          {u.role === "influencer" && (
            <button
              disabled={
                action.isPending || (!u.isInfluencerVerified && (u.isSuspended || !u.isEmailVerified))
              }
              onClick={() => change(u.isInfluencerVerified ? "unverify" : "verify")}
            >
              {u.isInfluencerVerified ? "Remove verification" : "Verify influencer"}
            </button>
          )}
        </div>
      )}
      <Feedback action={action} success="Account updated." />
    </article>
  )
}
function Campaign({ item: c }) {
  const blocked = c.moderation === "blocked"
  const action = useAction()
  return (
    <article className="mk-card">
      <div className="mk-row">
        <h3>{c.title}</h3>
        <Badge value={blocked ? "blocked" : c.status} />
      </div>
      <small>
        {c.businessName} · {c.visibility} · {date(c.deadline)} · {money(c.budget)}
      </small>
      <p className="mk-copy">{c.description}</p>
      <small>{[c.goal, ...c.platforms, ...c.contentTypes].filter(Boolean).join(" · ")}</small>
      {c.moderationReason && <p>Last decision · {c.moderationReason}</p>}
      <form
        key={c.moderation}
        onSubmit={(e) =>
          action.mutate({
            method: "PATCH",
            path: "admin/campaigns/" + c._id,
            body: { ...fields(e), action: blocked ? "restore" : "block" },
          })
        }
      >
        <label>
          Reason shared with the business
          <input name="reason" maxLength={2000} required />
        </label>
        <button type="submit" disabled={action.isPending}>
          {blocked ? "Restore campaign" : "Block campaign"}
        </button>
      </form>
      <Feedback action={action} />
    </article>
  )
}
function Entry({ item: t }) {
  return (
    <article className="mk-card">
      <div className="mk-row">
        <h3>
          {money(t.amount)} · {t.type}
        </h3>
        <Badge value={t.status} />
      </div>
      <div className="mk-row">
        {t.userName}
        <time>{date(t.createdAt)}</time>
      </div>
      <small>
        Transaction {t._id} · User {t.userId}
      </small>
      {t.jobId && <small>Job {t.jobId}</small>}
      {t.decidedBy && (
        <small>
          Reviewed by {t.decidedBy} · {date(t.decidedAt)}
        </small>
      )}
    </article>
  )
}
function Dispute({ item: d }) {
  const action = useAction()
  const j = d.job
  return (
    <article className="mk-card">
      <div className="mk-row">
        <h3>{j.campaignTitle}</h3>
        <Badge value={d.status} />
      </div>
      <p>
        {j.businessName} / {j.influencerName} · {money(j.agreedPrice)}
      </p>
      <small>
        Job {d.jobId} · {j.status} · {j.funding}
      </small>
      <strong>
        Opened by {d.openedBy === j.businessId ? j.businessName : j.influencerName} · {date(d.createdAt)}
      </strong>
      <p className="mk-copy">{d.reason}</p>
      {j.submission && (
        <a href={j.submission.url} rel="noreferrer" target="_blank">
          Review submission →
        </a>
      )}
      {j.revisionNote && <p>Revision requested · {j.revisionNote}</p>}
      {d.status === "resolved" ? (
        <p>
          Decision · {d.decision} · {date(d.resolvedAt)}
        </p>
      ) : (
        <form
          onSubmit={(e) =>
            action.mutate({ method: "PATCH", path: "admin/disputes/" + d._id, body: fields(e) })
          }
        >
          <label>
            Decision shared with both parties
            <textarea required name="decision" maxLength={2000} />
          </label>
          <small>Resolution resumes the job. Funds remain held until business approval.</small>
          <button type="submit" disabled={action.isPending}>
            Resolve and resume job
          </button>
        </form>
      )}
      <Feedback action={action} />
    </article>
  )
}
function Records({ tab, Withdrawal }) {
  const [query, setQuery] = useState("")
  const Item = {
    users: Member,
    campaigns: Campaign,
    transactions: Entry,
    disputes: Dispute,
    withdrawals: Withdrawal,
  }[tab]
  const filters = {
    users: [
      ["role", "All roles", "influencer", "business", "admin"],
      ["review", "All reviews", "pending"],
    ],
    campaigns: [["blocked", "All campaigns", "true"]],
    transactions: [
      ["type", "All types", "credit", "withdrawal", "debit"],
      ["status", "All statuses", "pending", "completed", "failed"],
    ],
    disputes: [["status", "Open disputes", "resolved"]],
  }[tab]
  const path = "admin/" + tab + (query ? "?" + query : "")
  return (
    <>
      {filters && (
        <form
          className="mk-card admin-filters"
          onReset={() => setQuery("")}
          onSubmit={(e) =>
            setQuery(new URLSearchParams(Object.entries(fields(e)).filter(([, value]) => value)).toString())
          }
        >
          {["users", "campaigns"].includes(tab) && (
            <label>
              Search
              <input
                name="q"
                maxLength={100}
                placeholder={tab === "users" ? "Name or email" : "Campaign title"}
              />
            </label>
          )}
          {filters.map(([key, all, ...values]) => (
            <label key={key}>
              {key === "blocked" ? "Moderation" : key}
              <select name={key}>
                <option value="">{all}</option>
                {values.map((v) => (
                  <option key={v} value={v}>
                    {v === "true" ? "Blocked only" : v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button type="reset">Reset</button>
          <button type="submit">Apply filters</button>
        </form>
      )}
      <div className={"admin-results " + tab}>
        <List path={path} key={path} empty={"No matching " + tab + "."}>
          {(item) => <Item item={item} />}
        </List>
      </div>
    </>
  )
}
export default function Admin({ user, Withdrawal }) {
  const [tab, setTab] = useState(current)
  useEffect(() => {
    const change = () => setTab(current())
    window.addEventListener("hashchange", change)
    return () => window.removeEventListener("hashchange", change)
  }, [])
  const stats = useData("admin/stats", { refetchInterval: 60000 })
  return (
    <div className="mk admin-shell">
      <aside>
        <a href="#overview" className="admin-brand">
          CollabHub
        </a>
        <small>Administration</small>
        <div className="admin-nav" role="navigation" aria-label="Administration">
          {Object.entries(sections).map(([key, label]) => (
            <a href={"#" + key} key={key} aria-current={key === tab ? "page" : undefined}>
              {label}
              {["withdrawals", "disputes"].includes(key) && stats.data?.[key] > 0 && (
                <span>{stats.data[key]}</span>
              )}
            </a>
          ))}
        </div>
        <div className="admin-identity">
          <small>{user.email}</small>
          <Theme />
          <SignOut />
        </div>
      </aside>
      <main>
        <div className="mk-row">
          <div>
            <small>Marketplace administration</small>
            <h1>{sections[tab]}</h1>
          </div>
          <button onClick={() => location.reload()}>Refresh</button>
        </div>
        <Result query={stats}>
          {(s) => (
            <>
              <small>
                Payment environment · {s.paymentMode} {s.paymentMode !== "live" && " · No real payouts"}
              </small>
              {tab === "overview" && <Overview stats={s} />}
            </>
          )}
        </Result>
        {tab !== "overview" && <Records key={tab} tab={tab} Withdrawal={Withdrawal} />}
      </main>
    </div>
  )
}

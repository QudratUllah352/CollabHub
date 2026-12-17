import { useState } from "react"
import { date, money, Result, useData } from "./market.jsx"

const steps = [
  ["in_progress", "In progress", "#6b50df"],
  ["submitted", "Submitted", "#3899cd"],
  ["revision", "Revision", "#ed9849"],
  ["completed", "Completed", "#179777"],
]
function monthName(month, full = false) {
  return new Date(month + "-01T00:00Z").toLocaleDateString("en-GB", {
    month: full ? "long" : "short",
    year: full ? "numeric" : undefined,
    timeZone: "UTC",
  })
}
function Payments({ history, business }) {
  const [selected, select] = useState(null)
  const active = history.find((d) => d.month === selected) ?? history.at(-1)
  const peak = Math.max(...history.map((d) => d.amount), 1)
  return (
    <section className="insight trend">
      <div className="insight-title">
        <h2>{business ? "Payments released" : "Monthly earnings"}</h2>
        <small>6 months · UTC</small>
      </div>
      <div aria-live="polite" className="trend-value">
        <strong>{money(active.amount)}</strong>
        <small>
          {monthName(active.month, true)} · {active.count} {active.count === 1 ? "payment" : "payments"}
        </small>
      </div>
      <div className="columns">
        {history.map((d) => (
          <button
            key={d.month}
            aria-label={monthName(d.month, true) + ", " + money(d.amount)}
            aria-pressed={active.month === d.month}
            onClick={() => select(d.month)}
          >
            <span>
              <i style={{ height: (100 * d.amount) / peak + "%" }} />
            </span>
            {monthName(d.month)}
          </button>
        ))}
      </div>
    </section>
  )
}
function Pipeline({ stages, business }) {
  const total = steps.reduce((sum, [key]) => sum + (stages[key] || 0), 0)
  let angle = 0
  const slices = steps.map(([key, , color]) => {
    const start = angle
    angle += (360 * (stages[key] || 0)) / (total || 1)
    return color + " " + start + "deg " + angle + "deg"
  })
  return (
    <section className="insight">
      <div className="insight-title">
        <h2>Job progress</h2>
        <a href={business ? "#jobs" : "jobs.html"}>View jobs →</a>
      </div>
      <div className="pipeline">
        <div
          className="job-ring"
          style={{
            background: total ? "conic-gradient(" + slices.join(",") + ")" : "var(--empty-ring,#edecf6)",
          }}
        >
          <div>
            <strong>{total}</strong>
            <small>All jobs</small>
          </div>
        </div>
        <ul>
          {steps.map(([key, label, color]) => (
            <li key={key}>
              <i style={{ background: color }} />
              {label}
              <b>{stages[key] || 0}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
export function Insights({ stats, business }) {
  if (!stats.history?.length || !stats.stages || !stats.progress) return null
  return (
    <>
      <div className="insights">
        <Payments history={stats.history} business={business} />
        <Pipeline stages={stats.stages} business={business} />
      </div>
      {stats.progress.length > 0 && (
        <section className="insight deadlines">
          <div className="insight-title">
            <h2>Campaign progress</h2>
            <a href="campaigns.html">All campaigns →</a>
          </div>
          {stats.progress.map((c) => (
            <a className="deadline" key={c._id} href={"campaign.html?id=" + c._id}>
              <div>
                <strong>{c.title}</strong>
                <small>Due {date(c.deadline)}</small>
              </div>
              <progress aria-label={c.title + " jobs completed"} value={c.done} max={c.total || 1} />
              <span>{c.total ? c.done + " of " + c.total + " jobs completed" : "No jobs yet"}</span>
            </a>
          ))}
        </section>
      )}
    </>
  )
}
export function Activity() {
  const events = useData("notifications?limit=5", { refetchInterval: 60000 })
  return (
    <section className="insight activity">
      <h2>Recent activity</h2>
      <Result query={events} empty="New messages, offers and job updates will appear here.">
        {(rows) => (
          <ul>
            {rows.map((row) => (
              <li key={row._id}>
                <i className={row.read ? "" : "fresh"} />
                <span>{row.title}</span>
                <small>{date(row.createdAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </Result>
    </section>
  )
}

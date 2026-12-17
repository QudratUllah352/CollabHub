import { money, date, Badge } from "./market.jsx"
export function CampaignCard({ campaign: c, detail = false }) {
  return (
    <article className="mk-card brief">
      <div className="mk-row">
        <Badge value={c.moderation === "blocked" ? "blocked" : c.status} />
        <small>{[c.businessName, c.visibility].filter(Boolean).join(" · ")}</small>
      </div>
      {c.moderation === "blocked" && <p>Blocked by moderation · {c.moderationReason}</p>}
      <h2>{detail ? c.title : <a href={"campaign.html?id=" + c._id}>{c.title}</a>}</h2>
      {c.description && (
        <p className="mk-copy">
          {!detail && c.description.length > 150 ? c.description.slice(0, 150) + "…" : c.description}
        </p>
      )}
      {detail && c.goal && <p>Goal · {c.goal}</p>}
      <div className="mk-row brief-tags">
        {[...c.platforms, ...c.contentTypes, ...c.targetNiches].map((tag, i) => (
          <span className="mk-badge" key={i}>
            {tag}
          </span>
        ))}
      </div>
      <div className="mk-row brief-meta">
        <strong>{c.budget ? money(c.budget) : "Budget pending"}</strong>
        <time>{c.deadline ? "Due " + date(c.deadline) : "No deadline"}</time>
      </div>
      {!detail && <a href={"campaign.html?id=" + c._id}>View campaign →</a>}
    </article>
  )
}

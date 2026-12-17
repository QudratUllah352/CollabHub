import { confirmAction } from "./feedback.js"
import { useAction, Feedback, fields, paisa, date, money, Badge, MessageButton } from "./market.jsx"
export function Deal({ item: d, business = false, application = false }) {
  const action = useAction()
  const respond = (choice, extra = {}) =>
    action.mutate({
      path: (application ? "applications/" : "offers/") + d._id,
      method: "PATCH",
      body: { action: choice, ...extra },
    })
  const expired = d.deadline && Date.parse(d.deadline) <= Date.now()
  const decide =
    !expired &&
    (application ? business && d.status === "pending" : d.status === (business ? "countered" : "pending"))
  return (
    <article className="mk-card proposal">
      <small className="eyeline">
        {application ? "Campaign application" : "Direct offer"}
        {decide ? " · Your response needed" : ""}
      </small>
      <div className="mk-row">
        <h3>{d.campaignTitle}</h3>
        <Badge value={d.status} />
      </div>
      {business ? (
        <a href={"creator.html?id=" + d.influencerId}>{d.influencerName || "View applicant"}</a>
      ) : (
        <strong>{d.businessName}</strong>
      )}
      <div className="quote-line">
        <div>
          <small>{application ? "Proposed rate" : "Original offer"}</small>
          <strong>{money(d.proposedPrice ?? d.price)}</strong>
        </div>
        {d.counterPrice && (
          <div>
            <small>Counteroffer</small>
            <strong>{money(d.counterPrice)}</strong>
          </div>
        )}
      </div>
      {d.message && <p>{d.message}</p>}
      {d.counterMessage && <blockquote>{d.counterMessage}</blockquote>}
      {d.deadline && (
        <time>
          {expired ? "Expired" : "Expires"} {date(d.deadline)}
        </time>
      )}
      {decide && (
        <div className="mk-row decision">
          <button disabled={action.isPending} className="primary" onClick={() => respond("accept")}>
            Accept
          </button>
          <button
            disabled={action.isPending}
            onClick={async () => {
              if (await confirmAction("Decline this " + (application ? "application" : "offer") + "?"))
                respond("decline")
            }}
          >
            Decline
          </button>
        </div>
      )}
      {decide && !business && (
        <details>
          <summary>Make a counteroffer</summary>
          <form
            onSubmit={(e) => {
              const f = fields(e)
              respond("counter", { price: paisa(f.price), message: f.message })
            }}
          >
            <label>
              Counter (PKR)
              <input name="price" type="number" step=".01" min=".01" required />
            </label>
            <label>
              Message
              <textarea name="message" />
            </label>
            <button type="submit" disabled={action.isPending}>
              Send counter
            </button>
          </form>
        </details>
      )}
      {!business && application && d.status === "pending" && (
        <button
          disabled={action.isPending}
          onClick={async () => {
            if (await confirmAction("Withdraw this application?")) respond("withdraw")
          }}
        >
          Withdraw application
        </button>
      )}
      {(business || d.businessId) && (
        <MessageButton participantId={business ? d.influencerId : d.businessId} campaignId={d.campaignId} />
      )}
      <Feedback action={action} />
    </article>
  )
}

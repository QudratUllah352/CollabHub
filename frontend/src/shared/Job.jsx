import { useState } from "react"
import { confirmAction } from "../shared/feedback.js"
import { useAction, Feedback, fields, money, Badge, MessageButton } from "./market.jsx"
function Screenshot({ url, index }) {
  const [show, setShow] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <div className="shot">
      <a href={url} target="_blank" rel="noreferrer">
        Screenshot {index + 1} ↗
      </a>
      {(url.startsWith("https://") || url.startsWith(location.origin + "/")) && (
        <button type="button" aria-expanded={show} onClick={() => setShow(!show)}>
          {show ? "Hide" : "Preview"}
        </button>
      )}
      {show && failed && (
        <small role="status">Preview unavailable. Open the screenshot link to view it.</small>
      )}
      {show && !failed && (
        <img
          src={url}
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          alt={"Submission screenshot " + (index + 1)}
        />
      )}
    </div>
  )
}
export function Job({ job: j, business = false }) {
  const action = useAction()
  const mode = j.checkoutMode
  const held = j.funding === "held" && j.paymentMode === mode
  const stage = j.status === "completed" ? 3 : j.funding === "unfunded" ? 0 : j.status === "submitted" ? 2 : 1
  const fund = () =>
    action.mutate(
      { path: "jobs/" + j._id + "/pay" },
      {
        onSuccess: (result) => {
          if (result.checkoutUrl) location.assign(result.checkoutUrl)
        },
      },
    )
  const update = (operation, body, method = "POST") =>
    action.mutate({ path: "jobs/" + j._id + "/" + operation, method, body })
  return (
    <article className="mk-card work-item">
      <div className="mk-row">
        <h3>{j.campaignTitle}</h3>
        <Badge value={j.status} />
      </div>
      <div className="mk-row">
        <span>{business ? j.influencerName : j.businessName}</span>
        <strong>{money(j.agreedPrice)}</strong>
      </div>
      <ol className="work-flow" aria-label="Job progress">
        {["Funding", j.status === "revision" ? "Revision" : "Creation", "Review", "Complete"].map(
          (label, i) => (
            <li
              key={label}
              aria-current={stage === i ? "step" : undefined}
              className={stage > i || stage === 3 ? "finished" : ""}
            >
              {label}
            </li>
          ),
        )}
      </ol>
      {j.funding === "unfunded" ? (
        mode === "disabled" ? (
          <p>Payments are unavailable.</p>
        ) : business ? (
          <div className="mk-stack">
            <small>
              Fund this job before work begins. Approval releases {money(j.agreedPrice)} to the creator.
            </small>
            <button className="primary" disabled={action.isPending} onClick={fund}>
              {mode === "mock"
                ? "Mock payment"
                : mode === "sandbox"
                  ? "Safepay test checkout"
                  : "Pay with Safepay"}{" "}
              · {money(j.agreedPrice)}
            </button>
            {mode !== "mock" && (
              <small>Waiting for payment confirmation. Only a verified payment unlocks submissions.</small>
            )}
          </div>
        ) : (
          <p>Awaiting business payment. Start work once funding is confirmed.</p>
        )
      ) : (
        <small>
          {held
            ? "Payment held"
            : j.funding === "released"
              ? "Payment released"
              : "Funding unavailable in this environment"}
        </small>
      )}
      {(j.paymentMode || mode) !== "live" && mode !== "disabled" && (
        <small>Test payment · No real money moves.</small>
      )}
      {j.submission && (
        <section className="submission">
          <small>Submitted work</small>
          <a target="_blank" rel="noreferrer" href={j.submission.url}>
            View submitted content ↗
          </a>
          {j.submission.screenshots.map((url, i) => (
            <Screenshot key={url + i} url={url} index={i} />
          ))}
        </section>
      )}
      {j.status === "revision" && (
        <p className="revision-note">
          Revision requested · {j.revisionNote || "Check your messages for details."}
        </p>
      )}
      {held && !j.disputeOpen && !business && ["in_progress", "revision"].includes(j.status) && (
        <form
          onSubmit={(e) => {
            const f = fields(e)
            update("submit", {
              url: f.url,
              screenshots: f.screenshots
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }}
        >
          <label>
            Content URL
            <input
              type="url"
              required
              name="url"
              maxLength={2048}
              placeholder="https://"
              defaultValue={j.submission?.url}
            />
          </label>
          <label>
            Screenshot URLs (optional) · Up to 20, one per line
            <textarea name="screenshots" defaultValue={j.submission?.screenshots.join("\n")} />
          </label>
          <button type="submit" disabled={action.isPending}>
            Submit content
          </button>
        </form>
      )}
      {held && !j.disputeOpen && business && j.status === "submitted" && (
        <>
          <button
            className="primary"
            disabled={action.isPending}
            onClick={async () => {
              if (await confirmAction("Approve content and release " + money(j.agreedPrice) + "?"))
                update("approve", {}, "PATCH")
            }}
          >
            Approve content
          </button>
          <details>
            <summary>Request changes</summary>
            <form onSubmit={(e) => update("request-revision", fields(e), "PATCH")}>
              <label>
                Revision notes
                <textarea
                  name="message"
                  required
                  maxLength={4000}
                  rows={4}
                  placeholder="What should change before approval?"
                />
              </label>
              <button type="submit" disabled={action.isPending}>
                Request revision
              </button>
            </form>
          </details>
        </>
      )}
      {j.status === "completed" &&
        (j.reviewed ? (
          <small>Review submitted</small>
        ) : (
          <form
            onSubmit={(e) => {
              const f = fields(e)
              update("reviews", { ...f, rating: Number(f.rating) })
            }}
          >
            <label>
              Rating
              <select required name="rating">
                <option value="">Choose a rating</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {"★".repeat(n)} · {n} / 5
                  </option>
                ))}
              </select>
            </label>
            <label>
              Review
              <textarea name="comment" placeholder="What went well? What could improve?" />
            </label>
            <button type="submit" disabled={action.isPending}>
              Post review
            </button>
          </form>
        ))}
      {j.disputeId && (
        <section className="mk-stack">
          <strong>{j.disputeOpen ? "Dispute open · Work and approval paused" : "Dispute resolved"}</strong>
          <p>{j.disputeId.reason}</p>
          {j.disputeId.decision && <p>Admin decision · {j.disputeId.decision}</p>}
        </section>
      )}
      {held && !j.disputeOpen && (
        <details>
          <summary>Open a dispute</summary>
          <form onSubmit={(e) => update("disputes", fields(e))}>
            <label>
              Describe the issue
              <textarea name="reason" maxLength={2000} required />
            </label>
            <small>Both parties can see the reason. Submissions and approval pause until a decision.</small>
            <button disabled={action.isPending} type="submit">
              Submit dispute
            </button>
          </form>
        </details>
      )}
      <Feedback action={action} />
      <MessageButton participantId={business ? j.influencerId : j.businessId} campaignId={j.campaignId} />
    </article>
  )
}

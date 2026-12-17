import {
  Page,
  Result,
  useData,
  recordId,
  Missing,
  MessageButton,
  Feedback,
  useAction,
  fields,
  paisa,
  go,
} from "../shared/market.jsx"
import { CampaignCard } from "../shared/CampaignCard.jsx"
export default function Campaign({ user }) {
  const id = recordId()
  const query = useData(id && "campaigns/" + id)
  const action = useAction()
  function apply(e) {
    const f = fields(e)
    action.mutate(
      { path: "campaigns/" + id + "/apply", body: { proposedPrice: paisa(f.price), message: f.message } },
      { onSuccess: () => go("offers.html#applications") },
    )
  }
  return (
    <Page user={user} title="Campaign details" back="explore.html">
      {id ? (
        <Result query={query}>
          {(c) => (
            <>
              <CampaignCard campaign={c} detail />
              <MessageButton participantId={c.businessId} campaignId={id} />
              {c.applicationStatus ? (
                <a className="mk-btn" href="offers.html#applications">
                  Application · {c.applicationStatus}
                </a>
              ) : (
                <form className="mk-card pitch" onSubmit={apply}>
                  <small className="eyeline">Your proposal</small>
                  <h2>Apply for this campaign</h2>
                  <label>
                    Proposed price (PKR)
                    <input name="price" type="number" step=".01" min=".01" required />
                  </label>
                  <label>
                    Pitch
                    <textarea
                      name="message"
                      rows={5}
                      maxLength={4000}
                      placeholder="Share your idea, explain why your audience fits, and outline what your price covers."
                    />
                  </label>
                  <button type="submit" disabled={action.isPending}>
                    Send application
                  </button>
                  <Feedback action={action} />
                </form>
              )}
            </>
          )}
        </Result>
      ) : (
        <Missing href="explore.html" label="Explore campaigns" />
      )}
    </Page>
  )
}

import { useState } from "react"

import {
  money,
  date,
  Page,
  Result,
  Feedback,
  useAction,
  useData,
  recordId,
  go,
  fields,
  paisa,
  Missing,
} from "../shared/market.jsx"
export default function Offer({ user }) {
  const id = recordId()
  const creator = useData(id && "influencers/" + id)
  const campaigns = useData(id && "campaigns?available=true&limit=100")
  const action = useAction()
  const [selected, setSelected] = useState("")
  const campaign = campaigns.data?.find((row) => row._id === selected) ?? campaigns.data?.[0]
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  function send(e) {
    const data = fields(e)
    action.mutate(
      {
        path: "offers",
        body: {
          ...data,
          influencerId: id,
          price: paisa(data.price),
          deadline: new Date(data.deadline + "T23:59:59").toISOString(),
        },
      },
      { onSuccess: (o) => go("/messages.html?id=" + o.conversationId) },
    )
  }
  return (
    <Page user={user} title="Send offer" back={id ? "creator.html?id=" + id : "discover.html"}>
      {id ? (
        <Result query={creator}>
          {(c) => (
            <>
              <div className="offer-heading">
                {c.avatar ? (
                  <img className="contact-avatar" src={c.avatar} alt="" />
                ) : (
                  <span className="contact-avatar">{c.name?.[0]}</span>
                )}
                <div>
                  <h2>Offer for {c.name}</h2>
                  <small>{[c.city, ...c.niches].filter(Boolean).join(" · ")}</small>
                </div>
              </div>
              <Result query={campaigns} empty={<a href="create.html">Create an active campaign first</a>}>
                {(rows) => (
                  <form className="mk-card pitch" onSubmit={send}>
                    <label>
                      Campaign
                      <select name="campaignId" required onChange={(e) => setSelected(e.target.value)}>
                        {rows.map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="quote-line">
                      <div>
                        <small>Campaign budget</small>
                        <strong>{money(campaign.budget)}</strong>
                      </div>
                      <div>
                        <small>Campaign deadline</small>
                        <strong>{date(campaign.deadline)}</strong>
                      </div>
                    </div>
                    <label>
                      Offer (PKR)
                      <input name="price" type="number" min=".01" step=".01" required />
                    </label>
                    <label>
                      Offer expires
                      <input name="deadline" type="date" min={today} required />
                    </label>
                    <label>
                      Message
                      <textarea
                        name="message"
                        rows={4}
                        maxLength={4000}
                        placeholder="Describe the deliverables, timeline and creative direction."
                      />
                    </label>
                    <small>
                      Sending an offer opens a conversation. You can fund the job after acceptance.
                    </small>
                    <button disabled={action.isPending} type="submit">
                      Send offer
                    </button>
                    <Feedback action={action} />
                  </form>
                )}
              </Result>
            </>
          )}
        </Result>
      ) : (
        <Missing href="discover.html" label="Choose a creator" />
      )}
    </Page>
  )
}

import { Page, Result, useData, List, recordId, Missing, MessageButton, date } from "../shared/market.jsx"
import { CreatorCard, Portfolio } from "./Discover.jsx"
export default function Creator({ user }) {
  const id = recordId()
  const profile = useData(id && "influencers/" + id)
  return (
    <Page user={user} title="Creator profile" back="discover.html">
      {id ? (
        <Result query={profile}>
          {(c) => (
            <>
              <CreatorCard creator={c} detail />
              <div className="mk-grid">
                <a className="mk-btn primary" href={"offer.html?id=" + id}>
                  Send offer
                </a>
                <MessageButton participantId={id} />
              </div>
              <h2>Portfolio</h2>
              {c.portfolio.length ? (
                <Portfolio images={c.portfolio} />
              ) : (
                <p className="mk-empty">No portfolio images yet.</p>
              )}
              <h2>Reviews</h2>
              <List path={"users/" + id + "/reviews"} empty="No reviews yet.">
                {(r) => (
                  <article className="mk-card">
                    <strong>★ {r.rating} / 5</strong>
                    {r.comment}
                    <time>{date(r.createdAt)}</time>
                  </article>
                )}
              </List>
            </>
          )}
        </Result>
      ) : (
        <Missing href="discover.html" label="Choose a creator" />
      )}
    </Page>
  )
}

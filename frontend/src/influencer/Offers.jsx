import { useState, useEffect } from "react"
import { Page, List } from "../shared/market.jsx"
import { Deal } from "../shared/Deal.jsx"
export default function Offers({ user }) {
  const [apps, setApps] = useState(location.hash === "#applications")
  useEffect(() => {
    const update = () => setApps(location.hash === "#applications")
    window.addEventListener("hashchange", update)
    return () => window.removeEventListener("hashchange", update)
  }, [])
  return (
    <Page user={user} title="Offers & applications">
      <div className="mk-grid deal-tabs">
        <button
          aria-pressed={!apps}
          className={!apps ? "primary" : ""}
          onClick={() => {
            location.hash = "offers"
            setApps(false)
          }}
        >
          Offers
        </button>
        <button
          data-tab="applications"
          aria-pressed={apps}
          className={apps ? "primary" : ""}
          onClick={() => {
            location.hash = "applications"
            setApps(true)
          }}
        >
          Applications
        </button>
      </div>
      <section className="mk-stack" hidden={apps}>
        {!apps && (
          <List path="offers" empty="No offers yet. Complete your profile to help businesses find you.">
            {(o) => <Deal item={o} />}
          </List>
        )}
      </section>
      <section className="mk-stack" id="panel-applications" hidden={!apps}>
        {apps && (
          <List
            path="applications"
            empty={<a href="explore.html">Explore campaigns to send your first application.</a>}
          >
            {(a) => <Deal item={a} application />}
          </List>
        )}
      </section>
    </Page>
  )
}

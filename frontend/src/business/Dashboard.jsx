import { Activity } from "../shared/Insights.jsx"
import { Categories } from "../landing/Marketplace.jsx"
import Overview from "../shared/Overview.jsx"
import { Page, List } from "../shared/market.jsx"
import { CampaignCard } from "../shared/CampaignCard.jsx"
import { Deal } from "../shared/Deal.jsx"
import { Job } from "../shared/Job.jsx"
export default function Dashboard({ user }) {
  return (
    <Page user={user} title={"Hi, " + user.name}>
      <div className="mk-grid shortcuts">
        <a className="mk-btn primary" href="create.html">
          New campaign
        </a>
        <a className="mk-btn" href="discover.html">
          Find creators
        </a>
      </div>
      <Overview business />{" "}
      <div className="board">
        <div className="mk-stack">
          <div className="mk-row">
            <h2>Your campaigns</h2>
            <a href="campaigns.html">View all</a>
          </div>
          <List path="campaigns" size={3} empty="Create your first campaign to start hiring.">
            {(c) => <CampaignCard campaign={c} />}
          </List>
        </div>
        <div className="mk-stack">
          <h2 id="offers">Sent offers</h2>
          <List path="offers" size={3} empty="Send an offer from a creator’s profile.">
            {(o) => <Deal item={o} business />}
          </List>
          <h2 id="jobs">Jobs</h2>
          <List path="jobs" size={3} empty="Accepted offers and applications will appear here.">
            {(j) => <Job job={j} business />}
          </List>
        </div>
      </div>
      <section className="browse">
        <div className="browse-heading">
          <h2>Discover creators</h2>
          <a href="discover.html">View all →</a>
        </div>
        <Categories />
      </section>
      <Activity />
    </Page>
  )
}

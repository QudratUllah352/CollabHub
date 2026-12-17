import { Activity } from "../shared/Insights.jsx"
import Overview from "../shared/Overview.jsx"
import { Page, List } from "../shared/market.jsx"
import { CampaignCard } from "../shared/CampaignCard.jsx"
import { Deal } from "../shared/Deal.jsx"
export default function Dashboard({ user }) {
  return (
    <Page user={user} title={"Hi, " + user.name}>
      <div className="creator-callout">
        <div>
          <h2>Find your next collaboration</h2>
          <p>Explore open briefs and send your own price.</p>
        </div>
        <a href="explore.html">Explore campaigns →</a>
      </div>
      <Overview />
      <div className="mk-row verification-strip">
        <strong>
          {user.isInfluencerVerified
            ? "Verified creator"
            : user.verificationRequestedAt
              ? "Verification requested"
              : "Creator verification"}
        </strong>
        <a href="/account.html">
          {user.isInfluencerVerified || user.verificationRequestedAt ? "View status" : "Request a review"} →
        </a>
      </div>
      <div className="board">
        <div className="mk-stack">
          <div className="mk-row">
            <h2>Recent offers</h2>
            <a href="offers.html">Offers & applications</a>
          </div>
          <List path="offers" size={3} empty="New offers from businesses will appear here.">
            {(o) => <Deal item={o} />}
          </List>
        </div>
        <div className="mk-stack">
          <div className="mk-row">
            <h2>Campaigns closing soon</h2>
            <a href="explore.html">Explore</a>
          </div>
          <List path="campaigns/explore" size={3} empty="No open campaigns right now.">
            {(c) => <CampaignCard campaign={c} />}
          </List>
        </div>
      </div>
      <Activity />
    </Page>
  )
}

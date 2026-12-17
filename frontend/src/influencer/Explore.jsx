import { Page } from "../shared/market.jsx"
import CampaignList from "../shared/CampaignList.jsx"
export default function Explore({ user }) {
  return (
    <Page user={user} title="Explore campaigns">
      <div className="mk-row">
        <h2>Open campaigns</h2>
        <a href="offers.html#applications">My applications</a>
      </div>
      <CampaignList />
    </Page>
  )
}

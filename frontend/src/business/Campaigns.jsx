import { Page } from "../shared/market.jsx"
import CampaignList from "../shared/CampaignList.jsx"
export default function Campaigns({ user }) {
  return (
    <Page user={user} title="Campaigns">
      <a className="mk-btn primary" href="create.html">
        + New campaign
      </a>
      <CampaignList business />
    </Page>
  )
}

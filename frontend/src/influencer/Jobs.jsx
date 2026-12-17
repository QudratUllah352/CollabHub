import { List, Page } from "../shared/market.jsx"
import { Job } from "../shared/Job.jsx"
export default function Jobs({ user }) {
  return (
    <Page user={user} title="My jobs">
      <div className="mk-row">
        <a href="offers.html">Offers & applications</a>
        <a href="wallet.html">Wallet</a>
      </div>
      <List path="jobs" empty="Your jobs will appear here when an offer or application is accepted.">
        {(j) => <Job job={j} />}
      </List>
    </Page>
  )
}

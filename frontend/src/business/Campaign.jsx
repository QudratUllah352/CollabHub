import { confirmAction } from "../shared/feedback.js"
import { Page, Result, Feedback, List, useAction, useData, recordId, go, Missing } from "../shared/market.jsx"
import { CampaignCard } from "../shared/CampaignCard.jsx"
import { Deal } from "../shared/Deal.jsx"
import { Job } from "../shared/Job.jsx"
export default function Campaign({ user }) {
  const id = recordId()
  const path = "campaigns/" + id
  const query = useData(id && path)
  const action = useAction()
  return (
    <Page user={user} title="Campaign details" back="campaigns.html">
      {id ? (
        <Result query={query}>
          {(c) => (
            <>
              <CampaignCard campaign={c} detail />
              <div className="mk-row">
                <a href={"create.html?id=" + id}>Edit campaign</a>
                <button
                  className="danger"
                  disabled={action.isPending}
                  onClick={async () => {
                    if (await confirmAction("Delete this campaign permanently?"))
                      action.mutate({ path, method: "DELETE" }, { onSuccess: () => go("campaigns.html") })
                  }}
                >
                  Delete
                </button>
              </div>
              <Feedback action={action} />
              <h2>Applications</h2>
              <List path={path + "/applications"} empty="No applications yet.">
                {(a) => <Deal item={a} application business />}
              </List>
              <div className="mk-row">
                <h2>Offers</h2>
                <a href="discover.html">Find creators</a>
              </div>
              <List path={"offers?campaignId=" + id} empty="No offers sent yet.">
                {(o) => <Deal item={o} business />}
              </List>
              <h2>Jobs</h2>
              <List path={"jobs?campaignId=" + id} empty="No creators hired yet.">
                {(j) => <Job job={j} business />}
              </List>
            </>
          )}
        </Result>
      ) : (
        <Missing href="campaigns.html" label="Choose a campaign" />
      )}
    </Page>
  )
}

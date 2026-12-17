import { Theme } from "../shared/Theme.jsx"
import { confirmAction } from "../shared/feedback.js"
import { Install, PushSettings } from "../PwaControls.jsx"
import { SignOut } from "./useAuthForm.jsx"
import { dashboard } from "./api.js"
import Admin from "./Admin.jsx"
import { Feedback, useAction, money, date } from "../shared/market.jsx"

function Withdrawal({ item }) {
  const live = item.paymentMode === "live"
  const action = useAction()
  async function decide(choice) {
    if (
      await confirmAction(
        choice === "approve"
          ? live
            ? "Confirm you paid this withdrawal manually?"
            : "Simulate this test withdrawal? Do not send money."
          : "Reject this request and return the funds?",
      )
    ) {
      action.mutate({ path: "admin/withdrawals/" + item._id, method: "PATCH", body: { action: choice } })
    }
  }
  return (
    <article className="mk-card">
      {!live && <strong>Test withdrawal · Do not send funds</strong>}
      <h3>
        {item.userName} · {money(item.amount)}
      </h3>
      <small>
        Account {item.userId} · {date(item.createdAt)}
      </small>
      <small>Request {item._id}</small>
      {!item.canApprove && <strong>Account unavailable. Do not send funds.</strong>}
      <div className="mk-row">
        <button
          className="primary"
          disabled={action.isPending || !item.canApprove}
          onClick={() => decide("approve")}
        >
          {live ? "Confirm paid" : "Simulate payout"}
        </button>
        <button disabled={action.isPending} onClick={() => decide("reject")}>
          Reject
        </button>
      </div>
      <Feedback action={action} />
    </article>
  )
}

function Verification({ user }) {
  const action = useAction()
  const pending = user.verificationRequestedAt || action.isSuccess
  return (
    <section className="verify-box">
      <h2>Creator verification</h2>
      {user.isInfluencerVerified ? (
        <p>Your profile has a verification badge.</p>
      ) : pending ? (
        <p role="status">Your profile is awaiting administrator review.</p>
      ) : (
        <>
          <p>
            Add a social account to your profile and request a review. The badge indicates admin approval.
          </p>
          <a href="/influencer/profile.html">Edit profile</a>
          <button disabled={action.isPending} onClick={() => action.mutate({ path: "verification" })}>
            Request verification
          </button>
        </>
      )}
      <Feedback action={action} />
    </section>
  )
}
export default function Account({ user }) {
  if (user.role === "admin") return <Admin user={user} Withdrawal={Withdrawal} />
  return (
    <main className="settings-card max-w-md mx-auto p-2xl flex flex-col gap-lg">
      <h1 className="font-headline text-headline-lg">{user.name}</h1>
      <p>{user.email}</p>
      <p className="capitalize">{user.role} account</p>
      <a className="text-primary" href={dashboard(user)}>
        Return to dashboard
      </a>
      {user.role === "influencer" && <Verification user={user} />}
      <Theme />
      <Install />
      <PushSettings />
      <SignOut />
    </main>
  )
}

import { confirmAction } from "../shared/feedback.js"
import { useState, useRef } from "react"
import {
  Page,
  Result,
  useData,
  money,
  date,
  Badge,
  Feedback,
  useAction,
  fields,
  paisa,
  Pager,
} from "../shared/market.jsx"
export default function Wallet({ user }) {
  const [page, setPage] = useState(1)
  const [type, setType] = useState("")
  const query = useData("wallet?limit=10&page=" + page + (type ? "&type=" + type : ""))
  const action = useAction()
  const key = useRef()
  async function withdraw(e) {
    const form = e.currentTarget
    const amount = paisa(fields(e).amount)
    if (!(await confirmAction("Reserve " + money(amount) + " for manual withdrawal review?"))) return
    key.current ??= crypto.randomUUID()
    action.mutate(
      { path: "withdrawals", body: { amount, idempotencyKey: key.current } },
      {
        onSuccess: () => {
          key.current = null
          form.reset()
          setType("")
          setPage(1)
        },
      },
    )
  }
  return (
    <Page user={user} title="Wallet" back="dashboard.html">
      <Result query={query}>
        {(w) => (
          <>
            <section className="mk-card mk-hero balance-panel">
              {w.paymentMode !== "live" && (
                <span>
                  {w.paymentMode === "disabled" ? "Payments disabled" : "Test wallet · No real payouts"}
                </span>
              )}
              <span>Available balance</span>
              <strong>{money(w.balance)}</strong>
              <div className="balance-split">
                <span>Pending earnings · {money(w.pending)}</span>
                <span>Reserved for withdrawal · {money(w.reserved)}</span>
              </div>
            </section>
            <form className="mk-card payout" onSubmit={withdraw}>
              <h2>Withdraw funds</h2>
              <label>
                Withdrawal amount (PKR)
                <input
                  type="number"
                  name="amount"
                  step=".01"
                  min=".01"
                  max={w.balance / 100}
                  required
                  disabled={w.paymentMode === "disabled" || !w.balance || action.isPending}
                  onChange={() => {
                    key.current = null
                    action.reset()
                  }}
                />
              </label>
              <small>Requests are reviewed manually. Funds are reserved until a decision is made.</small>
              <button type="submit" disabled={w.paymentMode === "disabled" || !w.balance || action.isPending}>
                Request withdrawal
              </button>
            </form>
            <div className="mk-row ledger-head">
              <h2>Transaction history</h2>
              <label>
                Show
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value)
                    setPage(1)
                  }}
                >
                  <option value="">All activity</option>
                  <option value="credit">Earnings</option>
                  <option value="withdrawal">Withdrawals</option>
                  <option value="debit">Debits</option>
                </select>
              </label>
            </div>
            {!w.transactions.length && (
              <p className="mk-empty">{type ? "No matching transactions." : "No transactions yet."}</p>
            )}
            {w.transactions.map((t) => (
              <article className="mk-card ledger-row" key={t._id}>
                <div className="mk-row">
                  <strong>
                    {t.type === "credit" ? "Job earnings" : t.type === "withdrawal" ? "Withdrawal" : "Debit"}
                  </strong>
                  <Badge value={t.status} />
                </div>
                <div className="mk-row">
                  <time>{date(t.createdAt)}</time>
                  <strong>{money(t.amount)}</strong>
                </div>
              </article>
            ))}
            <Pager page={page} setPage={setPage} more={w.transactions.length === 10} />
          </>
        )}
      </Result>
      <Feedback action={action} success="Withdrawal requested." />
    </Page>
  )
}

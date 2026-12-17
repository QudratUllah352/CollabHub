import { Insights } from "./Insights.jsx"
import { Result, useData, money } from "./market.jsx"
export default function Overview({ business = false }) {
  const stats = useData("dashboard")
  return (
    <Result query={stats}>
      {(s) => (
        <>
          <section className="summary">
            <div className="summary-main">
              <span>{business ? "Completed work" : "Available earnings"}</span>
              <strong>{money(business ? s.completed : s.balance)}</strong>
              <small>
                {s.paymentMode === "live"
                  ? "PKR"
                  : s.paymentMode === "disabled"
                    ? "Payments unavailable"
                    : "Test payments"}
              </small>
            </div>
            {(business
              ? [
                  ["Active campaigns", s.campaigns, "campaigns.html"],
                  ["Open jobs", s.jobs, "#jobs"],
                  ["Counteroffers", s.offers, "#offers"],
                ]
              : [
                  ["Open jobs", s.jobs, "jobs.html"],
                  ["Pending offers", s.offers, "offers.html"],
                  ["Pending earnings", money(s.pending), "wallet.html"],
                ]
            ).map(([label, n, url]) => (
              <a key={label} href={url}>
                <span>{label}</span>
                <strong>{n}</strong>
                <small>View details →</small>
              </a>
            ))}
          </section>
          <Insights stats={s} business={business} />
        </>
      )}
    </Result>
  )
}

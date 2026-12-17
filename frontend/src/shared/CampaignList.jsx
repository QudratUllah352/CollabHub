import { useState } from "react"
import { List, fields } from "./market.jsx"
import { CampaignCard } from "./CampaignCard.jsx"
export default function CampaignList({ business = false }) {
  const [query, setQuery] = useState("")
  function apply(event) {
    const values = fields(event)
    setQuery(new URLSearchParams(Object.entries(values).filter(([, v]) => v.trim())).toString())
  }
  return (
    <>
      <form className="mk-card campaign-filters" onSubmit={apply} onReset={() => setQuery("")}>
        <label>
          Search
          <input type="search" name="search" placeholder="Title or niche" maxLength={120} />
        </label>
        <label>
          Platform
          <input name="platform" placeholder="Any platform" maxLength={120} />
        </label>
        <label>
          Sort by
          <select name="sort">
            <option value="">{business ? "Newest first" : "Deadline first"}</option>
            <option value="budget">Highest budget</option>
            {business ? (
              <option value="deadline">Deadline first</option>
            ) : (
              <option value="newest">Newest first</option>
            )}
          </select>
        </label>
        {business && (
          <>
            <label>
              Status
              <select name="status">
                <option value="">All statuses</option>
                {["active", "draft", "paused", "completed", "cancelled"].map((s) => (
                  <option key={s} value={s}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Visibility
              <select name="visibility">
                <option value="">All visibility</option>
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </label>
          </>
        )}
        <div className="filter-actions">
          <button type="reset">Reset</button>
          <button type="submit">Apply filters</button>
        </div>
      </form>
      <div className="campaign-results">
        <List
          key={query}
          path={(business ? "campaigns" : "campaigns/explore") + (query ? "?" + query : "")}
          empty={
            query
              ? "No campaigns match these filters. Try resetting them."
              : business
                ? "No campaigns yet. Create a brief to get started."
                : "No public campaigns are open right now."
          }
        >
          {(c) => <CampaignCard campaign={c} />}
        </List>
      </div>
    </>
  )
}

import { useState, useRef } from "react"
import { useData, Result, Pager } from "../shared/market.jsx"
import { CreatorCard } from "../business/Discover.jsx"
const niches = [
  "Fashion",
  "Food",
  "Travel",
  "Beauty",
  "Fitness",
  "Tech",
  "Lifestyle",
  "Gaming",
  "Education",
  "Comedy",
]
export function Categories({ onChoose }) {
  return (
    <div className="category-gallery">
      {niches.slice(0, 6).map((name, i) => {
        const content = (
          <>
            <span
              className="photo"
              style={{ backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%" }}
            />
            <span className="caption">
              {name}
              <b aria-hidden="true">↗</b>
            </span>
          </>
        )
        return onChoose ? (
          <button type="button" key={name} onClick={() => onChoose(name)}>
            {content}
          </button>
        ) : (
          <a key={name} href={"/business/discover.html?niche=" + name}>
            {content}
          </a>
        )
      })}
    </div>
  )
}
function Spotlight() {
  const query = useData("influencers?sort=rating&limit=4")
  if (!query.data?.items?.length) return null
  return (
    <section className="spotlight">
      <div className="browse-heading">
        <h2>Meet the creators</h2>
        <span>Sorted by rating</span>
      </div>
      <div className="creator-grid">
        {query.data.items.map((c) => (
          <CreatorCard key={c.userId} creator={c} preview />
        ))}
      </div>
    </section>
  )
}
export default function Marketplace() {
  const [filter, setFilter] = useState(null),
    [page, setPage] = useState(1)
  const form = useRef(null),
    section = useRef(null)
  const query = useData(filter !== null ? "influencers?limit=8&page=" + page + "&" + filter : null)
  function search(niche) {
    if (niche) form.current.elements.namedItem("niche").value = niche
    const params = new URLSearchParams()
    for (const [k, v] of new FormData(form.current)) if (v.trim()) params.set(k, v.trim())
    setFilter(params.toString())
    setPage(1)
    requestAnimationFrame(() => section.current.scrollIntoView({ block: "start" }))
  }
  return (
    <section className="intro marketplace">
      <div className="headline">
        <span className="country">Creator marketplace · Pakistan</span>
        <h1>
          Find creators who <em>fit your brand.</em>
        </h1>
        <p>Explore portfolios, compare rates in PKR and make an offer directly.</p>
      </div>
      <form
        ref={form}
        className="finder"
        onSubmit={(e) => {
          e.preventDefault()
          search()
        }}
      >
        <label>
          Platform
          <select name="platform">
            <option value="">All platforms</option>
            {["Instagram", "TikTok", "YouTube", "Facebook"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select name="niche">
            <option value="">All categories</option>
            {niches.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          City
          <input placeholder="Anywhere in Pakistan" name="city" maxLength={120} />
        </label>
        <button type="submit">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          Search
        </button>
      </form>
      <div className="intent">
        <a href="/auth/signup.html?role=business">Post a campaign →</a>
        <a href="/auth/signup.html?role=influencer">Join as a creator →</a>
      </div>
      <div ref={section} className="browse">
        {filter === null ? (
          <>
            <div className="browse-heading">
              <h2>Explore by category</h2>
              <button
                onClick={() => {
                  form.current.reset()
                  search()
                }}
              >
                Browse all creators →
              </button>
            </div>
            <Categories onChoose={search} />
            <Spotlight />
          </>
        ) : (
          <>
            <div className="browse-heading">
              <h2>
                {query.data?.total ?? ""} {query.data?.total === 1 ? "creator" : "creators"}
              </h2>
              <button
                onClick={() => {
                  setFilter(null)
                  form.current.reset()
                  form.current.scrollIntoView({ block: "center" })
                }}
              >
                Clear search
              </button>
            </div>
            <Result query={query} empty="No matching creators yet. Try another category or city.">
              {(data) => (
                <div className="creator-grid">
                  {data.items.map((c) => (
                    <CreatorCard key={c.userId} creator={c} preview />
                  ))}
                </div>
              )}
            </Result>
            <Pager page={page} setPage={setPage} more={page * 8 < query.data?.total} />
          </>
        )}
      </div>
    </section>
  )
}

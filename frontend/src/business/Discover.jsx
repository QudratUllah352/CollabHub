import { useQueryClient, useMutation } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { Page, Result, useData, fields, paisa, money, Pager, request } from "../shared/market.jsx"

export function Portfolio({ images = [] }) {
  return images.length ? (
    <div className="folio">
      {images.map((src, i) => (
        <a key={src + i} href={src} target="_blank" rel="noreferrer">
          <img loading="lazy" src={src} alt={"Portfolio item " + (i + 1)} />
        </a>
      ))}
    </div>
  ) : null
}
function Preview({ creator }) {
  const dialog = useRef(null)
  return (
    <>
      <button className="profile-open" onClick={() => dialog.current.showModal()}>
        View profile
      </button>
      <dialog ref={dialog} className="profile-sheet" aria-label={creator.name + " profile"}>
        <header>
          <strong>Creator profile</strong>
          <button aria-label="Close profile" onClick={() => dialog.current.close()}>
            ×
          </button>
        </header>
        <CreatorCard creator={creator} detail />
        <Portfolio images={creator.portfolio} />
        <a className="profile-login" href="/auth/login.html">
          Sign in to collaborate →
        </a>
      </dialog>
    </>
  )
}
function SavedCard({ id, actions }) {
  const profile = useData("influencers/" + id)
  return profile.isError ? (
    <div className="mk-card">
      Creator unavailable<button onClick={() => actions.toggle(id)}>Remove from saved</button>
    </div>
  ) : (
    <Result query={profile}>{(c) => <CreatorCard creator={c} actions={actions} />}</Result>
  )
}
export function CreatorCard({ creator: c, detail = false, preview = false, actions }) {
  const rates = Object.values(c.pricing || {}).filter(Number.isFinite)
  const photo = c.portfolio?.[0] || c.avatar
  return (
    <article className={detail ? "mk-card" : "mk-card creator-tile"}>
      {actions && (
        <button
          className="save-heart"
          disabled={actions.pending}
          aria-label={"Save " + c.name}
          aria-pressed={actions.ids.includes(c.userId)}
          onClick={() => actions.toggle(c.userId)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z" />
          </svg>
        </button>
      )}
      {!detail &&
        (photo ? (
          <img className="cover" loading="lazy" src={photo} alt="" />
        ) : (
          <div className="cover initials">{c.name?.[0]}</div>
        ))}
      <div className="mk-row">
        {c.avatar ? (
          <img className="mk-avatar" src={c.avatar} alt="" />
        ) : (
          <span className="mk-avatar">{c.name?.[0]}</span>
        )}
        <div className="mk-grow">
          <h2>
            {c.name} {c.verified && <span className="mk-badge active">Verified creator</span>}
          </h2>
          <small>
            {[c.city, c.rating ? "★ " + c.rating.toFixed(1) : "No ratings yet"].filter(Boolean).join(" · ")}
          </small>
        </div>
      </div>
      <div className="niche-list">
        {c.niches.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      {detail && <p className="mk-copy">{c.bio}</p>}
      {c.socialAccounts.map((a) => (
        <div className="mk-row" key={a._id || a.platform + a.username}>
          <strong>
            {a.platform} · {a.username}
          </strong>
          <span>{a.followers.toLocaleString()} followers</span>
        </div>
      ))}
      {detail ? (
        Object.entries(c.pricing || {})
          .filter(([, v]) => Number.isFinite(v))
          .map(([key, value]) => (
            <div className="mk-row rate-line" key={key}>
              <span>{key}</span>
              <strong>{money(value)}</strong>
            </div>
          ))
      ) : (
        <div className="mk-row">
          <strong>{rates.length ? "From " + money(Math.min(...rates)) : "Rate on request"}</strong>
          {preview ? <Preview creator={c} /> : <a href={"creator.html?id=" + c.userId}>View profile →</a>}
        </div>
      )}
    </article>
  )
}
export default function Discover({ user }) {
  const key = "collabhub.saved." + user.id
  const [saved, setSaved] = useState(false)
  const [savedPage, setSavedPage] = useState(1)
  const client = useQueryClient()
  const favorites = useData("favorites", {
    queryFn: async () => {
      let old = []
      try {
        old = JSON.parse(localStorage.getItem(key) || "[]").filter((value) => /^[a-f0-9]{24}$/i.test(value))
      } catch {}
      for (let n = 0; n < old.length; n += 100)
        await request("favorites", "PUT", { ids: old.slice(n, n + 100), importing: true })
      if (old.length)
        try {
          localStorage.removeItem(key)
        } catch {}
      return request("favorites")
    },
  })
  const ids = favorites.data || []
  const mutation = useMutation({
    mutationFn: (id) =>
      ids.includes(id) ? request("favorites/" + id, "DELETE") : request("favorites", "PUT", { ids: [id] }),
    onSuccess: (next) => {
      client.setQueryData(["market", "favorites"], next)
      setSavedPage((p) => Math.min(p, Math.ceil(next.length / 8) || 1))
    },
  })
  const actions = { ids, toggle: (id) => mutation.mutate(id), pending: mutation.isPending || !favorites.data }
  const initial = new URLSearchParams(location.search).get("niche") || ""
  const [filters, setFilters] = useState(
    initial ? "sort=recommended&niche=" + encodeURIComponent(initial) : "",
  )
  const [page, setPage] = useState(1)
  const params = new URLSearchParams(filters)
  const recommended = !params.has("sort") || params.get("sort") === "recommended"
  if (recommended) params.delete("sort")
  params.set("page", String(page))
  params.set("limit", "10")
  const query = useData((recommended ? "recommendations?" : "influencers?") + params.toString())
  function search(e) {
    const data = fields(e)
    if (data.search) data.search = data.search.trim().replace(/^@/, "")
    if (data.maxPrice) data.maxPrice = paisa(data.maxPrice)
    setFilters(
      new URLSearchParams(Object.entries(data).filter(([, v]) => String(v).trim() !== "")).toString(),
    )
    setPage(1)
  }
  return (
    <Page user={user} title="Discover creators">
      <div className="discover-switch">
        <button aria-pressed={!saved} onClick={() => setSaved(false)}>
          Explore
        </button>
        <button aria-pressed={saved} onClick={() => setSaved(true)}>
          Saved ({ids.length})
        </button>
      </div>
      {favorites.isError && (
        <p role="alert">
          Saved creators unavailable. <button onClick={() => favorites.refetch()}>Retry</button>
        </p>
      )}
      {mutation.isError && <p role="alert">{mutation.error.message}</p>}
      {saved && favorites.data && (
        <>
          <p>Saved to your business account</p>
          <Pager page={savedPage} setPage={setSavedPage} more={savedPage * 8 < ids.length} />
          {ids.length ? (
            <div className="creator-grid">
              {ids
                .slice()
                .reverse()
                .slice((savedPage - 1) * 8, savedPage * 8)
                .map((id) => (
                  <SavedCard key={id} id={id} actions={actions} />
                ))}
            </div>
          ) : (
            <p className="mk-empty">Choose the heart on a creator to save them here.</p>
          )}
        </>
      )}
      <div className="discovery-content" hidden={saved}>
        <form className="mk-card filter-panel" onSubmit={search}>
          <label>
            Search
            <input name="search" maxLength={120} placeholder="Name, social handle or niche" />
          </label>
          <div className="mk-grid">
            <label>
              Niche
              <input name="niche" defaultValue={initial} placeholder="Food" />
            </label>
            <label>
              City
              <input name="city" placeholder="Lahore" />
            </label>
          </div>
          <details>
            <summary>Platform, audience and price</summary>
            <div className="mk-stack">
              <label>
                Platform
                <input name="platform" placeholder="Instagram" />
              </label>
              <label>
                Minimum followers
                <input type="number" min="0" name="minFollowers" />
              </label>
              <label>
                Maximum price (PKR)
                <input type="number" min="0" name="maxPrice" />
              </label>
            </div>
          </details>
          <label>
            Sort by
            <select name="sort">
              <option value="recommended">Recommended</option>
              <option value="newest">Newest</option>
              <option value="price">Lowest rate</option>
              <option value="followers">Most followers</option>
              <option value="rating">Highest rated</option>
            </select>
          </label>
          <label className="verified-filter">
            <input type="checkbox" name="verified" value="true" /> Verified creators only
          </label>
          <div className="mk-row">
            <button
              type="reset"
              onClick={(e) => {
                e.preventDefault()
                e.target.form.reset()
                e.target.form.elements.namedItem("niche").value = ""
                setFilters("")
                setPage(1)
              }}
            >
              Clear
            </button>
            <button type="submit">Find creators</button>
          </div>
        </form>
        {recommended && (
          <small>
            Recommended by category, preferred platforms and city from your business profile, then
            verification and rating.
          </small>
        )}
        <Result query={query} empty="No matching creators. Try fewer filters.">
          {(data) => (
            <>
              <h2>
                {data.total} {data.total === 1 ? "creator" : "creators"}
              </h2>
              <div className="creator-grid">
                {data.items.map((c) => (
                  <CreatorCard key={c.userId} creator={c} actions={actions} />
                ))}
              </div>
            </>
          )}
        </Result>
        <Pager page={page} setPage={setPage} more={page * 10 < query.data?.total} />
      </div>
    </Page>
  )
}

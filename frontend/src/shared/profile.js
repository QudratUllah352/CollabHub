const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")
const platforms = ["Instagram", "TikTok", "YouTube", "Facebook"]

export function bindProfile(user, profile) {
  window.lucide?.createIcons()
  const path = base + "/" + user.role + "/profile"
  const business = user.role === "business"
  const root = document.querySelector("main")
  const status = root.querySelector("#profileStatus")
  const next = root.querySelector("#nextBtn")
  const fields = [...root.querySelectorAll("[data-field]")]
  const chips = [...root.querySelectorAll("[data-niche],[data-chip-toggle]")]
  const image = root.querySelector("#profileImage")
  const gallery = root.querySelector("#gallery")
  const media = business ? "logo" : "avatar"
  const group = business ? "preferredPlatforms" : "niches"
  const portfolio = []
  let photo
  async function request(suffix, options = {}) {
    const response = await window.fetch(path + suffix, { credentials: "include", ...options })
    const data = await response.json()
    if (!response.ok) throw new Error(Object.values(data.fieldErrors || {}).join(". ") || data.message)
    return data
  }
  function busy(message) {
    status.textContent = message
    next.disabled = !!message
    root.querySelectorAll("section").forEach((el) => (el.inert = !!message))
  }
  function fail(error) {
    busy("")
    status.textContent = error.message
    status.scrollIntoView?.()
  }
  function preview(url) {
    photo = url
    image.src = url
    image.hidden = false
  }
  function add(url) {
    portfolio.push(url)
    const button = document.createElement("button")
    button.type = "button"
    button.title = "Remove image"
    const img = document.createElement("img")
    img.src = url
    img.alt = "Remove portfolio image"
    button.append(img)
    button.onclick = () => {
      portfolio.splice(portfolio.indexOf(url), 1)
      button.remove()
    }
    gallery.append(button)
  }
  busy("Loading profile…")
  queueMicrotask(() => {
    const values = { displayName: user.name, businessName: user.name, ...profile }
    for (const a of profile?.socialAccounts || []) {
      values[a.platform] = a.username
      values[a.platform + "Count"] = a.followers
    }
    for (const key of ["post", "story", "reel"]) {
      const rate = profile?.pricing?.[key]
      values[key] = rate == null ? "" : rate / 100
    }
    values.budget = (profile?.budgetRange?.max ?? 7500000) / 100
    for (const el of fields) {
      el.value = values[el.dataset.field] ?? (el.tagName === "SELECT" ? el.value : "")
      if (el.type === "range") el.dispatchEvent(new window.Event("input"))
    }
    for (const chip of chips) if (chip.getAttribute("aria-pressed") === "true") chip.click()
    for (const chip of chips) if (values[group]?.includes(chip.textContent.trim())) chip.click()
    if (values[media]) preview(values[media])
    values.portfolio?.forEach(add)
    busy("")
  })

  for (const input of root.querySelectorAll('input[type="file"]')) {
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      try {
        if (input.hasAttribute("data-gallery") && portfolio.length >= 6)
          throw new Error("Remove an image before adding another.")
        busy("Uploading…")
        const body = new window.FormData()
        body.append("image", file)
        const { url } = await request("/upload", { method: "POST", body })
        if (input.hasAttribute("data-gallery")) add(url)
        else preview(url)
        busy("")
      } catch (error) {
        fail(error)
      }
      input.value = ""
    }
  }
  return async () => {
    const data = Object.fromEntries(fields.map((el) => [el.dataset.field, el.value.trim()]))
    data[group] = chips
      .filter((c) => c.getAttribute("aria-pressed") === "true")
      .map((c) => c.textContent.trim())
    data[media] = photo
    if (business) {
      data.budgetRange = { min: 0, max: Number(data.budget) * 100 }
      delete data.budget
    } else {
      data.portfolio = portfolio
      data.age = data.age ? Number(data.age) : undefined
      data.pricing = {}
      for (const key of ["post", "story", "reel"]) {
        if (data[key]) data.pricing[key] = Math.round(Number(data[key]) * 100)
        delete data[key]
      }
      data.socialAccounts = []
      for (const platform of platforms) {
        if (data[platform])
          data.socialAccounts.push({
            platform,
            username: data[platform],
            followers: Number(data[platform + "Count"]),
          })
        delete data[platform]
        delete data[platform + "Count"]
      }
    }
    busy("Saving…")
    try {
      await request("", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      location.assign("dashboard.html")
    } catch (error) {
      fail(error)
    }
  }
}

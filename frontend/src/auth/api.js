export const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")

export async function auth(endpoint, body) {
  let response
  try {
    response = await window.fetch(base + "/auth/" + endpoint, {
      method: body ? "POST" : "GET",
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    })
  } catch {
    throw new Error("Cannot reach CollabHub. Check your connection and try again.")
  }

  const data = await response.json().catch(() => null)
  if (!data) throw new Error("The API is unavailable. Please try again shortly.")
  if (!response.ok) {
    const details = Object.values(data.fieldErrors || {}).join(". ")
    throw Object.assign(new Error(details || data.message || "Request failed"), {
      status: response.status,
      code: data.code,
    })
  }
  return data
}

export function dashboard(user) {
  if (user.role === "admin") return "/account.html"
  return "/" + user.role + "/dashboard.html"
}

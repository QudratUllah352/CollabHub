import { base } from "./auth/api.js"
let prompt
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault()
  prompt = e
})
export async function install() {
  if (window.matchMedia?.("(display-mode: standalone)").matches) return "Already installed."
  if (!prompt)
    return "Use Install app or Add to Home Screen in your browser menu. On iPhone, use Safari’s Share menu."
  const event = prompt
  prompt = null
  await event.prompt()
  return (await event.userChoice).outcome === "accepted"
    ? "Installation requested."
    : "Installation cancelled."
}
export const supported = import.meta.env.PROD && !!window.navigator.serviceWorker
if (supported) window.navigator.serviceWorker.register("/sw.js").catch(console.error)
export async function pushApi(method, body) {
  const r = await window.fetch(base + "/push", {
    method,
    credentials: "include",
    signal: AbortSignal.timeout(6000),
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  })
  if (!r.ok) throw Error("Unable to update notifications.")
  return r.json()
}
export async function disablePush() {
  if (!supported) return
  const sub = await (await window.navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription()
  if (sub) {
    await sub.unsubscribe()
    await pushApi("DELETE", { endpoint: sub.endpoint })
  }
}

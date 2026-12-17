import { useState, useEffect } from "react"
import { supported, install, disablePush, pushApi } from "./pwa.js"
export function Install() {
  const [info, set] = useState("")
  return (
    <div>
      <button
        className="bg-primary text-white rounded-md px-4 py-3"
        onClick={async () => set(await install())}
      >
        Install CollabHub
      </button>
      <p role="status">{info}</p>
    </div>
  )
}
export function PushSettings() {
  const [key, setKey] = useState(null),
    [on, setOn] = useState(false),
    [msg, set] = useState(""),
    [busy, wait] = useState(false)
  const available = supported && window.PushManager && window.Notification
  useEffect(() => {
    if (available)
      pushApi("GET")
        .then(async (data) => {
          const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
          setOn(!!sub)
          setKey(data.publicKey)
        })
        .catch((e) => set(e.message))
  }, [])
  async function toggle() {
    wait(true)
    set("")
    try {
      if (on) await disablePush()
      else {
        if ((await Notification.requestPermission()) !== "granted")
          throw Error("Allow notifications in browser settings.")
        const sub = await (
          await navigator.serviceWorker.ready
        ).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
        try {
          await pushApi("POST", sub)
        } catch (e) {
          await sub.unsubscribe()
          throw e
        }
      }
      setOn(!on)
    } catch (e) {
      set(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div>
      <button disabled={busy || (!on && !key)} className="text-primary" onClick={toggle}>
        {on ? "Disable notifications" : key ? "Enable notifications" : "Push notifications unavailable"}
      </button>
      <p role="status">{msg}</p>
    </div>
  )
}

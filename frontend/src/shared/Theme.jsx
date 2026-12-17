import { useState } from "react"
const key = "collabhub.appearance"
function preference() {
  try {
    return localStorage.getItem(key) || "system"
  } catch {
    return "system"
  }
}
function paint(value) {
  const dark =
    value === "dark" || (value === "system" && window.matchMedia?.("(prefers-color-scheme: dark)")?.matches)
  document.documentElement.dataset.theme = dark ? "dark" : "light"
}
export function setupTheme() {
  paint(preference())
  window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => paint(preference()))
}
export function Theme() {
  const [mode, setMode] = useState(preference)
  return (
    <label className="appearance">
      Theme
      <select
        value={mode}
        onChange={(e) => {
          const value = e.target.value
          setMode(value)
          paint(value)
          try {
            localStorage.setItem(key, value)
          } catch {
            /* Session only when storage is disabled. */
          }
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  )
}
export function Access({ children }) {
  return (
    <div className="access-layout">
      <aside>
        <a href="/">
          <img src="/icon-192.png" alt="" /> CollabHub
        </a>
        <div className="access-photos" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div>
          <strong>One place for your next collaboration.</strong>
          <p>From the first offer to final approval, keep your briefs, messages and payments together.</p>
        </div>
      </aside>
      <div className="access-form">
        <Theme />
        {children}
      </div>
    </div>
  )
}

import {disablePush} from "../pwa.js"
import { useState } from "react"
import { auth, dashboard } from "./api.js"

async function requestLink(endpoint, payload) {
  const result = await auth(endpoint, payload)
  if (result.emailDelivery === "console") {
    window.sessionStorage.setItem("emailDelivery", "console")
  } else {
    window.sessionStorage.removeItem("emailDelivery")
  }
  return result
}

export function useAuthForm(action) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new window.FormData(form))
    const email = fields.email?.trim()
    const { name, password, confirm } = fields
    setPending(true)
    setError("")
    setMessage("")
    try {
      if (confirm !== undefined && password !== confirm) throw new Error("Passwords do not match.")
      const token = new URLSearchParams(location.search).get("token")
      switch (action) {
        case "register":
          await requestLink(action, { name, email, password, role: form.dataset.account })
          window.sessionStorage.setItem("verifyEmail", email)
          return location.assign("/auth/verify.html")
        case "login": {
          const { user } = await auth(action, { email, password })
          return location.replace(dashboard(user))
        }
        case "verify-email": {
          const { user } = await auth(action, { token })
          window.sessionStorage.removeItem("verifyEmail")
          return location.replace("/" + user.role + "/profile.html")
        }
        case "forgot-password":
          await requestLink(action, { email })
          window.sessionStorage.setItem("resetEmail", email)
          return location.assign("/auth/inbox.html")
        case "reset-password":
          if (!token) throw new Error("Open the reset link in your email to set a new password.")
          await auth(action, { token, password })
          window.sessionStorage.removeItem("resetEmail")
          return location.replace("/auth/login.html?reset=success")
        case "resend-verification":
        case "resend-reset": {
          const request = action === "resend-reset" ? "forgot-password" : action
          const result = await requestLink(request, { email })
          setMessage(result.message)
          break
        }
        case "logout":
          await disablePush().catch(()=>{})
          await auth(action, {})
          return location.replace("/auth/login.html")
      }
    } catch (err) {
      if (err.code === "EMAIL_NOT_VERIFIED") {
        window.sessionStorage.setItem("verifyEmail", email)
        return location.assign("/auth/verify.html")
      }
      setError(err.message)
    } finally {
      setPending(false)
    }
  }
  const feedback = error ? (
    <p role="alert" className="text-red-700">
      {error}
    </p>
  ) : pending || message ? (
    <p role="status">{pending ? "Please wait..." : message}</p>
  ) : null
  return { submit, pending, feedback }
}

export function SignOut() {
  const { submit, pending, feedback } = useAuthForm("logout")
  return (
    <form onSubmit={submit} className="text-sm text-primary">
      <button type="submit" disabled={pending} className="whitespace-nowrap py-2">
        Log out
      </button>
      {feedback}
    </form>
  )
}

import { useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { io } from "socket.io-client"
import { base } from "../auth/api.js"
import {
  Page,
  List,
  Result,
  Pager,
  recordId,
  useAction,
  Feedback,
  useData,
  fields,
  request,
} from "../shared/market.jsx"

function contact(c, user) {
  const i = c.participants.findIndex((id) => id !== user.id)
  return { id: c.participants[i], name: c.participantNames[i] || "Member" }
}
function Avatar({ name }) {
  return (
    <span aria-hidden="true" className="contact-avatar">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}
function Thread({ id, user, socket, typing, online, live }) {
  const [page, setPage] = useState(1)
  const [empty, setEmpty] = useState(false)
  const [readError, setReadError] = useState(false)
  const container = useRef()
  const timer = useRef()
  const path = "conversations/" + id
  const thread = useData(path)
  const history = useData(path + "/messages?page=" + page + "&limit=30", {
    refetchInterval: live ? false : 15000,
  })
  const action = useAction()
  const latest = history.data?.[0]?._id
  useEffect(() => {
    if (!latest || page !== 1) return
    if (container.current) container.current.scrollTop = container.current.scrollHeight
    if (!history.data.some((m) => m.sender !== user.id && !m.readAt)) return
    function markRead() {
      if (document.visibilityState === "hidden") return
      document.removeEventListener("visibilitychange", markRead)
      request(path + "/read", "PATCH")
        .then(() => setReadError(false))
        .catch(() => setReadError(true))
    }
    document.addEventListener("visibilitychange", markRead)
    markRead()
    return () => document.removeEventListener("visibilitychange", markRead)
  }, [latest, page])
  function indicate(active) {
    clearTimeout(timer.current)
    if (socket.current?.connected) socket.current.emit("typing", { conversationId: id, typing: active })
    if (active) timer.current = setTimeout(() => indicate(false), 1800)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  function submit(e) {
    const form = e.currentTarget
    const { text, url, file } = fields(e)
    if (!text.trim() && !url.trim() && !file?.size) {
      setEmpty(true)
      return
    }
    setEmpty(false)
    indicate(false)
    action.mutate(
      {
        path: path + "/messages",
        body: file?.size ? new window.FormData(form) : { text: text.trim(), attachments: url ? [url] : [] },
      },
      {
        onSuccess: () => {
          form.reset()
          form.querySelector("details").open = false
          setPage(1)
        },
      },
    )
  }
  return (
    <Result query={thread}>
      {(c) => {
        const other = contact(c, user)
        return (
          <section className="mk-card chat-thread">
            <div className="mk-row">
              <Avatar name={other.name} />
              <h2 className="mk-grow">{other.name}</h2>
              <small className={live && online[other.id] ? "present" : ""}>
                {typing
                  ? "Typing…"
                  : live && online[other.id]
                    ? "Online"
                    : live
                      ? "Offline"
                      : "Reconnecting…"}
              </small>
            </div>
            {c.campaignTitle && <strong>{c.campaignTitle}</strong>}
            <Pager page={page} setPage={setPage} more={history.data?.length === 30} />
            <Result query={history} empty="Start the conversation below.">
              {(rows) => (
                <div
                  ref={container}
                  className="mk-chat"
                  role="log"
                  aria-label="Message history"
                  aria-live="polite"
                >
                  {[...rows].reverse().map((m) => (
                    <article key={m._id} className={m.sender === user.id ? "mine" : ""}>
                      {m.text}
                      {m.file && (
                        <div>
                          <a href={base + "/" + path + "/files/" + m.file.id}>
                            Download {m.file.name} · {Math.ceil(m.file.size / 1024)} KB
                          </a>
                        </div>
                      )}
                      {m.attachments.map((url, i) => (
                        <div key={i}>
                          <a href={url} rel="noreferrer" target="_blank">
                            Attachment {i + 1} · {new URL(url).hostname} ↗
                          </a>
                        </div>
                      ))}
                      <time>
                        {new Date(m.createdAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                        {m.sender === user.id && m.readAt ? " · Read" : ""}
                      </time>
                    </article>
                  ))}
                </div>
              )}
            </Result>
            {readError && <small>Couldn’t mark messages as read.</small>}
            <form className="composer" onSubmit={submit}>
              <label>
                Message
                <textarea
                  name="text"
                  rows={2}
                  placeholder="Write a message…"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault()
                      e.currentTarget.form.requestSubmit()
                    }
                  }}
                  maxLength={4000}
                  disabled={action.isPending}
                  onChange={() => indicate(true)}
                  onBlur={() => indicate(false)}
                />
              </label>
              <details>
                <summary>Attach a file or link</summary>
                <label>
                  Image or PDF · 5 MB maximum
                  <input
                    name="file"
                    type="file"
                    disabled={action.isPending}
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) =>
                      e.target.setCustomValidity(
                        e.target.files[0]?.size > 5242880 ? "Choose a file up to 5 MB." : "",
                      )
                    }
                  />
                </label>
                <label>
                  Attachment URL
                  <input
                    disabled={action.isPending}
                    name="url"
                    maxLength={2048}
                    placeholder="https://"
                    type="url"
                  />
                </label>
              </details>
              {empty && <small role="alert">Enter a message, upload a file or attach a link.</small>}
              <button type="submit" disabled={action.isPending}>
                Send
              </button>
              <Feedback action={action} />
            </form>
          </section>
        )
      }}
    </Result>
  )
}
function Inbox({ user }) {
  const id = recordId()
  const client = useQueryClient()
  const socket = useRef()
  const [live, setLive] = useState(false)
  const [online, setOnline] = useState({})
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    if (!user.id) return
    const s = io(new URL(base, window.location.href).origin, { withCredentials: true })
    socket.current = s
    let timer
    const refresh = () =>
      client.invalidateQueries({
        predicate: (q) => q.queryKey[0] === "market" && /^(conversations|notifications)/.test(q.queryKey[1]),
      })
    s.on("connect", () => {
      setLive(true)
      refresh()
    })
    s.on("disconnect", () => {
      setLive(false)
      setOnline({})
    })
    s.on("presence", (p) => setOnline((prev) => ({ ...prev, [p.userId]: p.online })))
    s.on("message", refresh)
    s.on("messagesRead", ({ conversationId }) => {
      if (conversationId === id)
        client.invalidateQueries({
          queryKey: ["market", "conversations/" + id + "/messages?page=1&limit=30"],
        })
    })
    s.on("typing", (p) => {
      if (p.conversationId === id) {
        setTyping(p.typing)
        clearTimeout(timer)
        timer = setTimeout(() => setTyping(false), 3500)
      }
    })
    return () => {
      clearTimeout(timer)
      s.disconnect()
    }
  }, [id, user.id, client])
  return (
    <Page user={user} title="Messages" back={id ? "/messages.html" : undefined}>
      <a id="home" href={user.role + "/dashboard.html"}>
        Return to dashboard
      </a>
      {!live && <small role="status">Live updates disconnected. You can still send messages.</small>}
      <div className={"mailbox" + (id ? " is-open" : "")}>
        <aside className="mk-stack contact-list">
          <h2>Conversations</h2>
          <List path="conversations" empty="No conversations yet. Start one from a profile or campaign.">
            {(c) => {
              const other = contact(c, user)
              return (
                <a
                  className="mk-card contact"
                  aria-current={id === c._id ? "page" : undefined}
                  href={"?id=" + c._id}
                >
                  <Avatar name={other.name} />
                  <div>
                    <div className="mk-row">
                      <strong>{other.name}</strong>
                      <small>
                        {online[other.id] ? "Online" : new Date(c.updatedAt).toLocaleDateString()}
                      </small>
                    </div>
                    <small>{c.campaignTitle || "Direct message"}</small>
                  </div>
                </a>
              )
            }}
          </List>
        </aside>
        {id ? (
          <Thread {...{ user, id, socket, typing, online, live }} />
        ) : (
          <div className="choose-chat">
            <strong>Open a conversation</strong>
            <p>Select a contact to see your messages and shared links.</p>
          </div>
        )}
      </div>
    </Page>
  )
}
export default function Messages({ user }) {
  return user.role === "admin" ? (
    <main>
      <a href="/account.html">Return to admin account</a>
    </main>
  ) : (
    <Inbox user={user} />
  )
}

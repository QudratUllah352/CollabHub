import { useState, useRef } from "react"
import { CampaignCard } from "../shared/CampaignCard.jsx"
import { Page, Result, Feedback, useAction, useData, recordId, fields, paisa, go } from "../shared/market.jsx"
const steps = ["Brief", "Audience", "Budget", "Review"]
const options = [
  ["platforms", "Platforms", ["Instagram", "TikTok", "YouTube", "Facebook"]],
  ["contentTypes", "Content types", ["Reel", "Story", "Post", "Video"]],
  ["targetNiches", "Target niches", ["Food", "Fashion", "Travel", "Fitness"]],
]
function tags(value) {
  return value
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
}
function read(values) {
  const data = { ...values }
  for (const [name] of options) data[name] = tags(data[name])
  if (data.budget) data.budget = paisa(data.budget)
  else delete data.budget
  if (data.deadline) data.deadline = new Date(data.deadline + "T23:59:59").toISOString()
  else delete data.deadline
  return data
}
function localDay(value) {
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
function Editor({ campaign: c = {} }) {
  const [step, setStep] = useState(0)
  const [preview, setPreview] = useState({
    status: "active",
    visibility: "public",
    platforms: [],
    targetNiches: [],
    contentTypes: [],
    ...c,
  })
  const action = useAction()
  const heading = useRef(null)
  const active = preview.status === "active"
  function update(form) {
    setPreview(read(Object.fromEntries(new window.FormData(form))))
  }
  function navigate(next) {
    setStep(next)
    window.setTimeout(() => heading.current?.focus())
  }
  function save(e) {
    const values = fields(e)
    const form = e.currentTarget
    const data = read(values)
    setPreview(data)
    for (const input of form.querySelectorAll("input,textarea")) {
      const isTag = options.some(([key]) => key === input.name)
      const v = data[input.name]
      const missing = input.name === "title" || (data.status === "active" && input.name !== "targetNiches")
      const empty = isTag ? !v.length : !input.value.trim()
      input.setCustomValidity(
        missing && empty
          ? "Complete this field to continue."
          : isTag && (v.length > 30 || v.some((t) => t.length > 120))
            ? "Enter up to 30 items of 120 characters each."
            : "",
      )
      const group = Number(input.closest("fieldset").dataset.step)
      if (group <= step && !input.checkValidity()) {
        if (group !== step) navigate(group)
        window.setTimeout(() => input.reportValidity())
        return
      }
    }
    if (step < 3) {
      navigate(step + 1)
      return
    }
    if (c._id) {
      if (!values.budget) data.budget = null
      if (!values.deadline) data.deadline = null
    }
    action.mutate(
      { path: c._id ? "campaigns/" + c._id : "campaigns", method: c._id ? "PUT" : "POST", body: data },
      { onSuccess: (row) => go("campaign.html?id=" + row._id) },
    )
  }
  return (
    <form className="builder" onSubmit={save} noValidate onChange={(e) => update(e.currentTarget)}>
      <ol className="step-track">
        {steps.map((name, i) => (
          <li key={name} aria-current={step === i ? "step" : undefined} className={step > i ? "passed" : ""}>
            <span>{step > i ? "✓" : i + 1}</span>
            {name}
          </li>
        ))}
      </ol>
      <div className="mk-card builder-body">
        <small>Step {step + 1} of 4</small>
        <h2 tabIndex={-1} ref={heading}>
          {
            [
              "Tell creators about your campaign",
              "Choose your audience and content",
              "Set your budget and timeline",
              "Review your campaign",
            ][step]
          }
        </h2>
        <fieldset hidden={step !== 0} data-step="0">
          <label>
            Campaign title
            <input
              required
              name="title"
              maxLength={120}
              defaultValue={c.title}
              placeholder="Give your campaign a clear name"
            />
          </label>
          <label>
            Status
            <select name="status" defaultValue={c.status || "active"}>
              {["active", "draft", "paused", "completed", "cancelled"].map((s) => (
                <option key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <small>
            {active
              ? "Complete all required fields to publish. Choose Draft to finish later."
              : "Only a title is required for an unpublished campaign."}
          </small>
          <label>
            Brief
            <textarea
              required={active}
              name="description"
              maxLength={4000}
              rows={5}
              defaultValue={c.description}
              placeholder="Describe your brand, the deliverables and what the creator should include."
            />
          </label>
          <label>
            Goal
            <input
              required={active}
              name="goal"
              defaultValue={c.goal}
              maxLength={120}
              placeholder="What should this campaign achieve?"
            />
          </label>
        </fieldset>
        <fieldset hidden={step !== 1} data-step="1">
          <p>Choose suggestions or enter your own, separated by commas.</p>
          {options.map(([name, label, suggestions]) => (
            <div key={name}>
              <label>
                {label}
                {name === "targetNiches" ? " (optional)" : ""}
                <input
                  required={active && name !== "targetNiches"}
                  name={name}
                  defaultValue={c[name]?.join(", ")}
                  placeholder={suggestions.slice(0, 2).join(", ")}
                />
              </label>
              <div className="suggestions">
                {suggestions.map((tag) => {
                  const chosen = preview[name].some((t) => t.toLowerCase() === tag.toLowerCase())
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={chosen}
                      onClick={(e) => {
                        const form = e.currentTarget.form
                        const field = form.elements.namedItem(name)
                        const current = tags(field.value)
                        field.value = (
                          chosen
                            ? current.filter((t) => t.toLowerCase() !== tag.toLowerCase())
                            : [...current, tag]
                        ).join(", ")
                        update(form)
                      }}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </fieldset>
        <fieldset hidden={step !== 2} data-step="2">
          <label>
            Budget (PKR)
            <input
              name="budget"
              type="number"
              required={active}
              min="0.01"
              step=".01"
              defaultValue={c.budget / 100 || ""}
            />
          </label>
          <label>
            Deadline
            <input
              name="deadline"
              type="date"
              required={active}
              min={active ? localDay(Date.now()) : undefined}
              defaultValue={c.deadline ? localDay(c.deadline) : ""}
            />
          </label>
          <label>
            Visibility
            <select name="visibility" defaultValue={c.visibility}>
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </label>
          <small>
            {preview.visibility === "private"
              ? "Hidden from public campaign discovery."
              : "Visible in Explore while active and before the deadline."}
          </small>
        </fieldset>
        {step === 3 && (
          <>
            <CampaignCard detail campaign={preview} />
            <p>
              {active && preview.visibility === "public"
                ? "Saving will make this campaign public."
                : "Saving will keep this campaign out of public discovery."}
            </p>
          </>
        )}
        <Feedback action={action} />
        <div className="builder-controls">
          {step > 0 && (
            <button type="button" disabled={action.isPending} onClick={() => navigate(step - 1)}>
              Back
            </button>
          )}
          <button type="submit" disabled={action.isPending}>
            {action.isPending
              ? "Saving…"
              : step === 3
                ? "Save campaign"
                : step === 2
                  ? "Review campaign"
                  : "Continue"}
          </button>
        </div>
      </div>
      {step !== 3 && (
        <aside className="preview-brief">
          <h2>Live preview</h2>
          <CampaignCard detail campaign={{ ...preview, title: preview.title || "Your campaign title" }} />
        </aside>
      )}
    </form>
  )
}
export default function Create({ user }) {
  const id = recordId()
  const query = useData(id && "campaigns/" + id)
  return (
    <Page
      user={user}
      title={id ? "Edit campaign" : "New campaign"}
      back={id ? "campaign.html?id=" + id : "campaigns.html"}
    >
      {id ? <Result query={query}>{(c) => <Editor campaign={c} />}</Result> : <Editor />}
    </Page>
  )
}

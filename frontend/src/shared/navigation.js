export function navigate(event) {
  const control = event.currentTarget
  if (
    event.type === "click" &&
    event.target.closest("button,a,input,select,textarea,label,article[data-go]") !== control
  )
    return
  event.preventDefault()
  const { next, go } = control.dataset
  if (next === "signup")
    return location.assign(
      "signup.html?role=" + document.querySelector('[data-role][aria-checked="true"]').dataset.role,
    )
  location.assign(go)
}

export function openCard(event) {
  if (event.target === event.currentTarget && event.key === "Enter") navigate(event)
}

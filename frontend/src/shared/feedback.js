let timer
export function toast(text) {
  let node = document.getElementById("toast")
  if (!node) {
    node = document.createElement("div")
    node.id = "toast"
    node.setAttribute("role", "status")
    document.body.append(node)
  }
  node.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => node.remove(), 3200)
}
export function confirmAction(message) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog")
    dialog.className = "confirm-box"
    dialog.setAttribute("aria-labelledby", "confirm-title")
    dialog.innerHTML =
      '<h2 id="confirm-title">Confirm action</h2><p></p><div><button autofocus>Cancel</button><button data-confirm>Confirm</button></div>'
    dialog.querySelector("p").textContent = message
    const previous = document.activeElement
    const finish = (ok) => {
      dialog.remove()
      previous?.focus()
      resolve(ok)
    }
    dialog.querySelector("button").onclick = () => finish(false)
    dialog.querySelector("[data-confirm]").onclick = () => finish(true)
    dialog.oncancel = () => finish(false)
    document.body.append(dialog)
    if (dialog.showModal) dialog.showModal()
    else dialog.open = true
  })
}

import { readFileSync, writeFileSync } from "node:fs"
const groups = [
  [
    "Marketplace",
    [
      ["landing", "Creator discovery"],
      ["nightHome", "Discovery in dark mode"],
    ],
  ],
  [
    "Getting started",
    [
      ["signupbusiness", "Business registration"],
      ["nightLogin", "Sign in"],
    ],
  ],
  [
    "Mobile onboarding",
    [
      ["onboarding", "Introduction"],
      ["signupinfluencer", "Creator registration"],
      ["profilebusiness", "Business profile"],
      ["profileinfluencer", "Creator profile"],
    ],
  ],
  [
    "Workspaces",
    [
      ["business1440", "Business overview"],
      ["influencer1440", "Creator overview"],
      ["nightDashboard", "Business overview in dark mode"],
      ["builder", "Campaign builder"],
    ],
  ],
  [
    "Collaboration",
    [
      ["pitch", "New offer"],
      ["offers", "Negotiation"],
      ["jobs", "Job progress"],
      ["wallet", "Wallet"],
    ],
  ],
  [
    "Conversations and administration",
    [
      ["thread", "Inbox"],
      ["admin", "Admin overview"],
    ],
  ],
  [
    "Mobile navigation",
    [
      ["business390", "Business dashboard"],
      ["influencer390", "Creator dashboard"],
      ["mobileChat", "Conversation"],
      ["adminNight", "Admin in dark mode"],
    ],
  ],
]
const sections = groups
  .map(
    ([title, items]) =>
      "<section><h2>" +
      title +
      '</h2><div class="' +
      (items.length === 4 && title !== "Workspaces" ? "phones" : "wide") +
      '">' +
      items
        .map(([file, label]) => {
          const png = readFileSync(new URL("../dist/" + file + ".png", import.meta.url))
          return (
            '<figure><button aria-label="Enlarge ' +
            label +
            '"><img alt="' +
            label +
            '" src="data:image/png;base64,' +
            png.toString("base64") +
            '"></button><figcaption>' +
            label +
            "</figcaption></figure>"
          )
        })
        .join("") +
      "</div></section>",
  )
  .join("")
writeFileSync(
  new URL("../../CollabHub-UI.html", import.meta.url),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CollabHub · Design review</title>
<style>*{box-sizing:border-box}body{font:16px/1.5 system-ui;color:#23243c;background:#f6f6fb;margin:auto;max-width:1370px;padding:4vw}h1{font-size:clamp(34px,5vw,68px);letter-spacing:-.06em;margin:0}h1 span{color:#6442df}h2{letter-spacing:-.035em;margin-top:46px}p{color:#565776}.wide,.phones{display:grid;gap:22px;grid-template-columns:repeat(2,minmax(0,1fr))}.phones{grid-template-columns:repeat(4,minmax(0,1fr))}figure{margin:0}figcaption{font-weight:600;margin-top:10px}button{color:inherit;border:0;cursor:zoom-in;width:100%;padding:0;border-radius:16px;overflow:hidden;display:block;box-shadow:0 5px 19px #20114313}button:hover{outline:3px solid #9b87fc}img{display:block;width:100%}dialog{border:0;padding:0;max-width:96vw;border-radius:14px;cursor:zoom-out}dialog img{width:auto;max-width:96vw;max-height:90vh}dialog::backdrop{background:#101125bf}@media(max-width:760px){.wide{grid-template-columns:1fr}.phones{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}</style>
<h1>Collab<span>Hub</span></h1><p>Design review · Screenshots from test accounts using simulated payments. Select any screen to enlarge it.</p>${sections}
<dialog aria-label="Expanded screenshot"><img alt=""></dialog><script>const dialog=document.querySelector('dialog');document.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{dialog.firstChild.src=btn.firstChild.src;dialog.firstChild.alt=btn.firstChild.alt;dialog.showModal()});dialog.onclick=()=>dialog.close()</script></html>`,
)

import { createInterface } from "node:readline/promises"
import { chromium, firefox, webkit } from "playwright-core"
import { createRequire } from "node:module"
import { randomUUID } from "node:crypto"
import { once } from "node:events"
import assert from "node:assert/strict"
import { preview } from "vite"
const backend = createRequire(new URL("../../backend/package.json", import.meta.url))
const { MongoMemoryReplSet } = backend("mongodb-memory-server")
const db = await MongoMemoryReplSet.create({
  replSet: { count: 1 },
  binary: process.platform === "win32" ? { version: "7.0.14" } : {},
})
let server, site, browser, sockets
const log = console.log
const manual = process.argv.includes("--manual")
  ? createInterface({ input: process.stdin, output: process.stdout })
  : null
async function inspect(page) {
  if (!manual) return
  log((await page.locator("body").innerText()).slice(0, 550))
  await manual.question("Enter to continue ")
}
try {
  const base = "http://127.0.0.1:5179"
  Object.assign(process.env, {
    CLIENT_URL: base,
    JWT_SECRET: randomUUID(),
    NODE_ENV: "test",
    PAYMENT_MODE: "mock",
    SMTP_HOST: "",
    MONGODB_URI: db.getUri("browser_test"),
  })
  const { createApp } = await import("../../backend/dist/app.js")
  await backend("mongoose").connect(process.env.MONGODB_URI)
  const app = createApp()
  const { attachChat } = await import("../../backend/dist/market/chat.js")
  server = app.listen(0, "127.0.0.1")
  sockets = attachChat(server)
  app.set("io", sockets)
  if (!server.listening) await once(server, "listening")
  const api = "http://127.0.0.1:" + server.address().port
  site = await preview({
    preview: {
      host: "127.0.0.1",
      port: 5179,
      strictPort: true,
      proxy: { "/api": api, "/socket.io": { target: api, ws: true } },
    },
  })
  const channel = process.env.BROWSER_CHANNEL || "chrome"
  const engine = channel === "firefox" ? firefox : channel === "webkit" ? webkit : chromium
  browser = await engine.launch({ ...(engine === chromium ? { channel } : {}), headless: true })
  let link
  console.log = (...args) => {
    const url = String(args[0]).match(/http:\/\/127.0.0.1:5179\/auth\/verify.html\?token=\w+/)
    if (url) link = url[0]
  }
  async function fill(p, fields) {
    for (const [k, v] of Object.entries(fields)) await p.locator('[name="' + k + '"]').fill(v)
  }
  const click = (p, label) => p.getByRole("button", { name: label, exact: true }).first().click()
  async function checkScreen(p, name, width = 390) {
    const previous = p.viewportSize()
    await p.setViewportSize({ width, height: 900 })
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {})),
      )
    })
    const excess = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (process.env.REVIEW) await p.screenshot({ path: "dist/" + name + ".png" })
    assert.equal(excess, 0, name + " horizontal overflow")
    await p.setViewportSize(previous)
  }
  async function signup(role) {
    const p = await browser.newPage({ baseURL: base })
    p.setDefaultTimeout(7000)
    p.on("pageerror", (e) => log(e.message))
    p.on("response", (r) => {
      if (r.status() >= 400 && r.url().includes("/api/")) log(r.status(), new URL(r.url()).pathname)
    })
    await p.goto("/auth/signup.html?role=" + role)
    await p.locator("#roleChip").waitFor()
    await checkScreen(p, "signup" + role, role === "business" ? 1440 : 320)
    const password = randomUUID() + "Pp1"
    await fill(p, { name: role + " Example", email: role + "@example.com", password, confirm: password })
    await p.locator("input[type=checkbox]").check()
    await p.locator("button[type=submit]").click()
    await p.waitForURL("**/auth/verify.html")
    await p.locator("main").waitFor()
    await p.goto(link)
    await p.locator("form button").first().click()
    await p.waitForURL("**/" + role + "/profile.html")
    await p.locator("#stepLabel").waitFor()
    await checkScreen(p, "profile" + role, 320)
    for (let n = 0; n < (role === "business" ? 2 : 3); n++) {
      if (role === "influencer" && n === 1) await p.locator('[data-field="Instagram"]').fill("creator_test")
      await p.locator("#nextBtn").click()
    }
    await p.locator("#nextBtn").click()
    await p.waitForURL("**/dashboard.html")
    await p.locator(".summary").waitFor()
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 })
      const layout = await p.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        nav: document.querySelector("nav").getBoundingClientRect().width,
        overlap: [...document.querySelectorAll("nav a")].some((el) => el.scrollWidth > el.clientWidth + 1),
      }))
      log(role, width, layout)
      assert.equal(layout.overflow, 0)
      assert.equal(layout.overlap, false)
      if (process.env.REVIEW && (width === 1440 || width === 390))
        await p.screenshot({ path: "dist/" + role + width + ".png" })
    }
    await p.setViewportSize({ width: role === "business" ? 1440 : 390, height: 900 })
    if (role === "influencer") {
      await p.locator(".mobile-more").click()
      await p.locator('#account-panel a[href="/influencer/wallet.html"]').waitFor()
    } else await p.locator(".account-trigger").click()
    await p.locator("#account-panel").waitFor()
    await p.keyboard.press("Escape")
    await p.locator("#account-panel").waitFor({ state: "hidden" })
    await p.locator(".bell-trigger").click()
    await p.locator(".alert-options button").last().click()
    await p.locator("#alerts-panel .mk-empty").waitFor({ timeout: 5000 })
    await p.keyboard.press("Escape")
    log("signed up", role)
    return p
  }
  const home = await browser.newPage({ baseURL: base })
  for (const width of [320, 390, 768, 1024, 1440]) {
    await home.setViewportSize({ width, height: 900 })
    await home.goto("/")
    await home.locator(".intro").waitFor()
    const excess = await home.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    log("landing", width, excess)
    assert.equal(excess, 0)
    if (process.env.REVIEW && width === 1440) await home.screenshot({ path: "dist/landing.png" })
  }
  await home.close()
  const i = await signup("influencer"),
    b = await signup("business")
  const visitor = await browser.newPage({ baseURL: base })
  await visitor.goto("/")
  await visitor.locator(".spotlight .profile-open").first().click()
  await visitor.locator("dialog.profile-sheet[open]").waitFor()
  await visitor.keyboard.press("Escape")
  await visitor.locator(".finder button").click()
  await visitor.locator(".creator-tile").first().waitFor({ timeout: 6000 })
  await visitor.locator(".browse-heading button").click()
  await visitor.locator(".category-gallery button").first().click()
  await visitor.getByText("Clear search").waitFor()
  await visitor.goto("/auth/onboarding.html")
  await visitor.locator("#nextBtn").click()
  await visitor.locator("#slide-1").waitFor()
  await checkScreen(visitor, "onboarding", 320)
  await visitor.locator("[role=tab][aria-selected=true]").press("ArrowRight")
  await visitor.locator("#slide-2").waitFor()
  await visitor.locator(".appearance select").selectOption("dark")
  await visitor.goto("/auth/login.html")
  await visitor.locator("#login-password").waitFor()
  assert.equal(await visitor.locator("html").getAttribute("data-theme"), "dark")
  await checkScreen(visitor, "nightLogin", 1280)
  await visitor.goto("/")
  await visitor.locator(".finder").waitFor()
  await checkScreen(visitor, "nightHome", 1440)
  await visitor.close()
  await b.locator(".account-trigger").click()
  await b.locator(".appearance select").selectOption("dark")
  await b.keyboard.press("Escape")
  await checkScreen(b, "nightDashboard", 1280)
  await inspect(b)
  await b.goto("/business/create.html")
  await b.locator(".builder").waitFor()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await b.setViewportSize({ width, height: 900 })
    assert.equal(await b.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  }
  if (process.env.REVIEW) await b.screenshot({ path: "dist/builder.png" })
  await click(b, "Continue")
  await b.locator("input[name=title]").waitFor()

  await fill(b, {
    title: "Chrome launch",
    goal: "Reach",
    description: "Recipe",
  })
  await click(b, "Continue")
  await click(b, "Instagram")
  await click(b, "Reel")
  await click(b, "Continue")
  await fill(b, {
    budget: "5000",
    deadline: "2099-11-11",
  })
  await click(b, "Review campaign")
  await b.locator(".builder-body .brief").waitFor()
  await click(b, "Save campaign")
  await b.waitForURL("**/campaign.html?id=*")
  log("campaign created")
  await b.goto("/business/campaigns.html")
  await fill(b, { search: "Chrome launch" })
  await click(b, "Apply filters")
  await b.locator(".campaign-results .brief").first().waitFor()
  await b.locator("select[name=status]").selectOption("draft")
  await click(b, "Apply filters")
  await b.locator(".campaign-results .mk-empty").waitFor()
  await click(b, "Reset")
  await b.locator(".campaign-results .brief h2 a").first().click()
  await b.locator("main h2").first().waitFor()
  await inspect(b)
  await i.goto("/influencer/explore.html")
  await fill(i, { platform: "Instagram" })
  await click(i, "Apply filters")
  await i.locator(".campaign-results .brief").waitFor()
  await fill(i, { platform: "TikTok" })
  await click(i, "Apply filters")
  await i.locator(".campaign-results .mk-empty").waitFor()
  await b.goto("/business/create.html")
  await b.setViewportSize({ width: 320, height: 900 })
  await fill(b, { title: "Draft plan" })
  await b.locator("select[name=status]").selectOption("draft")
  for (const label of ["Continue", "Continue", "Review campaign", "Save campaign"]) {
    assert.equal(await b.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await click(b, label)
  }
  await b.getByText("Edit campaign", { exact: true }).click()
  await fill(b, { title: "Updated draft" })
  for (const label of ["Continue", "Continue", "Review campaign", "Save campaign"]) await click(b, label)
  await b.waitForURL("**/campaign.html?id=*")
  await b.locator("main h2").filter({ hasText: "Updated draft" }).waitFor()
  await b.setViewportSize({ width: 1440, height: 900 })
  log("draft creation, editing and creator filters passed")
  await i.goto("/account.html")
  await click(i, "Request verification")
  await i.getByText(/awaiting administrator review/).waitFor()
  await b.goto("/business/discover.html")
  await b.locator('input[name="search"]').fill("creator_test")
  await click(b, "Find creators")
  await b.locator(".save-heart").first().waitFor()
  await checkScreen(b, "discover", 320)
  await b.locator(".save-heart").first().click()
  await b.getByRole("button", { name: "Saved (1)" }).waitFor()
  await b.evaluate(() => localStorage.clear())
  await b.reload()
  await b.getByRole("button", { name: "Saved (1)" }).waitFor()
  const favoriteId = (await (await b.request.get("/api/favorites")).json())[0]
  await b.locator(".save-heart").first().click()
  await b.getByRole("button", { name: "Saved (0)" }).waitFor()
  const businessUser = (await (await b.request.get("/api/auth/me")).json()).user
  await b.evaluate(
    ([user, id]) => localStorage.setItem("collabhub.saved." + user, JSON.stringify([id])),
    [businessUser.id, favoriteId],
  )
  await b.reload()
  await b.getByRole("button", { name: "Saved (1)" }).click()
  await b.locator('a[href^="creator.html?id="]:visible').first().click()
  await b.locator('a[href^="offer.html?id="]').click()
  const counter = channel === "msedge" || channel === "webkit"
  await fill(b, { price: counter ? "3000" : "3500", deadline: "2099-11-10" })
  await checkScreen(b, "pitch", 320)
  await click(b, "Send offer")
  await b.waitForURL("**/messages.html?id=*")
  await b.locator(".composer textarea").fill("Could you share a first draft?")
  await b.locator(".composer summary").click()
  await b.locator(".composer input[type=file]").setInputFiles("dist/icon-192.png")
  await b.locator(".composer input[type=url]").fill("https://example.com/brief")
  await click(b, "Send")
  await b.locator(".mk-chat article.mine").filter({ hasText: "first draft" }).waitFor()
  await checkScreen(b, "thread", 1280)
  await i.goto("/messages.html")
  await i.locator(".contact").first().click()
  await i.getByText("Attachment 1", { exact: false }).first().waitFor()
  const fileHref = await i.locator(".mk-chat a").filter({ hasText: "Download" }).first().getAttribute("href")
  const download = await i.request.get(fileHref)
  assert.equal(download.status(), 200)
  assert.equal((await download.body()).subarray(0, 4).toString("hex"), "89504e47")
  const outsider = await browser.newPage({ baseURL: base })
  assert.equal((await outsider.request.get(fileHref)).status(), 401)
  await outsider.close()
  await i.locator(".chat-thread").getByText("Online", { exact: true }).waitFor()
  await b.locator(".mine time").filter({ hasText: "Read" }).first().waitFor()
  await i.locator(".composer textarea").fill("Sounds good")
  await b.getByText("Typing…", { exact: true }).waitFor()
  await click(i, "Send")
  await b.locator(".mk-chat").getByText("Sounds good").waitFor()
  await checkScreen(i, "mobileChat", 320)
  log("offer and message with link delivered")
  await i.goto("/influencer/offers.html")
  await i.locator("article").first().waitFor()
  await inspect(i)
  await checkScreen(i, "offers", 320)
  if (counter) {
    await i.locator(".proposal summary").click()
    await fill(i, { price: "3500", message: "Includes one revision" })
    await click(i, "Send counter")
    await i.locator(".mk-badge.countered").waitFor()
    await b.goto("/business/dashboard.html")
    await b.getByText("Includes one revision").first().waitFor()
    await click(b, "Accept")
    await b.locator(".mk-badge.accepted").waitFor()
    log("counteroffer accepted")
  } else {
    await click(i, "Accept")
    await i.locator(".mk-badge.accepted").waitFor()
    await b.goto("/business/dashboard.html")
  }
  await b.locator("#jobs").waitFor()
  await b
    .getByText(/Mock payment/)
    .first()
    .waitFor()
  await inspect(b)
  await click(b, "Mock payment · PKR 3,500")
  await b.getByText("Payment held", { exact: true }).waitFor()
  log("job accepted and funded")
  await i.goto("/influencer/jobs.html")
  await fill(i, { url: "https://example.com/work", screenshots: base + "/icon-192.png" })
  await inspect(i)
  await checkScreen(i, "jobs", 320)
  await click(i, "Submit content")
  await i.locator(".mk-badge.submitted").waitFor()
  await b.reload()
  b.on("dialog", (d) => d.accept())
  await b.getByText("Approve content").first().waitFor()
  await inspect(b)
  await b.locator(".shot button").first().click()
  await b.locator(".shot img").first().scrollIntoViewIfNeeded()
  await b.waitForFunction(() => document.querySelector(".shot img")?.naturalWidth > 0)
  await b.getByText("Request changes", { exact: true }).first().click()
  await b.locator(".work-item textarea[name=message]").first().fill("Please update the caption")
  await click(b, "Request revision")
  await b.locator(".revision-note").first().waitFor()
  await i.reload()
  await i.locator(".revision-note").waitFor()
  await fill(i, { url: "https://example.com/updated" })
  await click(i, "Submit content")
  await i.locator(".mk-badge.submitted").waitFor()
  await b.reload()
  await click(b, "Approve content")
  await click(b, "Confirm")
  await b.locator("select[name=rating]").selectOption("5")
  await fill(b, { comment: "Great work" })
  await click(b, "Post review")
  await b.locator(".work-item").getByText("Review submitted").first().waitFor()
  await i.goto("/influencer/dashboard.html")
  await b.reload()
  for (const dashboard of [i, b]) {
    await dashboard
      .locator(".trend-value strong")
      .filter({ hasText: "PKR 3,500" })
      .first()
      .waitFor({ timeout: 6000 })
    await dashboard.locator(".activity li").first().waitFor({ timeout: 6000 })
    assert.equal(await dashboard.locator(".pipeline li").last().locator("b").textContent(), "1")
    await dashboard.locator(".trend button").first().click()
    assert.equal(await dashboard.locator(".trend-value strong").textContent(), "PKR 0")
    await dashboard.locator(".trend button").last().click()
  }
  assert.equal(await b.locator(".deadline progress").first().getAttribute("value"), "1")
  await i.locator(".bell-trigger").click()
  const unread = i.locator("#alerts-panel .new-alert")
  await unread.first().waitFor({ timeout: 5000 })
  const before = await unread.count()
  await unread.first().getByRole("button").click()
  await i.waitForFunction(
    (count) => document.querySelectorAll("#alerts-panel .new-alert").length === count - 1,
    before,
  )
  await i.keyboard.press("Escape")
  log("both dashboards verified payment history, job stages and activity")
  await i.goto("/influencer/wallet.html")
  await i.locator(".balance-panel").waitFor()
  await fill(i, { amount: "500" })
  await click(i, "Request withdrawal")
  await click(i, "Confirm")
  await i.getByText(/Reserved for withdrawal.*500/).waitFor()
  await i.locator(".balance-panel strong").filter({ hasText: "3,000" }).waitFor()
  await checkScreen(i, "wallet", 320)
  await i.locator(".ledger-head select").selectOption("withdrawal")
  await i.locator(".ledger-row").filter({ hasText: "Withdrawal" }).waitFor()
  assert.equal(await i.locator(".ledger-row").count(), 1)
  const admin = await browser.newPage({ baseURL: base })
  admin.setDefaultTimeout(7000)
  const email = "admin@example.org",
    password = randomUUID() + "Pp1"
  await backend("mongoose")
    .model("User")
    .create({
      name: "Admin",
      email,
      role: "admin",
      isEmailVerified: true,
      passwordHash: await backend("bcryptjs").hash(password, 4),
    })
  await admin.goto("/auth/login.html")
  await fill(admin, { email, password })
  await admin.locator("button[type=submit]").click()
  await admin.locator(".admin-metrics").waitFor()
  await checkScreen(admin, "admin", 1280)
  await admin.locator(".appearance select").selectOption("dark")
  await checkScreen(admin, "adminNight", 320)
  await admin.locator(".admin-nav a[href='#withdrawals']").click()
  await click(admin, "Simulate payout")
  await click(admin, "Confirm")
  await admin.locator(".mk-empty").waitFor()
  await admin.locator(".admin-nav a[href='#users']").click()
  await admin.locator("select[name=review]").selectOption("pending")
  await click(admin, "Apply filters")
  await click(admin, "Verify influencer")
  await click(admin, "Confirm")
  await admin.locator(".mk-empty").waitFor()
  await i.goto("/account.html")
  await i.getByText(/profile has a verification badge/).waitFor()
  await admin.close()
  log("revision, approval, review, withdrawal and admin payout passed")
  await inspect(b)
  if (engine === chromium) {
    await b.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await b.context().grantPermissions(["notifications"], { origin: base })
    const worker = b.context().serviceWorkers()[0]
    await worker.evaluate(() => self.dispatchEvent(new PushEvent("push", { data: "/messages.html" })))
    await b.waitForFunction(
      async () => (await (await navigator.serviceWorker.ready).getNotifications()).length > 0,
    )
    log("Simulated push notification displayed")
    await b.context().setOffline(true)
    await b.goto("/faq.html")
    await b.locator("details").first().waitFor()
    await b.goto("/business/dashboard.html")
    assert.match(await b.locator("body").innerText(), /offline/)
    log("offline FAQ and private fallback passed")
  }
} finally {
  manual?.close()
  console.log = log
  await browser?.close()
  await site?.close()
  sockets?.close()
  server?.close()
  await backend("mongoose").disconnect()
  await db.stop()
}

import { test } from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { once } from "node:events"
import { setTimeout as delay } from "node:timers/promises"
import { CookieJar, JSDOM } from "jsdom"
import { preview } from "vite"
import viteConfig from "../vite.config.js"

const backend = createRequire(new URL("../../backend/package.json", import.meta.url))
const { MongoMemoryReplSet } = backend("mongodb-memory-server")
const mongoose = backend("mongoose")

test(
  "React authentication, profiles and the marketplace through withdrawal",
  { timeout: 1200000 },
  async (t) => {
    const db = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      binary: process.platform === "win32" ? { version: process.env.MONGOMS_VERSION || "7.0.14" } : {},
    })
    t.after(async () => {
      await mongoose.disconnect()
      await db.stop()
    })
    Object.assign(process.env, {
      NODE_ENV: "test",
      PAYMENT_MODE: "mock",
      SMTP_HOST: "",
      CLIENT_URL: "http://localhost:5173",
      JWT_SECRET: randomUUID(),
      MONGODB_URI: db.getUri("auth_test"),
    })
    const { connectDB } = await import("../../backend/dist/config/db.js")
    const { createApp } = await import("../../backend/dist/app.js")
    await connectDB()
    const server = createApp().listen(0, "127.0.0.1")
    await once(server, "listening")
    t.after(() => server.close())
    const proxy = { ...viteConfig.server.proxy, "/api": "http://127.0.0.1:" + server.address().port }
    const site = await preview({ preview: { host: "127.0.0.1", port: 0, proxy } })
    t.after(() => site.close())
    const api = "http://127.0.0.1:" + site.httpServer.address().port
    const cookieJar = new CookieJar()
    let link,
      redirect,
      dom,
      page = 0
    t.mock.method(console, "log", (text) => {
      const url = String(text).match(/http:\/\/localhost:5173\/auth\/\S+/)
      if (url) link = new URL(url[0])
    })
    t.after(() => {
      if (dom) dom.window.dispatchEvent(new dom.window.Event("pagehide"))
      dom?.window.close()
    })

    async function until(check) {
      for (let i = 0; i < 500; i++) {
        if (check()) return
        await delay(10)
      }
      assert.fail("Expected screen did not appear. " + (find("[role=alert]")?.textContent || ""))
    }
    const find = (s) => document.querySelector(s)
    let failCampaigns = false
    async function visit(target, expectedRedirect) {
      if (dom) dom.window.dispatchEvent(new dom.window.Event("pagehide"))
      dom?.window.close()
      redirect = null
      const url = new URL(target, process.env.CLIENT_URL)
      dom = new JSDOM(readFileSync("dist" + url.pathname, "utf8"), { url, cookieJar })
      const { window } = dom
      const go = (path) => {
        redirect = path
      }
      Object.assign(globalThis, {
        window,
        document: window.document,
        MutationObserver: window.MutationObserver,
        location: { pathname: url.pathname, search: url.search, hash: url.hash, replace: go, assign: go },
      })
      window.DOMTokenList.prototype.supports = (token) => token === "modulepreload"
      window.fetch = async (path, options) => {
        assert.equal(options.credentials, "include")
        if (failCampaigns && path.startsWith("/api/campaigns?")) {
          await delay(150)
          return Response.json({ message: "Test outage" }, { status: 503 })
        }
        const headers = new Headers(options.headers)
        const endpoint = new URL(path, url).href
        const cookie = cookieJar.getCookieStringSync(endpoint)
        if (cookie) headers.set("Cookie", cookie)
        const result = await fetch(api + path, { ...options, headers })
        const set = result.headers.get("set-cookie")
        if (set) cookieJar.setCookieSync(set, endpoint)
        return result
      }
      const entry = find('script[type="module"]').getAttribute("src")
      await import("../dist" + entry + "?visit=" + ++page)
      await until(() => redirect || find("#root").textContent.trim())
      assert.equal(redirect, expectedRedirect || null)
    }
    async function submit(fields, destination) {
      redirect = null
      const form = find("form")
      for (const [name, value] of Object.entries(fields)) form.elements.namedItem(name).value = value
      const consent = find("input[type=checkbox]")
      if (consent) consent.checked = true
      form.requestSubmit()
      await until(
        () => redirect || find("[role=alert]") || find("[role=status]")?.textContent.includes("account"),
      )
      if (destination) assert.equal(redirect, destination)
    }

    async function onboard(role, steps) {
      const path = "/" + role + "/profile.html"
      await visit(path)
      await until(() => !find("#nextBtn").disabled)
      find('[data-field="city"]').value = "Lahore"
      for (let i = 0; i < steps; i++) find("#nextBtn").click()
      await until(() => redirect || find("#profileStatus").textContent !== "Saving…")
      assert.equal(redirect, "dashboard.html", find("#profileStatus").textContent)
      await visit(path)
      await until(() => !find("#nextBtn").disabled)
      assert.equal(find('[data-field="city"]').value, "Lahore")
    }
    const email = "member@example.com",
      password = "SamplePass42"
    await visit("/business/dashboard.html", "/auth/login.html")
    await visit("/auth/signup.html?role=influencer")
    await submit({ name: "Test Member", email, password, confirm: "Different123" })
    assert.match(find("[role=alert]").textContent, /do not match/)
    await visit("/auth/signup.html?role=influencer")
    await submit({ name: "Test Member", email, password, confirm: password }, "/auth/verify.html")
    assert.equal(link.pathname, "/auth/verify.html")
    await visit("/auth/login.html")
    await submit({ email, password }, "/auth/verify.html")
    await visit(redirect)
    const first = link
    await submit({ email })
    assert.notEqual(link, first)
    await visit(link)
    await submit({}, "/influencer/profile.html")
    await onboard("influencer", 4)
    await visit("/business/dashboard.html", "/influencer/dashboard.html")
    await visit(redirect)
    assert.match(find("h1").textContent, /Test Member/)
    assert.equal(document.cookie, "")
    await visit("/account.html")
    assert.ok(document.body.textContent.includes(email))
    await submit({}, "/auth/login.html")
    await visit("/influencer/dashboard.html", "/auth/login.html")
    await visit(link)
    await submit({})
    assert.match(find("[role=alert]").textContent, /invalid or has expired/)
    await visit("/auth/reset.html")
    await submit({ email }, "/auth/inbox.html")
    assert.equal(link.pathname, "/auth/password.html")
    await visit(link)
    const next = "ChangedPass42"
    await submit({ password: next, confirm: next }, "/auth/login.html?reset=success")
    await visit(link)
    await submit({ password: next, confirm: next })
    assert.match(find("[role=alert]").textContent, /invalid or has expired/)
    await visit("/auth/login.html")
    await submit({ email, password })
    assert.match(find("[role=alert]").textContent, /Incorrect/)
    await visit("/auth/login.html")
    await submit({ email, password: next }, "/influencer/dashboard.html")
    await visit("/auth/signup.html?role=business")
    assert.equal(find("form").dataset.account, "business")
    await submit(
      { name: "Test Brand", email: "brand@example.com", password, confirm: password },
      "/auth/verify.html",
    )
    await visit(link)
    await submit({}, "/business/profile.html")
    await onboard("business", 3)
    await visit("/business/dashboard.html")
    assert.match(find("h1").textContent, /Test Brand/)
    failCampaigns = true
    await visit("/business/campaigns.html")
    assert.ok(find(".mk-loading"))
    await until(() => find("[role=alert]"))
    assert.match(find("[role=alert]").textContent, /Test outage/)
    failCampaigns = false
    find("[role=alert] button").click()
    await until(() => find(".mk-empty"))
    assert.match(find(".mk-empty").textContent, /No campaigns/)
    function sendForm(values) {
      const form = find("main form")
      for (const [name, value] of Object.entries(values)) form.elements.namedItem(name).value = value
      form.requestSubmit()
    }
    await visit("/business/create.html")
    sendForm({
      title: "Lahore launch",
      description: "Publish a recipe",
      platforms: "Instagram",
      contentTypes: "Reel",
      goal: "Reach",
      budget: "5500",
      deadline: "2099-10-10",
    })
    for (let step = 2; step <= 4; step++) {
      await until(() => find(".builder-body > small")?.textContent.includes("Step " + step))
      sendForm({})
    }
    await until(() => redirect)
    const campaign = redirect
    await visit("/business/" + campaign)
    await until(() => find("main h2")?.textContent === "Lahore launch")
    assert.match(document.body.textContent, /5,500/)
    await visit("/business/discover.html")
    await until(() => find('a[href^="creator.html?id="]'))
    assert.match(document.body.textContent, /Test Member/)
    await visit("/account.html")
    await submit({}, "/auth/login.html")
    await visit("/auth/login.html")
    await submit({ email, password: next }, "/influencer/dashboard.html")
    await visit("/influencer/explore.html")
    await until(() => find('a[href^="campaign.html?id="]'))
    await visit("/influencer/" + campaign)
    await until(() => find("main form"))
    sendForm({ price: "3500", message: "Happy to collaborate" })
    await until(() => redirect === "offers.html#applications")
    await visit("/influencer/" + redirect)
    await until(() => find("#panel-applications article"))
    assert.match(document.body.textContent, /Happy to collaborate/)
    assert.match(document.body.textContent, /3,500/)
    async function switchTo(role) {
      await visit("/account.html")
      await submit({}, "/auth/login.html")
      await visit("/auth/login.html")
      const credentials =
        role === "business" ? { email: "brand@example.com", password } : { email, password: next }
      await submit(credentials, "/" + role + "/dashboard.html")
    }
    const button = (label) =>
      [...document.querySelectorAll("main button")].find((b) => b.textContent === label)
    await switchTo("business")
    await visit("/business/" + campaign)
    await until(() => button("Accept"))
    button("Accept").click()
    await until(() => find(".mk-badge.in_progress"))
    await until(() => button("Mock payment · PKR 3,500"))
    button("Mock payment · PKR 3,500").click()
    await until(() => document.body.textContent.includes("Payment held"))
    await switchTo("influencer")
    await visit("/influencer/jobs.html")
    await until(() => button("Submit content"))
    sendForm({ url: "https://example.org/post" })
    await until(() => find(".mk-badge.submitted"))
    await switchTo("business")
    await visit("/business/" + campaign)
    await until(() => button("Approve content"))
    button("Approve content").click()
    find("[data-confirm]").click()
    await until(() => button("Post review"))
    sendForm({ rating: "5", comment: "Great work" })
    await until(() => document.body.textContent.includes("Review submitted"))
    await switchTo("influencer")
    await visit("/influencer/wallet.html")
    await until(() => button("Request withdrawal"))
    assert.match(find(".mk-hero strong").textContent, /3,500/)
    sendForm({ amount: "500" })
    find("[data-confirm]").click()
    await until(() => find(".mk-hero strong")?.textContent.includes("3,000"))
    assert.match(find(".mk-hero").textContent, /Reserved for withdrawal · PKR 500/)
    await visit("/account.html")
    await submit({}, "/auth/login.html")
    const adminEmail = "admin@example.org"
    await mongoose.model("User").create({
      name: "Admin",
      email: adminEmail,
      role: "admin",
      isEmailVerified: true,
      passwordHash: await backend("bcryptjs").hash(password, 4),
    })
    await visit("/auth/login.html")
    await submit({ email: adminEmail, password }, "/account.html")
    await visit("/account.html")
    await until(() => find(".admin-metrics"))
    assert.match(document.body.textContent, /1 pending withdrawals/)
    await visit("/account.html#users")
    await until(() => button("Verify influencer"))
    button("Verify influencer").click()
    find("[data-confirm]").click()
    await until(() => button("Remove verification"))
    await visit("/account.html#campaigns")
    await until(() => button("Block campaign"))
    const moderationForm = button("Block campaign").form
    moderationForm.elements.namedItem("reason").value = "Review required"
    moderationForm.requestSubmit()
    await until(() => button("Restore campaign"))
    await visit("/account.html#withdrawals")
    await until(() => button("Simulate payout"))
    button("Simulate payout").click()
    find("[data-confirm]").click()
    await until(() => find(".mk-empty"))
    await visit("/account.html#transactions")
    await until(() => find("article .mk-badge.completed"))
    assert.match(document.body.textContent, /withdrawal/)
    await visit("/account.html#disputes")
    await until(() => find(".mk-empty"))
  },
)

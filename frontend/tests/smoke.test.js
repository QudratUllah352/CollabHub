import { test } from "node:test"
import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { JSDOM } from "jsdom"

const pages = globSync("dist/**/*.html")
const menuPages = [
  "/how-it-works.html",
  "/for-businesses.html",
  "/for-influencers.html",
  "/pricing.html",
  "/faq.html",
]
assert.equal(pages.length, 35)
for (const file of pages) {
  test(file, { timeout: 5000 }, async (t) => {
    const path = file.slice(4).replaceAll("\\", "/")
    const dom = new JSDOM(readFileSync(file, "utf8"), {
      url: "http://localhost" + path + "?role=influencer#applications",
    })
    t.after(() => {
      window.dispatchEvent(new window.Event("pagehide"))
      dom.window.close()
    })
    const { window } = dom
    window.fetch = async (url, options) => {
      if (url === "/api/business/profile" || url === "/api/influencer/profile")
        return Response.json({ profile: null })
      if (url === "/api/admin/stats")
        return Response.json({ businesses: 0, influencers: 0, paymentMode: "mock" })
      if (url === "/api/dashboard")
        return Response.json({
          jobs: 0,
          offers: 0,
          balance: 0,
          pending: 0,
          campaigns: 0,
          completed: 0,
          stages: {},
          progress: [],
          history: [{ month: "2026-01", amount: 0, count: 0 }],
        })
      if (url.startsWith("/api/wallet?"))
        return Response.json({ balance: 0, pending: 0, reserved: 0, transactions: [] })
      if (url === "/api/favorites") return Response.json([])
      if (url.startsWith("/api/influencers?") || url.startsWith("/api/recommendations?"))
        return Response.json({ items: [], total: 0 })
      if (
        /^\/api\/(notifications|admin\/withdrawals|campaigns|applications|offers|jobs|conversations)(\?|\/|$)/.test(
          url,
        )
      )
        return Response.json([])
      assert.equal(url, "/api/auth/me")
      assert.equal(options.credentials, "include")
      const role =
        path === "/account.html" ? "admin" : path.startsWith("/business/") ? "business" : "influencer"
      return Response.json({ user: { name: "Test User", role, isEmailVerified: true } })
    }
    Object.assign(globalThis, {
      window,
      document: window.document,
      location: window.location,
      MutationObserver: window.MutationObserver,
    })
    const find = (selector) => document.querySelector(selector)
    // Node imports the built modules directly. Skip Vite's browser preload polyfill.
    window.DOMTokenList.prototype.supports = (token) => token === "modulepreload"
    const entry = find('script[type="module"]').getAttribute("src")
    const rendered = new Promise((resolve) =>
      new MutationObserver(resolve).observe(find("#root"), { childList: true }),
    )
    await import("../dist" + entry + "?page=" + encodeURIComponent(path))
    await rendered
    if (path.endsWith("/profile.html")) {
      for (let i = 0; i < 100 && !find("#nextBtn"); i++) await new Promise((r) => setTimeout(r, 10))
    }
    assert.ok(find("#root").textContent.trim().length > 0)
    assert.equal(find('[role="alert"]'), null)
    for (const a of document.querySelectorAll("a[href],[data-go]")) {
      const target = a.getAttribute("href") ?? a.dataset.go
      assert.ok(target && target !== "#", path + " includes an empty link")
      const url = new URL(target, window.location.href)
      if (url.origin === window.location.origin && url.pathname !== "/")
        assert.ok(
          pages.some((p) => p.replaceAll("\\", "/") === "dist" + url.pathname),
          path + " links to missing " + target,
        )
    }
    if (menuPages.includes(path) || path === "/index.html" || path === "/mobile.html") {
      const links = (selector) =>
        Array.from(document.querySelectorAll(selector), (link) => link.getAttribute("href"))
      assert.deepEqual(links("header nav a"), menuPages)
      assert.equal(document.querySelectorAll("main h1").length, 1)
      assert.equal(find("header a").getAttribute("href"), "/")
      if (menuPages.includes(path)) {
        assert.deepEqual(links('header nav [aria-current="page"]'), [path])
        assert.equal(find("#testimonialQuote"), null)
      }
      assert.equal(find("#mobileMenu").hidden, true)
      find("#mobileMenuBtn").click()
      await Promise.resolve()
      assert.equal(find("#mobileMenu").hidden, false)
      assert.deepEqual(links("#mobileMenu > a"), menuPages)
      find("#mobileMenuBtn").click()
      await Promise.resolve()
      assert.equal(find("#mobileMenu").hidden, true)
    }
    if (path === "/how-it-works.html") {
      find('[data-hiw-tab="influencer"]').click()
      await Promise.resolve()
      assert.equal(find("#hiw-influencer").hidden, false)
      assert.equal(find("#hiw-business").hidden, true)
    }
    if (path === "/for-businesses.html") {
      assert.equal(document.querySelectorAll("#features article").length, 6)
    }
    if (path === "/for-influencers.html") {
      assert.equal(find("#hiw-influencer").hidden, false)
    }
    if (path === "/pricing.html") {
      assert.equal(document.querySelectorAll("#pricing article").length, 3)
    }
    if (path === "/faq.html") {
      assert.equal(document.querySelectorAll("details").length, 6)
      find("summary").click()
      assert.equal(find("details").open, false)
    }
    if (path.endsWith("/dashboard.html")) assert.match(find("h1").textContent, /Test User/)
    if (path === "/auth/login.html") {
      find("#toggleLoginPw").click()
      await Promise.resolve()
      assert.equal(find("#login-password").type, "text")
    }
    if (path === "/auth/signup.html") {
      assert.equal(find("form").dataset.account, "influencer")
      find("#roleChip").click()
      await Promise.resolve()
      assert.equal(find("form").dataset.account, "business")
    }
    if (path === "/auth/role.html") {
      find('[data-role="influencer"]').click()
      assert.equal(find('[data-role="influencer"]').getAttribute("aria-checked"), "true")
    }
    if (path === "/influencer/offers.html") assert.equal(find("#panel-applications").hidden, false)
    if (path === "/messages.html")
      assert.equal(find("#home").getAttribute("href"), "influencer/dashboard.html")
  })
}

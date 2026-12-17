const cacheName = "collabhub-__VERSION__"
const assets = __ASSETS__
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets))),
)
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("collabhub-") && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    /^\/(api|socket\.io)(\/|$)/.test(url.pathname)
  )
    return
  const path = url.pathname === "/" ? "/index.html" : url.pathname
  if (req.mode === "navigate")
    event.respondWith(
      fetch(req).catch(
        async () =>
          (await (await caches.open(cacheName)).match(path)) ||
          new Response(
            '<meta name="viewport" content="width=device-width"><main style="font:18px system-ui;margin:12%"><h1>CollabHub is offline</h1>Reconnect to view private content.<p><a href="/">Open saved homepage</a></p></main>',
            { headers: { "Content-Type": "text/html" } },
          ),
      ),
    )
  else if (assets.includes(path))
    event.respondWith(caches.open(cacheName).then(async (c) => (await c.match(path)) || fetch(req)))
})
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("CollabHub", {
      body: "You have a new account update.",
      icon: "/icon-192.png",
      data: e.data?.text(),
    }),
  ),
)
self.addEventListener("notificationclick", (e) => {
  e.notification.close()
  e.waitUntil(
    clients.openWindow(
      ["/business/dashboard.html", "/influencer/dashboard.html", "/messages.html"].includes(
        e.notification.data,
      )
        ? e.notification.data
        : "/account.html",
    ),
  )
})

import { defineConfig } from "vite"
import { routes } from "./src/routes.js"

// Preserve direct links on static hosts without maintaining separate HTML templates.
export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:5000", "/socket.io": { target: "http://127.0.0.1:5000", ws: true } },
  },
  build: {
    cssCodeSplit: false,
    rolldownOptions: {
      onLog(level, log, handler) {
        // This is a client-only Vite bundle. React Server Component directives have no effect here.
        if (
          log.code === "MODULE_LEVEL_DIRECTIVE" &&
          log.message.includes("use client") &&
          log.message.includes("@tanstack")
        )
          return
        handler(level, log)
      },
      output: {
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules/ },
            { name: "auth-api", test: /auth[\\/]api\.js$/ },
          ],
        },
      },
    },
  },
  plugins: [
    {
      name: "static-page-links",
      enforce: "post",
      generateBundle(_, bundle) {
        const html = bundle["index.html"].source
        for (const [path, { title }] of Object.entries(routes)) {
          if (path === "/index.html") continue
          this.emitFile({
            type: "asset",
            fileName: path.slice(1),
            source: html.replace(
              /<title>.*?<\/title>/,
              "<title>" + title.replaceAll("&", "&amp;") + "</title>",
            ),
          })
        }
      },
    },
  ],
})

import fs from "node:fs"
import { createHash } from "node:crypto"
const assets = [
  "index.html",
  "mobile.html",
  "faq.html",
  "how-it-works.html",
  "manifest.json",
  "images/creators.png",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  ...fs.readdirSync("dist/assets").map((f) => "assets/" + f),
]
const hash = createHash("sha256")
for (const file of assets) hash.update(fs.readFileSync("dist/" + file))
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("sw.js", "utf8")
    .replace("__VERSION__", hash.digest("hex").slice(0, 16))
    .replace("__ASSETS__", JSON.stringify(assets.map((f) => "/" + f))),
)

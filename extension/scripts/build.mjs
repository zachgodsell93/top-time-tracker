import { copyFile, mkdir, rm } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dist = join(root, "dist")
const files = [
  "manifest.json",
  "config.js",
  "background.js",
  "popup.html",
  "popup.js",
  "styles.css",
  "README.md",
]

await rm(dist, { force: true, recursive: true })
await mkdir(dist, { recursive: true })

for (const file of files) {
  await copyFile(join(root, file), join(dist, file))
}

console.log(`Built MV3 extension in ${dist}`)

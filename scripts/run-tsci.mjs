import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const platformPackages = {
  "win32-x64": "@oven/bun-windows-x64/bin/bun.exe",
  "win32-ia32": "@oven/bun-windows-x64-baseline/bin/bun.exe",
  "linux-x64": "@oven/bun-linux-x64/bin/bun",
  "linux-arm64": "@oven/bun-linux-aarch64/bin/bun",
  "darwin-x64": "@oven/bun-darwin-x64/bin/bun",
  "darwin-arm64": "@oven/bun-darwin-aarch64/bin/bun",
}

const key = `${process.platform}-${process.arch}`
const relativeBunPath = platformPackages[key]
if (!relativeBunPath) throw new Error(`Unsupported Bun platform: ${key}`)

let bunPath = path.resolve("node_modules", relativeBunPath)
if (!fs.existsSync(bunPath) && process.platform === "win32") {
  bunPath = path.resolve(
    "node_modules/@oven/bun-windows-x64-baseline/bin/bun.exe",
  )
}
if (!fs.existsSync(bunPath)) {
  throw new Error(`Bun runtime is missing at ${bunPath}; run npm install`)
}

const cliPath = path.resolve("node_modules/tscircuit/cli.mjs")
const result = spawnSync(bunPath, [cliPath, ...process.argv.slice(2)], {
  cwd: process.cwd(),
  stdio: "inherit",
  shell: false,
})
if (result.error) throw result.error
process.exit(result.status ?? 1)

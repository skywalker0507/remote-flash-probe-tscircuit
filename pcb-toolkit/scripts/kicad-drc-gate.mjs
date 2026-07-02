import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const configPath = process.argv[2]
if (!configPath) {
  throw new Error("Usage: kicad-drc-gate.mjs <project-config.json>")
}
const config = JSON.parse(fs.readFileSync(path.resolve(configPath), "utf8"))
const board = path.resolve(config.boardFile)
const report = path.resolve(config.reportFile)
const cli = config.kicadCli ?? "kicad-cli"
fs.mkdirSync(path.dirname(report), { recursive: true })

const result = spawnSync(
  cli,
  [
    "pcb",
    "drc",
    "--all-track-errors",
    "--severity-all",
    "--output",
    report,
    board,
  ],
  { encoding: "utf8" },
)
if (result.error) throw result.error
if (result.status !== 0) {
  throw new Error(`KiCad DRC command failed:\n${result.stderr || result.stdout}`)
}

const text = fs.readFileSync(report, "utf8")
const types = [...text.matchAll(/^\[([^\]]+)\]:/gm)].map((match) => match[1])
const counts = Object.fromEntries(
  [...new Set(types)].sort().map((type) => [
    type,
    types.filter((item) => item === type).length,
  ]),
)
const forbidden = new Set(config.forbiddenDrcTypes ?? [])
const allowed = new Set(config.allowedDrcTypes ?? [])
const forbiddenPresent = Object.keys(counts).filter((type) => forbidden.has(type))
const unclassified = Object.keys(counts).filter(
  (type) => !forbidden.has(type) && !allowed.has(type),
)
console.log(JSON.stringify({ report: config.reportFile, counts }, null, 2))
if (forbiddenPresent.length || unclassified.length) {
  throw new Error(
    [
      forbiddenPresent.length
        ? `Forbidden DRC categories: ${forbiddenPresent.join(", ")}`
        : "",
      unclassified.length
        ? `Unclassified DRC categories: ${unclassified.join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  )
}

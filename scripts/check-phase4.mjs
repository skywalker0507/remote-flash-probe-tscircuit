import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(".")
const output = path.join(root, "dist", "fab", "jlcpcb")
const gerbers = path.join(output, "gerbers")
const boardPath = path.join(root, "kicad", "remote-flash-probe.kicad_pcb")
const manifestPath = path.join(output, "manifest.json")
const results = []
const check = (name, condition, detail = "") => {
  if (!condition) throw new Error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`)
  results.push(`PASS: ${name}${detail ? ` — ${detail}` : ""}`)
}

check("fabrication manifest exists", fs.existsSync(manifestPath))
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
const sha256 = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex")
check("manifest identifies four layers", manifest.layers === 4)
check("manifest identifies JLC04161H-3313", manifest.stackup === "JLC04161H-3313")
check("manifest requires ENIG", manifest.surfaceFinish === "ENIG")
check(
  "manifest requires epoxy-filled capped via-in-pad",
  /epoxy-filled and capped/i.test(manifest.specialProcess),
)
check("manifest source-board hash matches", manifest.boardSha256 === sha256(boardPath))
for (const record of manifest.files) {
  const file = path.join(output, record.path)
  check(`${record.path} hash matches manifest`,
    fs.existsSync(file) &&
      fs.statSync(file).size === record.bytes &&
      sha256(file) === record.sha256,
  )
}

const files = fs.readdirSync(gerbers).sort()
for (const pattern of [
  /F_Cu|\.gtl$/i,
  /In1_Cu|\.g1$/i,
  /In2_Cu|\.g2$/i,
  /B_Cu|\.gbl$/i,
  /F_Mask|\.gts$/i,
  /B_Mask|\.gbs$/i,
  /F_Silkscreen|\.gto$/i,
  /B_Silkscreen|\.gbo$/i,
  /Edge_Cuts|\.gm1$/i,
  /PTH.*\.drl$|PTH\.drl$/i,
  /NPTH.*\.drl$|NPTH\.drl$/i,
]) {
  check(`required fabrication file ${pattern} exists`, files.some((name) => pattern.test(name)))
}
for (const name of files) {
  const stat = fs.statSync(path.join(gerbers, name))
  check(`${name} is non-empty`, stat.size > 50, `${stat.size} bytes`)
}

const board = fs.readFileSync(boardPath, "utf8")
check(
  "board embeds selected stackup and ENIG",
  board.includes('(material "3313")') &&
    board.includes("(thickness 0.0994)") &&
    board.includes("(thickness 1.265)") &&
    board.includes('(copper_finish "ENIG")'),
)
check(
  "board marks via-in-pad as filled and capped",
  board.includes("(filling yes)") && board.includes("(capping yes)"),
)

const zipPath = path.join(output, "remote-flash-probe-rev-a-gerbers.zip")
check("Gerber upload archive exists", fs.existsSync(zipPath))
const zipEntries = execFileSync(
  "powershell.exe",
  [
    "-NoProfile",
    "-Command",
    `(Get-ChildItem -LiteralPath '${zipPath.replaceAll("'", "''")}' | ` +
      "ForEach-Object { Add-Type -AssemblyName System.IO.Compression.FileSystem; " +
      "[IO.Compression.ZipFile]::OpenRead($_.FullName).Entries.FullName })",
  ],
  { encoding: "utf8" },
)
  .split(/\r?\n/)
  .filter(Boolean)
check("Gerber archive contains no BOM or placement file", zipEntries.every(
  (name) => !/bom|pos|placement/i.test(name),
))
check("Gerber archive contains exactly the reviewed fabrication files",
  zipEntries.length === files.length,
  `${zipEntries.length} entries`,
)

fs.mkdirSync(path.join(root, "dist", "reports"), { recursive: true })
fs.writeFileSync(
  path.join(root, "dist", "reports", "phase4-checks.txt"),
  `${results.join("\n")}\n\n${results.length} checks passed.\n`,
)
console.log(results.join("\n"))
console.log(`\n${results.length} Phase 4 checks passed.`)

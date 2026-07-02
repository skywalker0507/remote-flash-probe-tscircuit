import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(".")
const board = path.join(root, "kicad", "remote-flash-probe.kicad_pcb")
const output = path.join(root, "dist", "fab", "jlcpcb")
const gerbers = path.join(output, "gerbers")
const assembly = path.join(output, "assembly-reference")
const previews = path.join(output, "previews")
const zip = path.join(output, "remote-flash-probe-rev-a-gerbers.zip")
const cli =
  process.env.KICAD_CLI ??
  "C:\\Program Files\\KiCad\\10.0\\bin\\kicad-cli.exe"

if (!fs.existsSync(board)) throw new Error(`Missing board: ${board}`)
if (!output.startsWith(path.join(root, "dist") + path.sep)) {
  throw new Error(`Refusing to clean output outside dist: ${output}`)
}
fs.rmSync(output, { recursive: true, force: true })
fs.mkdirSync(gerbers, { recursive: true })
fs.mkdirSync(assembly, { recursive: true })
fs.mkdirSync(previews, { recursive: true })

const run = (command, args) => {
  const result = spawnSync(command, args, { encoding: "utf8" })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${result.stderr || result.stdout}`,
    )
  }
}

run(cli, [
  "pcb",
  "export",
  "gerbers",
  "--output",
  gerbers,
  "--layers",
  "F.Cu,In1.Cu,In2.Cu,B.Cu,F.Mask,B.Mask,F.Silkscreen,B.Silkscreen,Edge.Cuts",
  "--exclude-value",
  "--subtract-soldermask",
  "--check-zones",
  board,
])
for (const [name, layers, mirror] of [
  ["pcb-top.svg", "F.Cu,F.Mask,F.Silkscreen,Edge.Cuts", false],
  ["pcb-bottom.svg", "B.Cu,B.Mask,B.Silkscreen,Edge.Cuts", true],
]) {
  run(cli, [
    "pcb",
    "export",
    "svg",
    "--output",
    path.join(previews, name),
    "--layers",
    layers,
    "--mode-single",
    "--fit-page-to-board",
    "--exclude-drawing-sheet",
    "--check-zones",
    ...(mirror ? ["--mirror"] : []),
    board,
  ])
}
run(cli, [
  "pcb",
  "render",
  "--output",
  path.join(previews, "pcb-3d-top.png"),
  "--width",
  "1800",
  "--height",
  "1000",
  "--side",
  "top",
  "--quality",
  "high",
  "--floor",
  "--perspective",
  "--rotate",
  "-35,0,-25",
  board,
])
run(cli, [
  "pcb",
  "export",
  "drill",
  "--output",
  gerbers,
  "--format",
  "excellon",
  "--excellon-units",
  "mm",
  "--excellon-zeros-format",
  "decimal",
  "--excellon-separate-th",
  "--generate-report",
  "--report-path",
  path.join(output, "drill-report.txt"),
  board,
])
run(cli, [
  "pcb",
  "export",
  "pos",
  "--output",
  path.join(assembly, "remote-flash-probe-all-pos.csv"),
  "--side",
  "both",
  "--format",
  "csv",
  "--units",
  "mm",
  "--exclude-dnp",
  board,
])

const bom = path.join(root, "dist", "reports", "bom.csv")
if (!fs.existsSync(bom)) throw new Error("Run npm run bom before fabrication export")
fs.copyFileSync(bom, path.join(assembly, "bom-source.csv"))

const gerberFiles = fs
  .readdirSync(gerbers)
  .filter((name) => fs.statSync(path.join(gerbers, name)).isFile())
  .sort()
if (gerberFiles.length < 11) {
  throw new Error(`Expected Gerber and drill files, found only ${gerberFiles.length}`)
}

const archiveScript = [
  `$ErrorActionPreference = 'Stop';`,
  `Compress-Archive -Path '${gerbers.replaceAll("'", "''")}\\*'`,
  `-DestinationPath '${zip.replaceAll("'", "''")}' -CompressionLevel Optimal`,
].join(" ")
run("powershell.exe", ["-NoProfile", "-Command", archiveScript])

fs.writeFileSync(
  path.join(output, "README.txt"),
  [
    "REMOTE FLASH PROBE REV A — JLCPCB REVIEW PACKAGE",
    "",
    "Upload only remote-flash-probe-rev-a-gerbers.zip for bare-PCB quoting.",
    "Do not upload the assembly-reference folder as fabrication artwork.",
    "Required order options: 4 layers, 1.6 mm, JLC04161H-3313, ENIG,",
    "epoxy-filled and capped via-in-pad, 90 ohm USB differential impedance.",
    "This package has not been uploaded or ordered.",
    "",
  ].join("\r\n"),
)

const sha256 = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex")
const fileRecords = []
for (const relative of fs.readdirSync(output, { recursive: true }).map(String).sort()) {
  const absolute = path.join(output, relative)
  if (fs.statSync(absolute).isFile() && relative !== "manifest.json") {
    fileRecords.push({
      path: relative.replaceAll("\\", "/"),
      bytes: fs.statSync(absolute).size,
      sha256: sha256(absolute),
    })
  }
}
const manifest = {
  generatedAt: new Date().toISOString(),
  sourceBoard: "kicad/remote-flash-probe.kicad_pcb",
  boardSha256: sha256(board),
  stackup: "JLC04161H-3313",
  layers: 4,
  thicknessMm: 1.6,
  surfaceFinish: "ENIG",
  specialProcess: "Epoxy-filled and capped via-in-pad",
  files: fileRecords,
}
fs.writeFileSync(
  path.join(output, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
)
console.log(`Wrote ${path.relative(root, zip)}`)
console.log(`Wrote ${path.relative(root, path.join(output, "manifest.json"))}`)

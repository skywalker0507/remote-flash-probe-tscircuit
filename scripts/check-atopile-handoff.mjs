import fs from "node:fs"
import path from "node:path"

const handoffDir = path.resolve("handoff/atopile")
const requiredFiles = [
  "README.md",
  "design-data.json",
  "HARDWARE_SPEC.md",
  "parts.csv",
  "ACCEPTANCE_TESTS.md",
  "BOOTSTRAP_PROMPT.md",
  "COMPARISON_SCORECARD.md",
]
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(handoffDir, file))) {
    throw new Error(`Missing handoff file: ${file}`)
  }
}

const parseCsv = (text) => {
  const rows = []
  let row = []
  let field = ""
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (char === "," && !quoted) {
      row.push(field)
      field = ""
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1
      row.push(field)
      field = ""
      if (row.some((value) => value.length > 0)) rows.push(row)
      row = []
    } else {
      field += char
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  const [headers, ...data] = rows
  return data.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
  )
}

const normalizeRefs = (value) =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .join(" ")

const design = JSON.parse(
  fs.readFileSync(path.join(handoffDir, "design-data.json"), "utf8"),
)
if (design.source.commit !== "45b7c52") {
  throw new Error("Handoff provenance commit changed unexpectedly")
}
if (
  design.board.widthMm !== 92 ||
  design.board.heightMm !== 48 ||
  design.board.layers.length !== 4
) {
  throw new Error("Handoff board geometry is not the reviewed four-layer design")
}
if (design.targetConnectorPinout.map((item) => item.signal).join(",") !==
  "GND,VTREF,SWDIO,SWCLK,NRST,TARGET_TX,TARGET_RX,BOOT0") {
  throw new Error("Handoff target connector pinout drifted")
}
if (
  design.gpio.GPIO1 !== "SWDIO" ||
  design.gpio.GPIO2 !== "SWCLK" ||
  !design.gpio.GPIO19.includes("D-") ||
  !design.gpio.GPIO20.includes("D+")
) {
  throw new Error("Handoff GPIO mapping drifted")
}

const handoffParts = parseCsv(
  fs.readFileSync(path.join(handoffDir, "parts.csv"), "utf8"),
)
const generatedBomPath = path.resolve("dist/reports/bom.csv")
if (!fs.existsSync(generatedBomPath)) {
  throw new Error("Missing generated BOM; run npm run build && npm run bom")
}
const generatedBom = parseCsv(fs.readFileSync(generatedBomPath, "utf8"))
const handoffByMpn = new Map(
  handoffParts.map((row) => [row["Manufacturer Part Number"], row]),
)
const differences = []
for (const row of generatedBom) {
  const handoff = handoffByMpn.get(row["Manufacturer Part Number"])
  if (!handoff) {
    differences.push(`missing MPN ${row["Manufacturer Part Number"]}`)
    continue
  }
  if (Number(handoff.Quantity) !== Number(row.Quantity)) {
    differences.push(
      `${row["Manufacturer Part Number"]} quantity ${handoff.Quantity} != ${row.Quantity}`,
    )
  }
  if (normalizeRefs(handoff.References) !== normalizeRefs(row.References)) {
    differences.push(
      `${row["Manufacturer Part Number"]} refs ${handoff.References} != ${row.References}`,
    )
  }
}
if (handoffParts.length !== generatedBom.length) {
  differences.push(
    `line item count ${handoffParts.length} != generated BOM ${generatedBom.length}`,
  )
}
if (differences.length) {
  throw new Error(`Handoff BOM mismatch:\n${differences.join("\n")}`)
}

console.log(`PASS: ${requiredFiles.length} handoff files exist`)
console.log("PASS: design-data.json parses and preserves board/GPIO/connector constants")
console.log(`PASS: parts.csv matches all ${generatedBom.length} generated BOM line items`)

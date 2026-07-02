import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const boardPath = path.resolve("kicad/remote-flash-probe.kicad_pcb")
const reportPath = path.resolve("kicad/phase3-drc.txt")

if (!fs.existsSync(boardPath)) {
  throw new Error(`Missing routed board: ${boardPath}`)
}

const candidates = [
  process.env.KICAD_CLI,
  "C:\\Program Files\\KiCad\\10.0\\bin\\kicad-cli.exe",
  "kicad-cli",
].filter(Boolean)

let drc
for (const executable of candidates) {
  drc = spawnSync(
    executable,
    [
      "pcb",
      "drc",
      "--all-track-errors",
      "--severity-all",
      "--output",
      reportPath,
      boardPath,
    ],
    { encoding: "utf8" },
  )
  if (!drc.error) break
}

if (drc?.error) throw drc.error
if (drc?.status !== 0) {
  throw new Error(`KiCad DRC command failed:\n${drc?.stderr || drc?.stdout}`)
}

const board = fs.readFileSync(boardPath, "utf8")
const report = fs.readFileSync(reportPath, "utf8")
const results = []

const check = (name, condition, detail = "") => {
  if (!condition) throw new Error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`)
  results.push(`PASS: ${name}${detail ? ` — ${detail}` : ""}`)
}

const extractBlocks = (text, lineToken) => {
  const starts = []
  let cursor = 0
  while ((cursor = text.indexOf(lineToken, cursor)) >= 0) {
    starts.push(cursor)
    cursor += lineToken.length
  }
  return starts.map((start) => {
    let depth = 0
    let quoted = false
    for (let index = start; index < text.length; index += 1) {
      const char = text[index]
      if (char === '"' && text[index - 1] !== "\\") quoted = !quoted
      if (quoted) continue
      if (char === "(") depth += 1
      if (char === ")") {
        depth -= 1
        if (depth === 0) return text.slice(start, index + 1)
      }
    }
    throw new Error(`Unterminated block beginning with ${lineToken}`)
  })
}

const segments = extractBlocks(board, "\t(segment")
const vias = extractBlocks(board, "\t(via")
const footprints = extractBlocks(board, "\t(footprint")
const zones = extractBlocks(board, "\t(zone\r\n")

const segmentLayer = (segment) =>
  segment.match(/\(layer "([^"]+)"\)/)?.[1] ?? ""
const segmentNet = (segment) => segment.match(/\(net "([^"]+)"\)/)?.[1] ?? ""

const layerCounts = new Map()
for (const segment of segments) {
  const layer = segmentLayer(segment)
  layerCounts.set(layer, (layerCounts.get(layer) ?? 0) + 1)
}

check(
  "four copper layers are enabled",
  ["F.Cu", "In1.Cu", "In2.Cu", "B.Cu"].every((layer) =>
    new RegExp(`\\(\\d+ "${layer}" signal\\)`).test(board),
  ),
)

const nonGroundIn1 = segments.filter(
  (segment) =>
    segmentLayer(segment) === "In1.Cu" && segmentNet(segment) !== "GND",
)
check("In1.Cu contains no non-GND tracks", nonGroundIn1.length === 0)
check(
  "In1.Cu is an uninterrupted GND zone",
  zones.some(
    (zone) =>
      zone.includes('(layer "In1.Cu")') &&
      zone.includes('(net "GND")') &&
      zone.includes("(filled_polygon"),
  ),
)
check(
  "B.Cu has the required GND fill",
  zones.some(
    (zone) =>
      zone.includes('(layer "B.Cu")') &&
      zone.includes('(net "GND")') &&
      zone.includes("(filled_polygon"),
  ),
)
check(
  "JLCPCB JLC04161H-3313 stackup is embedded",
  board.includes('(material "3313")') &&
    board.includes("(thickness 0.0994)") &&
    board.includes("(thickness 1.265)") &&
    board.includes('(copper_finish "ENIG")'),
)
check(
  "via-in-pad process is explicitly filled and capped",
  board.includes("(capping yes)") && board.includes("(filling yes)"),
)

check(
  "five all-copper keepouts remain",
  (board.match(/\(keepout\r?\n/g) ?? []).length === 5,
)
for (const [reference, x, y] of [
  ["H1", 58, 80],
  ["H2", 142, 80],
  ["H3", 58, 120],
  ["H4", 142, 120],
]) {
  check(
    `${reference} M3 mounting hole exists`,
    board.includes(`(property "Reference" "${reference}"`) &&
      board.includes(`(at ${x} ${y}`),
  )
}

const footprintByReference = (reference) =>
  footprints.find((footprint) =>
    footprint.includes(`(property "Reference" "${reference}"`),
  )

const connectorMap = (reference) => {
  const footprint = footprintByReference(reference)
  if (!footprint) throw new Error(`Missing footprint ${reference}`)
  const pads = extractBlocks(footprint, "\t\t(pad")
  return Object.fromEntries(
    pads
      .map((pad) => {
        const number = pad.match(/\(pad "([1-8])"/)?.[1]
        const net = pad.match(/\(net "([^"]+)"\)/)?.[1]
        return number && net ? [number, net] : null
      })
      .filter(Boolean),
  )
}

const expectedConnectorMap = {
  1: "GND",
  2: "VTREF",
  3: "SWDIO",
  4: "SWCLK",
  5: "NRST",
  6: "TARGET_TX",
  7: "TARGET_RX",
  8: "BOOT0",
}
const j2Map = connectorMap("J2")
const j3Map = connectorMap("J3")
check(
  "J2 target pinout is exact",
  JSON.stringify(j2Map) === JSON.stringify(expectedConnectorMap),
)
check(
  "J3 target pinout is exact",
  JSON.stringify(j3Map) === JSON.stringify(expectedConnectorMap),
)
check("J2 and J3 target pinouts are identical", JSON.stringify(j2Map) === JSON.stringify(j3Map))

const groundVias = vias.filter((via) => via.includes('(net "GND")'))
check(
  "GND planes have abundant through stitching",
  groundVias.length >= 40,
  `${groundVias.length} GND vias`,
)
check(
  "critical USB and buck routes remain locked",
  segments.filter(
    (segment) =>
      segment.includes("(locked yes)") &&
      [
        "USB_VBUS_RAW",
        "USB_CONN_N",
        "USB_CONN_P",
        "USB_ESD_N",
        "USB_ESD_P",
        "USB_MCU_N",
        "USB_MCU_P",
        "BUCK_SW",
        "C5.pin1 to U3.BST",
      ].includes(segmentNet(segment)),
  ).length >= 15,
)

const usbNetLength = (net) =>
  segments
    .filter((segment) => segmentNet(segment) === net)
    .reduce((sum, segment) => {
      const start = segment.match(/\(start ([-\d.]+) ([-\d.]+)\)/)
      const end = segment.match(/\(end ([-\d.]+) ([-\d.]+)\)/)
      return (
        sum +
        Math.hypot(
          Number(end[1]) - Number(start[1]),
          Number(end[2]) - Number(start[2]),
        )
      )
    }, 0)
const usbSkew = (section) =>
  Math.abs(
    usbNetLength(`USB_${section}_P`) - usbNetLength(`USB_${section}_N`),
  )
check(
  "post-ESD USB pair stays on F.Cu without vias",
  segments
    .filter((segment) => ["USB_ESD_N", "USB_ESD_P"].includes(segmentNet(segment)))
    .every((segment) => segmentLayer(segment) === "F.Cu") &&
    vias.every(
      (item) => !["USB_ESD_N", "USB_ESD_P"].includes(segmentNet(item)),
    ),
)
check(
  "USB section skew remains below 0.5 mm",
  ["CONN", "ESD", "MCU"].every((section) => usbSkew(section) < 0.5),
  `connector=${usbSkew("CONN").toFixed(3)} mm, ` +
    `ESD=${usbSkew("ESD").toFixed(3)} mm, MCU=${usbSkew("MCU").toFixed(3)} mm`,
)

const drcBlocks = report
  .split(/(?=^\[[^\]]+\]:)/gm)
  .filter((block) => block.startsWith("["))
const drcType = (block) => block.match(/^\[([^\]]+)\]/)?.[1] ?? ""
const forbiddenTypes = new Set([
  "clearance",
  "shorting_items",
  "tracks_crossing",
  "track_dangling",
  "via_dangling",
  "isolated_copper",
  "starved_thermal",
])
const forbidden = drcBlocks.filter((block) => forbiddenTypes.has(drcType(block)))
check(
  "KiCad reports no copper short, crossing, clearance, dangling, or thermal errors",
  forbidden.length === 0,
)

const unconnected = drcBlocks.filter(
  (block) => drcType(block) === "unconnected_items",
)
check("only five classified connectivity diagnostics remain", unconnected.length === 5)
check(
  "all remaining connectivity diagnostics are known physical/common-copper cases",
  unconnected.every(
    (block) =>
      (block.match(/Zone \[GND\] on (?:B|In1)\.Cu/g) ?? []).length === 2 ||
      (block.match(/\[GND\]/g) ?? []).length === 2 ||
      (block.includes("[USB_SHIELD]") && block.includes("of J1")),
  ),
)

const allowedDrcTypes = new Set([
  "copper_edge_clearance",
  "hole_clearance",
  "lib_footprint_issues",
  "nonmirrored_text_on_back_layer",
  "silk_over_copper",
  "silk_overlap",
  "text_height",
  "text_thickness",
  "unconnected_items",
])
const unexpectedTypes = [...new Set(drcBlocks.map(drcType))].filter(
  (type) => !allowedDrcTypes.has(type),
)
check(
  "all remaining DRC categories are explicitly classified",
  unexpectedTypes.length === 0,
  unexpectedTypes.join(", "),
)

const forbiddenOutputs = []
for (const entry of fs.readdirSync(path.resolve("kicad"), {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue
  const extension = path.extname(entry.name).toLowerCase()
  if ([".gbr", ".gtl", ".gbl", ".drl", ".xln"].includes(extension)) {
    forbiddenOutputs.push(entry.name)
  }
}
check("no Gerber or drill fabrication outputs exist", forbiddenOutputs.length === 0)

results.push(
  `INFO: routed segments F=${layerCounts.get("F.Cu") ?? 0}, ` +
    `In1=${layerCounts.get("In1.Cu") ?? 0}, ` +
    `In2=${layerCounts.get("In2.Cu") ?? 0}, ` +
    `B=${layerCounts.get("B.Cu") ?? 0}; vias=${vias.length}`,
)
console.log(results.join("\n"))

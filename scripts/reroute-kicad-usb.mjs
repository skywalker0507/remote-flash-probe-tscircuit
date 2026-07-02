import fs from "node:fs"
import path from "node:path"

const [inputArg, outputArg] = process.argv.slice(2)
if (!inputArg || !outputArg) {
  console.error(
    "Usage: node scripts/reroute-kicad-usb.mjs <input.kicad_pcb> <output.kicad_pcb>",
  )
  process.exit(2)
}

const inputPath = path.resolve(inputArg)
const outputPath = path.resolve(outputArg)
let board = fs.readFileSync(inputPath, "utf8")
const eol = board.includes("\r\n") ? "\r\n" : "\n"

const findBalancedBlock = (text, start) => {
  let depth = 0
  let quoted = false
  for (let index = start; index < text.length; index += 1) {
    const char = text[index]
    if (char === '"' && text[index - 1] !== "\\") quoted = !quoted
    if (quoted) continue
    if (char === "(") depth += 1
    if (char === ")") {
      depth -= 1
      if (depth === 0) return { start, end: index + 1, text: text.slice(start, index + 1) }
    }
  }
  throw new Error(`Unterminated KiCad block at byte ${start}`)
}

const blocksFor = (text, token) => {
  const blocks = []
  let cursor = 0
  while ((cursor = text.indexOf(token, cursor)) >= 0) {
    const block = findBalancedBlock(text, cursor)
    blocks.push(block)
    cursor = block.end
  }
  return blocks
}

const updateFootprint = (reference, mutate) => {
  const match = blocksFor(board, "\t(footprint").find((block) =>
    block.text.includes(`(property "Reference" "${reference}"`),
  )
  if (!match) throw new Error(`Missing footprint ${reference}`)
  const updated = mutate(match.text)
  board = board.slice(0, match.start) + updated + board.slice(match.end)
}

const updatePadNet = (footprint, padNumber, net) => {
  const pad = blocksFor(footprint, "\t\t(pad").find((block) =>
    block.text.startsWith(`\t\t(pad "${padNumber}" `),
  )
  if (!pad) throw new Error(`Missing pad ${padNumber}`)
  if (!/\(net "[^"]+"\)/.test(pad.text)) {
    throw new Error(`Pad ${padNumber} has no net`)
  }
  const updated = pad.text.replace(/\(net "[^"]+"\)/, `(net "${net}")`)
  return footprint.slice(0, pad.start) + updated + footprint.slice(pad.end)
}

const moveFootprint = (footprint, x, y) =>
  footprint.replace(
    /^(\t\t\(at) [-\d.]+ [-\d.]+(?: [-\d.]+)?\)$/m,
    `$1 ${x} ${y})`,
  )

const USB_CONN_N = "USB_CONN_N"
const USB_CONN_P = "USB_CONN_P"
const USB_ESD_N = "USB_ESD_N"
const USB_ESD_P = "USB_ESD_P"
const USB_MCU_N = "USB_MCU_N"
const USB_MCU_P = "USB_MCU_P"

updateFootprint("J1", (initial) => {
  let footprint = initial
  for (const pad of ["7", "9"]) footprint = updatePadNet(footprint, pad, USB_CONN_N)
  for (const pad of ["8", "10"]) footprint = updatePadNet(footprint, pad, USB_CONN_P)
  return footprint
})

updateFootprint("U2", (initial) => {
  let footprint = moveFootprint(initial, 64.5, 96)
  footprint = updatePadNet(footprint, "1", USB_CONN_N)
  footprint = updatePadNet(footprint, "3", USB_CONN_P)
  footprint = updatePadNet(footprint, "4", USB_ESD_P)
  footprint = updatePadNet(footprint, "6", USB_ESD_N)
  return footprint
})

updateFootprint("R4", (initial) => {
  let footprint = moveFootprint(initial, 77, 93.1)
  footprint = updatePadNet(footprint, "1", USB_ESD_P)
  footprint = updatePadNet(footprint, "2", USB_MCU_P)
  return footprint
})

updateFootprint("R5", (initial) => {
  let footprint = moveFootprint(initial, 77, 91.6)
  footprint = updatePadNet(footprint, "1", USB_ESD_N)
  footprint = updatePadNet(footprint, "2", USB_MCU_N)
  return footprint
})

updateFootprint("U1", (initial) => {
  let footprint = updatePadNet(initial, "13", USB_MCU_N)
  footprint = updatePadNet(footprint, "14", USB_MCU_P)
  return footprint
})

const oldUsbNets = new Set([
  "J1.DM1 to U2.IO2_CONNECTOR",
  "J1.DP1 to U2.IO1_CONNECTOR",
  "U2.IO1_MCU to R4.pin1",
  "U2.IO2_MCU to R5.pin1",
  "R4.pin2 to U1.GPIO20",
  "R5.pin2 to U1.GPIO19",
  USB_CONN_N,
  USB_CONN_P,
  USB_ESD_N,
  USB_ESD_P,
  USB_MCU_N,
  USB_MCU_P,
])
const USB_CC1 = "J1.CC1 to R2.pin1"

const point = (block, key) => {
  const match = block.match(new RegExp(`\\(${key} ([-\\d.]+) ([-\\d.]+)`))
  return match ? { x: Number(match[1]), y: Number(match[2]) } : null
}
const samePoint = (actual, x, y) =>
  actual && Math.abs(actual.x - x) < 1e-6 && Math.abs(actual.y - y) < 1e-6
const netOf = (block) => block.match(/\(net "([^"]+)"\)/)?.[1] ?? ""

const removeBlocks = []
for (const block of blocksFor(board, "\t(segment")) {
  const net = netOf(block.text)
  const start = point(block.text, "start")
  const end = point(block.text, "end")
  const touches = (x, y) => samePoint(start, x, y) || samePoint(end, x, y)
  const obsoletePower =
    net === "USB_VBUS_RAW" &&
    (touches(65.6375, 96) ||
      touches(66.8, 96) ||
      touches(67.5, 99.5) ||
      touches(68.5, 101.8))
  const obsoleteGround = net === "GND" && touches(63.3625, 96)
  if (oldUsbNets.has(net) || net === USB_CC1 || obsoletePower || obsoleteGround) {
    removeBlocks.push(block)
  }
}

for (const block of blocksFor(board, "\t(via")) {
  const net = netOf(block.text)
  const at = point(block.text, "at")
  const obsoleteVia =
    oldUsbNets.has(net) ||
    [[66.8, 96]].some(([x, y]) => samePoint(at, x, y))
  if (obsoleteVia) removeBlocks.push(block)
}

for (const block of blocksFor(board, "\t(gr_text")) {
  if (block.text.includes('PHASE 3 KICAD SOURCE — UNROUTED')) {
    removeBlocks.push(block)
  }
}

removeBlocks.sort((a, b) => b.start - a.start)
for (const block of removeBlocks) {
  board = board.slice(0, block.start) + board.slice(block.end)
}

const segment = ({ start, end, width = 0.2, layer = "F.Cu", net, uuid }) =>
  [
    "\t(segment",
    `\t\t(start ${start[0]} ${start[1]})`,
    `\t\t(end ${end[0]} ${end[1]})`,
    `\t\t(width ${width})`,
    "\t\t(locked yes)",
    `\t\t(layer "${layer}")`,
    `\t\t(net "${net}")`,
    `\t\t(uuid "${uuid}")`,
    "\t)",
  ].join(eol)

const via = ({ at, size = 0.6, drill = 0.3, net, uuid }) =>
  [
    "\t(via",
    `\t\t(at ${at[0]} ${at[1]})`,
    `\t\t(size ${size})`,
    `\t\t(drill ${drill})`,
    '\t\t(layers "F.Cu" "B.Cu")',
    "\t\t(locked yes)",
    `\t\t(net "${net}")`,
    `\t\t(uuid "${uuid}")`,
    "\t)",
  ].join(eol)

const copper = []
const addSegment = (values) => copper.push(segment(values))
const addVia = (values) => copper.push(via(values))

// Lift CC1 away from the fine-pitch reversible USB data breakout.
addSegment({ start: [54.32, 94.75], end: [55, 94.75], net: USB_CC1, uuid: "a1000000-0000-4000-8000-000000000001" })
addSegment({ start: [55, 94.75], end: [55.5, 94.25], net: USB_CC1, uuid: "a1000000-0000-4000-8000-000000000002" })
addSegment({ start: [55.5, 94.25], end: [60.5, 94.25], net: USB_CC1, uuid: "a1000000-0000-4000-8000-000000000003" })
addSegment({ start: [60.5, 94.25], end: [60.5, 92], net: USB_CC1, uuid: "a1000000-0000-4000-8000-000000000004" })
addSegment({ start: [60.5, 92], end: [63.975, 92], net: USB_CC1, uuid: "a1000000-0000-4000-8000-000000000005" })

// USB-C reversible-contact stubs. The main pair remains on F.Cu; only the two
// alternate contacts use short layer-changing branches before the ESD device.
addSegment({ start: [54.32, 96.25], end: [58.2, 96.25], net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000001" })
addSegment({ start: [58.2, 96.25], end: [59.8, 95.25], net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000002" })
addSegment({ start: [59.8, 95.25], end: [62.6, 95.25], net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000003" })
addSegment({ start: [62.6, 95.25], end: [63.3625, 95.05], net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-00000000000e" })
addVia({ at: [59.8, 95.25], size: 0.4, drill: 0.2, net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000004" })
addSegment({ start: [54.32, 95.25], end: [56, 95.15], net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000005" })
addVia({ at: [56, 95.15], size: 0.4, drill: 0.2, net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000006" })
addSegment({ start: [56, 95.15], end: [59.8, 95.25], layer: "B.Cu", net: USB_CONN_N, uuid: "a2000000-0000-4000-8000-000000000007" })

addSegment({ start: [54.32, 96.75], end: [59.8, 96.75], net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-000000000008" })
addSegment({ start: [59.8, 96.75], end: [62.6, 96.75], net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-000000000009" })
addSegment({ start: [62.6, 96.75], end: [63.3625, 96.95], net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-00000000000f" })
addVia({ at: [59.8, 96.75], size: 0.4, drill: 0.2, net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-00000000000a" })
addSegment({ start: [54.32, 95.75], end: [56, 95.85], net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-00000000000b" })
addVia({ at: [56, 95.85], size: 0.4, drill: 0.2, net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-00000000000c" })
addSegment({ start: [56, 95.85], end: [59.8, 96.75], layer: "In2.Cu", net: USB_CONN_P, uuid: "a2000000-0000-4000-8000-00000000000d" })

// ESD VBUS/GND escape without disturbing the F.Cu differential pair.
addSegment({ start: [63.3625, 96], end: [62.2, 96], width: 0.3, net: "GND", uuid: "a3000000-0000-4000-8000-000000000001" })
addSegment({ start: [65.6375, 96], end: [64.8, 96], width: 0.3, net: "USB_VBUS_RAW", uuid: "a3000000-0000-4000-8000-000000000002" })
addVia({ at: [64.8, 96], net: "USB_VBUS_RAW", uuid: "a3000000-0000-4000-8000-000000000003" })
addSegment({ start: [64.8, 96], end: [64.8, 97.6], width: 0.3, layer: "In2.Cu", net: "USB_VBUS_RAW", uuid: "a3000000-0000-4000-8000-000000000004" })
addSegment({ start: [64.8, 97.6], end: [63, 97.6], width: 0.3, layer: "In2.Cu", net: "USB_VBUS_RAW", uuid: "a3000000-0000-4000-8000-000000000005" })

// Main post-ESD USB pair: 0.20 mm width, 0.15 mm edge gap on F.Cu.
addSegment({ start: [65.6375, 95.05], end: [66.8, 95.05], net: USB_ESD_N, uuid: "a4000000-0000-4000-8000-000000000001" })
addSegment({ start: [66.8, 95.05], end: [68, 95.8], net: USB_ESD_N, uuid: "a4000000-0000-4000-8000-000000000002" })
addSegment({ start: [68, 95.8], end: [73.5, 92.5], net: USB_ESD_N, uuid: "a4000000-0000-4000-8000-000000000003" })
addSegment({ start: [73.5, 92.5], end: [74.5, 91.6], net: USB_ESD_N, uuid: "a4000000-0000-4000-8000-000000000004" })
addSegment({ start: [74.5, 91.6], end: [76.175, 91.6], net: USB_ESD_N, uuid: "a4000000-0000-4000-8000-000000000005" })

addSegment({ start: [65.6375, 96.95], end: [66.8, 96.95], net: USB_ESD_P, uuid: "a4000000-0000-4000-8000-000000000006" })
addSegment({ start: [66.8, 96.95], end: [68, 96.2], net: USB_ESD_P, uuid: "a4000000-0000-4000-8000-000000000007" })
addSegment({ start: [68, 96.2], end: [73.5, 92.9], net: USB_ESD_P, uuid: "a4000000-0000-4000-8000-000000000008" })
addSegment({ start: [73.5, 92.9], end: [74.5, 93.1], net: USB_ESD_P, uuid: "a4000000-0000-4000-8000-000000000009" })
addSegment({ start: [74.5, 93.1], end: [76.175, 93.1], net: USB_ESD_P, uuid: "a4000000-0000-4000-8000-00000000000a" })

addSegment({ start: [77.825, 91.6], end: [79, 91.6], net: USB_MCU_N, uuid: "a5000000-0000-4000-8000-000000000001" })
addSegment({ start: [79, 91.6], end: [80.25, 91.69], net: USB_MCU_N, uuid: "a5000000-0000-4000-8000-000000000002" })
addSegment({ start: [77.825, 93.1], end: [79, 93.1], net: USB_MCU_P, uuid: "a5000000-0000-4000-8000-000000000003" })
addSegment({ start: [79, 93.1], end: [80.25, 92.96], net: USB_MCU_P, uuid: "a5000000-0000-4000-8000-000000000004" })

const firstZone = board.indexOf(`${eol}\t(zone${eol}`)
if (firstZone < 0) throw new Error("Could not find insertion point before zones")
board =
  board.slice(0, firstZone) +
  eol +
  copper.join(eol) +
  board.slice(firstZone)

if (board.includes("\t\t(stackup")) {
  throw new Error("Board already contains a stackup; review before replacing it")
}
const stackup = [
  "\t\t(stackup",
  '\t\t\t(layer "F.SilkS"',
  '\t\t\t\t(type "Top Silk Screen")',
  "\t\t\t)",
  '\t\t\t(layer "F.Paste"',
  '\t\t\t\t(type "Top Solder Paste")',
  "\t\t\t)",
  '\t\t\t(layer "F.Mask"',
  '\t\t\t\t(type "Top Solder Mask")',
  "\t\t\t\t(thickness 0.0152)",
  "\t\t\t)",
  '\t\t\t(layer "F.Cu"',
  '\t\t\t\t(type "copper")',
  "\t\t\t\t(thickness 0.035)",
  "\t\t\t)",
  '\t\t\t(layer "dielectric 1"',
  '\t\t\t\t(type "prepreg")',
  '\t\t\t\t(color "FR4 natural")',
  "\t\t\t\t(thickness 0.0994)",
  '\t\t\t\t(material "3313")',
  "\t\t\t\t(epsilon_r 4.1)",
  "\t\t\t\t(loss_tangent 0.02)",
  "\t\t\t)",
  '\t\t\t(layer "In1.Cu"',
  '\t\t\t\t(type "copper")',
  "\t\t\t\t(thickness 0.0152)",
  "\t\t\t)",
  '\t\t\t(layer "dielectric 2"',
  '\t\t\t\t(type "core")',
  '\t\t\t\t(color "FR4 natural")',
  "\t\t\t\t(thickness 1.265)",
  '\t\t\t\t(material "FR4")',
  "\t\t\t\t(epsilon_r 4.6)",
  "\t\t\t\t(loss_tangent 0.02)",
  "\t\t\t)",
  '\t\t\t(layer "In2.Cu"',
  '\t\t\t\t(type "copper")',
  "\t\t\t\t(thickness 0.0152)",
  "\t\t\t)",
  '\t\t\t(layer "dielectric 3"',
  '\t\t\t\t(type "prepreg")',
  '\t\t\t\t(color "FR4 natural")',
  "\t\t\t\t(thickness 0.0994)",
  '\t\t\t\t(material "3313")',
  "\t\t\t\t(epsilon_r 4.1)",
  "\t\t\t\t(loss_tangent 0.02)",
  "\t\t\t)",
  '\t\t\t(layer "B.Cu"',
  '\t\t\t\t(type "copper")',
  "\t\t\t\t(thickness 0.035)",
  "\t\t\t)",
  '\t\t\t(layer "B.Mask"',
  '\t\t\t\t(type "Bottom Solder Mask")',
  "\t\t\t\t(thickness 0.0152)",
  "\t\t\t)",
  '\t\t\t(layer "B.Paste"',
  '\t\t\t\t(type "Bottom Solder Paste")',
  "\t\t\t)",
  '\t\t\t(layer "B.SilkS"',
  '\t\t\t\t(type "Bottom Silk Screen")',
  "\t\t\t)",
  '\t\t\t(copper_finish "ENIG")',
  "\t\t\t(dielectric_constraints yes)",
  "\t\t)",
].join(eol)
board = board.replace(`\t(setup${eol}`, `\t(setup${eol}${stackup}${eol}`)
board = board.replace("\t\t(capping no)", "\t\t(capping yes)")
board = board.replace("\t\t(filling no)", "\t\t(filling yes)")

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, board)
console.log(
  `Moved U2/R4/R5, removed ${removeBlocks.length} obsolete copper items, ` +
    `and added ${copper.length} controlled USB copper items`,
)

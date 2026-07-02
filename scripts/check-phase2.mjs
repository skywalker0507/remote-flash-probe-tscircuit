import fs from "node:fs"
import path from "node:path"

const circuitPath = path.resolve("dist/index/circuit.json")
if (!fs.existsSync(circuitPath)) {
  throw new Error("dist/index/circuit.json is missing; run npm run build first")
}

const soup = JSON.parse(fs.readFileSync(circuitPath, "utf8"))
const byType = (type) => soup.filter((item) => item.type === type)
const components = byType("source_component")
const ports = byType("source_port")
const pcbComponents = byType("pcb_component")
const pads = [...byType("pcb_smtpad"), ...byType("pcb_plated_hole")]
const results = []

const check = (name, condition, detail = "") => {
  if (!condition) throw new Error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`)
  results.push(`PASS: ${name}${detail ? ` — ${detail}` : ""}`)
}

const component = (name) => {
  const found = components.find((item) => item.name === name)
  if (!found) throw new Error(`Missing source component ${name}`)
  return found
}

const pcbComponent = (name) => {
  const source = component(name)
  const found = pcbComponents.find(
    (item) => item.source_component_id === source.source_component_id,
  )
  if (!found) throw new Error(`Missing PCB component ${name}`)
  return found
}

const port = (componentName, hint) => {
  const source = component(componentName)
  const found = ports.find(
    (item) =>
      item.source_component_id === source.source_component_id &&
      (item.name === hint || item.port_hints?.includes(hint)),
  )
  if (!found) throw new Error(`Missing port ${componentName}.${hint}`)
  return found
}

const pcbPort = (componentName, hint) => {
  const sourcePort = port(componentName, hint)
  const found = byType("pcb_port").find(
    (item) => item.source_port_id === sourcePort.source_port_id,
  )
  if (!found) throw new Error(`Missing PCB port ${componentName}.${hint}`)
  return found
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const approximately = (actual, expected, tolerance = 1e-6) =>
  Math.abs(actual - expected) <= tolerance
const netKey = (componentName, hint) =>
  port(componentName, hint).subcircuit_connectivity_map_key
const sameNet = (aComponent, aPin, bComponent, bPin) =>
  netKey(aComponent, aPin) === netKey(bComponent, bPin)
const componentPads = (name) =>
  pads.filter(
    (item) => item.pcb_component_id === pcbComponent(name).pcb_component_id,
  )

const rectIntersectsCircle = (rect, circle) => {
  const nearestX = Math.max(
    rect.center.x - rect.width / 2,
    Math.min(circle.center.x, rect.center.x + rect.width / 2),
  )
  const nearestY = Math.max(
    rect.center.y - rect.height / 2,
    Math.min(circle.center.y, rect.center.y + rect.height / 2),
  )
  return distance({ x: nearestX, y: nearestY }, circle.center) < circle.radius
}

const board = byType("pcb_board")[0]
check(
  "Board remains the reviewed 92 x 48 mm four-layer outline",
  board?.width === 92 && board?.height === 48 && board?.num_layers === 4,
)

const mountingHoles = byType("pcb_hole").filter(
  (hole) => hole.pcb_component_id === null && hole.hole_diameter === 3.2,
)
const circularKeepouts = byType("pcb_keepout").filter(
  (keepout) => keepout.shape === "circle",
)
check(
  "Every M3 hole has a concentric 7 mm all-copper-layer hardware keepout",
  mountingHoles.length === 4 &&
    circularKeepouts.length === 4 &&
    mountingHoles.every((hole) =>
      circularKeepouts.some(
        (keepout) =>
          keepout.center.x === hole.x &&
          keepout.center.y === hole.y &&
          keepout.radius === 3.5 &&
          ["top", "inner1", "inner2", "bottom"].every((layer) =>
            keepout.layers?.includes(layer),
          ),
      ),
    ),
)

const hardwareCollisions = circularKeepouts.flatMap((keepout) =>
  pcbComponents
    .filter((item) =>
      rectIntersectsCircle(
        { center: item.center, width: item.width, height: item.height },
        keepout,
      ),
    )
    .map((item) => item.source_component_id),
)
check(
  "No component body enters an M3 screw-head keepout",
  hardwareCollisions.length === 0,
  hardwareCollisions.join(", "),
)

const antennaKeepout = byType("pcb_keepout").find(
  (keepout) => keepout.shape === "rect",
)
check(
  "ESP32 and antenna keepout moved left together without changing edge geometry",
  pcbComponent("U1").display_offset_x === -11 &&
    antennaKeepout?.center.x === -11 &&
    antennaKeepout.center.y - antennaKeepout.height / 2 === board.height / 2,
)

check(
  "J3 remains the exact side-entry part with insertion at the right edge",
  component("J3").manufacturer_part_number === "SM08B-GHS-TB(LF)(SN)" &&
    pcbComponent("J3").rotation === 90 &&
    pcbComponent("J3").cable_insertion_center.x > board.width / 2 - 0.2,
)
check(
  "Target connector pitches match the exact 2.54 mm and 1.25 mm families",
  approximately(
    Math.abs(pcbPort("J2", "pin2").y - pcbPort("J2", "pin1").y),
    2.54,
  ) &&
    approximately(
      Math.abs(pcbPort("J3", "pin2").y - pcbPort("J3", "pin1").y),
      1.25,
    ),
)
check(
  "J3 footprint contains eight signal pads and two manufacturer hold-down pads",
  componentPads("J3").filter((pad) => pad.pcb_port_id).length === 8 &&
    componentPads("J3").filter((pad) => !pad.pcb_port_id).length === 2,
)
check(
  "J2 and J3 bodies clear their nearest M3 hardware zones",
  !rectIntersectsCircle(pcbComponent("J2"), {
    center: { x: 42, y: -20 },
    radius: 3.5,
  }) &&
    !rectIntersectsCircle(pcbComponent("J3"), {
      center: { x: 42, y: 20 },
      radius: 3.5,
    }),
)

const targetSignals = [
  "VTREF",
  "SWDIO",
  "SWCLK",
  "NRST",
  "TARGET_TX",
  "TARGET_RX",
  "BOOT0",
]
for (const [connectorName, firstRef] of [
  ["J2", 2],
  ["J3", 9],
]) {
  for (let index = 0; index < targetSignals.length; index += 1) {
    const signal = targetSignals[index]
    const ref = `D${firstRef + index}`
    check(
      `${connectorName} ${signal} has its own ESD device within 3.2 mm`,
      component(ref).manufacturer_part_number === "PESD3V3U1UL,315" &&
        sameNet(ref, "cathode", connectorName, signal) &&
        sameNet(ref, "anode", "U4", "GND") &&
        distance(pcbComponent(ref).center, pcbPort(connectorName, signal)) <= 3.2,
    )
  }
}
check(
  "The two target connectors do not share ESD components",
  new Set(
    Array.from({ length: 14 }, (_, index) => component(`D${index + 2}`).source_component_id),
  ).size === 14,
)

check(
  "SWD and UART series resistors form a channel bank between U4 and target protection",
  ["R8", "R9", "R10", "R11"].every((ref) => {
    const x = pcbComponent(ref).center.x
    return x > pcbComponent("U4").center.x && x < pcbComponent("D2").center.x
  }),
)
check(
  "TMUX1574 PWR footprint preserves 0.65 mm lead pitch and TSSOP row spacing",
  approximately(
    Math.abs(pcbPort("U4", "pin2").y - pcbPort("U4", "pin1").y),
    0.65,
  ) &&
    approximately(
      Math.abs(pcbPort("U4", "pin16").x - pcbPort("U4", "pin1").x),
      5.725,
    ),
)
check(
  "AP63203 WU footprint preserves TSOT-23-6 pitch and row spacing",
  approximately(
    Math.abs(pcbPort("U3", "pin2").y - pcbPort("U3", "pin1").y),
    0.95,
  ) &&
    approximately(
      Math.abs(pcbPort("U3", "pin6").x - pcbPort("U3", "pin1").x),
      2.275,
    ),
)
check(
  "ESP32 module footprint preserves the 1.27 mm perimeter pad pitch",
  approximately(
    Math.abs(pcbPort("U1", "pin2").y - pcbPort("U1", "pin1").y),
    1.27,
  ) &&
    componentPads("U1").length === 53,
)

check(
  "USB series resistors remain close to the shifted ESP32 pads",
  distance(pcbPort("R4", "pin2"), pcbPort("U1", "GPIO20")) < 2.6 &&
    distance(pcbPort("R5", "pin2"), pcbPort("U1", "GPIO19")) < 2.6,
)

check(
  "Buck input capacitor directly straddles the VIN/GND side",
  distance(pcbPort("C4", "pin1"), pcbPort("U3", "VIN")) < 2.2 &&
    distance(pcbPort("C4", "pin2"), pcbPort("U3", "GND")) < 2.2,
)
check(
  "Buck bootstrap capacitor is oriented between BST and SW",
  pcbComponent("C5").rotation === 270 &&
    distance(pcbPort("C5", "pin1"), pcbPort("U3", "BST")) < 2 &&
    distance(pcbPort("C5", "pin2"), pcbPort("U3", "SW")) < 2,
)
check(
  "Buck switch and output components are compact enough for controlled Phase 3 routing",
  distance(pcbPort("U3", "SW"), pcbPort("L1", "pin1")) < 3.6 &&
    distance(pcbPort("L1", "pin2"), pcbPort("C6", "pin1")) < 3.2 &&
    distance(pcbPort("L1", "pin2"), pcbPort("C7", "pin1")) < 3.2,
)

const horizontalGap = (left, right) =>
  right.center.x -
  right.width / 2 -
  (left.center.x + left.width / 2)
check(
  "J4 leaves insertion and finger space beside the BOOT button",
  horizontalGap(pcbComponent("SW2"), pcbComponent("J4")) >= 4.5,
)

const silkTexts = byType("pcb_silkscreen_text")
check(
  "Top silkscreen contains the product and safety labels",
  [
    "REMOTE FLASH PROBE REV A",
    "USB-C",
    "PWR",
    "STATUS",
    "RESET",
    "BOOT",
    "J2 TARGET 2.54 TOP",
    "J3 JST-GH SIDE",
    "VTREF_IN 3.0-3.6V ONLY",
    "TX/RX = TARGET VIEW",
    "USE ONE TARGET CONNECTOR ONLY",
  ].every((text) => silkTexts.some((item) => item.text === text && item.layer === "top")),
)
check(
  "Full target pinout moved to bottom silkscreen to avoid top-side overlap",
  silkTexts.some(
    (item) =>
      item.text.startsWith("1 GND | 2 VREF") &&
      item.layer === "bottom",
  ),
)
check(
  "Production silkscreen contains no REF** or footprint-description text",
  silkTexts.every(
    (item) =>
      !item.text.includes("REF**") &&
      !item.text.includes("kicad:") &&
      !item.text.includes("Package_"),
  ),
)
check(
  "Both target connectors have numeric and triangular Pin 1 marks",
  silkTexts.filter((item) => item.text === "1" && item.layer === "top").length >= 2 &&
    byType("pcb_silkscreen_line").filter((line) => line.pcb_component_id == null)
      .length >= 6,
)

check(
  "Target rails still have no direct connection to probe power",
  ["VTREF", "SWDIO", "SWCLK", "NRST", "TARGET_TX", "TARGET_RX", "BOOT0"].every(
    (signal) =>
      netKey("J2", signal) !== netKey("U1", "3V3") &&
      netKey("J2", signal) !== netKey("U3", "VIN"),
  ),
)
check(
  "Probe-off VTREF injection is limited by the 1 MOhm sense resistor",
  component("R16").resistance === 1_000_000 &&
    sameNet("R16", "pin1", "J2", "VTREF") &&
    sameNet("R16", "pin2", "U1", "GPIO8"),
)
check(
  "BOOT0 remains powered only from target VTREF",
  sameNet("Q2", "SOURCE", "J2", "VTREF") &&
    sameNet("Q2", "DRAIN", "J2", "BOOT0") &&
    netKey("Q2", "SOURCE") !== netKey("U1", "3V3"),
)
check(
  "Hardware blocks TMUX enable unless firmware and VTREF-valid gates both conduct",
  component("U5").manufacturer_part_number === "TLV803EA26RDBZR" &&
    component("Q5").manufacturer_part_number === "AO3400A" &&
    sameNet("Q4", "DRAIN", "U4", "EN_N") &&
    sameNet("Q4", "SOURCE", "Q5", "DRAIN") &&
    sameNet("Q5", "SOURCE", "U4", "GND") &&
    sameNet("Q5", "GATE", "U5", "RESET_N") &&
    sameNet("U5", "VDD", "J2", "VTREF") &&
    netKey("U5", "VDD") !== netKey("U1", "3V3"),
)

const cleanPreviewPath = path.resolve("dist/index/circuit-clean-preview.json")
check("Clean PCB preview JSON was generated", fs.existsSync(cleanPreviewPath))
const cleanSoup = JSON.parse(fs.readFileSync(cleanPreviewPath, "utf8"))
check(
  "Clean PCB preview hides fabrication/package and PCB-note layers",
  cleanSoup.every(
    (item) =>
      !item.type.startsWith("pcb_fabrication_note_") &&
      !item.type.startsWith("pcb_note_"),
  ),
)
const cleanPads = cleanSoup
  .filter((item) => item.type === "pcb_smtpad" || item.type === "pcb_plated_hole")
  .map((pad) => ({
    x: pad.x,
    y: pad.y,
    width: pad.width ?? pad.outer_diameter,
    height: pad.height ?? pad.outer_diameter,
  }))
const cleanDesignators = cleanSoup.filter(
  (item) =>
    item.type === "pcb_silkscreen_text" &&
    item.pcb_component_id &&
    /^[A-Z]+\d+$/.test(item.text),
)
const designatorBox = (item) => ({
  x: item.anchor_position.x,
  y: item.anchor_position.y,
  width: Math.max(item.font_size, item.text.length * item.font_size * 0.62) + 0.3,
  height: item.font_size + 0.3,
})
const boxesIntersect = (a, b) =>
  Math.abs(a.x - b.x) * 2 < a.width + b.width &&
  Math.abs(a.y - b.y) * 2 < a.height + b.height
check(
  "Clean preview retains all 66 designators and none overlap a pad",
  cleanDesignators.length === components.length &&
    cleanDesignators.every(
      (item) =>
        !cleanPads.some((pad) => boxesIntersect(designatorBox(item), pad)),
    ),
)

check("PCB remains unrouted", byType("pcb_trace").length === 0)
check("PCB still contains no vias", byType("pcb_via").length === 0)
check("PCB still contains no copper pours", byType("pcb_copper_pour").length === 0)

fs.mkdirSync("dist/reports", { recursive: true })
fs.writeFileSync(
  "dist/reports/phase2-checks.txt",
  `${results.join("\n")}\n\n${results.length} checks passed.\n`,
)
console.log(results.join("\n"))
console.log(`\n${results.length} Phase 2 checks passed.`)

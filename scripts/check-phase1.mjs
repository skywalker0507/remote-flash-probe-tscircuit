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

const componentPorts = (name) => {
  const id = component(name).source_component_id
  return ports.filter((item) => item.source_component_id === id)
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
  const found = componentPorts(componentName).find(
    (item) => item.name === hint || item.port_hints?.includes(hint),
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

const netKey = (componentName, hint) =>
  port(componentName, hint).subcircuit_connectivity_map_key

const sameNet = (aComponent, aPin, bComponent, bPin) =>
  netKey(aComponent, aPin) === netKey(bComponent, bPin)

const resistance = (name) => component(name).resistance

const names = components.map((item) => item.name)
check("No duplicate reference designators", new Set(names).size === names.length)

const board = byType("pcb_board")[0]
check(
  "Board is 92 x 48 mm, 4-layer, 1.6 mm FR-4",
  board?.width === 92 &&
    board?.height === 48 &&
    board?.num_layers === 4 &&
    board?.thickness === 1.6 &&
    board?.material === "fr4",
)

const holes = byType("pcb_hole").filter((hole) => hole.pcb_component_id === null)
check(
  "Four M3 clearance mounting holes exist",
  holes.length === 4 &&
    holes.every(
      (hole) =>
        hole.hole_shape === "circle" &&
        Math.abs(hole.hole_diameter - 3.2) < 1e-9,
    ),
)

const keepout = byType("pcb_keepout").find((item) => item.shape === "rect")
check(
  "Antenna keepout covers all four copper layers",
  keepout?.shape === "rect" &&
    keepout.center.x === -11 &&
    keepout.center.y - keepout.height / 2 === board.height / 2 &&
    keepout.width === 18 &&
    keepout.height === 6 &&
    ["top", "inner1", "inner2", "bottom"].every((layer) =>
      keepout.layers?.includes(layer),
    ),
)

const intersects = (a, b) =>
  Math.abs(a.x - b.x) * 2 < a.width + b.width &&
  Math.abs(a.y - b.y) * 2 < a.height + b.height

const keepoutBox = {
  x: keepout.center.x,
  y: keepout.center.y,
  width: keepout.width,
  height: keepout.height,
}
const componentKeepoutCollisions = pcbComponents.filter((item) =>
  intersects(
    {
      x: item.center.x,
      y: item.center.y,
      width: item.width,
      height: item.height,
    },
    keepoutBox,
  ),
)
const holeKeepoutCollisions = holes.filter((item) =>
  intersects(
    {
      x: item.x,
      y: item.y,
      width: item.hole_diameter,
      height: item.hole_diameter,
    },
    keepoutBox,
  ),
)
check(
  "No component or mounting hole intersects antenna keepout",
  componentKeepoutCollisions.length === 0 && holeKeepoutCollisions.length === 0,
)

const targetSignals = [
  "GND",
  "VTREF",
  "SWDIO",
  "SWCLK",
  "NRST",
  "TARGET_TX",
  "TARGET_RX",
  "BOOT0",
]
for (let index = 0; index < targetSignals.length; index += 1) {
  check(
    `Target connectors pin ${index + 1} both map to ${targetSignals[index]}`,
    sameNet("J2", `pin${index + 1}`, "J3", `pin${index + 1}`),
  )
}
check(
  "J3 is the exact side-entry JST-GH and faces the right board edge",
  component("J3").manufacturer_part_number === "SM08B-GHS-TB(LF)(SN)" &&
    pcbComponent("J3").rotation === 90 &&
    pcbComponent("J3").cable_insertion_center.x > board.width / 2 - 0.2,
)

const expectedPinMaps = {
  J1: [
    "A1",
    "B12",
    "A4",
    "B9",
    "B8",
    "A5",
    "B7",
    "A6",
    "A7",
    "B6",
    "A8",
    "B5",
    "B4",
    "A9",
    "B1",
    "A12",
    "SH1",
    "SH2",
    "SH3",
    "SH4",
  ],
  U3: ["FB", "EN", "VIN", "GND", "SW", "BST"],
  U4: [
    "SEL",
    "S1A",
    "S1B",
    "D1",
    "S2A",
    "S2B",
    "D2",
    "GND",
    "D3",
    "S3B",
    "S3A",
    "D4",
    "S4B",
    "S4A",
    "EN_N",
    "VDD",
  ],
  Q1: ["GATE", "SOURCE", "DRAIN"],
  Q2: ["GATE", "SOURCE", "DRAIN"],
  Q3: ["GATE", "SOURCE", "DRAIN"],
  Q4: ["GATE", "SOURCE", "DRAIN"],
  Q5: ["GATE", "SOURCE", "DRAIN"],
  U5: ["RESET_N", "GND", "VDD"],
}

const usbPorts = componentPorts("J1")
for (let left = 0; left < usbPorts.length; left += 1) {
  for (let right = left + 1; right < usbPorts.length; right += 1) {
    const leftPort = pcbPort("J1", usbPorts[left].name)
    const rightPort = pcbPort("J1", usbPorts[right].name)
    if (distance(leftPort, rightPort) < 0.01) {
      check(
        `J1 co-located contacts ${usbPorts[left].name}/${usbPorts[right].name} share a net`,
        usbPorts[left].subcircuit_connectivity_map_key ===
          usbPorts[right].subcircuit_connectivity_map_key,
      )
    }
  }
}
check(
  "J1 USB2 D+/D- contacts occupy distinct physical pads",
  distance(pcbPort("J1", "DP1"), pcbPort("J1", "DM1")) >= 0.5 &&
    distance(pcbPort("J1", "DP2"), pcbPort("J1", "DM2")) >= 0.5,
)
for (const [ref, expected] of Object.entries(expectedPinMaps)) {
  check(
    `${ref} datasheet pin map matches physical pin numbers`,
    expected.every(
      (pinName, index) => port(ref, `pin${index + 1}`).name === pinName,
    ),
  )
}

const expectedPortCounts = {
  U1: { source: 41, physicalPads: 53 },
  U2: { source: 6, physicalPads: 6 },
  U3: { source: 6, physicalPads: 6 },
  U4: { source: 16, physicalPads: 16 },
  Q1: { source: 3, physicalPads: 3 },
  Q2: { source: 3, physicalPads: 3 },
  Q3: { source: 3, physicalPads: 3 },
  Q4: { source: 3, physicalPads: 3 },
  Q5: { source: 3, physicalPads: 3 },
  U5: { source: 3, physicalPads: 3 },
  J1: { source: 20, physicalPads: 20 },
  J2: { source: 8, physicalPads: 8 },
  J3: { source: 10, physicalPads: 10 },
}
for (const [ref, expected] of Object.entries(expectedPortCounts)) {
  const source = component(ref)
  const pcb = pcbComponents.find(
    (item) => item.source_component_id === source.source_component_id,
  )
  const physicalPads = pads.filter(
    (item) => item.pcb_component_id === pcb?.pcb_component_id,
  )
  check(
    `${ref} source pin count matches footprint pad mapping`,
    componentPorts(ref).length === expected.source &&
      physicalPads.length === expected.physicalPads,
    `${expected.source} source pins / ${expected.physicalPads} pads`,
  )
}

for (const [ref, requiredPins] of Object.entries({
  U1: ["3V3", "GND1", "GND2", "EPAD", "EN"],
  U2: ["VBUS", "GND"],
  U3: ["VIN", "GND", "SW", "FB", "BST", "EN"],
  U4: ["VDD", "GND", "SEL", "EN_N"],
  U5: ["VDD", "GND", "RESET_N"],
})) {
  check(
    `${ref} required power/control pins are connected`,
    requiredPins.every((pinName) => Boolean(netKey(ref, pinName))),
  )
}

check(
  "TMUX1574 /EN has a 10k pull-up and two-series-NMOS hardware interlock",
  resistance("R7") === 10000 &&
    sameNet("R7", "pin1", "U4", "VDD") &&
    sameNet("R7", "pin2", "U4", "EN_N") &&
    sameNet("U4", "EN_N", "Q4", "DRAIN") &&
    sameNet("Q4", "SOURCE", "Q5", "DRAIN") &&
    sameNet("Q5", "SOURCE", "U4", "GND") &&
    sameNet("Q4", "GATE", "U1", "GPIO9") &&
    resistance("R21") === 100000 &&
    sameNet("R21", "pin1", "Q4", "GATE") &&
    sameNet("R21", "pin2", "U4", "GND") &&
    !sameNet("U4", "EN_N", "U1", "GPIO9"),
)
check(
  "TLV803E supervises only VTREF and gates Q5 after valid target voltage",
  component("U5").manufacturer_part_number === "TLV803EA26RDBZR" &&
    component("Q5").manufacturer_part_number === "AO3400A" &&
    sameNet("U5", "VDD", "J2", "VTREF") &&
    sameNet("U5", "RESET_N", "Q5", "GATE") &&
    resistance("R22") === 100000 &&
    sameNet("R22", "pin1", "J2", "VTREF") &&
    sameNet("R22", "pin2", "Q5", "GATE") &&
    netKey("U5", "VDD") !== netKey("U1", "3V3"),
)
check(
  "TMUX1574 SEL and all B inputs are grounded",
  ["SEL", "S1B", "S2B", "S3B", "S4B"].every((pinName) =>
    sameNet("U4", pinName, "U4", "GND"),
  ),
)
check(
  "SWDIO is a bidirectional TMUX channel with 47 ohm series resistance",
  sameNet("U4", "D1", "U1", "GPIO1") &&
    sameNet("U4", "S1A", "R8", "pin1") &&
    resistance("R8") === 47 &&
    sameNet("R8", "pin2", "J2", "SWDIO"),
)

check(
  "NRST is only pulled low by Q1 open drain",
  sameNet("Q1", "DRAIN", "J2", "NRST") &&
    sameNet("Q1", "SOURCE", "U4", "GND") &&
    sameNet("Q1", "GATE", "U1", "GPIO4") &&
    netKey("J2", "NRST") !== netKey("U1", "3V3"),
)
check(
  "BOOT0 PMOS orientation is source=VTREF, drain=BOOT0, gate=Q3 drain",
  sameNet("Q2", "SOURCE", "J2", "VTREF") &&
    sameNet("Q2", "DRAIN", "J2", "BOOT0") &&
    sameNet("Q2", "GATE", "Q3", "DRAIN"),
)
check(
  "BOOT0 defaults low through 100k and PMOS gate defaults to VTREF",
  resistance("R15") === 100000 &&
    sameNet("R15", "pin1", "J2", "BOOT0") &&
    sameNet("R15", "pin2", "U4", "GND") &&
    resistance("R13") === 100000 &&
    sameNet("R13", "pin1", "Q2", "GATE") &&
    sameNet("R13", "pin2", "J2", "VTREF"),
)

check(
  "VTREF is distinct from probe 3V3 and USB 5V",
  netKey("J2", "VTREF") !== netKey("U1", "3V3") &&
    netKey("J2", "VTREF") !== netKey("U3", "VIN"),
)
check(
  "VTREF sense begins with 1M series resistance",
  resistance("R16") === 1000000 &&
    resistance("R17") === 1000000 &&
    sameNet("R16", "pin1", "J2", "VTREF") &&
    sameNet("R16", "pin2", "U1", "GPIO8"),
)

for (const [connectorName, firstRef] of [["J2", 2], ["J3", 9]]) {
  for (let index = 1; index < targetSignals.length; index += 1) {
    const ref = `D${firstRef + index - 1}`
    check(
      `${connectorName} ${targetSignals[index]} has a local rail-less ESD clamp`,
      component(ref).manufacturer_part_number === "PESD3V3U1UL,315" &&
        sameNet(ref, "cathode", connectorName, targetSignals[index]) &&
        sameNet(ref, "anode", "U4", "GND"),
    )
  }
}

check(
  "USB CC1 and CC2 use independent 5.1k pull-downs",
  resistance("R2") === 5100 &&
    resistance("R3") === 5100 &&
    sameNet("J1", "CC1", "R2", "pin1") &&
    sameNet("J1", "CC2", "R3", "pin1") &&
    !sameNet("J1", "CC1", "J1", "CC2"),
)
check(
  "USB D+/D- pass through USBLC6-2SC6 and separate 22 ohm resistors",
  resistance("R4") === 22 &&
    resistance("R5") === 22 &&
    sameNet("J1", "DP1", "U2", "IO2_CONNECTOR") &&
    sameNet("J1", "DP2", "U2", "IO2_CONNECTOR") &&
    sameNet("J1", "DM1", "U2", "IO1_CONNECTOR") &&
    sameNet("J1", "DM2", "U2", "IO1_CONNECTOR") &&
    sameNet("U2", "IO2_MCU", "R4", "pin1") &&
    sameNet("U2", "IO1_MCU", "R5", "pin1") &&
    sameNet("R4", "pin2", "U1", "GPIO20") &&
    sameNet("R5", "pin2", "U1", "GPIO19") &&
    sameNet("U2", "GND", "U4", "GND"),
)
check(
  "USB 22 ohm resistors are placed beside the ESP32 USB pads",
  distance(pcbPort("R4", "pin2"), pcbPort("U1", "GPIO20")) < 3 &&
    distance(pcbPort("R5", "pin2"), pcbPort("U1", "GPIO19")) < 3,
)

check(
  "AP63203 fixed-output feedback and bootstrap network are present",
  sameNet("U3", "FB", "L1", "pin2") &&
    sameNet("C5", "pin1", "U3", "BST") &&
    sameNet("C5", "pin2", "U3", "SW") &&
    sameNet("U3", "SW", "L1", "pin1"),
)
check(
  "L1 is the exact 4.7uH part and renders with the correct unit",
  component("L1").inductance === 4.7e-6 &&
    component("L1").display_inductance === "4.7µH",
)
check(
  "AP63203 bootstrap capacitor is tightly placed",
  distance(pcbComponent("C5").center, pcbComponent("U3").center) <= 4.1,
)
const silkTexts = byType("pcb_silkscreen_text").map((item) => item.text)
check(
  "PCB silk declares the target voltage range and TX/RX perspective",
  silkTexts.includes("VTREF_IN 3.0-3.6V ONLY") &&
    silkTexts.includes("TX/RX = TARGET VIEW"),
)

check(
  "Target-off paths contain no direct target-to-probe power net",
  ["SWDIO", "SWCLK", "TARGET_TX", "TARGET_RX", "NRST", "BOOT0", "VTREF"].every(
    (signal) =>
      netKey("J2", signal) !== netKey("U1", "3V3") &&
      netKey("J2", signal) !== netKey("U3", "VIN"),
  ),
)

check("PCB contains no routed traces", byType("pcb_trace").length === 0)
check("PCB contains no vias", byType("pcb_via").length === 0)
check("PCB contains no copper pours", byType("pcb_copper_pour").length === 0)
check("Exact footprint pads are present", pads.length > 200, `${pads.length} pads`)

const fabricationOutputs = fs
  .readdirSync("dist", { recursive: true })
  .map(String)
  .filter((name) => /\.(gbr|gerber|drl|zip)$/i.test(name))
const unapprovedFabricationOutputs = fabricationOutputs.filter(
  (name) => !name.replaceAll("\\", "/").startsWith("fab/jlcpcb/"),
)
check(
  "No unapproved fabrication output was generated",
  unapprovedFabricationOutputs.length === 0,
  unapprovedFabricationOutputs.join(", "),
)
if (fabricationOutputs.length > 0) {
  check(
    "Approved JLCPCB fabrication outputs have a review manifest",
    fs.existsSync("dist/fab/jlcpcb/manifest.json"),
  )
}

fs.mkdirSync("dist/reports", { recursive: true })
fs.writeFileSync(
  "dist/reports/phase1-checks.txt",
  `${results.join("\n")}\n\n${results.length} checks passed.\n`,
)
console.log(results.join("\n"))
console.log(`\n${results.length} Phase 1 checks passed.`)

import fs from "node:fs"
import path from "node:path"
import { Resvg } from "@resvg/resvg-js"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"

const inputPath = path.resolve("dist/index/circuit.json")
if (!fs.existsSync(inputPath)) {
  throw new Error("dist/index/circuit.json is missing; run npm run build first")
}

const soup = JSON.parse(fs.readFileSync(inputPath, "utf8"))
const byType = (type) => soup.filter((item) => item.type === type)
const board = byType("pcb_board")[0]
const components = new Map(
  byType("pcb_component").map((item) => [item.pcb_component_id, item]),
)
const sourceComponents = new Map(
  byType("source_component").map((item) => [item.source_component_id, item]),
)
const componentRef = new Map(
  [...components.values()].map((item) => [
    item.pcb_component_id,
    sourceComponents.get(item.source_component_id)?.name,
  ]),
)

const padBoxes = [
  ...byType("pcb_smtpad").map((pad) => ({
    x: pad.x,
    y: pad.y,
    width: pad.width,
    height: pad.height,
  })),
  ...byType("pcb_plated_hole").map((pad) => ({
    x: pad.x,
    y: pad.y,
    width: pad.outer_diameter,
    height: pad.outer_diameter,
  })),
]

const textBox = (text, position = text.anchor_position) => ({
  x: position.x,
  y: position.y,
  width: Math.max(text.font_size, text.text.length * text.font_size * 0.62),
  height: text.font_size,
})
const expanded = (box, clearance) => ({
  ...box,
  width: box.width + clearance * 2,
  height: box.height + clearance * 2,
})
const intersects = (a, b) =>
  Math.abs(a.x - b.x) * 2 < a.width + b.width &&
  Math.abs(a.y - b.y) * 2 < a.height + b.height
const insideBoard = (box) =>
  Math.abs(box.x) + box.width / 2 <= board.width / 2 - 0.25 &&
  Math.abs(box.y) + box.height / 2 <= board.height / 2 - 0.25

const allSilk = byType("pcb_silkscreen_text")
let designators = allSilk.filter(
  (item) =>
    item.pcb_component_id &&
    componentRef.get(item.pcb_component_id) === item.text,
)
const componentsWithDesignators = new Set(
  designators.map((item) => item.pcb_component_id),
)
for (const component of components.values()) {
  const reference = componentRef.get(component.pcb_component_id)
  if (!reference || componentsWithDesignators.has(component.pcb_component_id)) {
    continue
  }
  const generated = {
    type: "pcb_silkscreen_text",
    pcb_silkscreen_text_id: `pcb_silkscreen_text_clean_${component.pcb_component_id}`,
    anchor_alignment: "center",
    anchor_position: { ...component.center },
    font: "tscircuit2024",
    font_size: 1.2,
    layer: component.layer ?? "top",
    text: reference,
    ccw_rotation: 0,
    pcb_component_id: component.pcb_component_id,
    subcircuit_id: component.subcircuit_id,
  }
  soup.push(generated)
  allSilk.push(generated)
  designators.push(generated)
}
const occupiedText = allSilk
  .filter((item) => !designators.includes(item))
  .map((item) => expanded(textBox(item), 0.2))

let moved = 0
for (const text of designators) {
  const component = components.get(text.pcb_component_id)
  const gap = 0.45
  const halfTextWidth = textBox(text).width / 2
  const halfTextHeight = text.font_size / 2
  const candidates = [
    {
      x: component.center.x,
      y: component.center.y + component.height / 2 + gap + halfTextHeight,
    },
    {
      x: component.center.x,
      y: component.center.y - component.height / 2 - gap - halfTextHeight,
    },
    {
      x: component.center.x + component.width / 2 + gap + halfTextWidth,
      y: component.center.y,
    },
    {
      x: component.center.x - component.width / 2 - gap - halfTextWidth,
      y: component.center.y,
    },
  ]
  for (let radius = 1.5; radius <= 6; radius += 0.75) {
    for (let angle = 0; angle < 360; angle += 45) {
      const radians = (angle * Math.PI) / 180
      candidates.push({
        x: component.center.x + Math.cos(radians) * radius,
        y: component.center.y + Math.sin(radians) * radius,
      })
    }
  }

  const original = text.anchor_position
  const selected = candidates.find((position) => {
    const box = expanded(textBox(text, position), 0.15)
    return (
      insideBoard(box) &&
      !padBoxes.some((pad) => intersects(box, pad)) &&
      !occupiedText.some((other) => intersects(box, other))
    )
  })
  if (!selected) {
    throw new Error(`Could not place ${text.text} without overlapping a pad`)
  }
  text.anchor_position = selected
  occupiedText.push(expanded(textBox(text), 0.2))
  if (selected.x !== original.x || selected.y !== original.y) moved += 1
}

const cleanSoup = soup.filter(
  (item) =>
    !item.type.startsWith("pcb_fabrication_note_") &&
    !item.type.startsWith("pcb_note_"),
)
const outputDir = path.resolve("dist/index")
for (const extension of ["svg", "png"]) {
  const rawPath = path.join(outputDir, `pcb.${extension}`)
  if (fs.existsSync(rawPath)) {
    fs.copyFileSync(rawPath, path.join(outputDir, `pcb-debug.${extension}`))
  }
}
fs.writeFileSync(
  path.join(outputDir, "circuit-clean-preview.json"),
  `${JSON.stringify(cleanSoup, null, 2)}\n`,
)

const svg = convertCircuitJsonToPcbSvg(cleanSoup, {
  width: 1600,
  height: 835,
  layer: "top",
  showPcbNotes: false,
  showCourtyards: false,
  shouldDrawRatsNest: false,
  shouldDrawErrors: false,
  showErrorsInTextOverlay: false,
  includeVersion: false,
  matchBoardAspectRatio: true,
})
fs.writeFileSync(path.join(outputDir, "pcb-clean.svg"), svg)
fs.writeFileSync(path.join(outputDir, "pcb.svg"), svg)
const png = new Resvg(svg, {
  fitTo: { mode: "width", value: 1600 },
}).render()
fs.writeFileSync(path.join(outputDir, "pcb-clean.png"), png.asPng())
fs.writeFileSync(path.join(outputDir, "pcb.png"), png.asPng())

console.log(
  `Wrote clean PCB preview: ${designators.length} designators retained, ${moved} repositioned, fabrication notes hidden.`,
)

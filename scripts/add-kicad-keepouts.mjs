import fs from "node:fs"
import path from "node:path"

const boardPath = path.resolve(
  process.argv[2] ?? "kicad/remote-flash-probe.kicad_pcb",
)
let board = fs.readFileSync(boardPath, "utf8")

const mountingHoles = [
  { x: 58, y: 80, reference: "H1" },
  { x: 142, y: 80, reference: "H2" },
  { x: 58, y: 120, reference: "H3" },
  { x: 142, y: 120, reference: "H4" },
]

for (const { x, y, reference } of mountingHoles) {
  const position = `\t\t(at ${x} ${y})`
  const positionIndex = board.indexOf(position)
  const footprintIndex = board.lastIndexOf(
    '\t(footprint "tscircuit:hole_circle_holeDiameter3.2mm"',
    positionIndex,
  )
  const nextFootprintIndex = board.indexOf("\n\t(footprint ", positionIndex)
  const blockEnd =
    nextFootprintIndex === -1 ? board.lastIndexOf("\n)") : nextFootprintIndex

  if (positionIndex === -1 || footprintIndex === -1 || blockEnd === -1) {
    throw new Error(`Unable to locate M3 mounting hole at ${x}, ${y}`)
  }

  const block = board.slice(footprintIndex, blockEnd)
  let updatedBlock = block.replace(
    '(property "Reference" ""',
    `(property "Reference" "${reference}"`,
  )
  const referenceEnd = updatedBlock.indexOf('\n\t\t(property "Value"')
  const referenceBlock = updatedBlock.slice(0, referenceEnd)
  if (!referenceBlock.includes("(hide yes)")) {
    updatedBlock = updatedBlock.replace(
      `(property "Reference" "${reference}"\n\t\t\t(at 0 0 0)\n\t\t\t(layer "F.SilkS")`,
      `(property "Reference" "${reference}"\n\t\t\t(at 0 0 0)\n\t\t\t(layer "F.SilkS")\n\t\t\t(hide yes)`,
    )
  }

  board = `${board.slice(0, footprintIndex)}${updatedBlock}${board.slice(blockEnd)}`
}

const layers = '"F.Cu" "In1.Cu" "In2.Cu" "B.Cu"'
const polygon = (
  name,
  uuid,
  points,
  { blockPads = true, blockFootprints = true } = {},
) => `
\t(zone
\t\t(net 0)
\t\t(net_name "")
\t\t(layers ${layers})
\t\t(uuid ${uuid})
\t\t(name "${name}")
\t\t(hatch edge 0.5)
\t\t(keepout
\t\t\t(tracks not_allowed)
\t\t\t(vias not_allowed)
\t\t\t${blockPads ? "(pads not_allowed)" : ""}
\t\t\t(copperpour not_allowed)
\t\t\t${blockFootprints ? "(footprints not_allowed)" : ""}
\t\t)
\t\t(polygon
\t\t\t(pts
${points.map(([x, y]) => `\t\t\t\t(xy ${x} ${y})`).join("\n")}
\t\t\t)
\t\t)
\t)
`

const circlePoints = (cx, cy, radius, count = 16) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (2 * Math.PI * index) / count
    return [
      Number((cx + Math.cos(angle) * radius).toFixed(4)),
      Number((cy + Math.sin(angle) * radius).toFixed(4)),
    ]
  })

const keepouts = [
  polygon(
    "RFP_ANTENNA_KEEPOUT",
    "a0f00000-0000-4000-8000-000000000001",
    [
      [80, 70],
      [98, 70],
      [98, 76],
      [80, 76],
    ],
  ),
  ...[
    [58, 80],
    [142, 80],
    [58, 120],
    [142, 120],
  ].map(([x, y], index) =>
    polygon(
      `RFP_M3_${index + 1}_KEEPOUT`,
      `a0f00000-0000-4000-8000-00000000000${index + 2}`,
      circlePoints(x, y, 3.5),
      { blockPads: false, blockFootprints: false },
    ),
  ),
]

for (const keepout of keepouts) {
  const name = keepout.match(/\(name "([^"]+)"\)/)?.[1]
  if (!name || board.includes(`(name "${name}")`)) continue
  board = `${board.slice(0, board.lastIndexOf(")"))}${keepout})\n`
}

fs.writeFileSync(boardPath, board)
console.log(
  `Ensured H1-H4 references and five all-layer rule-area keepouts in ${boardPath}`,
)

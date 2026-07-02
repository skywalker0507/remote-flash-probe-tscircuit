import fs from "node:fs"

const soup = JSON.parse(fs.readFileSync("dist/index/circuit.json", "utf8"))
const components = soup.filter((item) => item.type === "source_component")
const mpnOverrides = {
  F1: "1206L075/16WR",
  L1: "SWPA4020S4R7MT",
  SW1: "PTS636SMG25SMTRLFS",
  SW2: "PTS636SMG25SMTRLFS",
}
const valueOf = (item) =>
  item.display_resistance ??
  item.display_capacitance ??
  item.display_inductance ??
  item.display_current_rating ??
  ""

const rowsByKey = new Map()
for (const item of components) {
  const mpn = item.manufacturer_part_number ?? mpnOverrides[item.name]
  if (!mpn) throw new Error(`Missing exact MPN for ${item.name}`)
  const value = valueOf(item)
  const key = `${mpn}\u0000${value}`
  const row = rowsByKey.get(key) ?? { mpn, value, refs: [] }
  row.refs.push(item.name)
  rowsByKey.set(key, row)
}

const csvEscape = (value) => `"${String(value).replaceAll('"', '""')}"`
const lines = ["Quantity,References,Manufacturer Part Number,Value"]
for (const row of [...rowsByKey.values()].sort((a, b) =>
  a.refs[0].localeCompare(b.refs[0], undefined, { numeric: true }),
)) {
  lines.push(
    [
      row.refs.length,
      row.refs.join(" "),
      row.mpn,
      row.value,
    ]
      .map(csvEscape)
      .join(","),
  )
}

fs.mkdirSync("dist/reports", { recursive: true })
fs.writeFileSync("dist/reports/bom.csv", `${lines.join("\n")}\n`)
console.log(`Wrote dist/reports/bom.csv (${rowsByKey.size} line items)`)

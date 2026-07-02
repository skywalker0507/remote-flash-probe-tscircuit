import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const [mode, directoryArg, sourceArg] = process.argv.slice(2)
if (!["create", "verify"].includes(mode) || !directoryArg) {
  throw new Error(
    "Usage: fab-manifest.mjs <create|verify> <fabrication-directory> [source-board]",
  )
}

const directory = path.resolve(directoryArg)
const manifestPath = path.join(directory, "manifest.json")
const source = sourceArg ? path.resolve(sourceArg) : undefined
const sha256 = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex")
const relativeFiles = () =>
  fs
    .readdirSync(directory, { recursive: true })
    .map(String)
    .filter((relative) => relative.replaceAll("\\", "/") !== "manifest.json")
    .filter((relative) => fs.statSync(path.join(directory, relative)).isFile())
    .sort()

if (!fs.existsSync(directory)) throw new Error(`Missing directory: ${directory}`)
if (source && !fs.existsSync(source)) throw new Error(`Missing source: ${source}`)

if (mode === "create") {
  const manifest = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: source
      ? {
          path: path.relative(process.cwd(), source).replaceAll("\\", "/"),
          bytes: fs.statSync(source).size,
          sha256: sha256(source),
        }
      : null,
    files: relativeFiles().map((relative) => {
      const file = path.join(directory, relative)
      return {
        path: relative.replaceAll("\\", "/"),
        bytes: fs.statSync(file).size,
        sha256: sha256(file),
      }
    }),
  }
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`Created ${manifestPath} with ${manifest.files.length} files`)
} else {
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest: ${manifestPath}`)
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  const failures = []
  const expected = new Set(manifest.files.map((record) => record.path))
  for (const record of manifest.files) {
    const file = path.join(directory, record.path)
    if (!fs.existsSync(file)) {
      failures.push(`missing: ${record.path}`)
      continue
    }
    if (fs.statSync(file).size !== record.bytes || sha256(file) !== record.sha256) {
      failures.push(`changed: ${record.path}`)
    }
  }
  for (const relative of relativeFiles()) {
    const normalized = relative.replaceAll("\\", "/")
    if (!expected.has(normalized)) failures.push(`untracked: ${normalized}`)
  }
  if (source && manifest.source?.sha256 !== sha256(source)) {
    failures.push(`source changed: ${source}`)
  }
  if (failures.length) {
    throw new Error(`Manifest verification failed:\n${failures.join("\n")}`)
  }
  console.log(`Verified ${manifest.files.length} files against ${manifestPath}`)
}

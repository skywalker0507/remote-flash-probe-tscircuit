# Reusable PCB Toolkit

Copy this directory and `docs/pcb-development-playbook.md` into a new PCB
repository. The scripts require only Node.js; the DRC gate additionally needs
KiCad CLI.

## Included generic tools

### `scripts/fab-manifest.mjs`

Creates or verifies a recursive SHA-256 manifest for a fabrication directory:

```powershell
node pcb-toolkit/scripts/fab-manifest.mjs create dist/fab/vendor kicad/board.kicad_pcb
node pcb-toolkit/scripts/fab-manifest.mjs verify dist/fab/vendor kicad/board.kicad_pcb
```

Run `create` only after all outputs and previews exist. Run `verify` immediately
before upload so stale BOM, Gerber, drill or preview files cannot be mixed.

### `scripts/kicad-drc-gate.mjs`

Runs KiCad DRC, rejects forbidden diagnostic categories and rejects any category
not explicitly listed in the project configuration:

```powershell
node pcb-toolkit/scripts/kicad-drc-gate.mjs pcb-toolkit/project-config.example.json
```

Copy the example config into the project and replace every placeholder. Keep
the allow-list narrow. An allowed category is not automatically an accepted
instance; project-specific checks must still identify exact known exceptions.

## Current project scripts: reuse classification

Directly reusable:

- `scripts/run-tsci.mjs`: Windows/local-Bun tscircuit wrapper.
- `scripts/generate-clean-pcb-preview.mjs`: preview cleanup and designator
  collision search, assuming the same Circuit JSON schema.
- `scripts/generate-bom.mjs`: usable when the new project supplies its own
  reviewed MPN overrides.
- this toolkit's manifest and DRC gate.

Reusable after parameterization:

- `scripts/generate-jlcpcb-fab.mjs`: extract board path, layer list, stackup,
  vendor options and expected output list into project configuration.
- `scripts/check-phase1.mjs` and `check-phase2.mjs`: retain the framework but
  replace all project topology, pin-map, keepout and footprint assertions.
- `scripts/check-phase3.mjs`: retain layer/net/DRC parsing but replace critical
  nets, route limits and accepted physical exceptions.
- `scripts/check-phase4.mjs`: retain file/hash/archive checks but replace layer
  count, filenames and fabrication process requirements.
- `scripts/add-kicad-keepouts.mjs`: parameterize board geometry and named
  keepout regions.

Project-specific; do not copy as general solutions:

- `scripts/reroute-kicad-usb.mjs`: tied to this board's coordinates, nets,
  USB4105 footprint and JLC stackup.
- `scripts/bridge-kicad-track.py`: repair utility for one routing result.
- electrical assertions for TMUX1574, BOOT0, VTREF and the target connectors.

## Recommended new-project structure

```text
AGENTS.md
docs/
  architecture.md
  pcb-development-playbook.md
  fabrication-order-guide.md
src/
  components/
  constants.ts
scripts/
  lib/
  check-electrical.mjs
  check-placement.mjs
  check-routing.mjs
  generate-fab.mjs
pcb-toolkit/
kicad/
  checkpoints/
dist/
  logs/
  reports/
  previews/
  fab/
```

Start with small project-specific check files. Do not build one giant universal
PCB checker: exact electrical intent is the valuable part and cannot be safely
inferred from generic rules.

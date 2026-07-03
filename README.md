# ESP32-S3 Remote Flash Probe

ESP32-S3 Wi-Fi remote STM32 flashing and logging probe. Tscircuit remains the
declarative source for the schematic, exact footprints, BOM, and reviewed
placement. Phase 3 routing is maintained in the KiCad project under `kicad/`.

## Target compatibility

The first hardware revision supports **self-powered 3.3 V targets only**:
`VTREF_IN` must be within 3.0 V to 3.6 V. VTREF is a sense/reference input and
never powers the target. TMUX1574 is a bidirectional switch, not a level
translator; 1.8 V and 5 V targets are not supported.

Firmware must leave GPIO9 `TARGET_ENABLE` low until VTREF has passed an ADC
threshold, hysteresis, and debounce check. Hardware Q4 inverts this high-active
control. A target-powered TLV803EA26RDBZR supervisor and series AO3400A add an
independent interlock: below 2.64 V, firmware cannot pull TMUX1574 `/EN` low.

The board uses a 92 mm × 48 mm long-form outline. USB-C enters from
the left; the exact `SM08B-GHS-TB(LF)(SN)` JST-GH connector exits horizontally
through the right edge.

J2 and J3 are alternate connectors for the same target nets. Use exactly one at
a time; never connect two powered targets.

## Commands

```powershell
npm ci
npm run verify
npm run preview
npm run check:phase3
npm run fab:jlcpcb
```

`npm run preview` generates the schematic, local static viewer, and clean
`dist/index/pcb.svg` / `pcb.png` (also copied as `pcb-clean.*`). The clean PCB view hides
fabrication/package annotations, retains real designators and functional
silkscreen, and automatically moves designators away from pads. The unfiltered
renderer output is retained as `pcb-debug.svg` / `pcb-debug.png`, and raw Circuit
JSON is preserved for footprint diagnostics.

## Phase 3 routing state

The canonical tscircuit board intentionally remains routing-disabled so that a
rebuild cannot replace controlled copper. The routed four-layer working board is
`kicad/remote-flash-probe.kicad_pcb`:

- F.Cu: components, USB/buck critical routes, and local signals.
- In1.Cu: uninterrupted primary GND plane; no signal tracks.
- In2.Cu: power distribution and selected slow signals.
- B.Cu: ordinary/slow signals plus GND fill.

`npm run check:phase3` runs KiCad DRC and verifies the layer policy, keepouts,
target connector maps, GND stitching, critical locked routes, and absence of
fabrication outputs. Five connectivity diagnostics are intentionally classified:
two are KiCad zone-graph reports between the In1/B GND fills, which are joined
by 50 through GND vias, and three describe the four mounting tabs of J1's one
piece metal USB shield. There are no signal clearance, short, crossing,
dangling, isolated-copper, or starved-thermal errors.

## Phase 4 prototype package

The reviewed prototype board uses the JLCPCB JLC04161H-3313 four-layer stackup,
ENIG, and epoxy-filled/capped via-in-pad for the exact USB4105 footprint. The
F.Cu USB pair is specified as 90 ohm differential over the uninterrupted In1
GND plane.

`npm run fab:jlcpcb` regenerates and audits the bare-board upload archive at
`dist/fab/jlcpcb/remote-flash-probe-rev-a-gerbers.zip`. It does not upload or
order anything. See [docs/jlcpcb-order-guide.md](docs/jlcpcb-order-guide.md)
before requesting a quote.

Mechanical enclosure/STEP sign-off is intentionally deferred for the open-board
prototype. Target-off leakage measurement is deferred until assembled hardware
exists, but it remains a mandatory gate before unattended deployment.

See [docs/phase-2-review.md](docs/phase-2-review.md) for the current review,
[docs/phase-1-report.md](docs/phase-1-report.md) for the original design record,
[docs/phase-3-routing.md](docs/phase-3-routing.md) for routing details, and
`dist/reports/bom.csv` for the generated BOM.

For future projects, start with
[docs/pcb-development-playbook.md](docs/pcb-development-playbook.md) and copy
the generic scripts described in [pcb-toolkit/README.md](pcb-toolkit/README.md).

A compact, tool-neutral handoff for a clean atopile comparison is available at
[handoff/atopile/README.md](handoff/atopile/README.md). It contains the exact
hardware specification, structured pin/board data, BOM, acceptance gates,
bootstrap prompt and comparison scorecard without the old autorouting history.

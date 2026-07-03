# Acceptance Tests And Phase Gates

These are product checks, not tscircuit-specific tests. Implement them with
atopile assertions, generated-netlist inspection, KiCad CLI, or small
project-local scripts.

## Phase 0 — environment and architecture

- Record exact `ato --version`, KiCad version, OS/WSL mode and editor extension
  version.
- Pin the atopile version in `ato.yaml`.
- Commit the empty/scaffolded project before circuit implementation.
- Define one module per functional block listed in `HARDWARE_SPEC.md`.
- Confirm the new project will not import the old routed PCB during Phase 1/2.

Gate: reproducible clean build from a fresh checkout.

## Phase 1 — electrical design and exact parts

### Global

- No duplicate reference designators.
- No placeholder component or “similar pin count” footprint.
- Every BOM item has exact MPN, value and footprint.
- All required IC power, ground and control pins are connected.
- All unconnected pins are intentionally documented.
- Generated BOM exactly matches `parts.csv` by MPN, quantity and reference set.

### Critical physical pin maps

Check generated symbol pins against footprint pad numbers:

- ESP32-S3-WROOM-1-N16R8: 41 logical pins; split EPAD geometry is permitted but
  must map to pin 41/GND.
- USB4105-GF-A: exact 20 logical contact/stake map.
- USBLC6-2SC6: exact six-pin channel map.
- AP63203WU-7: pins 1–6 = FB, EN, VIN, GND, SW, BST.
- TMUX1574PWR: exact 16-pin map from `design-data.json`.
- Q1–Q5: pin 1 gate, pin 2 source, pin 3 drain.
- TLV803EA26RDBZR: pin 1 `/RESET`, pin 2 GND, pin 3 VDD.

### Target connectors

- J2 pins 1–8 exactly equal the shared target connector table.
- J3 pins 1–8 exactly equal the same table.
- J3 pads 9/10 are mechanical only.
- J2 and J3 are electrically parallel alternatives.
- Every connector has an explicit Pin 1 marking strategy.

### Target isolation

- TMUX VDD is probe 3V3.
- SEL and all B inputs are GND.
- `/EN` has 10 kΩ pull-up to probe 3V3.
- GPIO9 has 100 kΩ pulldown.
- Q4 drain is `/EN`; Q4 source reaches ground only through Q5.
- Q5 gate is controlled by target-powered U5 and pulled up only to VTREF.
- With VTREF absent or below 2.64 V, GPIO9 high cannot pull `/EN` low.
- SWDIO uses one bidirectional analog-switch channel.
- SWDIO/SWCLK use 47 Ω series resistors.
- UART lines use 1 kΩ series resistors.

### NRST and BOOT0

- NRST can only be actively pulled low by Q1.
- No probe-powered pull-up or push-pull output drives NRST high.
- Q2 source is VTREF and drain is BOOT0.
- AO3401A body diode points from BOOT0 toward VTREF.
- BOOT0 has 100 kΩ pulldown.
- BOOT0 defaults low.
- GPIO7 defaults low through 100 kΩ.

### VTREF and target-off audit

- VTREF has no direct conductive path to probe 3V3 or USB 5 V.
- ADC path starts with R16 1 MΩ.
- Divider is 1 MΩ / 1 MΩ and filter is 4.7 nF.
- BOOT0 high is sourced only from target VTREF.
- Target interface ESD returns to GND, not probe power rails.
- Probe-on/target-off and probe-off/target-on paths are documented.

### USB

- CC1 and CC2 each have their own 5.1 kΩ to GND.
- GPIO19 is D- and GPIO20 is D+.
- D-/D+ channel polarity remains correct through U2.
- R4/R5 are separate 22 Ω resistors.
- VBUS passes through F1 before powering the probe.
- D1 polarity is cathode to protected USB 5 V and anode to GND.
- Shield connection remains an explicit 0 Ω option.

### Buck

- AP63203 fixed-output FB connects to 3V3.
- EN and VIN connect to protected USB 5 V.
- C4 is VIN-to-GND.
- C5 is BST-to-SW.
- L1 is 4.7 µH.
- C6/C7 are two 22 µF output capacitors.

Gate: clean electrical build, exact BOM, readable schematic and all Phase 1
checks passed.

## Phase 2 — unrouted layout

- Board is exactly 92 mm × 48 mm, four-layer, 1.6 mm.
- Four 3.2 mm mounting holes exist at the coordinates in `design-data.json`.
- Each mounting hole has a concentric 7 mm hardware keepout.
- No component body enters an M3 hardware keepout.
- ESP32 antenna is at the top edge facing outward.
- Antenna keepout exists on every copper layer and contains no component or
  mounting hole.
- USB-C exits the left edge.
- J3 is the exact side-entry connector and exits the right edge.
- J2/J3 clear the two right-side M3 hardware zones.
- Buck placement follows actual VIN/GND/BST/SW/L1/COUT pads.
- U2 is beside USB-C; R4/R5 are beside ESP32 USB pads.
- Each target connector has its own seven-device ESD bank beside the connector.
- Top silkscreen includes product, revision, USB, button, LED, connector and
  3.0–3.6 V warnings.
- Target TX/RX perspective and “use one target connector only” are explicit.
- Production silkscreen contains designators and functional text, not package
  names or full passive values.

Fair-comparison gate: stop here and record effort before opening the old routed
KiCad board.

## Phase 3 — routing

- Use JLC04161H-3313 before calculating USB geometry.
- In1.Cu contains no non-GND tracks.
- In1.Cu is a continuous GND plane beneath USB and ordinary signals.
- USB post-ESD pair remains on F.Cu without vias.
- USB differential geometry targets 90 Ω and has documented width/gap/skew.
- Buck VIN/SW/L1/COUT/GND loop is manually reviewed.
- SW node is small and isolated from USB, antenna, target signals and VTREF.
- Target ESD return paths are short.
- Power traces use justified widths.
- GND stitching is adequate without perforating the antenna region.
- No track, via or pour enters antenna or M3 keepouts.
- KiCad DRC has no unexplained short, clearance, crossing, dangling,
  isolated-copper or thermal errors.

Gate: independent layer-by-layer review and saved DRC report.

## Phase 4 — fabrication output

- Gerbers contain exactly four copper layers, two masks, required silkscreens
  and one closed board outline.
- Separate PTH and NPTH drill files exist.
- Four 3.2 mm NPTH M3 holes are recognized.
- USB locating holes and shield slots are recognized correctly.
- Order requires ENIG, 90 Ω impedance control and epoxy-filled/capped
  via-in-pad.
- Bare-PCB upload ZIP contains no BOM or placement file.
- BOM/PnP are separately reviewed.
- Output directory has a SHA-256 manifest tied to the exact source commit and
  KiCad board.
- JLCPCB online Gerber/DFM view is inspected before payment.

## Phase 5 — physical tests

These cannot be replaced by atopile, KiCad or AI review:

- resistance checks before power;
- current-limited first power;
- 3V3 startup and ESP32 reset/boot behavior;
- USB enumeration and sustained communication;
- SWD erase/program/verify;
- continuous UART receive;
- NRST and BOOT0 recovery sequence;
- U5 threshold and release delay;
- forced GPIO9-high fault with VTREF absent;
- target-off leakage on VTREF, SWDIO, SWCLK, NRST, TARGET_TX, TARGET_RX and
  BOOT0;
- probe-on/target-off, probe-off/target-on, both-on and hot-plug matrix;
- thermal and long-duration soak.

No unattended deployment before physical leakage and power-state tests pass.

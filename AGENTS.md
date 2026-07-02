# Remote Flash Probe Development Guide

## Objective

Design a simple and reliable ESP32-S3 remote flashing probe using tscircuit.

The probe shall:

- Connect to a server over Wi-Fi.
- Download STM32 firmware.
- Erase, program, and verify STM32 devices over SWD.
- Control target NRST.
- Continuously receive target UART logs.
- Upload status, results, and logs.
- Recover targets remotely using BOOT0 and NRST.
- Initially support 3.3 V STM32F1 targets, with future STM32 compatibility considered.

Reliability, target-off isolation, antenna performance, connector usability, and verifiable footprints take priority over minimum size.

## Development Rules

1. Read this file before changing circuit code.
2. Check the installed tscircuit version and current official documentation before using an API.
3. Install and use the official `tscircuit/skill` when available.
4. Never invent an unsupported component property or footprint name.
5. Use exact manufacturer part numbers and datasheet pinouts.
6. If an exact package is unavailable, create a custom component/footprint from the datasheet and test its pad mapping.
7. Keep schematic connectivity declarative. Do not encode connectivity through drawing coordinates.
8. Use constants for GPIO assignments, connector pinouts, board dimensions, and mechanical constraints.
9. Do not enable autorouting, add copper pours, generate Gerbers, or claim manufacturability without explicit approval.
10. Stop at each project phase and report unresolved issues.
11. Datasheets and manufacturer drawings override old KiCad files and previous placeholder symbols.
12. A clean preview is not proof of electrical correctness. Audit every pin and target-off current path.

## Confirmed Architecture

- MCU module: ESP32-S3-WROOM-1-N16R8.
- One native USB-C connector for power, firmware download, and debugging.
- No CH343P, TF card, W5500, LCD, or target power output.
- Target board supplies itself.
- VTREF is a voltage-detection/reference input only.
- Four-layer PCB, nominally 1.6 mm FR-4. Phase 3 stack intent is:
  F.Cu components/critical signals, In1.Cu uninterrupted GND, In2.Cu power
  distribution and selected slow signals, B.Cu slow signals plus GND fill.
  Use ordinary through vias only.
- Expected target cable length: 10 to 30 cm.
- Board size: 92 mm x 48 mm. The original 72 mm x 52 mm outline was widened
  after Phase 1 placement review to separate USB/power, MCU, isolation, and
  target-interface zones without reducing connector or antenna clearance.
- Four M3 mounting holes near the corners.
- Reserve a 7 mm diameter top-and-bottom mechanical keepout around each M3
  hole for the screw head, washer/standoff, and assembly access.
- ESP32 module at a board edge with antenna facing outward.

## GPIO Assignment

| ESP32-S3 GPIO | Function |
|---|---|
| GPIO0 | BOOT/provision button, pulled high, button to GND |
| GPIO1 | SWDIO |
| GPIO2 | SWCLK |
| GPIO4 | Target NRST control |
| GPIO5 | Target UART RX, receives TARGET_TX |
| GPIO6 | Target UART TX, drives TARGET_RX |
| GPIO7 | BOOT0 control |
| GPIO8 | VTREF ADC sense |
| GPIO9 | TARGET_ENABLE, active-high gate for the target signal enable NMOS |
| GPIO10-14 | Reserved expansion GPIO |
| GPIO19 | Native USB D- |
| GPIO20 | Native USB D+ |
| GPIO21 | Programmable status LED, active high |

Avoid GPIO3, GPIO45, and GPIO46 because they are strapping pins. Do not use module-internal Flash/PSRAM signals. Reconcile firmware configuration with this table before firmware integration.

## Target Connectors

Provide two parallel connectors with exactly the same pin order:

- 1x8, 2.54 mm pin header.
- JST-GH 1.25 mm, 8-pin side-entry connector:
  `SM08B-GHS-TB(LF)(SN)`.

The connectors are alternate interfaces to one target, not two simultaneous
target ports. Connect only J2 or J3 at a time; never attach two powered targets.

| Pin | Signal | Direction |
|---|---|---|
| 1 | GND | Common reference |
| 2 | VTREF | Target to probe, sense only |
| 3 | SWDIO | Bidirectional |
| 4 | SWCLK | Probe to target |
| 5 | NRST | Probe open-drain control |
| 6 | TARGET_TX | Target to probe |
| 7 | TARGET_RX | Probe to target |
| 8 | BOOT0 | Probe-controlled from target VTREF |

Clearly mark pin 1 and signal names on silkscreen. TARGET_TX and TARGET_RX are named from the target's perspective.

## Target Signal Isolation

Use TI TMUX1574PWR, TSSOP-16:

- VDD: probe +3V3.
- 100 nF local decoupling.
- SEL: GND, selecting the A inputs.
- S1B through S4B: GND.
- /EN: `TARGET_EN_N`.
- External 10 kOhm pull-up from /EN to +3V3.
- Q4: 2N7002 NMOS, drain to `TARGET_EN_N`, gate to GPIO9.
- U5: `TLV803EA26RDBZR`, powered only from target VTREF. This is the 2.64 V
  threshold, 200 ms release-delay, open-drain active-low SOT-23 variant.
- Q5: `AO3400A` NMOS in series below Q4. Q4 source connects to Q5 drain and Q5
  source connects to GND.
- U5 `/RESET` and a 100 kOhm pull-up to VTREF drive Q5 gate. Below the supervisor
  threshold, or with the target unpowered, Q5 is off and firmware cannot pull
  TMUX `/EN` low.
- External 100 kOhm pulldown from GPIO9/Q4 gate to GND.
- Default/reset state must be disabled and high impedance.
- ESP32-S3 GPIO9 has a documented approximately 60 us low-level power-up
  glitch. The Q4 inversion makes this low state safely keep the switch disabled.
- Firmware must still continuously monitor VTREF and release GPIO9 immediately
  on an out-of-range reading. The hardware interlock is an independent final
  barrier, not a substitute for firmware policy.

Channel mapping:

| TMUX1574 | Probe side | Target side |
|---|---|---|
| D1 / S1A | GPIO1 SWDIO | Target SWDIO |
| D2 / S2A | GPIO2 SWCLK | Target SWCLK |
| D3 / S3A | GPIO5 UART RX | TARGET_TX |
| D4 / S4A | GPIO6 UART TX | TARGET_RX |

Use 47 Ohm series resistors for SWDIO/SWCLK and 1 kOhm for UART lines, placed near the target interface.

SWDIO is bidirectional. Do not replace this circuit with fixed-direction or automatic-direction level translators.

TMUX1574 powered-off protection applies when its own VDD is absent. Target-off isolation while the switch remains powered depends on /EN being high and specified off-state leakage. Document and test both power-state combinations.

## NRST Control

Use a 2N7002 NMOS:

- Drain: target NRST.
- Source: GND.
- Gate: GPIO4.
- 100 kOhm gate pulldown.
- GPIO high asserts reset; GPIO low releases reset.
- Never actively drive NRST high from probe +3V3.

Firmware polarity must match this circuit.

## BOOT0 Control

An NMOS open drain cannot raise BOOT0. Use:

- Q2: AO3401A P-channel MOSFET.
- Q2 source: target VTREF.
- Q2 drain: target BOOT0.
- Q3: 2N7002 NMOS.
- Q3 drain: Q2 gate.
- Q3 source: GND.
- Q3 gate: GPIO7.
- 100 kOhm from Q2 gate to VTREF.
- 100 kOhm from GPIO7/Q3 gate to GND.
- 100 kOhm from BOOT0 to GND.

GPIO7 high turns Q3 and Q2 on, connecting target VTREF to BOOT0. GPIO7 low turns Q2 off and BOOT0 returns low.

Verify PMOS source, drain, and body-diode orientation against the exact footprint.

Recovery sequence:

1. Confirm VTREF.
2. Set BOOT0 high.
3. Assert and release NRST.
4. Wait for the ROM bootloader.
5. Perform recovery.
6. Set BOOT0 low.
7. Reset the target again.

## VTREF Sense

- 1 MOhm / 1 MOhm divider into GPIO8.
- A 3.3 V target produces approximately 1.65 V at the ADC.
- VTREF must not power any probe rail.
- An optional 1 to 10 nF ADC filter capacitor may be added after analysis.
- Explicitly audit leakage when the target is off.

## Power

Preferred regulator: AP63203WU-7 fixed 3.3 V synchronous buck.

Required starting network:

- 5 V USB input.
- L1: Sunlord SWPA4020S4R7MT, 4.7 uH.
- Input capacitor: 10 uF near VIN.
- Output capacitors: 2 x 22 uF near the regulator and inductor.
- Bootstrap capacitor: 100 nF from BST to SW.
- 100 nF module decoupling plus local bulk capacitance.
- Keep the VIN-SW-L-COUT-GND switching loop compact.
- Keep the SW node small and away from USB, antenna, SWD, UART, and VTREF.

Do not silently use the old 500 mA PTC. Select and justify a USB input fuse with approximately 750 mA to 1 A hold current, considering USB-C default-current behavior and actual worst-case consumption.

## USB

- USB-C receptacle in USB 2.0 device/sink configuration.
- CC1 and CC2 each use an independent 5.1 kOhm resistor to GND.
- GPIO19 = D-, GPIO20 = D+.
- 22 Ohm series resistors close to ESP32-S3.
- USBLC6-2SC6 or a verified equivalent low-capacitance USB ESD device close to the connector.
- Include VBUS protection and input capacitance.
- Decide and document the USB shield-to-GND connection.

## LEDs And Buttons

- Power LED: +3V3 -> 1 kOhm -> green LED -> GND.
- Status LED: GPIO21 -> 1 kOhm -> blue LED -> GND.
- RESET button controls ESP32 EN according to Espressif recommendations.
- BOOT/provision button connects GPIO0 to GND with a pull-up.
- Select exact purchasable switch and LED parts before declaring the BOM complete.

## PCB Layout Requirements

- Place the ESP32 module at the board edge with its antenna outside or directly adjacent to the board boundary.
- Implement the complete Espressif antenna keepout on all copper layers.
- No components, pads, tracks, vias, copper pours, or mounting hardware in the antenna keepout.
- USB connector on the left edge and target connectors on the right edge.
- J3 cable insertion faces outward through the right board edge.
- Keep the buck converter close to USB input and away from the antenna.
- Place TMUX1574 and series resistors between ESP32 and target connectors.
- Place ESD protection directly beside external connectors.
- Start mechanical design with all four M3 holes; do not add them after placement.
- Keep every component body outside the 7 mm M3 hardware keepouts.
- Keep In1.Cu as the uninterrupted primary GND reference. Use In2.Cu for
  controlled power distribution and selected slow signals; use B.Cu for slow
  signals and GND fill.
- Provide readable Pin 1, connector function, button, LED, USB, and target-interface silkscreen.

## Required Checks

Create automated checks where supported:

- Both target connectors have identical pin-to-net mappings.
- Four M3 mounting holes exist.
- Four concentric 7 mm mounting-hardware keepouts exist and contain no component.
- No component or hole intersects the antenna keepout.
- No duplicate reference designators.
- All required IC power and ground pins are connected.
- Exact component pin counts match footprints.
- TMUX1574 /EN defaults high and GPIO9 `TARGET_ENABLE` defaults low.
- TLV803EA26RDBZR and the Q4/Q5 series path prevent TMUX enable when VTREF is
  absent or below 2.64 V, even if firmware drives GPIO9 high.
- BOOT0 defaults low.
- VTREF has no path to probe +3V3 or USB 5 V.
- Probe outputs cannot materially back-power an unpowered target.
- Required external-interface pins have documented ESD/current-limiting treatment.
- PCB remains unrouted during the placement phase.

## Phase 2 Review Findings

- The ESP32-S3 module and antenna keepout were moved 4 mm left together. This
  shortens the native USB connection and gives the isolation/recovery region
  more routing space without changing antenna edge placement.
- J2 and J3 were moved clear of the right-side 7 mm M3 hardware zones. J3
  remains the exact horizontal `SM08B-GHS-TB(LF)(SN)` and exits through the
  right edge.
- J2 and J3 do not share ESD packages. Each connector has seven dedicated
  `PESD3V3U1UL,315` devices within 3.2 mm of its VTREF and signal pads.
- The four TMUX channels are arranged as a resistor bank between U4 and the
  target-side ESD banks. A perfectly straight four-row topology is neither
  possible nor desirable because the TSSOP-16 channel pins alternate sides and
  the target nets branch to two alternate connectors.
- The AP63203 input capacitor now straddles the VIN/GND side; the bootstrap
  capacitor is rotated between BST/SW; L1 and both output capacitors are grouped
  on the switch/output side. Exact Phase 3 copper geometry remains a routing
  review item.
- The apparent `REF**`, full footprint names, and passive values in the raw 2D
  viewer are fabrication/preview annotations, not production silkscreen text.
  `scripts/generate-clean-pcb-preview.mjs` removes fabrication-note and PCB-note
  layers from the review copy, retains all real designators and functional
  labels, and automatically searches for designator positions that do not
  overlap pads. It fails rather than silently accepting an unresolved overlap.
  The default `pcb.svg/png` becomes the clean review output; unfiltered renderer
  output is retained as `pcb-debug.svg/png`. The exact footprint metadata
  remains in the canonical Circuit JSON. The full
  target pinout was moved to bottom silkscreen to keep the component side
  readable.
- J2 pin 1 uses the footprint's rectangular pad plus a number and triangle. J3
  uses the manufacturer's eight identical SMT signal pads; changing only pad 1
  to a square would violate the exact land pattern, so it uses a number and
  triangle instead.
- The U5/Q5 hardware interlock now prevents firmware from enabling TMUX while
  VTREF is absent or below the 2.64 V supervisor threshold. Firmware must still
  enforce the narrower supported 3.0–3.6 V range using ADC validation,
  hysteresis and debounce. Bench testing remains required for leakage and
  threshold/transient behavior.

## Tscircuit Project Experience

### Capability Assessment

Tscircuit is suitable for this project as the declarative source of truth for the
schematic, exact pin mappings, shared connector definitions, unrouted placement,
BOM generation, and project-specific automated checks. Phase 1 demonstrated
that it can represent the required USB, buck converter, bidirectional target
isolation, open-drain NRST, VTREF-powered BOOT0, target connectors, mechanical
holes, and antenna keepout without creating PCB copper.

Completing the whole probe in tscircuit appears feasible, but Phase 3 and Phase
4 are conditional rather than assumed. Routing quality, RF keepout behavior,
switching-regulator layout, ground continuity, 3D output, and fabrication files
must be independently inspected. If the current tscircuit version cannot express
or verify a controlled routing decision exactly, preserve the declarative
schematic and verified footprints, document the limitation, and stop for review;
do not force the tool to produce manufacturing output. A KiCad or other
independent review remains required before fabrication.

The practical experience is that tscircuit is strongest when used as
code-plus-tests for electrical intent. Its CLI, DRC heuristics, external
footprint integration, and 3D pipeline are less mature and must not be treated
as authoritative without inspecting the generated circuit JSON and previews.

### Version And Runtime Discipline

- Pin the exact `tscircuit`, TypeScript, React types, and runtime versions. Do
  not use floating versions for this project.
- Re-check the installed API and CLI help after every tscircuit upgrade. Skill
  documentation, website documentation, TypeScript JSX types, and runtime
  behavior can disagree. The installed types and a minimal build test decide
  what the current project can actually use.
- On the Phase 1 Windows environment, the global `tsci` expected Bun, while the
  local CLI under Node.js 26 failed on a Windows ESM `f:` URL. The project
  therefore uses `scripts/run-tsci.mjs` to invoke the locally installed CLI with
  the project-local Bun executable. Keep this wrapper until a tested upgrade
  makes it unnecessary.
- Do not bypass the wrapper in CI or developer commands. Doing so can silently
  use a different global CLI or runtime.
- Keep `package-lock.json` current and use `npm ci` for reproducible installs.

### API And Footprint Lessons

- Never infer JSX properties from names in old examples. For example, the
  installed runtime accepted the keepout primitive used by this project even
  though other documentation referred to `pcbkeepout`. Confirm uncertain
  primitives with installed types and a minimal generated JSON inspection.
- A manufacturer part number is metadata; it does not validate or select the
  physical footprint. The source pin labels, datasheet pin numbers, footprint
  pad numbers, and manufacturer drawing must be checked as four separate items.
- External KiCad footprints are useful for exact geometry, but their semantics
  are not always visible to tscircuit DRC. USB-C footprints may contain
  intentionally duplicated or merged same-net contacts that produce false
  0 mm clearance reports.
- Logical pin count and physical pad count are not always equal. The ESP32
  exposed pad may be split into many physical pads, and connectors may include
  mechanical shell or mounting pads. Automated tests must encode the expected
  mapping instead of merely comparing totals.
- Registry search results and matching package names are discovery aids, not
  evidence. Record the exact footprint identifier and verify it against the
  current manufacturer drawing.
- Keep exact custom chip definitions centralized. Pin aliases such as USB
  function names and active-low enable names should resolve to the same physical
  pin without duplicating the electrical port.

### Unrouted Phase Behavior

- Set `routingDisabled` on the board for Phase 1. In tscircuit 0.0.1976, adding
  the CLI `--routing-disabled` flag caused pads from external KiCad footprints
  to disappear from the output. Do not use that CLI flag unless a future version
  is explicitly retested.
- After every build, inspect the generated circuit JSON and assert all three:
  exact footprint pads are present, `pcb_trace` count is zero, and `pcb_via`
  count is zero. Also assert that no copper pours exist.
- Declarative `<trace>` elements express schematic/netlist connectivity. They
  are not proof that PCB traces exist. Conversely, build warnings that ports are
  “missing a trace” are expected while PCB routing is disabled.
- A normal build may exit with code 0 while printing “completed with errors.”
  Never use the process exit code alone as the acceptance criterion. Run the
  dedicated netlist, pin, schematic-placement, placement, and project-specific
  checks, then classify every remaining diagnostic.
- Do not suppress warnings globally. Record which warnings are expected for the
  unrouted phase and investigate any new warning after a change.

### DRC And Preview Interpretation

- Connector-accessibility checks are heuristic. They can report false direction
  warnings for top-entry headers or a correctly placed horizontal edge USB
  connector. Verify connector body, mating direction, board edge, Pin 1, and
  cable exit independently.
- Courtyard and pad-clearance errors from an official footprint may be false
  positives, but only after the exact overlapping pads and their nets have been
  audited. Never dismiss a warning solely because the footprint came from
  KiCad.
- A clean schematic placement check does not prove the schematic is readable.
  Use `schematicsection`, explicit `schX`/`schY`, and rendered SVG inspection.
  Large functional blocks should remain visually separated.
- A clean PCB preview does not prove the footprint, antenna keepout, current
  path, return path, or assembly orientation is correct.
- The antenna keepout must be checked using actual geometry and layers in the
  circuit JSON. Do not rely only on a courtyard bounding box or a hatched
  preview region.
- Render and visually inspect both schematic and PCB after meaningful placement
  changes. Keep the generated SVG because it is easier to inspect precisely
  than a raster preview.
- Do not confuse fabrication-note text with production silkscreen. Keep raw
  output for footprint diagnostics, and use the clean-preview script for design
  review. The clean-preview JSON is automatically checked for hidden package
  annotations, complete designator retention, and pad clearance.

### 3D And Output Limitations

- In tscircuit 0.0.1976 on the Phase 1 Windows environment, initial `--3d-png`
  and GLB/STEP runs timed out while external models were cold. After model/CDN
  warm-up they succeeded and produced `3d.png`, `3d.glb`, and `3d.step`.
  Continue running 2D preview generation separately so an optional 3D timeout
  cannot block schematic and PCB deliverables.
- A generated 3D file is not mechanical sign-off. Missing/inexact component
  models, connector mating parts, fasteners, enclosure walls and cable bend
  radius still require separate review when the product mechanics are fixed.
- Use timeouts around optional 3D commands and terminate only the exact child
  processes started by the project command. Never kill unrelated Node, Bun, or
  browser processes.
- Do not substitute a fabricated image or a similar-looking package when exact
  3D output is unavailable. Report the limitation plainly.

### BOM And Generated-Data Lessons

- Generate the BOM from the built circuit JSON so it reflects the actual design,
  but verify every line against the source constants.
- Some primitive source components did not preserve
  `manufacturerPartNumber` consistently in the Phase 1 JSON. The BOM generator
  therefore has explicit, reviewable overrides for affected parts. A missing MPN
  must fail BOM generation rather than produce a generic line item.
- Normalize and test displayed units. Passing the Phase 1 inductance as the
  string `4.7uH` rendered ambiguously as `4.7H`; use the numeric SI value
  `4.7e-6` and assert that generated JSON displays `4.7µH`.
- Mechanical pads, split exposed pads, and repeated same-net USB contacts must
  not inflate component quantities.

### Testing Strategy

- Prefer checks against the generated circuit JSON over checks that search TSX
  source text. The generated data reveals the pin, net, pad, layer, and routing
  state that tscircuit actually understood.
- Keep shared connector pinouts in one constant and generate both connectors
  from it, then still compare the two resulting pin-to-net maps in the built
  output.
- Encode datasheet pin maps for critical ICs and MOSFETs in automated checks.
  Include active-low defaults and PMOS source/drain orientation, not only net
  presence.
- Automated graph checks can prove that no direct low-resistance target-to-probe
  rail exists, but they cannot prove real leakage or transient behavior.
  Phase 2 must measure probe-on/target-off, probe-off/target-on, both-on, and
  hot-plug combinations.
- Save verification and preview logs with the generated reports. A passing
  summary without the classified warnings is insufficient for a phase review.

## Known Failure Modes

- Do not use placeholder symbols or generic footprints for production parts.
- Changing a part number does not automatically validate or replace footprint geometry.
- Active-low TMUX /EN with a pulldown would enable target signals during reset.
- Do not drive active-low TMUX /EN directly from GPIO9; its documented power-up
  low glitch can briefly enable all target channels.
- Open-drain circuitry cannot actively raise BOOT0.
- Do not assume powered-off protection covers every powered/unpowered combination.
- Moving drawing objects must not alter or duplicate electrical connectivity.
- Courtyard bounding-box errors around antenna regions may be false positives; separately check the physical module body and intentional keepout.
- Moving connectors requires updating nearby silkscreen.
- Never allow autorouting simply to obtain a prettier preview.

## Phase 3 Routing Findings

- Keep tscircuit routing disabled. The routed KiCad PCB is a controlled derived
  artifact; rebuilding the declarative schematic must not replace verified
  copper.
- Route and lock the buck switching loop, native USB pair/protection, and local
  returns before exporting ordinary nets to an external router.
- FreeRouting 2.2.4 is usable for ordinary nets but emits intermittent
  `Polyline ... from_corner is null` exceptions. Accept only geometry that
  survives KiCad DRC and layer-by-layer inspection.
- Never accept FreeRouting output on In1.Cu. The successful Phase 3 candidate
  required migrating every non-GND In1 segment to F.Cu, In2.Cu, or B.Cu and
  resolving the remaining crossings locally.
- In this environment the KiCad MCP DSN exporter reported success without a
  file, and its SES importer could delete traces while importing none. Use
  KiCad 10's bundled `pcbnew.ExportSpecctraDSN` and
  `pcbnew.ImportSpecctraSES` APIs for repeatable interchange.
- The KiCad MCP whole-board GND-stitching search timed out. Do not retry an
  unbounded scan. Use local, collision-checked stitching and verify all four
  copper layers because every ordinary through via penetrates the full stack.
- KiCad reports the exact USB4105 shield tabs as separate unconnected pads even
  though the connector has one continuous metal shell. Keep this diagnostic
  explicitly classified and tied to the manufacturer construction; do not
  weave a long shield trace through the USB differential breakout merely to
  make the count zero.
- `npm run check:phase3` is the routing gate. It permits only the documented
  footprint/edge/silkscreen and common-copper diagnostics and fails on new
  copper clearance, short, crossing, dangling, isolated-copper, or thermal
  errors.
- The Phase 3 working board has 381 F.Cu, 0 In1.Cu, 29 In2.Cu, and 91 B.Cu
  track segments, 109 through vias, 50 GND vias, an In1 GND plane, and B.Cu GND
  fill. Treat count changes as review triggers, not as routing targets.

## Phase 4 JLCPCB Prototype Findings

- Rev A uses JLCPCB stackup `JLC04161H-3313`, four layers and 1.6 mm thickness.
  The embedded stackup records 0.035 mm outer copper, 0.0152 mm inner copper,
  0.0994 mm 3313 prepreg and a 1.265 mm core.
- Native USB is routed on F.Cu over the uninterrupted In1 GND plane with
  0.20 mm tracks and nominal 0.15–0.166 mm pair spacing. The order must request
  90 ohm differential impedance control; fabrication compensation belongs to
  the selected production stackup.
- Four vias in the exact USB4105 VBUS/GND pads cannot use ordinary ink plugging.
  Rev A therefore requires ENIG plus epoxy-filled and copper-capped via-in-pad.
  Do not downgrade this order option to reduce prototype cost.
- `npm run fab:jlcpcb` creates the bare-board upload ZIP, drill report,
  source-derived BOM, placement reference and SHA-256 manifest. The upload ZIP
  contains fabrication layers only. It never uploads files or places an order.
- `npm run check:phase4` verifies the four copper layers, masks, silkscreens,
  outline, separate PTH/NPTH drills, stackup/process metadata, non-empty output,
  and archive contents.
- Exact edge-launch USB and edge-mounted ESP32 geometry intentionally trigger
  generic copper-to-edge checks. Exact USB4105 locating-hole-to-pad spacing can
  also trigger generic hole-clearance checks. These are not silently waived:
  inspect the fabricator's Gerber/DFM result and obtain engineering confirmation
  if the connector land pattern is flagged.
- Open-board prototypes may be ordered before enclosure/STEP sign-off.
  Mechanical review becomes mandatory before an enclosure is committed.
- Leakage testing may be deferred only until assembled hardware exists. It is
  mandatory before unattended or long-term deployment and must cover
  probe-on/target-off, probe-off/target-on, both-on and hot-plug states.

## Phase Gates

Phase 1: exact parts, schematic, BOM, tests, and unrouted placement.

Phase 2: user review of schematic, footprints, mechanical layout, and current-path audit.

Phase 3: manual/controlled routing and GND strategy.

Phase 4: manufacturing outputs and a small engineering prototype order only
after automated review. Fabricator DFM and physical bring-up remain required
before production or unattended deployment.

Do not continue automatically across a phase gate.

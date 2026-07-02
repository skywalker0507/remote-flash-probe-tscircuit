# PCB Development Playbook

This document is the reusable starting point for future tscircuit + KiCad PCB
projects. Copy it into the new repository before circuit implementation.

## 1. Decide the tool boundary first

Use tscircuit as the source of truth for:

- exact parts, pin aliases, schematic connectivity and shared pinout constants;
- declarative placement, schematic/PCB previews, BOM and electrical tests;
- checks that inspect generated Circuit JSON.

Use KiCad as the source of truth for:

- stackup, net classes, controlled/manual routing, planes and stitching;
- impedance-aware geometry, fabrication DRC and manufacturing output.

Do not allow both tools to own routed copper. Once controlled routing starts,
freeze a reviewed tscircuit build and derive one versioned KiCad board from it.
A later tscircuit rebuild must not silently replace the KiCad copper.

## 2. Inputs required before implementation

Record these in the root `AGENTS.md`:

- product purpose and supported electrical operating range;
- exact manufacturer part numbers and datasheet revisions;
- GPIO allocation, connector pin order and signal direction;
- power sources, maximum current and all powered/unpowered combinations;
- board outline, connector mating directions, mounting holes and keepouts;
- target fabricator, layer count, thickness, minimum geometry and stackup;
- controlled-impedance nets, expected cable lengths and ESD boundaries;
- assembly method and whether enclosure/mechanical sign-off is required.

Do not lock a compact outline before rough functional placement. Do not route a
controlled-impedance interface before selecting the fabricator stackup.

## 3. Phase gates

### Phase 0 — architecture

Deliver:

- block diagram and power-state matrix;
- GPIO/connector tables;
- risky current-path audit;
- exact-part shortlist and mechanical constraints.

Gate: no unresolved topology choice that would change connector pins, voltage
domains or board layer count.

### Phase 1 — schematic and exact footprints

Deliver:

- pinned TypeScript, tscircuit and runtime dependencies;
- functional submodules and centralized constants;
- exact pin maps and datasheet-derived footprints;
- full netlist, schematic, BOM and unrouted placement;
- automated electrical and footprint checks.

Required checks:

- no duplicate references;
- source pins map to the intended physical pads;
- every IC power/ground/control pin is connected;
- connector maps match shared constants;
- active-low defaults and MOSFET source/drain orientation are asserted;
- no prohibited path exists between voltage domains;
- generated tscircuit JSON contains no PCB traces, vias or pours.

Gate: every critical warning classified; no placeholder part remains.

### Phase 2 — placement and mechanics

Deliver:

- reviewed board outline and component placement;
- connector access, Pin 1 and functional silkscreen;
- mounting and antenna/mechanical keepouts;
- ESD placement at external interfaces;
- switching-power placement using actual pads.

Gate: placement tests and visual review pass. Mechanical STEP review may be
deferred only for an explicitly open-board prototype.

### Phase 3 — controlled routing

Route in this order:

1. switching regulator hot loop and local returns;
2. USB/high-speed/clocked interfaces;
3. external-interface protection and bidirectional paths;
4. power distribution;
5. ordinary slow nets;
6. GND planes and stitching.

Keep one inner layer as the uninterrupted primary GND reference whenever the
stack permits. If an autorouter is used, give it only a whitelist of ordinary
nets and allowed layers. Never accept its output without KiCad DRC and
layer-by-layer inspection.

Gate:

- no shorts, clearance failures, crossings, dangling tracks/vias, isolated
  copper or starved thermals;
- critical route layers, widths, vias and length/skew are machine-checked;
- all remaining diagnostics are exact, documented exceptions;
- a routed-board checkpoint is preserved before manufacturing changes.

### Phase 4 — fabrication package

Deliver:

- fabricator-specific stackup and process settings;
- Gerbers, separate PTH/NPTH drills and a manufacturing README;
- BOM/PnP outside the bare-PCB upload archive;
- top/bottom 2D and 3D review images;
- SHA-256 manifest tied to the exact source board;
- order-screen checklist and physical bring-up plan.

Gate: automated output audit passes and the fabricator's online Gerber/DFM
viewer has been inspected. Script generation must never upload or place orders.

### Phase 5 — physical validation

At minimum:

- resistance and current-limited first-power checks;
- every rail voltage and startup/reset state;
- USB/high-speed functional test;
- all external I/O directions and recovery sequences;
- powered/unpowered leakage matrix and hot-plug behavior;
- thermal observation and long-duration soak.

Fabricator DFM proves manufacturability, not electrical correctness. Automated
graph checks prove topology, not real leakage or transient behavior.

## 4. Rules that prevent expensive rework

- Datasheets and manufacturer land patterns override registry search results,
  previous PCBs and similar-looking packages.
- Treat MPN, source pin labels, datasheet numbers and footprint pad numbers as
  four separate things that must be reconciled.
- Prefer generated-data tests over regular-expression searches of TSX.
- Save raw previews for diagnostics and separate clean previews for review.
- Values and package names are not production silkscreen; keep designators and
  functional labels only.
- Edge connectors and split/common metal pads can trigger false-positive DRC,
  but an exception is valid only after exact geometry and net ownership are
  inspected.
- Do not use a clean DRC exit code alone. Some tools print errors and still exit
  successfully; parse the report and fail on new categories.
- Never continue editing a damaged autorouter import. Restore the last golden
  checkpoint and repeat deterministically.
- Keep manufacturing exports outside source directories and regenerate them
  from one command.

## 5. Efficient verification

Use three levels instead of running everything after every edit:

| Change | Minimum verification |
|---|---|
| Documentation only | link/path check |
| Schematic/net change | typecheck, netlist, pin and project electrical checks |
| Placement/silkscreen | build, placement and preview checks |
| Copper change | KiCad DRC plus affected critical-route checks |
| Stackup/output change | full verification plus fabrication manifest |

Write full command output to `dist/logs/`. Return only the exit status, summary,
new diagnostic categories and relevant failure blocks to the AI conversation.
This avoids repeatedly spending context on complete netlists and expected
warnings.

## 6. Handoff checklist

The final report must state:

- authoritative schematic and authoritative routed-board paths;
- dependency and tool versions;
- board dimensions, layer stack and special fabrication processes;
- exact parts/footprints and unresolved substitutions;
- electrical, DRC and fabrication-check results;
- classified warnings and why each is accepted;
- preview, BOM, Gerber and manifest paths;
- deferred mechanical and physical tests;
- explicit statement whether files were merely generated, uploaded or ordered.

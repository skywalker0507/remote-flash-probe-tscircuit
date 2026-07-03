# Bootstrap Prompt For The New Atopile Repository

Copy the text below into the first AI development request in
`remote-flash-probe-atopile`.

---

Implement a clean atopile reimplementation of the ESP32-S3 Remote Flash Probe.

Before changing files:

1. Read `docs/handoff/README.md`.
2. Read `docs/handoff/design-data.json`.
3. Read `docs/handoff/HARDWARE_SPEC.md`.
4. Read `docs/handoff/parts.csv`.
5. Read `docs/handoff/ACCEPTANCE_TESTS.md`.
6. Check the actually installed atopile and KiCad versions and current official
   APIs. Pin the exact atopile version in `ato.yaml`.

Do not read the old tscircuit repository unless one of the allowed references
in the handoff README is specifically needed. Do not import its Circuit JSON,
generated schematic, routed PCB, Gerbers, autorouting experiments or
FreeRouting files.

The handoff is authoritative for product intent. Manufacturer datasheets and
land-pattern drawings override the handoff if a discrepancy is found; record
the discrepancy rather than silently changing topology.

First task: complete only Phase 0 and Phase 1.

- Scaffold a reproducible atopile project.
- Split the design into the eight functional modules specified in
  `HARDWARE_SPEC.md`.
- Implement the exact topology, MPNs and pin maps.
- Create or import exact footprints only after checking manufacturer drawings.
- Generate a readable schematic/netlist, BOM and project-local automated
  checks.
- Compare generated BOM references, quantities and MPNs with `parts.csv`.
- Implement every Phase 1 check that atopile supports; add small deterministic
  scripts for checks it does not support.
- Do not route the PCB and do not import the old routed layout.
- Do not generate Gerbers.

Do not ask the user to decide electrically clear issues. Use datasheets and
make conservative choices. Ask only about genuine product preferences that
would change mechanics or procurement.

Keep complete command output in build/log files. Report concise summaries and
only new/failing diagnostics to reduce token usage.

When Phase 1 is complete, stop and report:

- project structure;
- exact atopile/KiCad versions;
- exact parts and footprints;
- GPIO and connector maps;
- power-state/back-power audit;
- automated checks and results;
- schematic/netlist and BOM paths;
- deviations from the handoff;
- unresolved items;
- time-consuming tool limitations;
- explicit statement that PCB routing and fabrication outputs have not started.

---

## Second prompt after Phase 1

After accepting Phase 1, request Phase 2 with:

> Continue only through Phase 2 using `ACCEPTANCE_TESTS.md`. Create the unrouted
> 92 × 48 mm four-layer layout, exact keepouts, connector orientations,
> functional placement and production silkscreen. Do not open or copy the old
> routed board until the Phase 2 result and effort measurements are saved.

This separation prevents a long all-at-once task and preserves a fair tool
comparison.

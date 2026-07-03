# ESP32-S3 Remote Flash Probe — Atopile Handoff

This directory is the tool-neutral source packet for a clean atopile
reimplementation. It is intentionally smaller than the original repository so
another AI does not need to reread tscircuit experiments or reconstruct settled
electrical decisions.

## Read order

Read only these files initially:

1. `design-data.json` — machine-readable constants, pin maps and fabrication
   constraints.
2. `HARDWARE_SPEC.md` — required circuit topology and behavior.
3. `parts.csv` — exact BOM and footprint intent.
4. `ACCEPTANCE_TESTS.md` — phase gates and required checks.

Use `BOOTSTRAP_PROMPT.md` as the first prompt in the new repository.
`COMPARISON_SCORECARD.md` defines how to compare atopile with tscircuit fairly.

## Provenance

- Source repository: `remote-flash-probe-tscircuit`
- Authoritative source commit: `45b7c52`
- Authoritative tag: `rev-a-fabrication-baseline`
- Handoff generated: 2026-07-03
- Product revision represented: Rev A engineering prototype

The old repository is a read-only reference. If a handoff statement conflicts
with a current manufacturer datasheet, the datasheet wins and the discrepancy
must be recorded.

## New repository recommendation

Create a separate sibling repository:

`F:\workspace\remote-flash-probe-atopile`

Recommended first-pass structure:

```text
remote-flash-probe-atopile/
  ato.yaml
  AGENTS.md
  docs/
    handoff/                 # copy this complete directory
    decisions.md
    comparison-scorecard.md
  src/
    main.ato
    blocks/
    parts/
  elec/
    layout/
  build/
```

Record the actual `ato --version` and pin it with `requires-atopile` before
writing the circuit. Prefer the official editor-managed installation; on
Windows, follow the current official WSL guidance.

## Fair comparison rules

- Reimplement the same product and exact topology; do not “improve” it during
  the first comparison.
- Do not import the old routed PCB, Gerbers, Circuit JSON or generated
  schematic.
- It is acceptable to reuse exact manufacturer footprints after independently
  validating them.
- The old routed KiCad PCB may be viewed only after the new Phase 2 placement
  review.
- Complete Phase 1 and Phase 2 before deciding whether to reuse any placement.
- Use the same JLCPCB stackup and manufacturing constraints for final routing.
- Measure setup time, implementation time, build time, warnings, manual
  interventions and AI token-heavy failures.

## Allowed old-repository references

Use only when the handoff lacks enough detail:

- `AGENTS.md`: architecture and historical rationale.
- `src/constants.ts`: source constants and MPNs.
- `src/components/ExactParts.tsx`: reviewed pin aliases.
- `src/components/Usb4105Footprint.tsx`: USB connector land-pattern geometry.
- `kicad/remote-flash-probe.kicad_pcb`: routed golden visual reference after
  Phase 2.
- `docs/jlcpcb-order-guide.md`: order settings and physical bring-up.

## Do not use as design input

- `experiment/tscircuit-autoroute`
- `experiment/tscircuit-hybrid`
- FreeRouting DSN/SES or candidate boards
- tscircuit Circuit JSON
- `kicad/remote-flash-probe.kicad_sch` as an electrical authority
- Gerbers as a source of connectivity
- stale statements in `docs/phase-2-review.md` that describe a two-layer board

The final architecture is four-layer and is fully defined in
`design-data.json`.

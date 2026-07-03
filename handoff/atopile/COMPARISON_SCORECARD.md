# Atopile Versus Tscircuit Comparison Scorecard

Fill this during development. Measure the same phase boundaries; do not score
one tool after routing and the other before routing.

## Environment

| Metric | Tscircuit | Atopile |
|---|---:|---:|
| Tool version | 0.0.1976 | |
| KiCad version | 10.0 | |
| Fresh setup time | | |
| Reproducible clean install | Yes, `npm ci` plus wrapper | |
| Required runtime workaround | Local Bun wrapper on Windows | |
| Editor/plugin dependency | Optional | |

## Phase 1

| Metric | Tscircuit | Atopile |
|---|---:|---:|
| Implementation time | | |
| AI/tool iterations | | |
| Exact parts found in registry | | |
| Custom parts/footprints required | | |
| BOM exact-MPN match | 32 line items | |
| Pin/netlist check failures discovered | | |
| Build time | | |
| Warnings requiring classification | | |
| Schematic readability | | |
| Source diff readability | | |
| Token-heavy repeated output | | |

## Phase 2

| Metric | Tscircuit | Atopile |
|---|---:|---:|
| Placement implementation time | | |
| Mechanical keepout support | | |
| Exact connector orientation support | | |
| Silkscreen cleanup effort | | |
| 2D preview reliability | | |
| 3D preview reliability | | |
| KiCad synchronization quality | | |

## Phase 3

| Metric | Tscircuit | Atopile |
|---|---:|---:|
| Intended routing workflow | KiCad controlled routing | |
| Critical USB support | Manual/KiCad | |
| Buck-loop support | Manual/KiCad | |
| Plane/layer policy support | KiCad | |
| Autorouter usefulness | Whole-board result unsuitable | |
| Valid KiCad handoff | Derived/custom workflow | |
| DRC correction iterations | | |
| Final vias | 109 | |
| Non-GND In1 traces | 0 | |

## Phase 4

| Metric | Tscircuit | Atopile |
|---|---:|---:|
| Fabrication output automation | Project scripts + KiCad CLI | |
| Gerber/drill completeness | Pass | |
| BOM/PnP reliability | BOM pass; assembly supplier mapping not complete | |
| Output hashing | Pass | |
| Vendor stackup/process encoding | Pass | |

## Qualitative scoring

Score 1–5 and explain each score:

- electrical intent expressiveness;
- reusable module quality;
- exact footprint workflow;
- assertions and generated-data testing;
- KiCad interoperability;
- layout/routing control;
- manufacturing confidence;
- AI ergonomics;
- failure transparency;
- documentation quality;
- long-term maintainability.

## Fairness rules

- Record wall-clock time separately from AI token usage.
- Count failed/aborted commands.
- Preserve full logs outside the conversation; summarize only failures.
- Do not penalize a tool for physical leakage tests neither tool can perform.
- Do penalize silent exit-code success when output contains errors.
- Do not credit inherited old routing as new-tool capability.
- Compare final generated artifacts, not screenshots alone.

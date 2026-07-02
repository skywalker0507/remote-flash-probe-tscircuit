# Phase 3 Routing Record

## Result

The controlled four-layer routing candidate is:

`kicad/remote-flash-probe.kicad_pcb`

Tscircuit remains the electrical and placement source of truth and remains
`routingDisabled`. Rebuilding tscircuit does not overwrite the KiCad copper.
No Gerbers or drill files were generated.

## Routing method

1. The buck converter, native USB path, USB protection, and local ground returns
   were routed and locked manually.
2. The remaining ordinary nets were exported through Specctra DSN and completed
   with FreeRouting 2.2.4.
3. The SES result was imported with KiCad 10's bundled `pcbnew` Python because
   the KiCad MCP DSN/SES wrappers did not reliably preserve/import routes.
4. Every non-GND segment generated on In1.Cu was moved to F.Cu, In2.Cu, or
   B.Cu. One unavoidable GPIO9/V3V3 crossing was resolved with a short In2.Cu
   bridge and two ordinary through vias.
5. A B.Cu GND fill was added after routing. In1.Cu remains the uninterrupted
   primary GND reference.

The critical pre-autorouter checkpoint is retained at:

`kicad/checkpoints/phase3-critical-baseline.kicad_pcb`

The promoted routing review checkpoint is retained at:

`kicad/checkpoints/phase3-routed-review.kicad_pcb`

## Layer audit

| Item | Result |
|---|---:|
| F.Cu routed segments | 373 |
| In1.Cu routed segments | 0 |
| In2.Cu routed segments | 34 |
| B.Cu routed segments | 93 |
| Through vias | 111 |
| GND through vias | 50 |
| GND zones | In1.Cu and B.Cu |

The antenna and four 7 mm mounting-hardware keepouts remain active on all four
copper layers. J2 and J3 retain the identical 1–8 target mapping.

## DRC classification

Run:

```powershell
npm run check:phase3
```

The check regenerates `kicad/phase3-drc.txt` and fails on any copper clearance,
short, crossing, dangling track/via, isolated copper, or starved thermal.

The remaining diagnostics are classified rather than hidden:

- Two connectivity entries refer only to the In1.Cu and B.Cu GND fill graph.
  The fills are physically joined by 50 ordinary through GND vias.
- Three connectivity entries refer only to J1 USB shield tabs 17–20. The exact
  USB4105 connector uses one continuous metal shell, so the four mechanical
  tabs are internally common even though KiCad models them as separate pads.
- Hole/edge diagnostics belong to the exact USB-C mechanical/NPTH geometry and
  edge-mounted footprints.
- Library and silkscreen diagnostics result from local tscircuit footprints and
  review/fabrication annotation text.

No signal-net connectivity issue is accepted by the automated classifier.

## Tool lessons

- FreeRouting 2.2.4 can complete the ordinary routes, but it repeatedly emits a
  `Polyline ... from_corner is null` exception and must not be treated as the
  final authority. KiCad DRC and layer-by-layer inspection remain mandatory.
- FreeRouting must not be allowed to use In1.Cu. Its output was useful only
  after migrating every signal segment away from the ground plane.
- KiCad MCP's DSN export and SES import were not reliable in this environment.
  KiCad 10's bundled Python API produced repeatable files.
- The MCP all-board GND-stitching scan timed out. Existing/local GND vias were
  retained and audited instead of allowing a stalled tool to make blind edits.

## Remaining review gates

- Confirm the actual four-layer stackup and USB 90 ohm differential geometry
  with the selected PCB fabricator.
- Independently inspect switching-loop copper, return-current continuity, and
  the USB connector's manufacturer-defined hole/edge exceptions.
- Review connector, fastener, enclosure, and cable clearance when the mechanics
  are fixed.
- Measure target-off leakage, supervisor threshold/transients, and all hot-plug
  power-state combinations on the first assembled boards.
- Do not generate manufacturing outputs until those reviews are complete.

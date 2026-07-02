# JLCPCB Rev A Prototype Order Guide

This guide is for a small engineering prototype run, not volume-production
release. Upload only:

`dist/fab/jlcpcb/remote-flash-probe-rev-a-gerbers.zip`

Do not upload `assembly-reference/` as PCB artwork. No order has been placed by
the project scripts.

## Order settings

| Setting | Required value |
|---|---|
| Board size | 92 mm × 48 mm |
| Quantity | 5 prototypes |
| Layers | 4 |
| Thickness | 1.6 mm |
| Stackup | JLC04161H-3313 |
| Outer copper | 1 oz |
| Inner copper | 0.5 oz |
| Impedance control | Yes, USB 2.0 differential 90 ohm |
| Surface finish | ENIG |
| Via process | Epoxy-filled and copper-capped via-in-pad |
| Solder mask / silk | Green / white |
| Material | Standard FR-4, TG135 or better |
| Panelization | Single PCB, no panel |
| Gold fingers / castellations | No / No |
| Electrical test | Yes |

The board embeds JLC04161H-3313: 0.035 mm outer copper, 3313 prepreg
0.0994 mm, 0.0152 mm inner copper, and 1.265 mm core. The routed USB pair uses
0.20 mm tracks and nominal 0.15–0.166 mm spacing on F.Cu over the uninterrupted
In1.Cu GND plane. Enter 90 ohm differential impedance in the order and let
JLCPCB apply its production compensation.

The exact USB4105 footprint needs four small vias inside VBUS/GND pads. Ordinary
tenting or solder-mask ink plugging is not acceptable for these vias; select
epoxy filling and copper capping. If the quote does not expose this option,
stop and send the PCB to JLCPCB engineering review instead of silently changing
the via process.

Official references:

- [JLCPCB impedance stackups and capability table](https://jlcpcb.com/impedance)
- [JLCPCB impedance calculator](https://jlcpcb.com/pcb-impedance-calculator)
- [JLCPCB via covering guidance](https://jlcpcb.com/help/article/pcb-via-covering)

## Before paying

Use JLCPCB's online Gerber viewer and verify:

1. The outline is one closed 92 mm × 48 mm rectangle.
2. Four copper layers appear in the order F.Cu, In1.Cu, In2.Cu, B.Cu.
3. There are four 3.2 mm non-plated mounting holes.
4. The two USB locating holes and plated shell slots are recognized correctly.
5. The antenna end contains no copper on any layer.
6. J3 is at the right edge and its mating direction points outward.
7. Top and bottom text is readable and not mirrored incorrectly.
8. The quotation explicitly includes ENIG, impedance control, and
   epoxy-filled/capped via-in-pad.

JLCPCB's DFM result is an additional manufacturing check, not permission to
ignore an unexplained warning. In particular, ask engineering to confirm the
USB4105 pad-to-locating-hole geometry if their DFM flags it; that spacing comes
from the exact connector land pattern.

## Assembly and first power-up

The current `assembly-reference` BOM and position CSV are review aids. They are
not a turn-key JLC assembly package because supplier stock/LCSC substitutions
have not been approved. Hand assembly or a separately reviewed PCBA order is
required.

Mechanical STEP/enclosure sign-off may be deferred for this open-board
prototype. Before designing an enclosure, still check M3 screw heads, the
side-entry JST plug, and cable bend radius on the physical board.

Do not skip electrical bring-up:

1. Inspect for solder bridges; check USB 5 V-to-GND and 3V3-to-GND resistance.
2. Power from a current-limited USB source and confirm 3.3 V before fitting or
   connecting a target.
3. With no target, confirm TMUX `/EN` remains high even when firmware requests
   target enable.
4. With a powered 3.3 V target, confirm VTREF ADC range and the 2.64 V hardware
   interlock before enabling channels.
5. Measure target-off current on VTREF, SWDIO, SWCLK, NRST, TARGET_TX,
   TARGET_RX, and BOOT0. Repeat probe-on/target-off, probe-off/target-on,
   both-on, and hot-plug states.

The leakage matrix cannot be replaced by schematic review. It may be postponed
until assembled prototypes exist, but a board must not be deployed unattended
until these measurements pass and the limits are recorded.

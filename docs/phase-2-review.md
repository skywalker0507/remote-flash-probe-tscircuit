# Phase 2 Schematic, Footprint, Mechanical And Current-Path Review

## Result

Phase 2 code/design review is complete. The revised 92 mm × 48 mm placement is
electrically unchanged, mechanically safer, easier to route, and remains fully
unrouted. It is suitable for independent mechanical and electrical review, but
Phase 3 is not started by this document.

The installed toolchain remains pinned at tscircuit `0.0.1976`; npm reported
`0.0.1978` as the latest package during this review. The two-patch update was
not mixed into a placement/electrical review because reproducibility is more
important than an unqualified tool upgrade.

## External Layout Feedback

| Suggestion | Decision | Result |
|---|---|---|
| Move ESP32 left 3–5 mm | Adopted | U1 and its antenna keepout moved left 4 mm together. USB series resistors remain approximately 2.4 mm from the module USB pads. |
| Make the target area channel-oriented | Adopted with physical constraints | R8–R11 form a vertical channel bank between U4 and the connector ESD banks. U4's real TSSOP pin order and the two connector branches make four perfectly straight rows misleading. |
| Avoid long branches to shared ESD | Not applicable | J2 and J3 already have separate seven-device ESD banks. No ESD package is shared. Every protected pad is within 3.2 mm of its local device. |
| Add 7 mm M3 mechanical zones | Adopted | Four circular top/bottom keepouts were added. J2 and J3 were moved away from the right-side zones; no component body intersects any zone. |
| Tighten the buck around real pads | Adopted | C4 straddles the VIN/GND side, C5 is rotated between BST/SW, L1 follows SW, and C6/C7 are on the output side. |
| Keep J4 but check BOOT access | Adopted | J4 moved 2 mm right; its body now has at least 4.5 mm horizontal clearance from SW2. |
| Remove preview `REF**`/footprint text | Clarified and cleaned | Those strings are viewer fabrication annotations, not generated production silkscreen. Automated checks prove production silk contains neither. The long target pinout moved to bottom silk. |
| Use square pad, triangle and numeral for Pin 1 | Partly adopted | J2 already has a rectangular pad 1 and now also has a number and triangle. J3's exact manufacturer land pattern uses eight identical SMT pads, so changing only pad 1 would be incorrect; number and triangle are used. |

## Reviewed Layout

- Board: 92 mm × 48 mm, two layers, 1.6 mm FR-4.
- U1: x = -11 mm, antenna outward at the top edge; the 18 mm × 6 mm antenna
  keepout remains on both copper layers.
- USB-C and ESD: left edge. Buck: lower left. ESP32: upper center-left.
  Isolation and recovery: center-right. J2/J3 and their independent ESD banks:
  right side.
- M3 holes: 3.2 mm clearance holes at 4 mm corner inset, each with a 7 mm
  diameter mechanical/copper keepout.
- J3: exact side-entry `SM08B-GHS-TB(LF)(SN)`, cable insertion point at the
  right board edge.
- J2/J3 are alternate interfaces. The top silk explicitly says
  `USE ONE TARGET CONNECTOR ONLY`.

## Footprint And Pin Audit

| Ref | Exact part | Reviewed package/geometry | Result |
|---|---|---|---|
| U1 | ESP32-S3-WROOM-1-N16R8 | Espressif WROOM-1 land pattern, 41 logical pins, 53 physical pads including split EPAD, 1.27 mm perimeter pitch | Pass |
| J1 | USB4105-GF-A | GCT USB4105 top-mount horizontal USB-C; 16 contacts, four shell stakes/contacts | Pass; intentional merged USB contacts still trigger known clearance diagnostics |
| U2 | USBLC6-2SC6 | ST SOT-23-6, connector-side and MCU-side pairs preserved | Pass |
| U3 | AP63203WU-7 | Diodes Inc. W6/TSOT-23-6; pins 1–6 = FB, EN, VIN, GND, SW, BST; 0.95 mm pitch | Pass |
| L1 | SWPA4020S4R7MT | Sunlord SWPA4020S 4.7 µH footprint | Pass |
| U4 | TMUX1574PWR | TI PW TSSOP-16, 0.65 mm pitch; exact SEL/SxA/SxB/Dx/GND/EN/VDD map | Pass |
| Q1/Q3/Q4 | 2N7002LT1G | onsemi SOT-23; 1=G, 2=S, 3=D | Pass |
| U5 | TLV803EA26RDBZR | TI DBZ/SOT-23; 1=/RESET, 2=GND, 3=VDD; 2.64 V threshold, 200 ms release delay, open-drain output | Pass |
| Q5 | AO3400A | AOS SOT-23; 1=G, 2=S, 3=D; series VTREF-valid enable gate | Pass |
| Q2 | AO3401A | AOS SOT-23; 1=G, 2=S, 3=D; PMOS source is VTREF and drain is BOOT0 | Pass |
| J2 | TSW-108-07-L-S | Samtec vertical 1×8, 2.54 mm pitch, 0.635 mm square post; KiCad through-hole land pattern | Pass; exact mating housing remains a mechanical selection |
| J3 | SM08B-GHS-TB(LF)(SN) | JST GH horizontal SMT, 1.25 mm pitch, eight contacts plus two hold-down pads | Pass |
| D2–D15 | PESD3V3U1UL,315 | Nexperia SOD882/DFN1006-2, unidirectional signal-to-GND ESD | Pass |
| SW1/SW2 | PTS636SMG25SMTRLFS | C&K/Littelfuse PTS636, 6.0 mm × 3.5 mm, 2.5 mm actuator | Pass |
| LED1/LED2 | LTST-C190KGKT / LTST-C190TBKT | Lite-On 0603 green/blue | Pass |

Primary manufacturer references:

- Espressif ESP32-S3-WROOM-1 datasheet v1.8:
  https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf
- TI TMUX1574 Rev. C:
  https://www.ti.com/lit/ds/symlink/tmux1574.pdf
- TI TLV803E:
  https://www.ti.com/lit/ds/symlink/tlv803e.pdf
- Diodes AP63200/AP63203 family:
  https://www.diodes.com/datasheet/download/AP63200-AP63201-AP63203-AP63205.pdf
- AOS AO3401A:
  https://www.aosmd.com/pdfs/datasheet/AO3401A.pdf
- AOS AO3400A:
  https://www.aosmd.com/sites/default/files/res/datasheets/AO3400A.pdf
- ST USBLC6-2:
  https://www.st.com/resource/en/datasheet/usblc6-2.pdf
- GCT USB4105 drawing:
  https://gct.co/files/drawings/usb4105.pdf
- Samtec TSW-108-07-L-S:
  https://www.samtec.com/products/tsw-108-07-l-s
- JST GH side-entry product:
  https://jst.de/produkt/1162/579148-02
- Nexperia PESD3V3U1UL:
  https://www.nexperia.com/product/PESD3V3U1UL-Q

## Target-Off And Power-State Audit

| Probe | Target | Audit |
|---|---|---|
| On | Off | GPIO9 is held low by R21. Q4 is off; target-powered U5 cannot release Q5, so the Q4/Q5 series path is open. R7 holds TMUX `/EN` high and all four channels are high impedance. NRST Q1 is off. Q2 has no VTREF source and BOOT0 is held low. Target ESD parts return only to common GND. |
| Off | On | TMUX1574 powered-off protection is specified for target signals up to 3.6 V. Positive NRST cannot forward-bias the 2N7002 body diode. Q2 is held off by R13 to VTREF. The VTREF divider draws about 1.65 µA at 3.3 V; any current toward the unpowered ESP32 ADC is additionally limited by R16 to less than 3.3 µA under a conservative clamp assumption. |
| On | On, disabled | Same high-impedance signal state as target-off. VTREF may be measured through the 1 MΩ/1 MΩ divider. |
| On | On, enabled | Supported only for VTREF 3.0–3.6 V. TMUX is bidirectional, preserving SWDIO direction. NRST remains open-drain; BOOT0 high is supplied only by target VTREF. |
| Hot plug | Mixed | Each connector has local rail-less ESD. Firmware must debounce VTREF and keep `TARGET_ENABLE` low during insertion/removal. Neither target connector has guaranteed ground-first contacts, so hot-plug behavior still requires bench testing. |

The intended disabled state does not materially back-power an unpowered target.
U5 and Q5 now provide an independent analog barrier: absent or undervoltage
VTREF cannot turn on Q5, so firmware cannot complete the Q4/Q5 path that pulls
TMUX `/EN` low. Firmware still must enforce the narrower supported 3.0–3.6 V
window, continuously monitor VTREF, and immediately disable on an out-of-range
sample. Leakage, threshold and hot-plug transients remain bench-test items.

## Automated Results

- Phase 1 regression checks: 76 passed.
- Phase 2 mechanical/layout/current-path checks: 46 passed.
- Placement DRC: 0 errors; two connector-accessibility heuristic warnings.
- J3 direction is independently verified from its generated
  `cable_insertion_center`.
- The USB4105 official footprint still produces known 0 mm diagnostics at
  intentional merged/parallel contacts.
- Final JSON: 248 exact footprint pads, 0 PCB traces, 0 vias, 0 copper pours.
- U5 TLV803EA26RDBZR (2.64 V, 200 ms, open-drain) and Q5 AO3400A form a
  target-powered hardware VTREF interlock in series with firmware-controlled Q4.
- `pcb-clean.svg` and `pcb-clean.png` omit fabrication/package notes while
  retaining and pad-avoiding all component designators.
- No Gerber or fabrication archive exists.

## Remaining Phase 2 Sign-Off Items

1. Independent STEP enclosure/fastener assembly review is deferred for this
   phase by product decision. The generated 3D artifacts are useful previews,
   not mechanical sign-off.
2. Select the exact M3 screw/head, washer/standoff and enclosure; 7 mm is the
   current conservative board keepout, not a substitute for the final stack-up.
3. Print or overlay the critical manufacturer land patterns at 1:1 before
   routing/fabrication, especially J1, J3, U1, U3 and U4.
4. Bench-measure target/probe power combinations, U5 trip/release thresholds,
   release delay, target-off leakage, and a forced GPIO9-high fault. This
   requires a routed prototype and cannot be proven by declarative netlist
   checks.
5. Phase 3 must manually control USB differential routing, buck switching loops,
   the ground plane, ESD return paths and antenna keepout. Autorouting remains
   prohibited.

PCB routing, vias, copper pours and Gerbers remain absent.

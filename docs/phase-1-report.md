# Phase 1 设计报告

## 结论

本阶段已经完成可运行的 TypeScript/React tscircuit 项目、完整原理图网络、
精确封装映射、92 mm × 48 mm 长条形未布线放置、BOM 与自动审计。设计严格停在
Phase 1：`routingDisabled` 已启用，生成的 circuit JSON 中 PCB trace、via、
copper pour 均为 0，也未生成 Gerber 或制造压缩包。

锁定版本：

- Node.js 26.3.0，npm 11.16.0。
- `tscircuit` 0.0.1976、TypeScript 5.9.3、React types 19.2.17。
- Bun 1.3.14 仅作为 Windows 上运行当前 tscircuit CLI 的执行器。
- 全局 `tsci` 依赖未安装的 Bun；本地 CLI 在 Node 26/Windows 下还会遇到
  ESM `f:` URL 问题，因此 `scripts/run-tsci.mjs` 固定调用随项目安装的
  Bun 和本地 CLI，避免环境漂移。

## 项目结构

```text
index.circuit.tsx
src/
  constants.ts
  RemoteFlashProbe.tsx
  components/
    ExactParts.tsx
    Esp32Module.tsx
    UsbCAndProtection.tsx
    BuckPower.tsx
    TargetIsolation.tsx
    RecoveryAndVtref.tsx
    TargetConnectors.tsx
    UserInterface.tsx
scripts/
  run-tsci.mjs
  check-phase1.mjs
  generate-bom.mjs
docs/
  phase-1-report.md
dist/
  index.html
  index/circuit.json
  index/schematic.svg
  index/schematic.png
  index/pcb.svg
  index/pcb.png
  reports/bom.csv
  reports/phase1-checks.txt
```

## 关键器件与精确封装

| Ref | 准确型号 | 封装/数据手册对应 |
|---|---|---|
| U1 | ESP32-S3-WROOM-1-N16R8 | Espressif WROOM-1 land pattern；41 个逻辑引脚，散热焊盘拆为 53 个物理焊盘 |
| J1 | GCT USB4105-GF-A | 官方 KiCad `USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal`，16 触点 + 4 shell |
| U2 | ST USBLC6-2SC6 | SOT-23-6 |
| U3 | Diodes AP63203WU-7 | TSOT-23-6：1 FB、2 EN、3 VIN、4 GND、5 SW、6 BST |
| L1 | Sunlord SWPA4020S4R7MT | Sunlord SWPA4020S，4.7 uH |
| U4 | TI TMUX1574PWR | TSSOP-16，0.65 mm pitch |
| Q1/Q3/Q4 | onsemi 2N7002LT1G | SOT-23：1 G、2 S、3 D |
| Q2 | AOS AO3401A | SOT-23：1 G、2 S、3 D |
| J2 | Samtec TSW-108-07-L-S | 1×8，2.54 mm，直立 |
| J3 | JST SM08B-GHS-TB(LF)(SN) | JST-GH 1.25 mm，8 pin 侧插，带 2 个机械固定焊盘；线缆朝右侧板外 |
| F1 | Littelfuse 1206L075/16WR | 1206，0.75 A hold PTC |
| D2–D15 | Nexperia PESD3V3U1UL,315 | SOD-882；J2、J3 每个外部入口各有一组 rail-less signal-to-GND ESD |
| SW1/SW2 | C&K PTS636SMG25SMTRLFS | 厂家对应 PTS636 SMD footprint |
| LED1/LED2 | Lite-On LTST-C190KGKT / LTST-C190TBKT | 0603 |

全部电阻、电容也在 `constants.ts` 中锁定厂家料号；完整数量与位号见
`dist/reports/bom.csv`。

主要数据依据：

- [ESP32-S3-WROOM-1/1U datasheet](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)
- [ESP32-S3 GPIO and USB hardware guidelines](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/schematic-checklist.html)
- [TI TMUX1574 datasheet](https://www.ti.com/lit/ds/symlink/tmux1574.pdf)
- [Diodes AP63200/AP63203 family datasheet](https://www.diodes.com/datasheet/download/AP63200-AP63201-AP63203-AP63205.pdf)
- [Sunlord SWPA series datasheet](https://www.sunlordinc.com/uploads/files/20221122/SWPA%20series%20of%20SMD%20Power%20Inductor.pdf)
- [AOS AO3401A datasheet](https://www.aosmd.com/sites/default/files/res/datasheets/AO3401A.pdf)
- [ST USBLC6-2 datasheet](https://www.st.com/resource/en/datasheet/usblc6-2.pdf)
- [GCT USB4105 drawing](https://gct.co/files/drawings/usb4105.pdf)

## GPIO 与目标接口

| GPIO | 功能 |
|---|---|
| 0 | BOOT/provision，10 kΩ 上拉，按键到 GND |
| 1 | SWDIO，经 TMUX 双向通道 |
| 2 | SWCLK |
| 4 | NRST NMOS gate，高电平断言复位 |
| 5 | TARGET UART RX，接 TARGET_TX |
| 6 | TARGET UART TX，接 TARGET_RX |
| 7 | BOOT0 high-side 控制 |
| 8 | VTREF ADC |
| 9 | `TARGET_ENABLE`，高有效；驱动 Q4，不直接连接 TMUX `/EN` |
| 10–14 | 扩展排针 |
| 19/20 | USB D− / D+ |
| 21 | 高有效蓝色状态 LED |

J2、J3 都由同一个 `TARGET_PINOUT` 常量生成：

| Pin | Signal | 方向 |
|---|---|---|
| 1 | GND | 公共参考 |
| 2 | VTREF | target → probe，仅检测 |
| 3 | SWDIO | 双向 |
| 4 | SWCLK | probe → target |
| 5 | NRST | probe 开漏 |
| 6 | TARGET_TX | target → probe |
| 7 | TARGET_RX | probe → target |
| 8 | BOOT0 | 由 target VTREF 主动拉高 |

## 关键拓扑审计

### TMUX1574 与信号隔离

U4 的实际引脚映射为 `1 SEL, 2 S1A, 3 S1B, 4 D1, 5 S2A, 6 S2B,
7 D2, 8 GND, 9 D3, 10 S3B, 11 S3A, 12 D4, 13 S4B, 14 S4A,
15 /EN, 16 VDD`。D1–D4 分别连接 GPIO1/2/5/6，S1A–S4A 分别连接
SWDIO/SWCLK/TARGET_TX/TARGET_RX；SEL 与全部 B 输入接地。SWDIO 通过
模拟开关保持真正双向。SWD 采用 47 Ω、UART 采用 1 kΩ 串联电阻。

`/EN` 由 R7 10 kΩ 外部上拉到 probe 3V3。Q4 2N7002 的 drain 接 `/EN`、
source 接 GND、gate 接 GPIO9，gate 再由 R21 100 kΩ 下拉。ESP32-S3 官方
资料指出 GPIO9 上电时可能产生约 60 µs 低电平毛刺；在这个高有效反相拓扑中，
低电平或高阻都使 Q4 关断并保持 TMUX disabled。只有检测到有效 VTREF 后，
固件才可将 GPIO9 拉高。

U4 有电而目标断电时，路径由 disabled off-state leakage 决定；TI 给出的
关断漏电上限约 0.1 µA/channel。U4 自身断电时使用其 powered-off
protection。两种状态仍须在 Phase 2 台架测量确认，不能把 powered-off
protection 泛化为所有组合。

### NRST 与 BOOT0

NRST 只连接 Q1 2N7002 的 drain；source 接 GND、gate 接 GPIO4 并有
100 kΩ 下拉。probe 没有任何主动拉高 NRST 的路径。

Q2 AO3401A 的 **source=VTREF、drain=BOOT0、gate=Q3 drain**，与厂家
SOT-23 引脚一致。GPIO7 高电平使 Q3 导通并拉低 Q2 gate，Q2 才把目标自己
的 VTREF 接到 BOOT0。Q2 体二极管方向不会形成 probe 电源到 target 的路径；
GPIO7 低或 probe 失电时，Q2 gate 由 100 kΩ 回到 VTREF，BOOT0 由 100 kΩ
回到 GND。BOOT0 断言时的 100 kΩ 下拉电流约为 33 µA（目标 3.3 V）。

### VTREF 与目标断电电流路径

- VTREF 不连接 USB 5 V 或 probe 3V3，只通过 1 MΩ/1 MΩ 分压进入 GPIO8。
  目标 3.3 V 时 ADC 约 1.65 V，直流负载约 1.65 µA。
- 4.7 nF ADC 滤波电容没有直流路径；与约 500 kΩ Thevenin 电阻构成约
  2.35 ms 时间常数，适合电源存在检测，固件仍应做阈值滞回和去抖。
- probe 失电而 target 有电时，GPIO 钳位的潜在电流先受 1 MΩ 限制。
- SWD/UART 由 disabled TMUX 隔离；J2、J3 的每条目标外部信号分别就近接
  rail-less PESD3V3U1UL 到 GND，不接 probe 3V3 clamp。两个并联入口的
  总 ESD 电容需要在 Phase 2 按计划 SWD 时钟复核。
- NRST 是关断 NMOS drain，BOOT0 高侧电源来自 target 自身 VTREF。
- 因而不存在 target 信号到 USB 5 V/probe 3V3 的直流低阻路径。实际板仍需
  覆盖 probe on/target off、probe off/target on、双方上电和插拔瞬态四种测量。

## 电源与 USB 审计

AP63203WU-7 的固定 3.3 V FB 直接监测输出；VIN 侧 10 µF，BST-SW
100 nF，SW 后接 4.7 µH，输出为 2×22 µF。Diodes 的 AP63203 推荐表采用
3.9 µH，但同一数据手册允许大约 2.2–10 µH，并指出较大电感可改善轻载效率。
在 5 V→3.3 V、1.1 MHz、4.7 µH 条件下，估算电感纹波约 0.217 A。
SWPA4020S4R7MT 的保守参数为 DCR 最大 98 mΩ、饱和电流约 2.35 A、
温升额定约 1.34 A；本设计将 3V3 连续负载预算限制在 0.9 A，估算峰值约
1.01 A。该限制需要在固件/整机功耗审计和 Phase 2 负载测试中验证。

原理图现在以数值 SI 值 `4.7e-6` 表达电感，生成输出明确显示 `4.7µH`。
拓扑和引脚正确，但 VIN–SW–L–COUT–GND 的物理开关电流环要到 Phase 3
路由时才能最终验证。

USB-C 是 device/sink：CC1、CC2 各自使用独立 5.1 kΩ Rd；D+/D− 先经过
USBLC6-2SC6，再经过靠近 ESP32 的独立 22 Ω；GPIO19=D−、GPIO20=D+。
VBUS 经 0.75 A hold PTC 和 SMBJ5.0A 保护。选择 0.75 A 是为了避免旧
500 mA PTC 对 ESP32 Wi-Fi 峰值和 buck 损耗造成过早动作；它只是过流保护，
固件与整机功耗仍必须遵守 USB-C source 实际通告电流。shield 通过可装配的
0 Ω 电阻直接接数字 GND，Phase 2 可结合机壳/EMC 方案复核。

## 自动检查与 DRC

`npm run verify` 依次运行 TypeScript、netlist、pin specification、
schematic placement、PCB placement、build、Phase 1 自定义审计和 BOM。
自定义审计共 70 项，全部通过，详见 `dist/reports/phase1-checks.txt`，覆盖：

- 两个 8-pin 连接器逐脚完全一致；
- J3 为精确侧插型号，旋转后 cable insertion 朝右侧板边；
- 四个 M3 孔、双层天线 keepout、无器件/孔碰撞；
- 唯一 reference、关键 IC power/GND、逻辑 pin 与物理 pad 数量；
- U3/U4/Q1/Q2/Q3 数据手册引脚映射；
- `/EN` 默认高、GPIO9/Q4 高有效安全控制、BOOT0 默认低、SWDIO 双向、
  NRST 开漏；
- VTREF 与 probe rails 隔离、J2/J3 每个入口所有 target 信号的就近 ESD；
- USB CC/ESD/22 Ω、buck FB/bootstrap；
- USB 串阻靠近 ESP32、buck bootstrap 收紧、目标电压和 TX/RX 丝印；
- 240 个精确 footprint pads 存在；
- 0 PCB trace、0 via、0 copper pour、0 Gerber。

tscircuit placement DRC 为 0 error；仍有 2 条通用连接器方向启发式
warning。J3 已通过生成 JSON 的 `cable_insertion_center` 独立确认朝向右侧
板边；J1、J2、J4 也已按实际 footprint 与使用方向复核。普通 build 还会报告：

- 每个端口缺少 PCB trace：这是 `routingDisabled` 的预期结果；
- 部分 declarative trace 未命名：不影响 netlist；
- USB4105 的重复并联触点/官方 footprint 内焊盘被报 0 mm clearance：
  这些是同一触点的官方几何重叠，已按 20 个源引脚/20 个 pad 单独核对；
- React list key warning 已在源代码中修复。

当前 CLI 有一处重要限制：命令行再加 `--routing-disabled` 会使外部 KiCad
footprint pads 从输出中丢失。因此项目只使用 board 自身的
`routingDisabled` 属性；自动审计直接确认最终 JSON 中有 240 pads 且
trace/via/pour 均为 0，不能用 CLI flag 掩盖这个问题。

## PCB 尺寸与布局

- 92 mm × 48 mm，2-layer，1.6 mm FR-4；四角 3.2 mm M3 clearance 孔。
  长条外形按 `USB/保护 → Buck → ESP32 → 隔离/恢复 → 目标接口` 分区，
  比原 72 mm × 52 mm 放置提供更清楚的电源、数字与外部接口间隔。
- ESP32 位于上边缘偏左，天线朝板外；18 mm × 6 mm top/bottom keepout 从板边
  向外延伸，禁放器件、孔和铜。
- USB-C 在左边；USBLC6 紧邻接口、22 Ω 串阻位于 ESP32 USB pads 旁。
  buck 位于左下并远离天线，BST 电容和输入/输出功率器件已收紧；TMUX、
  串阻、恢复控制位于中右；两个 target 接口各有一列就近 ESD；J3 使用
  `SM08B-GHS-TB` 侧插并从右侧出线；底层保留给 Phase 3 的连续 GND 策略。
- 已放置 Pin 1、接口名、USB、RESET、BOOT、PWR、STATUS、天线禁布和
  `PHASE 1 — UNROUTED` 丝印。

## 可查看输出

- 原理图：`dist/index/schematic.svg`、`dist/index/schematic.png`
- PCB 2D：`dist/index/pcb.svg`、`dist/index/pcb.png`
- 交互式静态 viewer：`dist/index.html`（应通过本地 HTTP server 打开）
- BOM：`dist/reports/bom.csv`
- 审计记录：`dist/reports/phase1-checks.txt`

当前 tscircuit 0.0.1976 在本机对本设计执行 `--3d-png` 或 `--glbs` 均超过
3 分钟无输出并挂起；组合 `--all-images --3d` 也有相同行为。进程已安全
终止，没有伪造 3D 图片或 GLB。静态 viewer 和 circuit JSON 已生成，可在
viewer 的 3D 视图中交互查看电路数据，但本轮无法用自动化浏览器复核该标签页
（浏览器连接环境缺少所需 sandbox metadata）。因此“独立 3D PNG/GLB 未生成”
是本阶段唯一工具链输出限制，不是电气设计通过项。

## 假设与待人工确认

- 目标限定为 `VTREF_IN=3.0–3.6 V` 的 3.3 V STM32；TMUX1574 不提供
  电平转换。README、PCB 丝印和固件门控要求均已明确该限制。
- J2 保持顶插排针；J3 已确定为侧插 JST-GH，线缆从右侧出壳。最终外壳开孔、
  插拔手指空间、线束弯曲半径和应力传递仍需 Phase 2 实物机械评审。
- USB shield 暂定 0 Ω 到 GND；若有金属机壳或明确 EMC 接地策略再调整。
- 92 mm × 48 mm、孔位和边缘接口满足当前长条方案，仍需机壳/装配厂确认。
- 具体装配厂的 courtyard、paste、panel 和可采购替代策略尚未指定。
- 关键 footprint 必须在 Phase 2 用厂家 1:1 drawing 再做独立复核；预览清洁
  不能替代该复核。
- Phase 2 必须审查原理图、footprint、机械布局和实测断电漏电路径。未获明确
  批准前，不进入 Phase 3。

**明确声明：PCB 仍未布线、未铺铜、未生成 Gerber。**

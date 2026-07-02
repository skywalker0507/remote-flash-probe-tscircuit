export const BOARD = {
  width: 92,
  height: 48,
  thickness: 1.6,
  layers: 4,
  copperLayers: ["top", "inner1", "inner2", "bottom"],
  mountingHoleDiameter: 3.2,
  mountingHardwareKeepoutDiameter: 7,
  mountingHoleInset: 4,
} as const

export const ANTENNA_KEEPOUT = {
  centerX: -11,
  centerY: 27,
  width: 18,
  height: 6,
} as const

export const GPIO = {
  BOOT_BUTTON: 0,
  SWDIO: 1,
  SWCLK: 2,
  TARGET_NRST: 4,
  TARGET_UART_RX: 5,
  TARGET_UART_TX: 6,
  TARGET_BOOT0: 7,
  VTREF_ADC: 8,
  TARGET_ENABLE: 9,
  EXPANSION: [10, 11, 12, 13, 14],
  USB_DN: 19,
  USB_DP: 20,
  STATUS_LED: 21,
} as const

export const TARGET_PINOUT = [
  { pin: 1, signal: "GND", direction: "common reference" },
  { pin: 2, signal: "VTREF", direction: "target to probe; sense only" },
  { pin: 3, signal: "SWDIO", direction: "bidirectional" },
  { pin: 4, signal: "SWCLK", direction: "probe to target" },
  { pin: 5, signal: "NRST", direction: "probe open-drain" },
  { pin: 6, signal: "TARGET_TX", direction: "target to probe" },
  { pin: 7, signal: "TARGET_RX", direction: "probe to target" },
  { pin: 8, signal: "BOOT0", direction: "probe-controlled from VTREF" },
] as const

export const TARGET_CONNECTORS = [
  {
    name: "J2",
    label: "TARGET 2.54",
    manufacturerPartNumber: "TSW-108-07-L-S",
    footprint:
      "kicad:Connector_PinHeader_2.54mm/PinHeader_1x08_P2.54mm_Vertical",
    pcbX: 36,
    pcbY: -1,
    pcbRotation: 0,
  },
  {
    name: "J3",
    label: "TARGET JST-GH SIDE",
    manufacturerPartNumber: "SM08B-GHS-TB(LF)(SN)",
    footprint:
      "kicad:Connector_JST/JST_GH_SM08B-GHS-TB_1x08-1MP_P1.25mm_Horizontal",
    pcbX: 42.8,
    pcbY: 6.5,
    pcbRotation: 90,
  },
] as const

export const FOOTPRINTS = {
  ESP32:
    "kicad:RF_Module/ESP32-S3-WROOM-1",
  USB_C:
    "kicad:Connector_USB/USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal",
  TSSOP16:
    "kicad:Package_SO/TSSOP-16_4.4x5mm_P0.65mm",
  TSOT23_6:
    "kicad:Package_TO_SOT_SMD/TSOT-23-6",
  SOT23:
    "kicad:Package_TO_SOT_SMD/SOT-23",
  SOT23_6:
    "kicad:Package_TO_SOT_SMD/SOT-23-6",
  SOD882:
    "kicad:Diode_SMD/D_SOD-882",
  SMB:
    "kicad:Diode_SMD/D_SMB",
  INDUCTOR_4020:
    "kicad:Inductor_SMD/L_Sunlord_SWPA4020S",
  BUTTON:
    "kicad:Button_Switch_SMD/SW_Tactile_SPST_NO_Straight_CK_PTS636Sx25SMTRLFS",
  LED_0603:
    "kicad:LED_SMD/LED_0603_1608Metric",
  R_0603:
    "kicad:Resistor_SMD/R_0603_1608Metric",
  C_0603:
    "kicad:Capacitor_SMD/C_0603_1608Metric",
  C_0805:
    "kicad:Capacitor_SMD/C_0805_2012Metric",
  FUSE_1206:
    "kicad:Fuse/Fuse_1206_3216Metric",
  HEADER_1X7:
    "kicad:Connector_PinHeader_2.54mm/PinHeader_1x07_P2.54mm_Vertical",
} as const

export const PASSIVES = {
  R_0: "RC0603JR-070RL",
  R_22: "RC0603FR-0722RL",
  R_47: "RC0603FR-0747RL",
  R_1K: "RC0603FR-071KL",
  R_5K1: "RC0603FR-075K1L",
  R_10K: "RC0603FR-0710KL",
  R_100K: "RC0603FR-07100KL",
  R_1M: "RC0603FR-071ML",
  C_100N: "GRM188R71C104KA01D",
  C_1U: "GRM188R60J105KA01D",
  C_4N7: "GRM188R71H472KA01D",
  C_10U_10V: "GRM21BR61A106KE19L",
  C_22U_6V3: "GRM21BR60J226ME39L",
} as const

export const DATASHEETS = {
  ESP32:
    "https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf",
  TMUX1574: "https://www.ti.com/lit/ds/symlink/tmux1574.pdf",
  AP63203:
    "https://www.diodes.com/datasheet/download/AP63200-AP63201-AP63203-AP63205.pdf",
  AO3401A:
    "https://www.aosmd.com/sites/default/files/res/datasheets/AO3401A.pdf",
  AO3400A:
    "https://www.aosmd.com/sites/default/files/res/datasheets/AO3400A.pdf",
  TLV803E: "https://www.ti.com/lit/ds/symlink/tlv803e.pdf",
  USBLC6_2:
    "https://www.st.com/resource/en/datasheet/usblc6-2.pdf",
} as const

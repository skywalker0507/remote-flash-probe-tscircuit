import type { ChipProps } from "tscircuit"
import { FOOTPRINTS } from "../constants"

const esp32PinLabels = {
  pin1: "GND1",
  pin2: "3V3",
  pin3: "EN",
  pin4: "GPIO4",
  pin5: "GPIO5",
  pin6: "GPIO6",
  pin7: "GPIO7",
  pin8: "GPIO15",
  pin9: "GPIO16",
  pin10: "GPIO17",
  pin11: "GPIO18",
  pin12: "GPIO8",
  pin13: ["GPIO19", "USB_DN"],
  pin14: ["GPIO20", "USB_DP"],
  pin15: "GPIO3",
  pin16: "GPIO46",
  pin17: "GPIO9",
  pin18: "GPIO10",
  pin19: "GPIO11",
  pin20: "GPIO12",
  pin21: "GPIO13",
  pin22: "GPIO14",
  pin23: "GPIO21",
  pin24: "GPIO47",
  pin25: "GPIO48",
  pin26: "GPIO45",
  pin27: "GPIO0",
  pin28: "GPIO35",
  pin29: "GPIO36",
  pin30: "GPIO37",
  pin31: "GPIO38",
  pin32: "GPIO39",
  pin33: "GPIO40",
  pin34: "GPIO41",
  pin35: "GPIO42",
  pin36: "RXD0",
  pin37: "TXD0",
  pin38: "GPIO2",
  pin39: "GPIO1",
  pin40: "GND2",
  pin41: "EPAD",
} as const

export const Esp32S3Wroom1 = (
  props: Omit<ChipProps<typeof esp32PinLabels>, "pinLabels" | "footprint">,
) => (
  <chip
    {...props}
    manufacturerPartNumber="ESP32-S3-WROOM-1-N16R8"
    footprint={FOOTPRINTS.ESP32}
    schWidth={2.34}
    schHeight={3.8}
    pinLabels={esp32PinLabels}
    pinAttributes={{
      "3V3": { requiresPower: true, mustBeConnected: true },
      GND1: { requiresGround: true, mustBeConnected: true },
      GND2: { requiresGround: true, mustBeConnected: true },
      EPAD: { requiresGround: true, mustBeConnected: true },
      EN: { mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: [
          "3V3",
          "EN",
          "GPIO0",
          "GPIO1",
          "GPIO2",
          "GPIO4",
          "GPIO5",
          "GPIO6",
          "GPIO7",
          "GPIO8",
          "GPIO9",
          "GPIO10",
          "GPIO11",
          "GPIO12",
          "GPIO13",
          "GPIO14",
          "GND1",
          "GND2",
        ],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: [
          "GPIO19",
          "GPIO20",
          "GPIO21",
          "TXD0",
          "RXD0",
          "GPIO15",
          "GPIO16",
          "GPIO17",
          "GPIO18",
          "GPIO35",
          "GPIO36",
          "GPIO37",
          "GPIO38",
          "GPIO39",
          "GPIO40",
          "GPIO41",
          "GPIO42",
          "GPIO47",
          "GPIO48",
          "EPAD",
          "GPIO3",
          "GPIO45",
          "GPIO46",
        ],
      },
    }}
  />
)

const tmuxPinLabels = {
  pin1: "SEL",
  pin2: "S1A",
  pin3: "S1B",
  pin4: "D1",
  pin5: "S2A",
  pin6: "S2B",
  pin7: "D2",
  pin8: "GND",
  pin9: "D3",
  pin10: "S3B",
  pin11: "S3A",
  pin12: "D4",
  pin13: "S4B",
  pin14: "S4A",
  pin15: ["EN_N", "EN"],
  pin16: "VDD",
} as const

export const Tmux1574Pwr = (
  props: Omit<ChipProps<typeof tmuxPinLabels>, "pinLabels" | "footprint">,
) => (
  <chip
    {...props}
    manufacturerPartNumber="TMUX1574PWR"
    footprint={FOOTPRINTS.TSSOP16}
    schWidth={1.865}
    schHeight={1.6}
    pinLabels={tmuxPinLabels}
    pinAttributes={{
      VDD: { requiresPower: true, mustBeConnected: true },
      GND: { requiresGround: true, mustBeConnected: true },
      EN_N: { mustBeConnected: true },
      SEL: { mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["VDD", "D1", "D2", "D3", "D4", "SEL", "EN_N"],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: [
          "S1A",
          "S1B",
          "S2A",
          "S2B",
          "S3A",
          "S3B",
          "S4A",
          "S4B",
          "GND",
        ],
      },
    }}
  />
)

const buckPinLabels = {
  pin1: "FB",
  pin2: "EN",
  pin3: "VIN",
  pin4: "GND",
  pin5: "SW",
  pin6: "BST",
} as const

export const Ap63203Wu7 = (
  props: Omit<ChipProps<typeof buckPinLabels>, "pinLabels" | "footprint">,
) => (
  <chip
    {...props}
    manufacturerPartNumber="AP63203WU-7"
    footprint={FOOTPRINTS.TSOT23_6}
    schWidth={1.77}
    schHeight={0.8}
    pinLabels={buckPinLabels}
    pinAttributes={{
      VIN: { requiresPower: true, mustBeConnected: true },
      GND: { requiresGround: true, mustBeConnected: true },
      SW: { providesPower: true, mustBeConnected: true },
      FB: { mustBeConnected: true },
      BST: { mustBeConnected: true },
      EN: { mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["VIN", "EN", "GND"] },
      rightSide: { direction: "top-to-bottom", pins: ["SW", "FB", "BST"] },
    }}
  />
)

const usbEsdPinLabels = {
  pin1: "IO1_CONNECTOR",
  pin2: "GND",
  pin3: "IO2_CONNECTOR",
  pin4: "IO2_MCU",
  pin5: "VBUS",
  pin6: "IO1_MCU",
} as const

export const UsbLc6_2Sc6 = (
  props: Omit<ChipProps<typeof usbEsdPinLabels>, "pinLabels" | "footprint">,
) => (
  <chip
    {...props}
    manufacturerPartNumber="USBLC6-2SC6"
    footprint={FOOTPRINTS.SOT23_6}
    schWidth={3.1}
    schHeight={0.8}
    pinLabels={usbEsdPinLabels}
    pinAttributes={{
      GND: { requiresGround: true, mustBeConnected: true },
      VBUS: { requiresPower: true, mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: {
        direction: "top-to-bottom",
        pins: ["VBUS", "IO1_CONNECTOR", "IO2_CONNECTOR"],
      },
      rightSide: {
        direction: "top-to-bottom",
        pins: ["IO1_MCU", "IO2_MCU", "GND"],
      },
    }}
  />
)

const mosfetPinLabels = {
  pin1: "GATE",
  pin2: "SOURCE",
  pin3: "DRAIN",
} as const

type ExactMosfetProps = Omit<
  ChipProps<typeof mosfetPinLabels>,
  "pinLabels" | "footprint" | "manufacturerPartNumber"
>

export const OnSemi2N7002 = (props: ExactMosfetProps) => (
  <chip
    {...props}
    manufacturerPartNumber="2N7002LT1G"
    footprint={FOOTPRINTS.SOT23}
    schHeight={0.4}
    pinLabels={mosfetPinLabels}
    pinAttributes={{
      GATE: { mustBeConnected: true },
      SOURCE: { requiresGround: true, mustBeConnected: true },
      DRAIN: { requiresPower: true, mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["GATE"] },
      rightSide: { direction: "top-to-bottom", pins: ["DRAIN", "SOURCE"] },
    }}
  />
)

export const Ao3401A = (props: ExactMosfetProps) => (
  <chip
    {...props}
    manufacturerPartNumber="AO3401A"
    footprint={FOOTPRINTS.SOT23}
    schHeight={0.4}
    pinLabels={mosfetPinLabels}
    pinAttributes={{
      GATE: { requiresGround: true, mustBeConnected: true },
      SOURCE: { requiresPower: true, mustBeConnected: true },
      DRAIN: { mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["GATE"] },
      rightSide: { direction: "top-to-bottom", pins: ["SOURCE", "DRAIN"] },
    }}
  />
)

export const Ao3400A = (props: ExactMosfetProps) => (
  <chip
    {...props}
    manufacturerPartNumber="AO3400A"
    footprint={FOOTPRINTS.SOT23}
    schHeight={0.4}
    pinLabels={mosfetPinLabels}
    pinAttributes={{
      GATE: { mustBeConnected: true },
      SOURCE: { requiresGround: true, mustBeConnected: true },
      DRAIN: { requiresPower: true, mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["GATE"] },
      rightSide: { direction: "top-to-bottom", pins: ["DRAIN", "SOURCE"] },
    }}
  />
)

const tlv803PinLabels = {
  pin1: ["RESET_N", "RESET"],
  pin2: "GND",
  pin3: "VDD",
} as const

export const Tlv803Ea26Rdbzr = (
  props: Omit<ChipProps<typeof tlv803PinLabels>, "pinLabels" | "footprint">,
) => (
  <chip
    {...props}
    manufacturerPartNumber="TLV803EA26RDBZR"
    footprint={FOOTPRINTS.SOT23}
    schHeight={0.4}
    pinLabels={tlv803PinLabels}
    pinAttributes={{
      RESET_N: { mustBeConnected: true },
      GND: { requiresGround: true, mustBeConnected: true },
      VDD: { requiresPower: true, mustBeConnected: true },
    }}
    schPinArrangement={{
      leftSide: { direction: "top-to-bottom", pins: ["VDD"] },
      rightSide: { direction: "top-to-bottom", pins: ["RESET_N", "GND"] },
    }}
  />
)

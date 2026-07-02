import { Fragment } from "react"
import { FOOTPRINTS, PASSIVES } from "../constants"
import { UsbLc6_2Sc6 } from "./ExactParts"
import { Usb4105GfAFootprint } from "./Usb4105Footprint"

const section = "USB"

const usbPinLabels = {
  pin1: ["A1", "GND1"],
  pin2: ["B12", "GND2"],
  pin3: ["A4", "VBUS1"],
  pin4: ["B9", "VBUS2"],
  pin5: ["B8", "SBU2"],
  pin6: ["A5", "CC1"],
  pin7: ["B7", "DM2"],
  pin8: ["A6", "DP1"],
  pin9: ["A7", "DM1"],
  pin10: ["B6", "DP2"],
  pin11: ["A8", "SBU1"],
  pin12: ["B5", "CC2"],
  pin13: ["B4", "VBUS3"],
  pin14: ["A9", "VBUS4"],
  pin15: ["B1", "GND3"],
  pin16: ["A12", "GND4"],
  pin17: ["SH1", "SH"],
  pin18: ["SH2", "SH"],
  pin19: ["SH3", "SH"],
  pin20: ["SH4", "SH"],
} as const

export const UsbCAndProtection = () => (
  <>
    <schematicsection name={section} displayName="USB-C and protection" />
    <connector
      name="J1"
      manufacturerPartNumber="USB4105-GF-A"
      footprint={<Usb4105GfAFootprint />}
      pinLabels={usbPinLabels}
      noConnect={["SBU1", "SBU2"]}
      pcbX={-42}
      pcbY={4}
      pcbRotation={270}
      schX={-24}
      schY={0}
      schSectionName={section}
    />
    <resistor
      name="R2"
      manufacturerPartNumber={PASSIVES.R_5K1}
      resistance="5.1k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-35.2}
      pcbY={8}
      schX={-20}
      schY={5}
      schSectionName={section}
    />
    <resistor
      name="R3"
      manufacturerPartNumber={PASSIVES.R_5K1}
      resistance="5.1k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-35.2}
      pcbY={0}
      schX={-17.5}
      schY={5}
      schSectionName={section}
    />
    <fuse
      name="F1"
      manufacturerPartNumber="1206L075/16WR"
      currentRating="0.75A"
      voltageRating="16V"
      footprint={FOOTPRINTS.FUSE_1206}
      pcbX={-39}
      pcbY={-5}
      schX={-20}
      schY={-4}
      schSectionName={section}
    />
    <diode
      name="D1"
      manufacturerPartNumber="SMBJ5.0A"
      variant="tvs"
      footprint={FOOTPRINTS.SMB}
      pcbX={-40}
      pcbY={-13}
      schX={-17}
      schY={-4}
      schSectionName={section}
    />
    <UsbLc6_2Sc6
      name="U2"
      pcbX={-35.5}
      pcbY={4}
      schX={-14}
      schY={0}
      schSectionName={section}
    />
    <resistor
      name="R4"
      manufacturerPartNumber={PASSIVES.R_22}
      resistance="22"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-23}
      pcbY={6.9}
      schX={-10.65}
      schY={2}
      schSectionName={section}
    />
    <resistor
      name="R5"
      manufacturerPartNumber={PASSIVES.R_22}
      resistance="22"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-23}
      pcbY={8.4}
      schX={-6.85}
      schY={2}
      schSectionName={section}
    />
    <resistor
      name="R6"
      manufacturerPartNumber={PASSIVES.R_0}
      resistance="0"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-41}
      pcbY={-8}
      schX={-11}
      schY={-4}
      schSectionName={section}
    />

    {["GND1", "GND2", "GND3", "GND4"].map((pin) => (
      <Fragment key={pin}>
        <trace name={`J1_${pin}_GND`} from={`J1.${pin}`} to="net.GND" />
      </Fragment>
    ))}
    {["VBUS1", "VBUS2", "VBUS3", "VBUS4"].map((pin) => (
      <Fragment key={pin}>
        <trace
          name={`J1_${pin}_VBUS`}
          from={`J1.${pin}`}
          to="net.USB_VBUS_RAW"
        />
      </Fragment>
    ))}
    <trace from="J1.CC1" to="R2.pin1" schDisplayLabel="USB_CC1" />
    <trace from="R2.pin2" to="net.GND" />
    <trace from="J1.CC2" to="R3.pin1" schDisplayLabel="USB_CC2" />
    <trace from="R3.pin2" to="net.GND" />
    <trace from="net.USB_VBUS_RAW" to="F1.pin1" />
    <trace from="F1.pin2" to="net.USB_5V" />
    <trace from="D1.cathode" to="net.USB_5V" />
    <trace from="D1.anode" to="net.GND" />
    <trace from="U2.VBUS" to="net.USB_VBUS_RAW" />
    <trace from="U2.GND" to="net.GND" />
    <trace from="J1.DP1" to="U2.IO2_CONNECTOR" schDisplayLabel="USB_CONN_P" />
    <trace from="J1.DP2" to="U2.IO2_CONNECTOR" />
    <trace from="J1.DM1" to="U2.IO1_CONNECTOR" schDisplayLabel="USB_CONN_N" />
    <trace from="J1.DM2" to="U2.IO1_CONNECTOR" />
    <trace from="U2.IO2_MCU" to="R4.pin1" schDisplayLabel="USB_ESD_P" />
    <trace from="R4.pin2" to="U1.GPIO20" schDisplayLabel="USB_MCU_P" />
    <trace from="U2.IO1_MCU" to="R5.pin1" schDisplayLabel="USB_ESD_N" />
    <trace from="R5.pin2" to="U1.GPIO19" schDisplayLabel="USB_MCU_N" />
    <trace from="R6.pin1" to="net.USB_SHIELD" />
    <trace from="R6.pin2" to="net.GND" />
    <trace from="J1.pin17" to="net.USB_SHIELD" />
    <trace from="J1.pin18" to="net.USB_SHIELD" />
    <trace from="J1.pin19" to="net.USB_SHIELD" />
    <trace from="J1.pin20" to="net.USB_SHIELD" />
  </>
)

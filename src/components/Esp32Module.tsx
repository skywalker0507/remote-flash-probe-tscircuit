import { FOOTPRINTS, PASSIVES } from "../constants"
import { Esp32S3Wroom1 } from "./ExactParts"

const section = "MCU"

export const Esp32Module = () => (
  <>
    <schematicsection name={section} displayName="ESP32-S3 module" />
    <Esp32S3Wroom1
      name="U1"
      pcbX={-11}
      pcbY={18.29}
      schX={0}
      schY={0}
      schSectionName={section}
    />
    <capacitor
      name="C1"
      manufacturerPartNumber={PASSIVES.C_100N}
      capacitance="100nF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0603}
      pcbX={-23}
      pcbY={3}
      schX={-4}
      schY={4}
      schSectionName={section}
    />
    <capacitor
      name="C2"
      manufacturerPartNumber={PASSIVES.C_10U_10V}
      capacitance="10uF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0805}
      pcbX={-19}
      pcbY={3}
      schX={-2}
      schY={5}
      schSectionName={section}
    />
    <resistor
      name="R1"
      manufacturerPartNumber={PASSIVES.R_10K}
      resistance="10k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-3}
      pcbY={3}
      schX={3}
      schY={4}
      schSectionName={section}
    />
    <capacitor
      name="C3"
      manufacturerPartNumber={PASSIVES.C_1U}
      capacitance="1uF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0603}
      pcbX={1}
      pcbY={3}
      schX={5}
      schY={4}
      schSectionName={section}
    />

    <trace from="U1.3V3" to="net.V3V3" />
    <trace from="U1.GND1" to="net.GND" />
    <trace from="U1.GND2" to="net.GND" />
    <trace from="U1.EPAD" to="net.GND" />
    <trace from="C1.pin1" to="net.V3V3" />
    <trace from="C1.pin2" to="net.GND" />
    <trace from="C2.pin1" to="net.V3V3" />
    <trace from="C2.pin2" to="net.GND" />
    <trace from="R1.pin1" to="net.V3V3" />
    <trace from="R1.pin2" to="U1.EN" />
    <trace from="C3.pin1" to="U1.EN" />
    <trace from="C3.pin2" to="net.GND" />
  </>
)

import { FOOTPRINTS, PASSIVES } from "../constants"
import { Ap63203Wu7 } from "./ExactParts"

const section = "POWER"

export const BuckPower = () => (
  <>
    <schematicsection name={section} displayName="5 V to 3.3 V buck power" />
    <Ap63203Wu7
      name="U3"
      pcbX={-32}
      pcbY={-8}
      schX={-24}
      schY={-14}
      schSectionName={section}
    />
    <capacitor
      name="C4"
      manufacturerPartNumber={PASSIVES.C_10U_10V}
      capacitance="10uF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0805}
      pcbX={-32}
      pcbY={-11}
      schX={-29}
      schY={-11}
      schSectionName={section}
    />
    <capacitor
      name="C5"
      manufacturerPartNumber={PASSIVES.C_100N}
      capacitance="100nF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0603}
      pcbX={-29.1}
      pcbY={-7.525}
      pcbRotation={270}
      schX={-19}
      schY={-11}
      schSectionName={section}
    />
    <inductor
      name="L1"
      manufacturerPartNumber="SWPA4020S4R7MT"
      inductance={4.7e-6}
      maxCurrentRating="1.34A"
      footprint={FOOTPRINTS.INDUCTOR_4020}
      pcbX={-25.9}
      pcbY={-8}
      schX={-17}
      schY={-14}
      schSectionName={section}
    />
    <capacitor
      name="C6"
      manufacturerPartNumber={PASSIVES.C_22U_6V3}
      capacitance="22uF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0805}
      pcbX={-21.5}
      pcbY={-6.5}
      schX={-13}
      schY={-11}
      schSectionName={section}
    />
    <capacitor
      name="C7"
      manufacturerPartNumber={PASSIVES.C_22U_6V3}
      capacitance="22uF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0805}
      pcbX={-21.5}
      pcbY={-9.5}
      schX={-10}
      schY={-11}
      schSectionName={section}
    />

    <trace from="U3.VIN" to="net.USB_5V" />
    <trace from="U3.EN" to="net.USB_5V" />
    <trace from="U3.GND" to="net.GND" />
    <trace from="C4.pin1" to="net.USB_5V" />
    <trace from="C4.pin2" to="net.GND" />
    <trace from="U3.SW" to="net.BUCK_SW" />
    <trace from="net.BUCK_SW" to="L1.pin1" />
    <trace from="C5.pin1" to="U3.BST" />
    <trace from="C5.pin2" to="net.BUCK_SW" />
    <trace from="L1.pin2" to="net.V3V3" />
    <trace from="U3.FB" to="net.V3V3" />
    <trace from="C6.pin1" to="net.V3V3" />
    <trace from="C6.pin2" to="net.GND" />
    <trace from="C7.pin1" to="net.V3V3" />
    <trace from="C7.pin2" to="net.GND" />
  </>
)

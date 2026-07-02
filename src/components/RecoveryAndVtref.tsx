import { FOOTPRINTS, PASSIVES } from "../constants"
import { Ao3401A, OnSemi2N7002 } from "./ExactParts"

const section = "RECOVERY"

export const RecoveryAndVtref = () => (
  <>
    <schematicsection
      name={section}
      displayName="NRST, BOOT0 recovery and VTREF sense"
    />
    <OnSemi2N7002
      name="Q1"
      pcbX={29}
      pcbY={1.5}
      schX={16}
      schY={-14}
      schSectionName={section}
    />
    <resistor
      name="R12"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={25.5}
      pcbY={1.5}
      schX={13}
      schY={-10}
      schSectionName={section}
    />
    <Ao3401A
      name="Q2"
      pcbX={30}
      pcbY={8}
      schX={22}
      schY={-14}
      schSectionName={section}
    />
    <OnSemi2N7002
      name="Q3"
      pcbX={25.5}
      pcbY={10.5}
      schX={19}
      schY={-10}
      schSectionName={section}
    />
    <resistor
      name="R13"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={29.5}
      pcbY={13}
      schX={24}
      schY={-10}
      schSectionName={section}
    />
    <resistor
      name="R14"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={21.5}
      pcbY={10.5}
      schX={18}
      schY={-7}
      schSectionName={section}
    />
    <resistor
      name="R15"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={30}
      pcbY={4.5}
      schX={27}
      schY={-14}
      schSectionName={section}
    />
    <resistor
      name="R16"
      manufacturerPartNumber={PASSIVES.R_1M}
      resistance="1M"
      footprint={FOOTPRINTS.R_0603}
      pcbX={15.5}
      pcbY={4}
      schX={16}
      schY={-5}
      schSectionName={section}
    />
    <resistor
      name="R17"
      manufacturerPartNumber={PASSIVES.R_1M}
      resistance="1M"
      footprint={FOOTPRINTS.R_0603}
      pcbX={22.5}
      pcbY={4}
      schX={20}
      schY={-5}
      schSectionName={section}
    />
    <capacitor
      name="C9"
      manufacturerPartNumber={PASSIVES.C_4N7}
      capacitance="4.7nF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0603}
      pcbX={19}
      pcbY={4}
      schX={24}
      schY={-5}
      schSectionName={section}
    />

    <trace from="Q1.GATE" to="U1.GPIO4" schDisplayLabel="NRST_ASSERT" />
    <trace from="Q1.SOURCE" to="net.GND" />
    <trace from="Q1.DRAIN" to="net.NRST" />
    <trace from="R12.pin1" to="Q1.GATE" />
    <trace from="R12.pin2" to="net.GND" />

    <trace from="Q2.SOURCE" to="net.VTREF" />
    <trace from="Q2.DRAIN" to="net.BOOT0" />
    <trace from="Q2.GATE" to="net.BOOT0_PMOS_GATE" />
    <trace from="Q3.DRAIN" to="net.BOOT0_PMOS_GATE" />
    <trace from="Q3.SOURCE" to="net.GND" />
    <trace from="Q3.GATE" to="U1.GPIO7" schDisplayLabel="BOOT0_ASSERT" />
    <trace from="R13.pin1" to="net.BOOT0_PMOS_GATE" />
    <trace from="R13.pin2" to="net.VTREF" />
    <trace from="R14.pin1" to="Q3.GATE" />
    <trace from="R14.pin2" to="net.GND" />
    <trace from="R15.pin1" to="net.BOOT0" />
    <trace from="R15.pin2" to="net.GND" />

    <trace from="R16.pin1" to="net.VTREF" />
    <trace from="R16.pin2" to="net.VTREF_ADC" />
    <trace from="R17.pin1" to="net.VTREF_ADC" />
    <trace from="R17.pin2" to="net.GND" />
    <trace from="C9.pin1" to="net.VTREF_ADC" />
    <trace from="C9.pin2" to="net.GND" />
    <trace from="net.VTREF_ADC" to="U1.GPIO8" />
  </>
)

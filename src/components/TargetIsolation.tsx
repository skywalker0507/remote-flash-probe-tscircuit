import { Fragment } from "react"
import { FOOTPRINTS, PASSIVES } from "../constants"
import {
  Ao3400A,
  OnSemi2N7002,
  Tlv803Ea26Rdbzr,
  Tmux1574Pwr,
} from "./ExactParts"

const section = "ISOLATION"

const series = [
  {
    name: "R8",
    value: "47",
    mpn: PASSIVES.R_47,
    muxPin: "S1A",
    targetNet: "SWDIO",
    y: -1,
  },
  {
    name: "R9",
    value: "47",
    mpn: PASSIVES.R_47,
    muxPin: "S2A",
    targetNet: "SWCLK",
    y: -3.5,
  },
  {
    name: "R10",
    value: "1k",
    mpn: PASSIVES.R_1K,
    muxPin: "S3A",
    targetNet: "TARGET_TX",
    y: -6,
  },
  {
    name: "R11",
    value: "1k",
    mpn: PASSIVES.R_1K,
    muxPin: "S4A",
    targetNet: "TARGET_RX",
    y: -8.5,
  },
] as const

export const TargetIsolation = () => (
  <>
    <schematicsection
      name={section}
      displayName="Target signal isolation (bidirectional)"
    />
    <Tmux1574Pwr
      name="U4"
      pcbX={17}
      pcbY={-4}
      schX={1.2}
      schY={-14}
      schSectionName={section}
    />
    <capacitor
      name="C8"
      manufacturerPartNumber={PASSIVES.C_100N}
      capacitance="100nF"
      schOrientation="vertical"
      footprint={FOOTPRINTS.C_0603}
      pcbX={14}
      pcbY={0}
      schX={-4}
      schY={-10}
      schSectionName={section}
    />
    <resistor
      name="R7"
      manufacturerPartNumber={PASSIVES.R_10K}
      resistance="10k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={22}
      pcbY={-10}
      schX={-1}
      schY={-10}
      schSectionName={section}
    />
    <OnSemi2N7002
      name="Q4"
      pcbX={10}
      pcbY={-1.5}
      schX={-5.2}
      schY={-14}
      schSectionName={section}
    />
    <Ao3400A
      name="Q5"
      pcbX={10}
      pcbY={-6}
      schX={-1}
      schY={-16}
      schSectionName={section}
    />
    <Tlv803Ea26Rdbzr
      name="U5"
      pcbX={5.5}
      pcbY={-6}
      schX={-5}
      schY={-17}
      schSectionName={section}
    />
    <resistor
      name="R22"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={5.5}
      pcbY={-9}
      schX={-8}
      schY={-16}
      schSectionName={section}
    />
    <resistor
      name="R21"
      manufacturerPartNumber={PASSIVES.R_100K}
      resistance="100k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={6.5}
      pcbY={-1.5}
      schX={-5}
      schY={-10}
      schSectionName={section}
    />
    {series.map((r, index) => (
      <resistor
        key={r.name}
        name={r.name}
        manufacturerPartNumber={r.mpn}
        resistance={r.value}
        footprint={FOOTPRINTS.R_0603}
        pcbX={25}
        pcbY={r.y}
        schX={[2.18, 6.01, 10.41, 15.2][index]}
        schY={-12}
        schSectionName={section}
      />
    ))}

    <trace from="U4.VDD" to="net.V3V3" />
    <trace from="U4.GND" to="net.GND" />
    <trace from="C8.pin1" to="net.V3V3" />
    <trace from="C8.pin2" to="net.GND" />
    <trace from="U4.SEL" to="net.GND" />
    <trace from="U4.S1B" to="net.GND" />
    <trace from="U4.S2B" to="net.GND" />
    <trace from="U4.S3B" to="net.GND" />
    <trace from="U4.S4B" to="net.GND" />
    <trace from="R7.pin1" to="net.V3V3" />
    <trace from="R7.pin2" to="U4.EN_N" />
    <trace from="Q4.DRAIN" to="U4.EN_N" schDisplayLabel="TARGET_EN_N" />
    <trace from="Q4.SOURCE" to="Q5.DRAIN" schDisplayLabel="ENABLE_SERIES" />
    <trace from="Q4.GATE" to="U1.GPIO9" schDisplayLabel="TARGET_ENABLE" />
    <trace from="R21.pin1" to="Q4.GATE" />
    <trace from="R21.pin2" to="net.GND" />
    <trace from="Q5.SOURCE" to="net.GND" />
    <trace from="Q5.GATE" to="U5.RESET_N" schDisplayLabel="VTREF_VALID_GATE" />
    <trace from="R22.pin1" to="net.VTREF" />
    <trace from="R22.pin2" to="Q5.GATE" />
    <trace from="U5.VDD" to="net.VTREF" />
    <trace from="U5.GND" to="net.GND" />

    <trace from="U4.D1" to="U1.GPIO1" schDisplayLabel="PROBE_SWDIO" />
    <trace from="U4.D2" to="U1.GPIO2" schDisplayLabel="PROBE_SWCLK" />
    <trace from="U4.D3" to="U1.GPIO5" schDisplayLabel="PROBE_UART_RX" />
    <trace from="U4.D4" to="U1.GPIO6" schDisplayLabel="PROBE_UART_TX" />
    {series.map((r) => (
      <Fragment key={`${r.name}-mux`}>
        <trace
          name={`${r.name}_MUX`}
          from={`U4.${r.muxPin}`}
          to={`${r.name}.pin1`}
          schDisplayLabel={`${r.targetNet}_SWITCHED`}
        />
      </Fragment>
    ))}
    {series.map((r) => (
      <Fragment key={`${r.name}-target`}>
        <trace
          name={`${r.name}_TARGET`}
          from={`${r.name}.pin2`}
          to={`net.${r.targetNet}`}
        />
      </Fragment>
    ))}
  </>
)

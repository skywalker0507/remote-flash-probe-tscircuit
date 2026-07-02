import { FOOTPRINTS, PASSIVES } from "../constants"

const section = "UI"

const buttonPinLabels = {
  pin1: "A",
  pin2: "B",
} as const

const expansionPinLabels = {
  pin1: "3V3",
  pin2: "GND",
  pin3: "GPIO10",
  pin4: "GPIO11",
  pin5: "GPIO12",
  pin6: "GPIO13",
  pin7: "GPIO14",
} as const

export const UserInterface = () => (
  <>
    <schematicsection
      name={section}
      displayName="LEDs, buttons and expansion GPIO"
    />
    <pushbutton
      name="SW1"
      manufacturerPartNumber="PTS636SMG25SMTRLFS"
      footprint={FOOTPRINTS.BUTTON}
      pinLabels={buttonPinLabels}
      pcbX={-14}
      pcbY={-18}
      schX={-23}
      schY={-25}
      schSectionName={section}
    />
    <pushbutton
      name="SW2"
      manufacturerPartNumber="PTS636SMG25SMTRLFS"
      footprint={FOOTPRINTS.BUTTON}
      pinLabels={buttonPinLabels}
      pcbX={0}
      pcbY={-18}
      schX={-18}
      schY={-25}
      schSectionName={section}
    />
    <resistor
      name="R18"
      manufacturerPartNumber={PASSIVES.R_10K}
      resistance="10k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={4}
      pcbY={-14}
      schX={-14}
      schY={-22}
      schSectionName={section}
    />
    <resistor
      name="R19"
      manufacturerPartNumber={PASSIVES.R_1K}
      resistance="1k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-36}
      pcbY={-19}
      schX={-10}
      schY={-25}
      schSectionName={section}
    />
    <led
      name="LED1"
      manufacturerPartNumber="LTST-C190KGKT"
      color="green"
      footprint={FOOTPRINTS.LED_0603}
      pcbX={-33}
      pcbY={-19}
      schX={-7}
      schY={-25}
      schSectionName={section}
    />
    <resistor
      name="R20"
      manufacturerPartNumber={PASSIVES.R_1K}
      resistance="1k"
      footprint={FOOTPRINTS.R_0603}
      pcbX={-30}
      pcbY={-19}
      schX={-3}
      schY={-25}
      schSectionName={section}
    />
    <led
      name="LED2"
      manufacturerPartNumber="LTST-C190TBKT"
      color="blue"
      footprint={FOOTPRINTS.LED_0603}
      pcbX={-27}
      pcbY={-19}
      schX={0}
      schY={-25}
      schSectionName={section}
    />
    <connector
      name="J4"
      manufacturerPartNumber="TSW-107-07-L-S"
      footprint={FOOTPRINTS.HEADER_1X7}
      pinLabels={expansionPinLabels}
      pcbX={10}
      pcbY={-17.5}
      pcbRotation={90}
      schX={7}
      schY={-25}
      schHeight={0.8}
      schSectionName={section}
    />

    <trace from="SW1.A" to="U1.EN" schDisplayLabel="ESP_EN" />
    <trace from="SW1.B" to="net.GND" />
    <trace from="SW2.A" to="U1.GPIO0" schDisplayLabel="ESP_BOOT" />
    <trace from="SW2.B" to="net.GND" />
    <trace from="R18.pin1" to="net.V3V3" />
    <trace from="R18.pin2" to="U1.GPIO0" />

    <trace from="R19.pin1" to="net.V3V3" />
    <trace from="R19.pin2" to="LED1.anode" />
    <trace from="LED1.cathode" to="net.GND" />
    <trace from="U1.GPIO21" to="R20.pin1" schDisplayLabel="STATUS_LED" />
    <trace from="R20.pin2" to="LED2.anode" />
    <trace from="LED2.cathode" to="net.GND" />

    <trace from="J4.3V3" to="net.V3V3" />
    <trace from="J4.GND" to="net.GND" />
    <trace from="J4.GPIO10" to="U1.GPIO10" schDisplayLabel="EXP_GPIO10" />
    <trace from="J4.GPIO11" to="U1.GPIO11" schDisplayLabel="EXP_GPIO11" />
    <trace from="J4.GPIO12" to="U1.GPIO12" schDisplayLabel="EXP_GPIO12" />
    <trace from="J4.GPIO13" to="U1.GPIO13" schDisplayLabel="EXP_GPIO13" />
    <trace from="J4.GPIO14" to="U1.GPIO14" schDisplayLabel="EXP_GPIO14" />

    <silkscreentext text="RESET" fontSize="1mm" pcbX={-14} pcbY={-22} />
    <silkscreentext text="BOOT" fontSize="1mm" pcbX={0} pcbY={-22} />
    <silkscreentext text="PWR" fontSize="0.9mm" pcbX={-33} pcbY={-22} />
    <silkscreentext text="STATUS" fontSize="0.9mm" pcbX={-26} pcbY={-22} />
    <silkscreentext
      text="EXP 3V3 GND IO10 IO11 IO12 IO13 IO14"
      fontSize="0.7mm"
      pcbX={18}
      pcbY={-21}
    />
  </>
)

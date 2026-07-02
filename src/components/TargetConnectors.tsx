import {
  FOOTPRINTS,
  TARGET_CONNECTORS,
  TARGET_PINOUT,
} from "../constants"
import { Fragment } from "react"

const section = "TARGET_CONNECTORS"

const targetPinLabels = Object.fromEntries(
  TARGET_PINOUT.map(({ pin, signal }) => [`pin${pin}`, signal]),
) as Record<`pin${number}`, string>

const esdSignals = TARGET_PINOUT.filter(({ signal }) => signal !== "GND")
const esdBanks = [
  {
    connector: "J2",
    firstRef: 2,
    pcbX: 33,
    pcbY: [-3.54, -6.08, -8.62, -11.16, -13.7, -16.24, -18.78],
    schY: -7,
  },
  {
    connector: "J3",
    firstRef: 9,
    pcbX: 38,
    pcbY: [3.375, 4.625, 5.875, 7.125, 8.375, 9.625, 10.875],
    schY: -18,
  },
] as const

export const TargetConnectors = () => (
  <>
    <schematicsection
      name={section}
      displayName="Parallel target connectors and ESD"
    />
    {TARGET_CONNECTORS.map((connector, index) => (
      <connector
        key={connector.name}
        name={connector.name}
        manufacturerPartNumber={connector.manufacturerPartNumber}
        footprint={connector.footprint}
        pinLabels={targetPinLabels}
        pcbX={connector.pcbX}
        pcbY={connector.pcbY}
        pcbRotation={connector.pcbRotation}
        schX={31}
        schY={index === 0 ? -8 : -17}
        schSectionName={section}
      />
    ))}

    {esdBanks.flatMap((bank) =>
      esdSignals.map(({ signal }, index) => (
        <diode
          key={`${bank.connector}-${signal}`}
          name={`D${bank.firstRef + index}`}
          manufacturerPartNumber="PESD3V3U1UL,315"
          variant="tvs"
          footprint={FOOTPRINTS.SOD882}
          pcbX={bank.pcbX}
          pcbY={bank.pcbY[index]}
          schX={
            index < 4
              ? 36 + (index % 4) * 2.2
              : 35.7 + (index % 4) * 2.5
          }
          schY={bank.schY - Math.floor(index / 4) * 4}
          schSectionName={section}
        />
      )),
    )}

    {TARGET_CONNECTORS.flatMap((connector) =>
      TARGET_PINOUT.map(({ pin, signal }) => (
        <Fragment key={`${connector.name}-${pin}`}>
          <trace
            name={`${connector.name}_${pin}_${signal}`}
            from={`${connector.name}.pin${pin}`}
            to={`net.${signal}`}
          />
        </Fragment>
      )),
    )}
    {esdBanks.flatMap((bank) =>
      esdSignals.flatMap(({ signal }, index) => {
        const ref = `D${bank.firstRef + index}`
        return [
          <Fragment key={`${ref}-cathode`}>
            <trace
              name={`${bank.connector}_${signal}_ESD_CATHODE`}
              from={`${ref}.cathode`}
              to={`net.${signal}`}
            />
          </Fragment>,
          <Fragment key={`${ref}-anode`}>
            <trace
              name={`${bank.connector}_${signal}_ESD_ANODE`}
              from={`${ref}.anode`}
              to="net.GND"
            />
          </Fragment>,
        ]
      }),
    )}

    <silkscreentext
      text="1 GND | 2 VREF | 3 DIO | 4 CLK | 5 RST | 6 T_TX | 7 T_RX | 8 BOOT"
      fontSize="0.55mm"
      pcbX={18}
      pcbY={0}
      layer="bottom"
    />
    <silkscreentext
      text="J2 TARGET 2.54 TOP"
      fontSize="0.7mm"
      pcbX={39}
      pcbY={-12}
      pcbRotation={90}
    />
    <silkscreentext
      text="J3 JST-GH SIDE"
      fontSize="0.7mm"
      pcbX={35}
      pcbY={15}
    />
    <silkscreentext
      text="VTREF_IN 3.0-3.6V ONLY"
      fontSize="0.7mm"
      pcbX={28}
      pcbY={22}
    />
    <silkscreentext
      text="TX/RX = TARGET VIEW"
      fontSize="0.6mm"
      pcbX={29}
      pcbY={20}
    />
    <silkscreentext
      text="USE ONE TARGET CONNECTOR ONLY"
      fontSize="0.65mm"
      pcbX={28}
      pcbY={18}
    />
    <silkscreentext
      text="1"
      fontSize="1.2mm"
      pcbX={38}
      pcbY={-1}
    />
    <silkscreentext
      text="1"
      fontSize="1.2mm"
      pcbX={44.5}
      pcbY={2.1}
    />
    <silkscreenline x1="37.2mm" y1="-2mm" x2="37.8mm" y2="-1mm" strokeWidth="0.25mm" />
    <silkscreenline x1="37.8mm" y1="-1mm" x2="37.2mm" y2="0mm" strokeWidth="0.25mm" />
    <silkscreenline x1="37.2mm" y1="0mm" x2="37.2mm" y2="-2mm" strokeWidth="0.25mm" />
    <silkscreenline x1="44.2mm" y1="1.1mm" x2="44.8mm" y2="2.1mm" strokeWidth="0.25mm" />
    <silkscreenline x1="44.8mm" y1="2.1mm" x2="44.2mm" y2="3.1mm" strokeWidth="0.25mm" />
    <silkscreenline x1="44.2mm" y1="3.1mm" x2="44.2mm" y2="1.1mm" strokeWidth="0.25mm" />
  </>
)

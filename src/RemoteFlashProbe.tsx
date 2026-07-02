import { ANTENNA_KEEPOUT, BOARD } from "./constants"
import { BuckPower } from "./components/BuckPower"
import { Esp32Module } from "./components/Esp32Module"
import { RecoveryAndVtref } from "./components/RecoveryAndVtref"
import { TargetConnectors } from "./components/TargetConnectors"
import { TargetIsolation } from "./components/TargetIsolation"
import { UsbCAndProtection } from "./components/UsbCAndProtection"
import { UserInterface } from "./components/UserInterface"
import { Fragment } from "react"

const mountingHoles = [
  { name: "H1", x: -BOARD.width / 2 + BOARD.mountingHoleInset, y: BOARD.height / 2 - BOARD.mountingHoleInset },
  { name: "H2", x: BOARD.width / 2 - BOARD.mountingHoleInset, y: BOARD.height / 2 - BOARD.mountingHoleInset },
  { name: "H3", x: -BOARD.width / 2 + BOARD.mountingHoleInset, y: -BOARD.height / 2 + BOARD.mountingHoleInset },
  { name: "H4", x: BOARD.width / 2 - BOARD.mountingHoleInset, y: -BOARD.height / 2 + BOARD.mountingHoleInset },
] as const

export default () => (
  <board
    title="ESP32-S3 Remote Flash Probe — Phase 3 KiCad routing source"
    width={`${BOARD.width}mm`}
    height={`${BOARD.height}mm`}
    thickness={`${BOARD.thickness}mm`}
    layers={BOARD.layers}
    material="fr4"
    routingDisabled
    solderMaskColor="blue"
  >
    {mountingHoles.map((hole) => (
      <Fragment key={hole.name}>
        <hole
          name={hole.name}
          diameter={`${BOARD.mountingHoleDiameter}mm`}
          pcbX={hole.x}
          pcbY={hole.y}
        />
        <keepout
          shape="circle"
          layers={[...BOARD.copperLayers]}
          pcbX={hole.x}
          pcbY={hole.y}
          radius={`${BOARD.mountingHardwareKeepoutDiameter / 2}mm`}
        />
        <silkscreencircle
          pcbX={hole.x}
          pcbY={hole.y}
          radius={`${BOARD.mountingHardwareKeepoutDiameter / 2}mm`}
          strokeWidth="0.2mm"
        />
      </Fragment>
    ))}
    <keepout
      shape="rect"
      layers={[...BOARD.copperLayers]}
      pcbX={ANTENNA_KEEPOUT.centerX}
      pcbY={ANTENNA_KEEPOUT.centerY}
      width={`${ANTENNA_KEEPOUT.width}mm`}
      height={`${ANTENNA_KEEPOUT.height}mm`}
    />
    <silkscreenrect
      pcbX={ANTENNA_KEEPOUT.centerX}
      pcbY={23}
      width={`${ANTENNA_KEEPOUT.width}mm`}
      height="2mm"
      strokeWidth="0.25mm"
    />
    <silkscreentext
      text="ANTENNA KEEPOUT — NO COPPER / PARTS"
      fontSize="0.7mm"
      pcbX={ANTENNA_KEEPOUT.centerX}
      pcbY={22}
    />
    <silkscreentext text="USB-C" fontSize="1.1mm" pcbX={-41} pcbY={-2} />
    <silkscreentext
      text="REMOTE FLASH PROBE REV A"
      fontSize="0.8mm"
      pcbX={-9}
      pcbY={-23}
    />
    <Esp32Module />
    <UsbCAndProtection />
    <BuckPower />
    <TargetIsolation />
    <RecoveryAndVtref />
    <TargetConnectors />
    <UserInterface />
  </board>
)

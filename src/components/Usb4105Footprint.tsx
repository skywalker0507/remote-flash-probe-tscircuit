const signalPads = [
  { pin: "pin1", x: -3.2, width: 0.6 },
  { pin: "pin2", x: -3.2, width: 0.6 },
  { pin: "pin3", x: -2.4, width: 0.6 },
  { pin: "pin4", x: -2.4, width: 0.6 },
  { pin: "pin5", x: -1.75, width: 0.3 },
  { pin: "pin6", x: -1.25, width: 0.3 },
  { pin: "pin7", x: -0.75, width: 0.3 },
  { pin: "pin8", x: -0.25, width: 0.3 },
  { pin: "pin9", x: 0.25, width: 0.3 },
  { pin: "pin10", x: 0.75, width: 0.3 },
  { pin: "pin11", x: 1.25, width: 0.3 },
  { pin: "pin12", x: 1.75, width: 0.3 },
  { pin: "pin13", x: 2.4, width: 0.6 },
  { pin: "pin14", x: 2.4, width: 0.6 },
  { pin: "pin15", x: 3.2, width: 0.6 },
  { pin: "pin16", x: 3.2, width: 0.6 },
] as const

const shieldPads = [
  {
    pin: "pin17",
    x: -4.32,
    y: -3.105,
    outerHeight: 2.1,
    outerWidth: 1,
    holeHeight: 1.7,
    holeWidth: 0.6,
  },
  {
    pin: "pin18",
    x: -4.32,
    y: 1.075,
    outerHeight: 1.8,
    outerWidth: 1,
    holeHeight: 1.4,
    holeWidth: 0.6,
  },
  {
    pin: "pin19",
    x: 4.32,
    y: -3.105,
    outerHeight: 2.1,
    outerWidth: 1,
    holeHeight: 1.7,
    holeWidth: 0.6,
  },
  {
    pin: "pin20",
    x: 4.32,
    y: 1.075,
    outerHeight: 1.8,
    outerWidth: 1,
    holeHeight: 1.4,
    holeWidth: 0.6,
  },
] as const

/**
 * Exact GCT USB4105-GF-A land pattern.
 *
 * The 16 signal contacts use explicit pinN port hints so tscircuit does not
 * reorder the manufacturer's A/B contact names during KiCad export.
 */
export const Usb4105GfAFootprint = () => (
  <footprint name="USB4105-GF-A">
    {signalPads.map((pad) => (
      <Fragment key={pad.pin}>
        <smtpad
          shape="rect"
          layer="top"
          width={`${pad.width}mm`}
          height="1.15mm"
          rectBorderRadius={`${pad.width / 4}mm`}
          pcbX={pad.x}
          pcbY={-3.68}
          portHints={[pad.pin]}
        />
      </Fragment>
    ))}
    {shieldPads.map((pad) => (
      <Fragment key={pad.pin}>
        <platedhole
          shape="pill"
          pcbX={pad.x}
          pcbY={pad.y}
          outerHeight={`${pad.outerHeight}mm`}
          outerWidth={`${pad.outerWidth}mm`}
          holeHeight={`${pad.holeHeight}mm`}
          holeWidth={`${pad.holeWidth}mm`}
          portHints={[pad.pin]}
        />
      </Fragment>
    ))}
    <hole diameter="0.65mm" pcbX={-2.89} pcbY={-2.605} />
    <hole diameter="0.65mm" pcbX={2.89} pcbY={-2.605} />
    <silkscreenpath
      route={[
        { x: -4.67, y: -0.1 },
        { x: -4.67, y: -1.8 },
      ]}
      strokeWidth="0.12mm"
    />
    <silkscreenpath
      route={[
        { x: 4.67, y: -0.1 },
        { x: 4.67, y: -1.8 },
      ]}
      strokeWidth="0.12mm"
    />
    <courtyardrect pcbY={-0.29} width="10.64mm" height="8.94mm" />
    <fabricationnoterect width="8.94mm" height="7.35mm" />
  </footprint>
)
import { Fragment } from "react"

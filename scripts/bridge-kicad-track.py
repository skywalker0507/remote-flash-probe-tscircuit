"""Move one KiCad track segment to another copper layer and add through vias.

Run this script with KiCad's bundled Python so the pcbnew module is available.
It is intentionally narrow: Phase 3 uses it to bridge a single unavoidable
same-layer crossing without placing any signal copper on In1.Cu.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pcbnew


def point_key(point: pcbnew.VECTOR2I) -> tuple[int, int]:
    return point.x, point.y


parser = argparse.ArgumentParser()
parser.add_argument("input_board", type=Path)
parser.add_argument("output_board", type=Path)
parser.add_argument("--track-uuid", required=True)
parser.add_argument("--layer", required=True)
parser.add_argument("--via-diameter-mm", type=float, default=0.6)
parser.add_argument("--via-drill-mm", type=float, default=0.3)
parser.add_argument(
    "--bridge-start-mm",
    nargs=2,
    type=float,
    metavar=("X", "Y"),
    help="Move only the section beginning at this board coordinate.",
)
parser.add_argument(
    "--bridge-end-mm",
    nargs=2,
    type=float,
    metavar=("X", "Y"),
    help="Move only the section ending at this board coordinate.",
)
args = parser.parse_args()

board = pcbnew.LoadBoard(str(args.input_board.resolve()))
target_layer = board.GetLayerID(args.layer)
if target_layer < 0:
    raise SystemExit(f"Unknown copper layer: {args.layer}")

track = next(
    (
        item
        for item in board.GetTracks()
        if not isinstance(item, pcbnew.PCB_VIA)
        and item.m_Uuid.AsString() == args.track_uuid
    ),
    None,
)
if track is None:
    raise SystemExit(f"Track UUID not found: {args.track_uuid}")

if bool(args.bridge_start_mm) != bool(args.bridge_end_mm):
    raise SystemExit("--bridge-start-mm and --bridge-end-mm must be used together")

if args.bridge_start_mm:
    original_start = track.GetStart()
    original_end = track.GetEnd()
    bridge_start = pcbnew.VECTOR2I(
        pcbnew.FromMM(args.bridge_start_mm[0]),
        pcbnew.FromMM(args.bridge_start_mm[1]),
    )
    bridge_end = pcbnew.VECTOR2I(
        pcbnew.FromMM(args.bridge_end_mm[0]),
        pcbnew.FromMM(args.bridge_end_mm[1]),
    )
    original_layer = track.GetLayer()

    def add_segment(start: pcbnew.VECTOR2I, end: pcbnew.VECTOR2I, layer: int) -> None:
        segment = pcbnew.PCB_TRACK(board)
        segment.SetStart(start)
        segment.SetEnd(end)
        segment.SetWidth(track.GetWidth())
        segment.SetLayer(layer)
        segment.SetNetCode(track.GetNetCode())
        segment.SetLocked(track.IsLocked())
        board.Add(segment)

    add_segment(original_start, bridge_start, original_layer)
    add_segment(bridge_start, bridge_end, target_layer)
    add_segment(bridge_end, original_end, original_layer)
    board.Remove(track)
    endpoints = (bridge_start, bridge_end)
else:
    track.SetLayer(target_layer)
    endpoints = (track.GetStart(), track.GetEnd())
existing_vias = {
    (item.GetNetCode(), point_key(item.GetPosition()))
    for item in board.GetTracks()
    if isinstance(item, pcbnew.PCB_VIA)
}

for endpoint in endpoints:
    key = (track.GetNetCode(), point_key(endpoint))
    if key in existing_vias:
        continue
    via = pcbnew.PCB_VIA(board)
    via.SetPosition(endpoint)
    via.SetWidth(pcbnew.FromMM(args.via_diameter_mm))
    via.SetDrill(pcbnew.FromMM(args.via_drill_mm))
    via.SetLayerPair(pcbnew.F_Cu, pcbnew.B_Cu)
    via.SetNetCode(track.GetNetCode())
    board.Add(via)

args.output_board.parent.mkdir(parents=True, exist_ok=True)
pcbnew.SaveBoard(str(args.output_board.resolve()), board)
print(
    f"Moved {args.track_uuid} ({track.GetNetname()}) to {args.layer}; "
    f"saved {args.output_board}"
)

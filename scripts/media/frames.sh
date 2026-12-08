#!/usr/bin/env bash
# Extract scene-change frames (scene > 0.02) and 1 fps samples into media/frames/<name>/
# Usage: scripts/media/frames.sh <video> [name]

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <video-path> [output-name]" >&2
  exit 1
fi

VIDEO="$1"
if [ ! -f "$VIDEO" ]; then
  echo "Error: video not found: $VIDEO" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
BASE_NAME="${2:-$(basename "${VIDEO%.*}")}"
OUT_DIR="$ROOT_DIR/media/frames/$BASE_NAME"
FFMPEG_BIN="${FFMPEG_BIN:-ffmpeg}"

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

echo "Extracting frames from $VIDEO -> $OUT_DIR"

# Scene-change frames (threshold 0.02)
# FFmpeg >=5 replaced -vsync vfr with -fps_mode vfr; FFmpeg 9 removed -vsync.
if "$FFMPEG_BIN" -hide_banner -loglevel error -f lavfi -i color=c=black:s=2x2:d=0.04 -fps_mode vfr -f null - >/dev/null 2>&1; then
  VFR_ARGS=(-fps_mode vfr)
else
  VFR_ARGS=(-vsync vfr)
fi

"$FFMPEG_BIN" -y -hide_banner -loglevel warning \
  -i "$VIDEO" \
  -vf "select='gt(scene,0.02)'" \
  "${VFR_ARGS[@]}" \
  "$OUT_DIR/scene-%04d.png"

# 1 fps uniform samples
"$FFMPEG_BIN" -y -hide_banner -loglevel warning \
  -i "$VIDEO" \
  -vf "fps=1" \
  "$OUT_DIR/1fps-%04d.png"

SCENE_COUNT=$(find "$OUT_DIR" -maxdepth 1 -name 'scene-*.png' | wc -l | tr -d ' ')
FPS1_COUNT=$(find "$OUT_DIR" -maxdepth 1 -name '1fps-*.png' | wc -l | tr -d ' ')
echo "Extracted $SCENE_COUNT scene-change frames + $FPS1_COUNT 1-fps frames into $OUT_DIR"

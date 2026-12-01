#!/bin/bash
# Hoja de contactos: tools/sheet.sh salida.png t1,t2,...  (máx. 9 tiempos)
set -e
OUT="$1"; TIMES="$2"; COLS="${3:-3}"
DIR=$(mktemp -d)
node "$(dirname "$0")/shot.mjs" "capture=1" "$DIR/f.png" "$TIMES" | grep -v "GPU stall" || true
N=$(ls $DIR/f_*.png | wc -l)
ROWS=$(( (N + COLS - 1) / COLS ))
ffmpeg -loglevel error -y -pattern_type glob -i "$DIR/f_*.png" -vf "scale=640:360,tile=${COLS}x${ROWS}" -frames:v 1 "$OUT" 2>&1 | tail -2
ls $DIR > /dev/null; rm -rf "$DIR"
echo "-> $OUT"

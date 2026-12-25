#!/bin/bash
# places.sh <region> <folder> <size> <from> <count> [bake]: pictures of the places of a country as one comes to them, some at a time so that
# several machines can share them. WHAT=from:hollowdown takes the way in from there instead. With "bake" its plan is written anew first. Needs a browser; on our own machine take the browser lane.
set -u; cd "$(dirname "$0")/../.." || exit 1; R=$1 O=$2 SIZE=$3 FROM=$4 N=$5; mkdir -p "$O"
if [ "${6:-}" = bake ]; then rm -f packages/shared/assets/realm/$R.json packages/shared/assets/realm/web/$R.bin; npx tsx scripts/realm/bake.ts "$R" || exit 1; fi
args=(); while read -r n q; do args+=("$n" "$q"); done < <(npx tsx scripts/realm/places.ts "$R" ${WHAT:-} | tail -n +"$FROM" | head -"$N"); [ ${#args[@]} = 0 ] && exit 0
P=${PORT:-5434}; cd packages/client || exit 1; CLIENT_NO_HMR=1 CLIENT_PORT=$P VITE_CACHE_DIR=/tmp/vite$P node ../../node_modules/.bin/vite --host 127.0.0.1 --port "$P" > /tmp/vite$P.log 2>&1 & pid=$!; trap 'kill $pid 2>/dev/null' EXIT
for _ in $(seq 240); do curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$P/preview.html" && break; sleep 0.5; done
OUT=$O EXT=jpg node src/preview/shoot.mjs "$P" "$SIZE" "${args[@]}" 2>&1 | grep -v "GPU stall\|404" | cut -c1-220

#!/bin/bash
# play-quests.sh [runs 6] [quests: all, or mill_hands,wolf] [first seed 1]
# Bots play the quests of The Crossing that are neither killing nor gathering, from giver to reward (tests/bots/frontPlay.ts), and a table says how it went. From the root of the tree.
# Where /tmp/bin/cloud is, on twelve machines (PARTS=4: on four), half an hour to an hour; elsewhere on this one, which takes hours for all of them. The single runs are kept: the last line says where.
N=${1:-6}; Q=${2:-all}; F=${3:-1}; OUT=${OUT:-/tmp/play-quests}/$(date +%m%d-%H%M%S); mkdir -p "$OUT"; export WORLD=frontline
if [ -x /tmp/bin/cloud ] && [ -z "$HERE" ]; then
  P=${PARTS:-12}; C=(); for ((i = 1; i <= P; i++)); do C+=("part$i::mkdir -p $OUT; PART=$i/$P MOST=${MOST:-60} WORLD=frontline npx tsx tests/bots/frontPlay.ts $Q as $N $F > $OUT/part$i.txt 2>&1"); done
  /tmp/bin/cloud --minutes "${MINUTES:-90}" --bring "$OUT/*.txt" run "${C[@]}" > "$OUT/cloud.log" 2>&1; grep RED "$OUT/cloud.log"
else npx tsx tests/bots/frontPlay.ts "$Q" as "$N" "$F" > "$OUT/part1.txt" 2>&1; fi
grep -h '^BROKEN\|Error' "$OUT"/part*.txt | sort | uniq -c | head; npx tsx tests/bots/frontPlay.ts table "$OUT"/part*.txt | tee "$OUT/table.txt"; echo "single runs: $OUT"

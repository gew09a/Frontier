#!/bin/bash
# join <commit> <who>: into big, typecheck, plans, note
cd /tmp/w/big || exit 1
was=$(git rev-parse HEAD); git merge --no-edit "$1" 2>&1 | grep -E "CONFLICT|Merge made|Fast|Already"
if [ -n "$(git diff --name-only --diff-filter=U)" ]; then git diff --name-only --diff-filter=U; echo "CONFLICT: aborting"; git merge --abort; exit 1; fi
e=$(for p in shared server client; do npx tsc -p packages/$p/tsconfig.json --noEmit; done; npx tsc -p tests/tsconfig.json --noEmit); [ -n "$e" ] && { echo "$e" | head -5; echo "TYPES BROKEN: taken back"; git reset -q --hard "$was"; exit 1; }
npx tsx scripts/realm/bake.ts --check | tail -1
h=$(git log -1 --format=%h); echo "big $h"; echo "- $(date +%H:%M) big = $h: $2 $1 joined." >> /tmp/w-logs/reports/COORDINATOR.md

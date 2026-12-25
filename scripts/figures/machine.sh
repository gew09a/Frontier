#!/bin/bash
# On a machine of its own: fetches the base mesh (CC0), makes the figures named, takes the pictures named.
#   machine.sh "<figure> <figure> ..." <views file>      a view: <name> <WxH> <query>
set -u; ROOT=$(cd "$(dirname "$0")/../.." && pwd); T=/tmp/figures-work; O=${PICS:-/tmp/w-logs/figures/cloud}; mkdir -p $T $O /tmp/w-logs/figures/out; s=$(date +%s); say() { echo "[$(( $(date +%s) - s ))s] $*"; }
V=$(realpath "$2"); cd $T
[ -d mh ] || (git clone -q --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git mh && cd mh && git sparse-checkout set --no-cone 'makehuman/data/targets/' 'makehuman/data/3dobjs/' 'makehuman/data/rigs/')
export MH_DATA=$T/mh/makehuman/data
if [ ! -d venv ]; then pip install -q uv 2>&1 | tail -1; uv venv -q -p 3.13 venv && uv pip install -q -p venv/bin/python bpy numpy scipy pillow || exit 3; fi
sudo -n apt-get install -y -q libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libsm6 libxkbcommon0 >/dev/null 2>&1; say ready
PY=$T/venv/bin/python; cd $ROOT/scripts/figures; [ -f ../../packages/client/src/preview/people/grain.bin ] || $PY grain.py || exit 4
echo $1 | tr ' ' '\n' | xargs -P 4 -I{} sh -c "$PY people.py {} > $T/{}.log 2>&1 || echo {} RED; grep -v '^Fra\|^Saved\|^Time' $T/{}.log | tail -12"; say baked
cd $ROOT/packages/client; CLIENT_NO_HMR=1 CLIENT_PORT=5491 node ../../node_modules/.bin/vite --host 127.0.0.1 > $T/vite.log 2>&1 & VP=$!
for i in $(seq 60); do curl -s -o /dev/null http://127.0.0.1:5491/preview.html && break; sleep 0.5; done
cd $ROOT/packages/client
for size in $(grep -v '^#' "$V" | awk 'NF>2{print $2}' | sort -u); do
  args=(); while read -r n z q; do [ "$z" = "$size" ] && args+=("$n" "$q"); done < <(grep -v '^#' "$V" | awk 'NF>2')
  OUT=$O EXT=${EXT:-jpg} timeout 900 node src/preview/shoot.mjs 5491 "$size" "${args[@]}" 2>&1 | grep -v "GPU stall\|404"
done; kill $VP; say pictures; ls -la $O

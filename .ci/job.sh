#!/bin/bash
# On GitHub's machine: makes it look like ours, runs one command, sends what came out of it back as a branch of its own.
set -u
W=$GITHUB_WORKSPACE; N=$1; ID=$(jq -r .id .ci/request.json); NAME=$(jq -r ".jobs[$N].name" .ci/request.json); CMD=$(jq -r ".jobs[$N].cmd" .ci/request.json); OUT=/tmp/out; mkdir -p $OUT
sudo mkdir -p /home/claude /tmp/w /tmp/w-logs /opt/pw-browsers /tmp/locks /tmp/bin; sudo chown -R "$(id -u)" /home/claude /tmp/w /tmp/w-logs /opt/pw-browsers /tmp/locks /tmp/bin
ln -sfn "$W" /home/claude/frontier; for n in $(jq -r '.trees[]' .ci/request.json); do ln -sfn "$W" "/tmp/w/$n"; done
ln -sfn "$(command -v google-chrome)" /opt/pw-browsers/chromium
[ -f .ci/files.tar.gz ] && sudo tar -xzf .ci/files.tar.gz -C / --no-same-owner && sudo chown -R "$(id -u)" /tmp/w-logs /tmp/host-art 2>/dev/null
# Waiting in a lane is for machines that have to be shared.
printf '#!/bin/bash\n[ "$1" = flock ] && shift 2\nexec "$@"\n' > /tmp/bin/heavy; cp /tmp/bin/heavy /tmp/bin/quick; chmod +x /tmp/bin/*
export PATH=/tmp/bin:$PATH OUT CHROMIUM_PATH=/opt/pw-browsers/chromium DATABASE_URL=postgres://frontier:frontier@127.0.0.1:5432/postgres TEST_DATABASE_URL=postgres://frontier:frontier@127.0.0.1:5432/postgres CI=
s=$(date +%s); timeout $(( $(jq -r .minutes .ci/request.json) * 60 )) bash -c "$CMD" > $OUT/log.txt 2>&1; code=$?
jq -n --arg n "$NAME" --argjson c $code --argjson t $(( $(date +%s) - s )) '{name:$n,code:$c,seconds:$t}' > $OUT/result.json
mkdir -p $OUT/bring; for b in $(jq -r '.bring[]' .ci/request.json); do for f in $b; do [ -e "$f" ] && mkdir -p "$OUT/bring$(dirname "$f")" && cp -rL "$f" "$OUT/bring$f"; done; done
find $OUT -type f -size +45M -delete
cd $OUT && git init -q -b r . && git add -A && git -c user.name=ci -c user.email=ci@localhost commit -qm "$NAME: $code"
for i in 1 2 3 4 5; do git push -q "https://x-access-token:${TOKEN}@github.com/${GITHUB_REPOSITORY}" "HEAD:refs/heads/results/$ID/$N" && break; sleep $((i * 3)); done
tail -5 $OUT/log.txt; exit 0

#!/usr/bin/env bash
# What the game online is built from, where it shall have the art team's models: one commit of ours, with their packed folder in it, as one commit on a branch of a PRIVATE repository.
#
#   scripts/online-branch.sh <commit> <packed folder> <private remote, or path of a bare repository> [branch, usually: online]
#
# Their files never touch this repository, not even its store of objects: all of it happens in one that is thrown away. A remote on GitHub has to be private, or nothing is sent.
# The branch only goes forward: every commit that was ever online stays there, so that going back is a redeploy of the older one. Prints the commit to deploy.
set -euo pipefail
die() { echo "online-branch: $*" >&2; exit 1; }
[ $# -ge 3 ] || { sed -n '2,8p' "$0" | cut -c3-; exit 1; }
HERE=$(git rev-parse --show-toplevel); COMMIT=$(git -C "$HERE" rev-parse --verify -q "$1^{commit}") || die "there is no commit $1"
ART=$(cd "$2" && pwd) || die "there is no folder $2"; REMOTE=$3; BRANCH=${4:-online}; AT=packages/client/public/assets/art
[ ! -d "$REMOTE" ] || REMOTE=$(cd "$REMOTE" && pwd)

# The folder: exactly one list, and everything the list names.
node --input-type=module - "$ART" <<'JS' || die "the packed folder is not whole (npm run art makes it anew)"
import { readdirSync, readFileSync, lstatSync } from 'node:fs';
const dir = process.argv[2], names = readdirSync(dir), lists = names.filter((n) => /^index-[0-9a-f]+\.json$/.test(n)), there = new Set(names), missing = new Set();
if (lists.length !== 1) { console.error(`${lists.length} lists in it, there has to be one`); process.exit(1); }
const odd = names.filter((n) => !/^[\w.-]+\.(json|pack|webp)$/.test(n) || !lstatSync(`${dir}/${n}`).isFile());
if (odd.length) { console.error(`not of a delivery: ${odd.slice(0, 5).join(', ')}`); process.exit(1); }
const look = (v) => { if (typeof v === 'string') { if (/\.(pack|webp)$/.test(v) && !there.has(v)) missing.add(v); } else if (v && typeof v === 'object') Object.values(v).forEach(look); };
look(JSON.parse(readFileSync(`${dir}/${lists[0]}`, 'utf8')));
if (missing.size) { console.error(`${missing.size} files are missing, ${[...missing][0]} among them`); process.exit(1); }
JS

# Where it goes. Never to where our own sources are, and on GitHub only to what is private.
for own in $(git -C "$HERE" remote -v | awk '{print $2}' | sort -u); do [ "${own%.git}" != "${REMOTE%.git}" ] || die "that is where our own sources are, and they are public"; done
if [[ $REMOTE =~ github\.com[:/]+([^/]+/[^/]+)$ ]]; then
  name=${BASH_REMATCH[1]%.git}; seen=$(gh api "repos/$name" --jq .private 2>/dev/null) || die "cannot find out whether $name is private (gh api repos/$name), so nothing is sent"
  [ "$seen" = true ] || die "$name is public. Their models must not go there"
elif [ ! -d "$REMOTE" ]; then die "neither a repository on GitHub nor a folder on this machine"; fi

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
git init -q --bare "$TMP/repo"; echo "$(cd "$(git -C "$HERE" rev-parse --git-common-dir)" && pwd)/objects" > "$TMP/repo/objects/info/alternates"
# What is asked of the store next door is this one commit. Its branches are nobody's business here, and some of them may not be whole.
git --git-dir="$TMP/repo" config core.alternateRefsCommand true; git --git-dir="$TMP/repo" config push.negotiate false
g() { git --git-dir="$TMP/repo" "$@"; }
export GIT_INDEX_FILE=$TMP/index
g read-tree "$COMMIT"
g show "$COMMIT:.gitignore" | grep -v -e "^$AT/\?$" -e '^# Models made by others' > "$TMP/ignore" || true
put() { g update-index --add --cacheinfo "100644,$1,$2"; }
put "$(g hash-object -w "$TMP/ignore")" .gitignore
echo "$COMMIT" > "$TMP/from"; put "$(g hash-object -w "$TMP/from")" .made-from
(cd "$ART" && ls) > "$TMP/names"
(cd "$ART" && g hash-object -w --no-filters --stdin-paths < "$TMP/names") | paste -d' ' - "$TMP/names" | sed "s#^\([0-9a-f]*\) #100644 \1\t$AT/#" | g update-index --add --index-info
TREE=$(g write-tree)

BEFORE=$(g ls-remote "$REMOTE" "refs/heads/$BRANCH" | cut -f1); PARENT=()
if [ -n "$BEFORE" ]; then
  g fetch -q --depth 1 "$REMOTE" "refs/heads/$BRANCH"
  if [ "$(g rev-parse "$BEFORE^{tree}")" = "$TREE" ]; then echo "online-branch: that is what lies there already" >&2; echo "$BEFORE"; exit 0; fi
  PARENT=(-p "$BEFORE")
fi
who() { git -C "$HERE" log -1 --format="$1" "$COMMIT"; }
MADE=$(GIT_AUTHOR_NAME=$(who %an) GIT_AUTHOR_EMAIL=$(who %ae) GIT_COMMITTER_NAME=$(who %an) GIT_COMMITTER_EMAIL=$(who %ae) g commit-tree "$TREE" ${PARENT[@]+"${PARENT[@]}"} -m "Online: ${COMMIT:0:9} with the models of ${ART##*/}")
g -c http.postBuffer=268435456 push -q "$REMOTE" "$MADE:refs/heads/$BRANCH"
[ "$(g ls-remote "$REMOTE" "refs/heads/$BRANCH" | cut -f1)" = "$MADE" ] || die "it did not arrive"
echo "online-branch: ${COMMIT:0:9} with $(wc -l < "$TMP/names") files ($(du -shL "$ART" | cut -f1)) is on $BRANCH" >&2
echo "$MADE"

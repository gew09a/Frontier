#!/usr/bin/env node
// Looks at what a guest branch changes and says whether it stays inside its own piece. GUEST.md has the rules in words.
//   node scripts/guest/check.mjs <id> [base]      id: the piece, e.g. sunken_mill; base: what it was branched from (default origin/source)
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** The Proving Ground is a game mode, not a hall (docs/PROVING_GROUND.md): folders of its own, in which the keeper has put the first files. */
const MODES = { proving_ground: ['packages/shared/src/proving/', 'packages/server/src/world/proving/', 'packages/client/src/ui/proving/', 'packages/client/src/render/env/proving/', 'tests/bots/proving/', 'docs/guests/classes.md'] };
/** In charge of its own mode, the piece may change the engine as well, but not what is saved, who may come in, or how the game goes online. */
const NEVER = [/^packages\/server\/migrations\//, /^packages\/server\/src\/(db|auth|admin)\//, /^\.github\//, /^(railway|nixpacks|Dockerfile)/, /^scripts\/(guest|online-branch|keep-copy|start|migrate)/, /^GUEST\.md$/, /^HANDOFF\.md$/, /^docs\/PROVING_GROUND\.md$/];
const ownTest = (id) => (Object.hasOwn(MODES, id) ? [`packages/shared/test/${id.split('_')[0]}`, `packages/server/test/${id.split('_')[0]}`, `packages/client/test/${id.split('_')[0]}`] : []);
/** Files of the piece's own. They may not have been there before, unless an earlier part of the same piece has been taken over. */
export const OWN = (id) => [
  ...(MODES[id] ?? []),
  `packages/shared/src/dungeons/${id}/`, `packages/shared/src/items/uniques/${id}.ts`,
  `packages/client/src/ui/icons/${id}.ts`, `packages/client/src/audio/${id}.ts`, `packages/client/src/render/vfx/data/${id}.ts`,
  `packages/client/src/render/env/dungeon/pieces/${id}.ts`, `packages/client/src/render/env/dungeon/looks/${id}.ts`, `packages/client/src/render/env/dungeon/looks/${id}/`,
  `packages/shared/test/${id}.test.ts`, `packages/server/test/${id}.test.ts`, `packages/client/test/${id}.test.ts`,
  `docs/guests/${id}.md`, `docs/guests/${id}/`,
];
/** Lists in which a piece signs itself in. Lines may be added; a line may grow, never lose anything. */
export const LISTS = [
  'packages/shared/src/dungeons/list.ts', 'packages/shared/src/dungeons/index.ts', 'packages/shared/src/dungeons/fixtures.ts', 'packages/shared/src/zones.ts',
  'packages/shared/src/data/auras.ts', 'packages/shared/src/data/enemies.ts', 'packages/shared/src/items/uniques.ts',
  'packages/client/src/ui/icons/index.ts', 'packages/client/src/audio/table.ts', 'packages/client/src/render/vfx/data/index.ts',
  'packages/client/src/render/env/dungeon/styles.ts', 'packages/client/src/render/env/dungeon/pieces/index.ts', 'packages/client/src/render/env/dungeon/looks/index.ts', 'tests/bots/routes.ts',
];
const MOST_LIST_LINES = 25, MOST_LINES = 6000, MOST_FILE = 200_000;
const TAKEN = new Set(['abbey', 'vale', 'index', 'make', 'far', 'realm', 'host']);

const words = (line) => line.match(/[\p{L}\p{N}_$]+|[^\s\p{L}\p{N}_$]/gu) ?? [];
/** Everything the old line said is still there, in the same order (commas and semicolons at the end do not count). */
export function grew(old, now) {
  const a = words(old.replace(/[\s,;]+$/, '')), b = words(now);
  let i = 0;
  for (const w of b) if (w === a[i]) i++;
  return i === a.length;
}

/** files: [{ path, status, added: string[], removed: string[], size, binary }]; goesOn: an earlier part of this piece is in already */
export function judge(id, files, goesOn = false, engine = []) {
  const bad = [];
  if (!/^[a-z][a-z0-9_]{2,30}$/.test(id) || TAKEN.has(id)) return [`"${id}" cannot be the name of a piece: small letters, digits and _, and not one that is there already`];
  let total = 0;
  for (const f of files) {
    total += f.added.length;
    if (f.binary || f.size > MOST_FILE) { bad.push(`${f.path}: no binary files and none over ${MOST_FILE / 1000} KB`); continue; }
    if (OWN(id).some((p) => (p.endsWith('/') ? f.path.startsWith(p) : f.path === p)) || ownTest(id).some((p) => f.path.startsWith(p) && f.path.endsWith('.test.ts'))) {
      if (f.status !== 'A' && !goesOn && !Object.hasOwn(MODES, id)) bad.push(`${f.path}: was there before this branch, so it belongs to somebody else`);
      continue;
    }
    if (Object.hasOwn(MODES, id) && !NEVER.some((r) => r.test(f.path))) { engine.push(f.path); continue; }
    if (!LISTS.includes(f.path)) { bad.push(`${f.path}: not yours to change. Write what you need from it into docs/guests/${id}.md`); continue; }
    if (f.status !== 'M') { bad.push(`${f.path}: may only get lines more`); continue; }
    if (f.added.length > MOST_LIST_LINES) bad.push(`${f.path}: ${f.added.length} lines are too many for signing in (${MOST_LIST_LINES}); the contents belong into your own folder`);
    for (const old of f.removed) if (old.trim() && !f.added.some((now) => grew(old, now))) bad.push(`${f.path}: takes something away: ${old.trim().slice(0, 90)}`);
  }
  const most = Object.hasOwn(MODES, id) ? MOST_LINES * 2 : MOST_LINES; if (total > most) bad.push(`${total} new lines in one go: hand it in in parts (at most ${most})`);
  return bad;
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
/** Every piece brings its page along; if it is there, the piece is known. */
const known = (id, base) => { try { return git('ls-tree', '--name-only', git('merge-base', base, 'HEAD').trim(), `docs/guests/${id}.md`).trim() !== ''; } catch { return false; } };

function read(base) {
  const from = git('merge-base', base, 'HEAD').trim();
  return git('diff', '--no-renames', '--name-status', '-z', from, 'HEAD').split('\0').filter(Boolean).reduce((all, x, i, l) => {
    if (i % 2) {
      const status = l[i - 1][0], text = git('diff', '--no-renames', '-U0', from, 'HEAD', '--', x), body = text.split('\n').slice(4).filter((q) => !q.startsWith('@@'));
      const size = status === 'D' ? 0 : Number(git('cat-file', '-s', `HEAD:${x}`));
      // A link or a file that can be run is nothing a piece needs.
      const odd = /^(new file )?mode 1(20000|00755)/m.test(text) || /^new mode/m.test(text);
      all.push({ path: x, status, added: body.filter((q) => q[0] === '+' && !q.startsWith('+++ ')).map((q) => q.slice(1)), removed: body.filter((q) => q[0] === '-' && !q.startsWith('--- ')).map((q) => q.slice(1)), size, binary: odd || /^Binary files/m.test(text) });
    }
    return all;
  }, []);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const id = (process.argv[2] ?? '').replace(/^guest\//, ''), base = process.argv[3] ?? 'origin/source', files = read(base), engine = [], bad = judge(id, files, known(id, base), engine);
  if (engine.length) console.log(`In the engine, for the keeper to read closely:\n${engine.map((f) => `  ${f}`).join('\n')}`);
  for (const b of bad) console.error(`✗ ${b}`);
  console.log(bad.length ? `${bad.length} things outside of "${id}". Take them back before you hand it in.` : `✓ ${files.length} files, ${engine.length ? `${files.length - engine.length} of them inside "${id}", the rest in the engine, where it may go.` : `all of them inside "${id}".`}`);
  process.exit(bad.length ? 1 : 0);
}

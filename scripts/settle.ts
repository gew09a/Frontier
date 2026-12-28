import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS, SHAPED, bookOf, type RegionId } from '@frontier/shared';
import { MATERIAL_LIST } from '../packages/shared/src/crafts/index.ts';
import { shapedNow } from './settle/ground.ts';
import { FINDS_FILE, HOLDS_FILE, PINS_FILE, PLAN, ROOT, VEINS_FILE, WAYS_FILE, tell, textAt } from './settle/moved.ts';

/**
 * After every change of the land: everything that lies on it goes along. docs/BIG_WORLD.md, "When the land changes", says what moves how.
 *   npx tsx scripts/settle.ts <country ...|all> [--since <commit>] [--afresh] [--walls] [--list <file>] [--jobs <n>] [--no-ways]
 * Its steps depend on each other (nothing is built beside a find, no find lies beside a building), so they take turns until a round changes
 * nothing. What stands well stays to the millimetre; what does not goes to the nearest spot that suits it. `--since`: what the list at the
 * end is held against; the last commit if left out. `--afresh`: holds, finds and veins begin where they lay in that commit: for the second
 * attempt at a piece of land, or everything would carry the first one's detours with it. `--walls`: the named countries get the rule for walls
 * although their land is the old one. A second run changes nothing. Briarvale has its own land and is not touched.
 */
const args = process.argv.slice(2), after = (name: string): string | undefined => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const since = after('--since') ?? 'HEAD', listTo = after('--list'), jobs = Number(after('--jobs') ?? 1), values = new Set([after('--since'), after('--list'), after('--jobs')]);
const words = args.filter((a) => !a.startsWith('--') && !values.has(a)), all = words.includes('all'), which: RegionId[] = all ? BOOKS.map((b) => b.id) : words as RegionId[];
if (!which.length || which.some((r) => !bookOf(r))) { console.error(`Which country? all, or some of: ${BOOKS.map((b) => b.id).join(', ')}`); process.exit(2); }
/** What the plans complain of, by country, as last heard. */
const complaints = new Map<string, string[]>();
const t0 = Date.now(), clock = (): string => `${Math.round((Date.now() - t0) / 1000)} s`, left: string[] = [];

/** One script, in a process of its own: it reads the tables anew. Its lines are shown, and those that begin with LEFT kept for the end. */
function run(script: string, ...more: string[]): Promise<{ code: number; out: string }> {
  return new Promise((done) => {
    const c = spawn(process.execPath, ['--import', 'tsx', `${ROOT}scripts/${script}`, ...more], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
    c.stdout.on('data', (d: Buffer) => { out += d.toString(); });
    c.on('close', (code) => { done({ code: code ?? 1, out }); });
  });
}
const show = (out: string, pick: (line: string) => boolean = () => true): void => { for (const l of out.split('\n')) if (l.trim() && pick(l)) console.log(`    ${l.trimEnd()}`); };
async function step(name: string, script: string, more: string[], pick?: (line: string) => boolean): Promise<string> {
  console.log(`  ${name} (${clock()})`);
  const r = await run(script, ...more); show(r.out, pick);
  if (r.code !== 0) { console.error(`${script} ended with ${r.code}`); process.exit(1); }
  return r.out;
}
/** All plans whose land, holds, finds or pins have changed. */
async function bake(): Promise<void> {
  const due = /Out of date: (.*)/.exec((await run('realm/bake.ts', '--check')).out)?.[1]?.split(', ') ?? []; if (!due.length) return;
  console.log(`  plans of ${due.length === BOOKS.length ? 'all countries' : due.join(', ')} (${clock()})`);
  const shares = Array.from({ length: Math.min(jobs, due.length) }, (_, i) => due.filter((_, k) => k % Math.min(jobs, due.length) === i));
  for (const r of await Promise.all(shares.map((s) => run('realm/bake.ts', ...s)))) { if (r.code !== 0) { console.error('a plan could not be baked'); process.exit(1); } let of = ''; for (const l of r.out.split('\n')) { const head = /^(\S.*?): \d+ buildings/.exec(l); if (head) complaints.set(of = BOOKS.find((b) => b.def.name === head[1])?.id ?? head[1]!, []); else if (l.startsWith('  ')) complaints.get(of)?.push(l.trim()); } }
}
const written = (): string => { const h = createHash('sha1'); for (const f of [PINS_FILE, HOLDS_FILE, FINDS_FILE, VEINS_FILE, WAYS_FILE, ...BOOKS.map((b) => PLAN(b.id))]) h.update(existsSync(`${ROOT}${f}`) ? readFileSync(`${ROOT}${f}`) : ''); return h.digest('hex'); };

if (shapedNow().join() !== SHAPED.join()) console.log(`The rule for walls now holds in: ${shapedNow().join(', ')}`);
if (args.includes('--afresh')) { console.log(`Holds, finds and veins as they lay in ${since}`); for (const f of [HOLDS_FILE, FINDS_FILE, VEINS_FILE]) writeFileSync(`${ROOT}${f}`, textAt(f, since)); }
/** What real feet do not get to although the walk over the land says so (what they get to late only wants a stone near by): the spot is written down (SHUNNED in realm/pins.ts), and the plan lays it elsewhere. Without spots: those of the named countries are forgotten. */
function shun(spots?: readonly { r: string; x: number; z: number }[]): void {
  const text = readFileSync(`${ROOT}${PINS_FILE}`, 'utf8'), from = text.indexOf('export const SHUNNED'), a = text.indexOf('{\n', from) + 2, b = text.indexOf('};', from), now = new Map<string, string[]>([...text.slice(a, b).matchAll(/^ {2}(\w+): \[(.*)\],$/gm)].map((m) => [m[1]!, m[2]!.match(/\[[^\]]+\]/g) ?? []]));
  if (!spots) for (const r of which) now.delete(r); else for (const s of spots) now.set(s.r, [...new Set([...now.get(s.r) ?? [], `[${s.x}, ${s.z}]`])]);
  writeFileSync(`${ROOT}${PINS_FILE}`, text.slice(0, a) + [...now].sort(([p], [q]) => (p < q ? -1 : 1)).map(([r, l]) => `  ${r}: [${l.join(', ')}],\n`).join('') + text.slice(b));
}
if (args.includes('--afresh')) shun();
const lost = new Set<string>(), said = (out: string): void => { for (const l of out.split('\n')) if (/nowhere to go|there is none|no water for/.test(l)) lost.add(l.trim()); }, tells = (l: string): boolean => /moved|drifted|nowhere|no room|no water|made way|there is none/.test(l);
/** In turns until a round changes nothing. */
async function turns(): Promise<boolean> {
  for (let round = 1; round <= 6; round++) {
    const was = written(); console.log(`Round ${round}`);
    // Pins first: every place lies by one of them, and they by each other.
    for (let i = 0; i < 5; i++) if ((await step('stand-ins and places', 'settle/pins.ts', args.includes('--walls') ? [...which, '--walls'] : which, (l) => !l.startsWith('Pins'))).includes('nothing has moved')) break;
    await bake();
    // All of them, here and with the finds: the ground changes a little way beyond the border as well. What stands well stays.
    const holds = await step('holds of the Host', 'settle/holds.ts', []); await bake();
    // A find that is gone does not come back in the next round, and is not asked for again: so these are kept. New ones only in the first two rounds: each moves the plan a little, and the next round would find room for one more.
    said(await step('finds', 'finds/lay.ts', ['--keep', ...(round > 2 ? ['--no-more'] : []), ...which, ...(all ? [] : ['--look', BOOKS.map((b) => b.id).filter((id) => !which.includes(id)).join()])], tells)); await bake();
    const veins = which.filter((r) => MATERIAL_LIST.some((m) => m.region === r)); if (veins.length) await step('veins', 'crafts/lay.ts', veins);
    left.length = 0; left.push(...holds.split('\n').filter((l) => l.startsWith('LEFT')).map((l) => l.slice(5)));
    if (written() === was) return true;
  }
  return false;
}
let steady = await turns(), verdict = '';
// Then real feet go to everything. A find they do not get to, or only by a long way round, lies elsewhere the next time.
for (let i = 0; ; i++) {
  console.log(`  feet and the arrow on the map (${clock()})`); verdict = (await run('settle/judge.ts', ...which)).out;
  const hard = [...verdict.matchAll(/^ {2}(\w+): find (\w+) (\d+) at/gm)].map((m) => `${m[1]}:${m[2]}_${m[3]}`); if (i === 4) break;
  const stuck = [...verdict.matchAll(/^ {2}(\w+): (?:camp|person|quest thing|chest|named foe) .* at (-?\d+), (-?\d+): (?:cut|held|leap)/gm)].map((m) => ({ r: m[1]!, x: Number(m[2]), z: Number(m[3]) })); if (!hard.length && !stuck.length) break;
  if (stuck.length) { console.log(`    laid elsewhere, for feet do not get there: ${stuck.map((s) => `${s.r} ${s.x}, ${s.z}`).join('; ')}`); shun(stuck); }
  if (hard.length) said(await step('finds that feet hardly get to', 'finds/lay.ts', ['--keep', ...new Set(hard.map((h) => h.split(':')[0]!)), '--away', hard.join()], tells)); steady = await turns();
}
left.push(...lost);
if (!steady) left.push('six rounds, and something still moves: somebody pushes somebody else to and fro');
// It asks who lives in the open country, so every plan has to be down; and it moves nothing else.
await step('who is met on the ways', 'realm/bake.ts', []);
if (!args.includes('--no-ways')) await step('ways of the Host', 'war/ways.ts', []);

console.log(`Looking at it (${clock()})`);
for (const r of which) for (const c of complaints.get(r) ?? []) if (/nobody knows|no fit ground|leads back|no way on foot|nothing could be built/.test(c)) left.push(`${r}: ${c}`); else console.log(`    ${r}: ${c}`);
show(verdict); left.push(...verdict.split('\n').filter((l) => l.startsWith('  ')).map((l) => l.trim()));
{ const r = await run('settle/who.ts', ...which); show(r.out); left.push(...r.out.split('\n').filter((l) => l.startsWith('  ')).map((l) => `out of reach: ${l.trim()}`)); }
for (const r of which) { const c = await run('realm/check.ts', r); left.push(...c.out.split('\n').filter((l) => /^\s+ERROR/.test(l)).map((l) => `${r}: ${l.trim().slice(6)}`)); }
{ const c = await run('realm/ways.ts', ...which); left.push(...c.out.split('\n').filter((l) => l.startsWith('NO WAY')).map((l) => `nobody can be walked there: ${l.slice(7)}`)); }
// Walls between two who send people to each other: a matter of the land, and the line says where a pass would help.
{ const c = await run('settle/order.ts', ...which); show(c.out); left.push(...c.out.split('\n').filter((l) => l.startsWith('LEFT')).map((l) => l.slice(5))); }
{ const c = await run('finds/cover.ts', ...which); left.push(...c.out.split('\n').filter((l) => l.startsWith('LEFT')).map((l) => l.slice(5))); }
{ const c = await run('settle/towns.ts', ...which); left.push(...c.out.split('\n').filter((l) => l.startsWith('LEFT')).map((l) => l.slice(5))); }

// And nothing stands in a road, a door or the water: what stands is what is drawn, so this asks the pictures and not the plans.
{ const c = await run('sense/land.ts', '--list', ...which, 'road', 'house', 'gate', 'dry', 'deck', 'posts', 'wet'); left.push(...c.out.split('\n').filter((l) => /^\w+ (road|house|gate|dry|deck|posts|wet) /.test(l)).map((l) => l.replace(/\s+/g, ' '))); }

const list: string[] = [`Settled: ${all ? 'all countries' : which.join(', ')}. What stands elsewhere than in ${since}:`];
for (const b of BOOKS) { const l = tell(b.id, since); if (l.length) list.push(`${b.def.name}`, ...l.map((x) => `  ${x}`)); }
list.push(left.length ? 'What found no place, or is still wrong:' : 'Nothing is without a place.', ...left.map((l) => `  ${l}`));
if (listTo) writeFileSync(listTo, `${list.join('\n')}\n`);
console.log(list.join('\n')); console.log(`${clock()}.`);
process.exit(left.length ? 1 : 0);

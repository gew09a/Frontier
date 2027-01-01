import { pathToFileURL } from 'node:url';
import { Worker, isMainThread } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { TICK_MS, mulberry32, TREES, CLASS_IDS, type ServerMsg, type TreeId } from '@frontier/shared';
import { EDGE, LEAN, PIT, PVP, USUAL, type BotSkill, type Kit, type ModeId, type Report, type Side } from '@frontier/shared/proving';
import { createWorld, spawnPlayer, tickWorld } from '../../../packages/server/src/sim/world.ts';
import { openProving } from '../../../packages/server/src/world/proving/mode.ts';

/**
 * Bots against bots in the pit, by the same match and the same bots as in the game: who wins against whom, and how long it takes.
 *   WORLD=frontline npx tsx tests/bots/proving/duels.ts [rounds per pair 20] [one, three, five]
 *   SKILL=new|good|best, POWER=140, RANK=16; ONLY=red_harvest,hearthkeeper only pairs with one of these; WHAT=1 what each ability did; DAMAGE=0.4, HEALING=0.5 instead of what proving/pvp.ts says,
 *   EDGE='{"bulwark":[1,1,1,1,0.9]}', LEAN='{"bulwark":1.1}' instead of proving/classes.ts
 */
export interface Fight { mode: ModeId; line: [TreeId[], TreeId[]]; seed: number; power: number; rank: number; skill: BotSkill }
export interface Outcome { winner: Side | 'draw'; seconds: number; reports: (Report & { side: Side; tree: TreeId })[] }
export const classOf = (tree: TreeId): Kit['classId'] => CLASS_IDS.find((c) => TREES[c].some((t) => t.id === tree))!;

/** To try another measure without touching the table: DAMAGE=0.4 HEALING=0.5. Every thread does the same. */
for (const [key, name] of [['damage', 'DAMAGE'], ['healing', 'HEALING']] as const) if (process.env[name]) Object.assign(PVP, { [key]: Number(process.env[name]) });
if (process.env.EDGE) Object.assign(EDGE, JSON.parse(process.env.EDGE));
if (process.env.LEAN) Object.assign(LEAN, JSON.parse(process.env.LEAN));

/** One round. Somebody has to be there to watch, or nothing is played. */
export function fight(f: Fight): Outcome {
  const world = createWorld([PIT], f.seed, 1000), zone = world.startZone, proving = openProving(world, zone), eye = spawnPlayer(zone, 'eye', 'warrior');
  const kit = (tree: TreeId): Kit => ({ classId: classOf(tree), tree, power: f.power, rank: f.rank });
  proving.enter(eye);
  proving.ask(eye, { t: 'proving', do: 'side', side: null }); proving.ask(eye, { t: 'proving', do: 'mode', mode: f.mode });
  proving.ask(eye, { t: 'proving', do: 'bots', fill: true, skill: f.skill, lineUp: [f.line[0].map(kit), f.line[1].map(kit)] }); proving.ask(eye, { t: 'proving', do: 'start' });
  let told: Extract<ServerMsg, { t: 'provingReport' }> | null = null;
  while (!told) {
    tickWorld(world, world.now + TICK_MS);
    for (const q of zone.faults.splice(0)) throw new Error(`${q.what} failed`, { cause: q.err });
    zone.events.length = 0;
    for (const m of eye.outbox.splice(0)) if (m.t === 'provingReport') told = m;
    for (const p of zone.players.values()) p.outbox.length = 0;
  }
  const state = proving.state.people;
  return { winner: told.end.winner, seconds: told.end.ms / 1000, reports: told.reports.map((r) => { const o = state.find((q) => q.id === r.id)!; return { ...r, side: o.side!, tree: o.kit.tree }; }) };
}
/** All of them, over as many threads as there are. In the order they were asked for. */
export async function fightAll(fights: readonly Fight[]): Promise<Outcome[]> {
  const out = new Array<Outcome>(fights.length), n = Math.min(fights.length, availableParallelism()); let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL('./worker.mjs', import.meta.url)); let mine = -1;
    const more = (): void => { if (next >= fights.length) { void w.terminate(); done(); return; } mine = next++; w.postMessage(fights[mine]); };
    w.on('message', (o: Outcome) => { out[mine] = o; more(); }); w.on('error', fail); more();
  })));
  return out;
}

const TREE_IDS = CLASS_IDS.flatMap((c) => TREES[c].map((t) => t.id)), pct = (v: number): string => `${Math.round(v * 100)}%`.padStart(5), mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const score = (o: Outcome, side: Side): number => (o.winner === 'draw' ? 0.5 : o.winner === side ? 1 : 0);
/** What each ability of this tree did in a round, on the average. */
function deeds(all: readonly Outcome[], tree: TreeId): string {
  const mine = all.flatMap((o) => o.reports.filter((r) => r.tree === tree)), by = new Map<string, { uses: number; damage: number; healing: number }>();
  for (const r of mine) for (const d of r.deeds) { const b = by.get(d.abil) ?? { uses: 0, damage: 0, healing: 0 }; b.uses += d.uses; b.damage += d.damage; b.healing += d.healing; by.set(d.abil, b); }
  const n = mine.length, avg = (k: 'damage' | 'healing' | 'taken' | 'stunnedMs' | 'rootedMs' | 'slowedMs' | 'idleMs' | 'liveMs' | 'interrupts'): number => mean(mine.map((r) => r[k]));
  return `${tree}: damage ${avg('damage').toFixed(0)}, healing ${avg('healing').toFixed(0)}, taken ${avg('taken').toFixed(0)}, alive ${(avg('liveMs') / 1000).toFixed(0)} s, idle ${(avg('idleMs') / 1000).toFixed(0)} s, stunned ${(avg('stunnedMs') / 1000).toFixed(1)}, rooted ${(avg('rootedMs') / 1000).toFixed(1)}, slowed ${(avg('slowedMs') / 1000).toFixed(1)}, interrupts ${avg('interrupts').toFixed(1)}\n    ${[...by].sort((a, b) => b[1].damage + b[1].healing - a[1].damage - a[1].healing).map(([id, b]) => `${id || 'weapon'} ${(b.uses / n).toFixed(1)}x ${((b.damage + b.healing) / n).toFixed(0)}`).join(', ')}`;
}

if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const runs = Number(process.argv[2] ?? 20), what = process.argv[3] ?? 'one', skill = (process.env.SKILL ?? 'good') as BotSkill, power = Number(process.env.POWER ?? USUAL.power), rank = Number(process.env.RANK ?? USUAL.rank), only = process.env.ONLY?.split(','), at = performance.now();
  const fights: Fight[] = [];
  if (what === 'one') for (const [i, a] of TREE_IDS.entries()) for (const b of TREE_IDS.slice(i)) { if (only && !only.includes(a) && !only.includes(b)) continue; for (let s = 1; s <= runs; s++) fights.push({ mode: 'pit_1', line: s % 2 ? [[a], [b]] : [[b], [a]], seed: s, power, rank, skill }); }
  // Two who strike, with one who mends, against the same: every pair there is.
  const pairs = TREE_IDS.filter((t) => t !== 'hearthkeeper').flatMap((a, i, l) => l.slice(i + 1).map((b) => [a, b, 'hearthkeeper'] as TreeId[]));
  const plain = TREE_IDS.filter((t) => t !== 'hearthkeeper').flatMap((a, i, l) => l.slice(i + 1).flatMap((b, j) => l.slice(i + j + 2).map((c) => [a, b, c] as TreeId[])));
  if (what === 'three') { const teams = process.env.PLAIN ? [...pairs, ...plain] : pairs; for (let s = 1; s <= runs; s++) for (const [i, a] of teams.entries()) { const b = teams[(i + s * 7 + Math.floor(s / 3)) % teams.length]!; if (a !== b) fights.push({ mode: 'pit_3', line: [a, b], seed: s * 100 + i, power, rank, skill }); } }
  // Five at random, of every kind at most two and of those who mend at most one; the same dice every time.
  if (what === 'five') { const rng = mulberry32(5), five = (): TreeId[] => { const l: TreeId[] = []; while (l.length < 5) { const t = TREE_IDS[Math.floor(rng() * TREE_IDS.length)]!; if (l.filter((o) => o === t).length < (t === 'hearthkeeper' ? 1 : 2)) l.push(t); } return l; }; for (let s = 1; s <= runs; s++) fights.push({ mode: 'pit_5', line: [five(), five()], seed: s, power, rank, skill }); }
  const all = await fightAll(fights);
  if (what === 'one') {
    const cell = (a: TreeId, b: TreeId): string => { const mine = all.flatMap((o, i) => { const { line } = fights[i]!; return line[0][0] === a && line[1][0] === b ? [score(o, 0)] : line[1][0] === a && line[0][0] === b ? [score(o, 1)] : []; }); return mine.length === 0 ? '    .' : a === b ? '    -' : pct(mean(mine)); };
    console.log(`${runs} rounds a pair, bots: ${skill}, power ${power}, rank ${rank}. How often the one on the left wins.\n${''.padEnd(14)}${TREE_IDS.map((t) => t.slice(0, 6).padStart(8)).join('')}     all  seconds`);
    for (const a of TREE_IDS) { const mine = all.flatMap((o, i) => { const { line } = fights[i]!; return line[0][0] === line[1][0] ? [] : line[0][0] === a ? [{ w: score(o, 0), s: o.seconds }] : line[1][0] === a ? [{ w: score(o, 1), s: o.seconds }] : []; }); console.log(a.padEnd(14) + TREE_IDS.map((b) => cell(a, b).padStart(8)).join('') + `   ${pct(mean(mine.map((m) => m.w)))}   ${mean(mine.map((m) => m.s)).toFixed(0).padStart(5)}`); }
  } else {
    const rows = new Map<string, number[]>(), put = (k: string, v: number): void => { rows.set(k, [...rows.get(k) ?? [], v]); };
    for (const [i, o] of all.entries()) for (const side of [0, 1] as const) { const team = fights[i]!.line[side]; for (const t of new Set(team)) put(`  ${t}`, score(o, side)); if (what === 'three') put(team.join(' + '), score(o, side)); }
    for (const [k, v] of [...rows].sort((a, b) => Number(b[0].startsWith(' ')) - Number(a[0].startsWith(' ')) || mean(b[1]) - mean(a[1]))) console.log(`${k.padEnd(48)}${pct(mean(v))}  of ${v.length}`);
  }
  const secs = all.map((o) => o.seconds).sort((a, b) => a - b), q = (k: number): string => (secs[Math.floor((secs.length - 1) * k)] ?? 0).toFixed(0);
  console.log(`\n${all.length} rounds, ${all.filter((o) => o.winner === 'draw').length} without a winner; seconds: a tenth under ${q(0.1)}, half under ${q(0.5)}, a tenth over ${q(0.9)}. Measured in ${((performance.now() - at) / 1000).toFixed(0)} s.`);
  if (process.env.WHAT) for (const t of TREE_IDS) if (!only || only.includes(t)) console.log(deeds(all, t));
}

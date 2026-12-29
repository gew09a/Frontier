import { pathToFileURL } from 'node:url';
import { ABILITIES, AURAS, CLASS_IDS, ENEMIES, FIELDS, TREES, fillTree, fullSet, hashString, mulberry32, type ClassId, type EnemyId } from '@frontier/shared';
import { KITS, LESSON_LIST, START, crudeKit, foeFor, kitFor, powerAfter, reckon, strengthFor, type FoeRole, type KitId, type Lesson } from '@frontier/shared/frontline';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { firstFor } from './alone.ts';
import { createArena, emptyField, type SimPlayer } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { wakeful } from './lone.ts';
import { dress, party, strike, type Foe } from './frontPower.ts';
import { CARELESS, GOOD, type Skill } from './rotations.ts';
import { school } from './school.ts';

/**
 * Whether the three classes are worth the same to somebody who is alone in the second world: one of theirs, two of them as they really stand about
 * (line/part.ts), five, and how long one sits afterwards. Everybody has learned what the reckoning says he has by the time he wears that.
 *   WORLD=frontline npx tsx tests/bots/frontEven.ts [rounds 4] [what: crude,one,two,beasts,elite,five] [powers 100,115,130,145,160]
 *   KIT=all every weapon by itself, or a list of them; BRIEF=1 nothing but how many of a hundred are won
 *   TUNE='frost_nova.cooldownMs=9000;a:chilled.speedMult=0.5;f:jaw_trap.r=2' other numbers for a try; FOUR='mage=firebolt,lull,blink,frost_nova' other ones to begin with; LEARN='mage=lull,glass_ward' these come first
 *   C=mage only she; WHO=good, new or careless only he; TRACE=1 every blow of the first fight (PAIR=n which one); SPLIT=1 by pair and by player
 */
export const PEOPLE: Readonly<Record<string, Skill>> = { good: GOOD, new: NEWCOMER, careless: CARELESS };
/** How they stand about in twos, as often as on the line. */
export const PAIRS: readonly (readonly FoeRole[])[] = [['foot', 'foot'], ['foot', 'foot'], ['foot', 'foot'], ['foot', 'foot'], ['foot', 'foot'], ['foot', 'shot'], ['shot', 'shot'], ['foot', 'caster'], ['hound', 'hound'], ['foot', 'hound']];
const ONES: readonly (readonly FoeRole[])[] = [['foot'], ['foot'], ['foot'], ['shot'], ['caster'], ['hound']], FIVE: readonly (readonly FoeRole[])[] = [['foot', 'foot', 'shot', 'foot', 'caster'], ['foot', 'hound', 'foot', 'hound', 'foot']];
const SMALL = ['front:wild_tide_goat', 'front:wild_gull_cat', 'front:wild_low_wolf'];

// ── Trying other numbers without writing them down ──
const listOf = (v: string | undefined): [string, string][] => (v ?? '').split(';').filter(Boolean).map((q) => { const i = q.indexOf('='); return [q.slice(0, i).trim(), q.slice(i + 1).trim()]; });
for (const [path, to] of listOf(process.env.TUNE)) {
  const [, kind, id, rest] = /^(?:([af]):)?([a-z_]+)\.(.+)$/.exec(path) ?? [], all: Record<string, unknown> = kind === 'a' ? AURAS as never : kind === 'f' ? FIELDS as never : ABILITIES as never, keys = rest!.split('.');
  if (!all[id!]) throw new Error(`TUNE: nothing is called ${id}`);
  let o = all[id!] = structuredClone(all[id!]) as never as Record<string, unknown>; for (const k of keys.slice(0, -1)) o = o[k] as Record<string, unknown>;
  o[keys.at(-1)!] = JSON.parse(to);
}
for (const [c, l] of listOf(process.env.FOUR)) {
  // Whatever nobody begins with any more is a lesson, or nobody could have it at all.
  const now = l.split(','), out = START[c as ClassId].filter((a) => !now.includes(a)), up = now.filter((a) => !START[c as ClassId].includes(a));
  out.forEach((abil, i) => { const k = LESSON_LIST.findIndex((q) => q.abil === up[i]); (LESSON_LIST as Lesson[])[k] = { ...LESSON_LIST[k]!, abil }; });
  (START as Record<string, readonly string[]>)[c] = l.split(',');
}
/** FIERCE='slinger=0.75': his blows only so hard. */
for (const [k, v] of listOf(process.env.FIERCE)) { const e = ENEMIES[`front:${k}` as EnemyId] as { power: number; powerPerLevel: number }; e.power *= Number(v); e.powerPerLevel *= Number(v); }
const FIRST = new Map(listOf(process.env.LEARN).map(([c, l]) => [c, l.split(',')]));

/** When somebody wears that, as far as anybody can say today, and what he has learned by then. */
const HOURS = Array.from({ length: 1201 }, (_, i) => i / 10);
export const hourOf = (power: number): number => HOURS.find((h) => powerAfter(h) >= power) ?? 120;
const known = new Map<string, { learned: string[]; points: number }>();
export function learnedBy(c: ClassId, power: number): { learned: string[]; points: number } { const was = known.get(`${c}${power}`); if (was) return was; const r = reckon(c, false), /* The hour is a guess: nobody is judged by the lesson he would have had five minutes later. */ h = power <= 100 ? 0 : hourOf(power) * 1.1; const order = [...(FIRST.get(c) ?? []), ...r.lessons.map(([a]) => a).filter((a) => !FIRST.get(c)?.includes(a))].filter((a) => !START[c].includes(a)), now = { learned: order.slice(0, r.lessons.filter(([, t]) => t <= h).length), points: r.points.filter((t) => t <= h).length }; known.set(`${c}${power}`, now); return now; }

export function clothe(s: SimPlayer, power: number, seed: number, o: { learned?: readonly string[]; points?: number; kit?: KitId } = {}): void {
  const { p } = s, by = learnedBy(p.classId, power), points = o.points ?? by.points;
  dress(s, { power, rank: points + 1 }, seed);
  if (o.kit) for (let k = 0; kitFor(p.classId, p.inv.gear) !== o.kit; k++) {
    // What the camp gives has the other one in the bag; everything else is made with it.
    const from = power <= 100 ? (() => { const { bag } = crudeKit(p.classId, () => 'y'); return { mainhand: bag.find((i) => i.slot !== 'offhand') ?? null, offhand: bag.find((i) => i.slot === 'offhand') ?? null }; })() : fullSet(p.classId, p.inv.gear.mainhand?.ilvl ?? 12, 'uncommon', mulberry32(seed * 31 + k), (q) => `k${q}${seed}`, { role: o.kit === 'shield' ? 'tank' : 'damage', twoHanded: o.kit === 'greataxe' || o.kit === 'ember' });
    p.inv = { ...p.inv, gear: { ...p.inv.gear, mainhand: from.mainhand, offhand: from.offhand } }; if (k > 60) throw new Error(`no ${o.kit}`);
  }
  school(p, 1); p.front = { ...p.front!, learned: [...(o.learned ?? by.learned)] };
  p.talents = fillTree(TREES[p.classId].find((t) => t.id === ({ warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' } as const)[p.classId])!, points);
  refreshBuild(p); recalcStats(p); p.hp = p.stats.maxHp;
}
export interface Bout { won: boolean; seconds: number; left: number; /** Seconds until he has nine tenths of his health and enough to go on with. */ rest: number }
export function bout(c: ClassId, power: number, foes: readonly Foe[], skill: Skill, seed: number, o: { trace?: boolean; kit?: KitId } = {}): Bout {
  const { trace = false } = o;
  const a = createArena(emptyField(foes.map((f, i) => ({ enemy: f.id as EnemyId, x: (i % 3) * 2.6 - 2, z: Math.floor(i / 3) * 2.4, roam: 0, respawnMs: 1e9, level: strengthFor(f.power) }))), seed), s = a.join(c, 0, c === 'warrior' ? 14 : 20), at = a.now;
  clothe(s, power, seed, o.kit ? { kit: o.kit } : {});
  const alive = (): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0), names = new Map([...a.zone.enemies.values()].map((e, i) => [e.id, `${e.def.id.slice(6)}${i}`] as const));
  let said = 0, seen = a.log.length;
  if (trace) console.log(`${c} ${power}: ${s.p.stats.maxHp} health, power ${s.p.stats.power}, knows ${Object.keys(s.p.build.known).join(' ')}; ${alive().map((e) => `${names.get(e.id)} ${e.stats.maxHp} health, power ${e.stats.power.toFixed(0)}`).join(', ')}`);
  a.run(150_000, () => {
    if (trace) {
      const t = ((a.now - at) / 1000).toFixed(1);
      for (const e of a.log.slice(seen) as { e: string; src?: number; dst?: number; amt?: number; abil?: string | null; kind?: string; crit?: boolean; absorbed?: number }[]) if (e.e === 'dmg' || e.e === 'heal') console.log(`  ${t} ${e.src === s.p.id ? 'I' : names.get(e.src!) ?? e.src} ${e.abil ?? e.kind}${e.kind === 'dot' ? '~' : ''} -> ${e.dst === s.p.id ? 'ME' : names.get(e.dst!)} ${e.e === 'heal' ? '+' : ''}${e.amt}${e.crit ? '!' : ''}${e.absorbed ? ` (${e.absorbed} held)` : ''}`);
      seen = a.log.length;
      if (a.now - said >= 1000) { said = a.now; console.log(`${t} me ${Math.round(s.p.hp)} at ${s.p.move.x.toFixed(0)},${s.p.move.z.toFixed(0)} res ${Math.round(s.p.self.res)} ${s.p.casting ? `casting ${s.p.casting.def.id}` : ''} | ${alive().map((e) => `${names.get(e.id)} ${Math.round(e.hp)} ${Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z).toFixed(1)}m${e.casting ? ` casts ${e.casting.def.id}` : ''}${e.mods.stunned ? ' STUNNED' : e.mods.speed < 1 ? ` x${e.mods.speed.toFixed(2)}` : ''}`).join(', ')}`); }
    }
    const all = alive(), e = [...wakeful(all)].sort((x, y) => firstFor(x, s) - firstFor(y, s))[0]; if (!e || s.p.state === 'dead') return true; strike(a, s, e, all, skill); return false;
  });
  const won = alive().length === 0 && s.p.state !== 'dead', seconds = (a.now - at) / 1000, left = s.p.hp / s.p.stats.maxHp, over = a.now;
  if (won) { s.halt(); s.do({ t: 'auto', on: false }); a.run(90_000, () => s.p.hp >= s.p.stats.maxHp * 0.9 && (c === 'warrior' || s.p.self.res >= s.p.self.mres * 0.8)); }
  return { won, seconds, left, rest: won ? (a.now - over) / 1000 : NaN };
}
const mean = (v: readonly number[]): number => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN);
/** The men of a fight: the same for every class. */
export const menOf = (roles: readonly FoeRole[], power: number, seed: number): Foe[] => { const r = mulberry32(hashString(`${roles.join()}${seed}`)); return roles.map((q) => ({ id: foeFor(q, strengthFor(power), r()), power })); };
/** Who goes together: w holds a shield where he is the first of five, m mends where she is the second, and all the others strike. */
const TEAMS: readonly (readonly [string, string])[] = [['one two two', 'wmrmr'], ['two warriors', 'wmwmr'], ['three warriors', 'wmwwr'], ['three mages', 'wmmmr'], ['three rangers', 'wmrrr'], ['no warrior', 'rmrmr'], ['no mage', 'wrwrr'], ['no ranger', 'wmwmm']];
const teamOf = (s: string, n: number): ClassId[] => Array.from({ length: n }, (_, i) => ({ w: 'warrior', m: 'mage', r: 'ranger' } as const)[s[i % 5] as 'w' | 'm' | 'r']);
const SQUAD = ['front:spear', 'front:axe', 'front:slinger', 'front:spear', 'front:singer'];
const men = (n: number, elites: number, power: number): Foe[] => Array.from({ length: n }, (_, k) => ({ id: k < elites ? (k % 2 ? 'front:caller' : 'front:breaker') : SQUAD[k % 5]!, power }));
const AGAINST: readonly (readonly [what: string, people: number, power: number, foes: (p: number) => Foe[]])[] = [
  ['squad of 5', 5, 130, (p) => men(5, 0, p)], ['6, an officer', 5, 130, (p) => men(6, 1, p)], ['8, an officer', 5, 130, (p) => men(8, 1, p)], ['Orsk and 4', 5, 130, (p) => [{ id: 'front:orsk', power: p + 10, for: 5 }, ...men(4, 0, p)]], ['8, two officers', 5, 160, (p) => men(8, 2, p)],
  ['9, two officers', 10, 140, (p) => men(9, 2, p)], ['16, three officers', 10, 140, (p) => men(16, 3, p)], ['Ghent Toll and 6', 10, 140, (p) => [{ id: 'front:ghent', power: p + 10, for: 10 }, ...men(6, 1, p)]],
];
const beasts = (n: number, power: number, seed: number): Foe[] => Array.from({ length: n }, (_, k) => ({ id: SMALL[(seed + k) % 3]!, power }));

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rounds = Number(process.argv[2] ?? 4), what = (process.argv[3] ?? 'crude,one,two,beasts,five').split(','), powers = (process.argv[4] ?? '100,115,130,145,160').split(',').map(Number);
  const classes = CLASS_IDS.filter((c) => !process.env.C || process.env.C.split(',').includes(c)), columns: { c: ClassId; kit?: KitId }[] = process.env.KIT ? Object.values(KITS).filter((k) => k.classId && classes.includes(k.classId) && (process.env.KIT === 'all' || process.env.KIT!.split(',').includes(k.id))).map((k) => ({ c: k.classId!, kit: k.id })) : classes.map((c) => ({ c })), brief = !!process.env.BRIEF, wide = brief ? 10 : 36, people = Object.keys(PEOPLE).filter((k) => !process.env.WHO || process.env.WHO === k);
  for (const id of SMALL) if (!ENEMIES[id as EnemyId]) throw new Error(`nobody is called ${id}`);
  const row = (name: string, power: number, kinds: number, foes: (k: number, seed: number) => Foe[]): void => {
    if (process.env.TRACE) { for (const { c, kit } of columns) { const k = Number(process.env.PAIR ?? 0); console.log(name); console.log(bout(c, power, foes(k, k + 1), PEOPLE[people[0]!]!, Number(process.env.SEED ?? 1), { trace: true, ...(kit ? { kit } : {}) })); } return; }
    const cells: string[] = [], split: string[] = [];
    for (const { c, kit } of columns) {
      const all: (Bout & { k: number; who: string })[] = [];
      for (let r = 0; r < rounds; r++) for (let k = 0; k < kinds; k++) for (const who of people) { const seed = r * kinds + k + 1; all.push({ ...bout(c, power, foes(k, seed), PEOPLE[who]!, seed * 3 + people.indexOf(who), kit ? { kit } : {}), k, who }); }
      const w = all.filter((b) => b.won), pc = (l: typeof all): number => Math.round((100 * l.filter((b) => b.won).length) / Math.max(1, l.length));
      cells.push(brief ? String(pc(all)).padEnd(wide) : (w.length ? `${String(pc(all)).padStart(3)} %  ${mean(w.map((b) => b.seconds)).toFixed(0)} s, ${Math.round(mean(w.map((b) => b.left)) * 100)} % left, sits ${mean(w.map((b) => b.rest)).toFixed(0)}` : `  0 %  falls after ${mean(all.map((b) => b.seconds)).toFixed(0)} s`).padEnd(36));
      split.push(`${people.map((q) => `${q} ${pc(all.filter((b) => b.who === q))}`).join(' ')} | ${Array.from({ length: kinds }, (_, k) => pc(all.filter((b) => b.k === k))).join(' ')}`.padEnd(70));
    }
    console.log(name.padEnd(26) + cells.join('')); if (process.env.SPLIT) console.log(split.map((q) => `      ${q}`).join('\n'));
  };
  console.log(`${rounds} rounds; people: ${people.join(', ')}\n${''.padEnd(26)}${columns.map((c) => (c.kit ?? c.c).padEnd(wide)).join('')}`);
  if (process.env.SPLIT || process.env.TRACE) for (const c of classes) console.log(powers.map((p) => { const l = learnedBy(c, p); return `${c} ${p} after ${hourOf(p)} h: ${l.learned.join(' ') || 'the four'}, ${l.points} points`; }).join('\n'));
  if (what.includes('group')) for (const [name, n, p, foes] of AGAINST) {
    console.log(`${n} at ${p}: ${name}`);
    for (const [who, s] of TEAMS) { const r = party(teamOf(s, n), { power: p, rank: learnedBy('ranger', p).points + 1 }, foes(p), rounds * 3); console.log(`   ${who.padEnd(16)}${String(Math.round(r.wins * 100)).padStart(3)} %  ${r.seconds.toFixed(0)} s, ${Math.round(r.left * 100)} % left, ${r.down.toFixed(1)} down`); }
  }
  if (what.includes('crude')) for (const p of [115, 120]) row(`crude, a scout ${p}`, 100, ONES.length, (k, seed) => menOf(ONES[k]!, p, seed));
  for (const p of powers) {
    if (what.includes('one')) row(`${p}: one`, p, ONES.length, (k, seed) => menOf(ONES[k]!, p, seed));
    if (what.includes('two')) row(`${p}: two`, p, PAIRS.length, (k, seed) => menOf(PAIRS[k]!, p, seed));
    if (what.includes('beasts')) row(`${p}: three small beasts`, p, 3, (k) => beasts(3, p, k));
    if (what.includes('elite')) row(`${p}: a breaker`, p, 1, () => [{ id: 'front:breaker', power: p }]);
    if (what.includes('five')) row(`${p}: five`, p, FIVE.length, (k, seed) => menOf(FIVE[k]!, p, seed));
  }
}

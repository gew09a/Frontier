import { pathToFileURL } from 'node:url';
import { CLASS_IDS, ENEMIES, TREES, enemyStats, fillTree, fullSet, hashString, mulberry32, taughtBy, treeOf, type ClassId, type EnemyId, type TreeId } from '@frontier/shared';
import { pointsAt, school } from './school.ts';
import { crudeKit, lordScale, powerOf, strengthFor } from '@frontier/shared/frontline';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { firstFor, saveSelf } from './alone.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { CARELESS, GOOD, INTERRUPT, answers, dodge, gap, mine, open, ready, type Skill } from './rotations.ts';

/**
 * What somebody in gear of this power can do alone in the second world, and what he cannot: the table of DESIGN-3, section 2.
 *   WORLD=frontline npx tsx tests/bots/frontPower.ts [seeds 24] [only: crude, own, all]
<<<<<<< HEAD
 *   SKILL=new somebody on his first evenings, SKILL=good somebody who can play, left out: people as they are; RANK=n somebody who has got so far (school.ts); left out: as far as people are by the time they wear that (one ability or point in about three hours)
=======
 *   SKILL=new somebody on his first evenings, SKILL=good somebody who can play, left out: people as they are; RANK=n with what somebody has learned who has got that far (school.ts; left out: what he has by the time he wears that, frontline/gear/reckon.ts)
>>>>>>> big
 *   TRY=1.3,1.2 theirs so much tougher and so much fiercer (OF=front:breaker only he)
 */
const SOLO: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
export interface Who { power: number; rank: number }
function dress(s: SimPlayer, w: Who, seed: number, tree: TreeId = SOLO[s.p.classId]): void {
  const { p } = s, c = p.classId, role = treeOf(tree).role === 'tank' ? 'tank' as const : 'damage' as const;
  school(p, w.rank);
  // Pieces go by tens: whoever is between two of them wears some of each.
  if (w.power > 100) {
    const rng = mulberry32(hashString(`${c}${w.power}${seed}`)), lo = Math.floor(strengthFor(w.power)), part = strengthFor(w.power) - lo, uid = (q: string): string => `${q}${seed}`, a = fullSet(c, lo, 'uncommon', mulberry32(seed), uid, { role }), b = part > 0 ? fullSet(c, lo + 1, 'uncommon', mulberry32(seed), uid, { role }) : a, hands = rng() < part;
    p.inv = { ...p.inv, gear: Object.fromEntries(Object.keys(a).map((k) => [k, (k === 'mainhand' || k === 'offhand' ? hands : rng() < part) ? b[k as keyof typeof b] : a[k as keyof typeof a]])) as never };
  } else p.inv = { ...p.inv, gear: crudeKit(c, () => 'x').gear };
  school(p, w.rank); p.talents = fillTree(TREES[c].find((t) => t.id === tree)!, pointsAt(w.rank));
  refreshBuild(p); recalcStats(p); p.hp = p.stats.maxHp;
}
/** As in front.ts: what one does who has nobody. */
function strike(a: Arena, s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[], skill: Skill, friends = false): void {
  const { p } = s, range = p.classId === 'warrior' ? 2.4 : 22;
  s.face(e.id);
  if (dodge(a, s, skill)) return;
  const c = e.casting, stop = INTERRUPT[p.classId];
  if (c?.def.interruptible && a.now - c.start >= answers(skill, c.start) && !skill.misses?.(`hush${c.start}`) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (p.classId === 'warrior' ? 3.5 : 24)) { if (p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); return; }
  if (!friends && saveSelf(a, s, e, all)) return;
  if (gap(s, e) > range && !p.casting) { s.walkTo(e.move.x, e.move.z); s.face(e.id); } else s.halt();
  playGreedy(a, s, e, all.filter((o) => Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < 5).length, EVERYDAY);
}
export interface Foe { id: string; power: number; /** Commands there, and is made for so many. */ for?: number }
export interface Result { wins: number; seconds: number; left: number; lasts: number }
const mean = (v: readonly number[]): number => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN);
/** People as they are: one plays well, one is on his first evenings, one never steps aside. */
const PEOPLE: readonly Skill[] = [GOOD, NEWCOMER, CARELESS];
export function fight(c: ClassId, w: Who, foes: (seed: number) => readonly Foe[], runs: number, one?: Skill): Result {
  const secs: number[] = [], left: number[] = [], lasts: number[] = []; let won = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const skill = one ?? PEOPLE[seed % PEOPLE.length]!, l = foes(seed), a = createArena(emptyField(l.map((f, i) => ({ enemy: f.id as EnemyId, x: (i % 3) * 2.6 - 2, z: Math.floor(i / 3) * 2.4, roam: 0, respawnMs: 1e9, level: strengthFor(f.power) }))), seed), s = a.join(c, 0, c === 'warrior' ? 14 : 20);
    dress(s, w, seed);
    const alive = (): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0), at = a.now;
    a.run(150_000, () => { const all = alive(), e = all.sort((x, y) => firstFor(x, s) - firstFor(y, s))[0]; if (!e || s.p.state === 'dead') return true; strike(a, s, e, all, skill); return false; });
    if (alive().length === 0 && s.p.state !== 'dead') { won++; secs.push((a.now - at) / 1000); left.push(s.p.hp / s.p.stats.maxHp); } else lasts.push((a.now - at) / 1000);
  }
  return { wins: won / runs, seconds: mean(secs), left: mean(left), lasts: mean(lasts) };
}

/** Of every five one holds a shield, one mends, and the others strike whom the shields have. */
export const groupOf = (n: number): ClassId[] => Array.from({ length: n }, (_, i) => (['warrior', 'mage', 'ranger', 'mage', 'ranger'] as const)[i % 5]!);
/** Several who keep together. */
export function party(who: readonly ClassId[], w: Who, foes: readonly Foe[], runs: number, one?: Skill): Result & { down: number } {
  const secs: number[] = [], left: number[] = [], lasts: number[] = [], down: number[] = []; let won = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const skill = one ?? PEOPLE[seed % PEOPLE.length]!, a = createArena(emptyField(foes.map((f, i) => ({ enemy: f.id as EnemyId, x: (i % 4) * 2.6 - 4, z: Math.floor(i / 4) * -2.4, roam: 0, respawnMs: 1e9, level: strengthFor(f.power) }))), seed);
    // Of more than seven at one person the others wait in rows, as they do over there (server sim/ai/fight.ts).
    a.zone.front = { here: new Set() };
    const shield = (i: number): boolean => i % 5 === 0 && who[i] === 'warrior', mends = (i: number): boolean => who[i] === 'mage' && i % 5 === 1;
    const team = who.map((c, i) => { const s = a.join(c, ((i % 5) - 2) * 3.2, (shield(i) ? 14 : 20) + Math.floor(i / 5) * 2.6); dress(s, w, seed + i, shield(i) ? 'bulwark' : mends(i) ? 'hearthkeeper' : SOLO[c]); return s; });
    for (const f of foes) if (f.for) for (const e of a.zone.enemies.values()) if (e.def.id === f.id) { const k = lordScale(e.def.rank, f.for), q = enemyStats(e.def, e.level); e.stats = { ...q, maxHp: Math.round(q.maxHp * k.health), power: q.power * k.power }; e.hp = e.stats.maxHp; }
    const alive = (): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0), up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead'), at = a.now, tanks = team.filter((_, i) => shield(i)), healers = team.filter((_, i) => mends(i)), tankOf = new Map(team.map((s, i) => [s, tanks[Math.floor(i / 5) % Math.max(1, tanks.length)] ?? team[0]!] as const));
    a.run(240_000, () => {
      const all = alive(); if (all.length === 0 || up().length === 0) return true;
      const standing = tanks.filter((t) => t.p.state !== 'dead'), prey = new Map(standing.map((t, k) => [t, [...all].sort((x, y) => gap(t, x) + x.hp * 0.004 - gap(t, y) - y.hp * 0.004)[Math.min(k, all.length - 1)]!] as const));
      for (const s of up()) {
        const { p } = s, tank = tankOf.get(s)!, isTank = s === tank && p.classId === 'warrior'; if (!isTank && a.now - at < 2200) continue;
        const e = prey.get(tank) ?? (standing[0] && prey.get(standing[0])) ?? [...all].sort((x, y) => gap(s, x) - gap(s, y))[0]!;
        if (healers.includes(s) && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { const hurt = up().filter((o) => o.p.hp < o.p.stats.maxHp * (tanks.includes(o) ? 0.78 : 0.62)).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]; if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); continue; } if (p.self.res < p.self.mres * 0.3) { s.halt(); continue; } }
        if (isTank) { const loose = all.find((o) => o.target !== null && o.target !== p.id && gap(s, o) < 18); if (ready(a, s, 'defensive_stance') && !p.queued && !p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); continue; } if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id); }
        strike(a, s, e, all, skill, true);
      }
      return false;
    });
    if (alive().length === 0) { won++; secs.push((a.now - at) / 1000); left.push(mean(up().map((s) => s.p.hp / s.p.stats.maxHp))); } else lasts.push((a.now - at) / 1000);
    down.push(team.length - up().length);
  }
  return { wins: won / runs, seconds: mean(secs), left: mean(left), lasts: mean(lasts), down: mean(down) };
}

const pick = <T>(l: readonly T[], seed: number, k: number): T => l[(seed + k * 7) % l.length]!;
const SMALL = ['front:wild_tide_goat', 'front:wild_gull_cat', 'front:wild_low_wolf'], FOOT = ['front:spear', 'front:axe', 'front:spear', 'front:axe', 'front:slinger', 'front:hound'], SQUAD = ['front:spear', 'front:axe', 'front:slinger', 'front:spear', 'front:singer'];
/** Whoever holds a post or scouts for it, one after the other. */
export const footOf = (n: number, power: number) => some(FOOT, n, power);
const some = (l: readonly string[], n: number, power: number) => (seed: number): Foe[] => Array.from({ length: n }, (_, k) => ({ id: pick(l, seed, k), power }));
const squad = (n: number, power: number) => (): Foe[] => Array.from({ length: n }, (_, k) => ({ id: SQUAD[k % SQUAD.length]!, power }));
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
<<<<<<< HEAD
  const runs = Number(process.argv[2] ?? 24), only = process.argv[3] ?? 'all', skill = process.env.SKILL === 'new' ? NEWCOMER : process.env.SKILL === 'good' ? GOOD : undefined, rankFor = (power: number): number => Number(process.env.RANK ?? 0) || (power <= 110 ? 1 : power <= 125 ? 2 : power <= 135 ? 5 : power <= 145 ? 7 : power <= 155 ? 10 : 15);
=======
  const runs = Number(process.argv[2] ?? 24), only = process.argv[3] ?? 'all', skill = process.env.SKILL === 'new' ? NEWCOMER : process.env.SKILL === 'good' ? GOOD : undefined, rankFor = (power: number): number => Number(process.env.RANK ?? 0) || (power <= 110 ? 1 : power <= 125 ? 2 : power <= 135 ? 4 : power <= 145 ? 7 : power <= 155 ? 9 : 15);
>>>>>>> big
  const [tough = 1, fierce = 1] = (process.env.TRY ?? '').split(',').filter(Boolean).map(Number);
  for (const id of new Set((process.env.OF ?? [...FOOT, ...SQUAD].join()).split(',').filter(() => process.env.TRY))) { const e = ENEMIES[id as EnemyId] as { hp: number; hpPerLevel: number; power: number; powerPerLevel: number }; e.hp *= tough; e.hpPerLevel *= tough; e.power *= fierce; e.powerPerLevel *= fierce; }
  for (const id of [...SMALL, ...FOOT, ...SQUAD]) if (!ENEMIES[id as EnemyId]) throw new Error(`nobody is called ${id}`);
  const show = (r: Result): string => `${String(Math.round(r.wins * 100)).padStart(3)} % ${r.wins > 0 ? `${r.seconds.toFixed(0)} s, ${Math.round(r.left * 100)} % left` : `falls after ${r.lasts.toFixed(0)} s`}`.padEnd(26);
  const row = (name: string, power: number, foes: (seed: number) => readonly Foe[]): void => console.log(name.padEnd(44) + CLASS_IDS.map((c) => show(fight(c, { power, rank: rankFor(power) }, foes, runs, skill))).join(''));
  console.log(`${runs} seeds each, ${process.env.SKILL ?? 'a good one, a newcomer, somebody who never steps aside, in turn'}\n${''.padEnd(44)}${CLASS_IDS.map((c) => c.padEnd(26)).join('')}`);
  if (only === 'all' || only === 'crude') {
    row('crude 100: one small beast 90', 100, some(SMALL, 1, 90)); row('crude 100: two small beasts 90', 100, some(SMALL, 2, 90)); row('crude 100: one beast 100', 100, some(SMALL, 1, 100));
    row('crude 100: a scout 115', 100, some(FOOT, 1, 115)); row('crude 100: a scout 120', 100, some(FOOT, 1, 120)); row('crude 100: two scouts 120', 100, some(FOOT, 2, 120));
    row('crude 100: one of a post 130', 100, some(FOOT, 1, 130)); row('crude 100: one of a village 140', 100, some(FOOT, 1, 140));
    row('weapon made, 105: a scout 120', 105, some(FOOT, 1, 120)); row('plain 120: one of a post 130', 120, some(FOOT, 1, 130));
  }
  if (only === 'all' || only === 'own') for (const p of [100, 120, 130, 145, 160, 170]) {
    row(`own power ${p}: one ${powerOf(strengthFor(p))}`, p, some(FOOT, 1, p)); row(`own power ${p}: two`, p, some(FOOT, 2, p)); row(`own power ${p}: a squad of five`, p, squad(5, p)); row(`own power ${p}: a breaker, elite`, p, some(['front:breaker'], 1, p));
  }
  if (only === 'all' || only === 'party') {
    const men = (n: number, elites: number, p: number): Foe[] => Array.from({ length: n }, (_, k) => ({ id: k < elites ? (k % 2 ? 'front:caller' : 'front:breaker') : SQUAD[k % SQUAD.length]!, power: p }));
    // For each size of group a squad made for it, a harder one with officers in it, and whoever commands there with some of his men (size.ts).
    const FIGHTS: readonly (readonly [what: string, people: number, power: number, foes: (p: number) => Foe[]])[] = [
      ['picket: three', 2, 120, (p) => men(3, 0, p)], ['post: a squad of 5', 5, 130, (p) => men(5, 0, p)], ['post: 6, an officer', 5, 130, (p) => men(6, 1, p)], ['post: two squads at once', 5, 130, (p) => men(10, 1, p)], ['post: Orsk and 4', 5, 130, (p) => [{ id: 'front:orsk', power: p + 10, for: 5 }, ...men(4, 0, p)]],
      ['village: a squad of 8', 10, 140, (p) => men(8, 1, p)], ['village: 9, two officers', 10, 140, (p) => men(9, 2, p)], ['village: two squads at once', 10, 140, (p) => men(16, 3, p)], ['village: Ghent Toll and 6', 10, 140, (p) => [{ id: 'front:ghent', power: p + 10, for: 10 }, ...men(6, 1, p)]],
      ['works: Varruk alone', 10, 140, (p) => [{ id: 'front:varruk', power: p + 10, for: 10 }]], ['warcamp: Urda and 6', 15, 155, (p) => [{ id: 'front:urda', power: p + 15, for: 15 }, ...men(6, 2, p)]],
      ['warcamp: 12, three officers', 15, 155, (p) => men(12, 3, p)], ['town: 14, four officers', 20, 165, (p) => men(14, 4, p)], ['town: two squads at once', 20, 165, (p) => men(28, 8, p)], ['town: Maugrim and 8', 20, 165, (p) => [{ id: 'front:maugrim', power: p + 15, for: 20 }, ...men(8, 2, p)]],
    ];
    const n = Math.max(3, Math.ceil(runs / 2)), want = process.env.WHAT;
    console.log(`\n${'groups: gear against theirs'.padEnd(44)}${['20 below', 'equal', '20 above'].map((q) => q.padEnd(40)).join('')}`);
    for (const [what, people, p, foes] of FIGHTS) if (!want || what.includes(want)) console.log(`${people} people at ${p}, ${what}`.padEnd(44) + [-20, 0, 20].map((by) => { const power = Math.max(100, Math.min(170, p + by)), r = party(groupOf(people), { power, rank: rankFor(power) }, foes(p), n, skill); return `${show(r).trimEnd()}, ${r.down.toFixed(1)} down`.padEnd(40); }).join(''));
  }
}

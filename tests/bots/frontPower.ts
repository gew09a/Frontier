import { pathToFileURL } from 'node:url';
import { CLASS_IDS, ENEMIES, TREES, fillTree, fullSet, hashString, mulberry32, talentPoints, taughtBy, treeOf, type ClassId, type EnemyId, type TreeId } from '@frontier/shared';
import { crudeKit, deedsFor, powerOf, strengthFor } from '@frontier/shared/frontline';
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
 *   SKILL=new somebody on his first evenings, SKILL=good somebody who can play, left out: people as they are; RANK=n with what that rank has learned
 *   TRY=1.3,1.2 theirs so much tougher and so much fiercer (OF=front:breaker only he)
 */
const SOLO: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
export interface Who { power: number; rank: number }
function dress(s: SimPlayer, w: Who, seed: number, tree: TreeId = SOLO[s.p.classId]): void {
  const { p } = s, c = p.classId, role = treeOf(tree).role === 'tank' ? 'tank' as const : 'damage' as const;
  p.self.xp = deedsFor(w.rank);
  // Pieces go by tens: whoever is between two of them wears some of each.
  if (w.power > 100) {
    const rng = mulberry32(hashString(`${c}${w.power}${seed}`)), lo = Math.floor(strengthFor(w.power)), part = strengthFor(w.power) - lo, uid = (q: string): string => `${q}${seed}`, a = fullSet(c, lo, 'uncommon', mulberry32(seed), uid, { role }), b = part > 0 ? fullSet(c, lo + 1, 'uncommon', mulberry32(seed), uid, { role }) : a, hands = rng() < part;
    p.inv = { ...p.inv, gear: Object.fromEntries(Object.keys(a).map((k) => [k, (k === 'mainhand' || k === 'offhand' ? hands : rng() < part) ? b[k as keyof typeof b] : a[k as keyof typeof a]])) as never };
  } else p.inv = { ...p.inv, gear: crudeKit(c, () => 'x').gear };
  p.skills = taughtBy(c, 12); p.talents = fillTree(TREES[c].find((t) => t.id === tree)!, talentPoints(w.rank));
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
export interface Foe { id: string; power: number }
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

/** Several who keep together: a shield, somebody who mends, the rest strike whom the shield has. */
export function party(who: readonly ClassId[], w: Who, foes: readonly Foe[], runs: number, one?: Skill): Result & { down: number } {
  const secs: number[] = [], left: number[] = [], lasts: number[] = [], down: number[] = []; let won = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const skill = one ?? PEOPLE[seed % PEOPLE.length]!, a = createArena(emptyField(foes.map((f, i) => ({ enemy: f.id as EnemyId, x: (i % 4) * 2.6 - 4, z: Math.floor(i / 4) * -2.4, roam: 0, respawnMs: 1e9, level: strengthFor(f.power) }))), seed);
    const team = who.map((c, i) => { const s = a.join(c, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.2, i === 0 ? 14 : 20); dress(s, w, seed + i, i === 0 && c === 'warrior' ? 'bulwark' : c === 'mage' && who.indexOf('mage') === i ? 'hearthkeeper' : SOLO[c]); return s; });
    const alive = (): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0), up = (): SimPlayer[] => team.filter((s) => s.p.state !== 'dead'), at = a.now, tank = team[0]!, healer = team.find((s) => s.p.classId === 'mage');
    a.run(180_000, () => {
      const all = alive(); if (all.length === 0 || up().length === 0) return true;
      const one = tank.p.state !== 'dead' ? [...all].sort((x, y) => gap(tank, x) + x.hp * 0.004 - gap(tank, y) - y.hp * 0.004)[0]! : null;
      for (const s of up()) {
        if (s !== tank && a.now - at < 2200) continue;
        const { p } = s, e = one ?? [...all].sort((x, y) => gap(s, x) - gap(s, y))[0]!, shield = s === tank && p.classId === 'warrior';
        if (s === healer && mine(s, 'arcane_mend') && open(a, s) && ready(a, s, 'arcane_mend')) { const hurt = up().filter((o) => o.p.hp < o.p.stats.maxHp * (o === tank ? 0.78 : 0.62)).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]; if (hurt) { s.halt(); s.cast('arcane_mend', hurt.p.id); continue; } if (p.self.res < p.self.mres * 0.3) { s.halt(); continue; } }
        if (shield) { const loose = all.find((o) => o.target !== null && o.target !== p.id && gap(s, o) < 18); if (ready(a, s, 'defensive_stance') && !p.queued && !p.activeAuras.some((x) => x.def.id === 'defensive_stance') && a.now % 500 === 0) { s.cast('defensive_stance'); continue; } if (loose && ready(a, s, 'taunt') && a.now % 250 === 0) s.cast('taunt', loose.id); }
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
const some = (l: readonly string[], n: number, power: number) => (seed: number): Foe[] => Array.from({ length: n }, (_, k) => ({ id: pick(l, seed, k), power }));
const squad = (n: number, power: number) => (): Foe[] => Array.from({ length: n }, (_, k) => ({ id: SQUAD[k % SQUAD.length]!, power }));
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const runs = Number(process.argv[2] ?? 24), only = process.argv[3] ?? 'all', skill = process.env.SKILL === 'new' ? NEWCOMER : process.env.SKILL === 'good' ? GOOD : undefined, rankFor = (power: number): number => Number(process.env.RANK ?? 0) || (power <= 110 ? 1 : power <= 125 ? 3 : power <= 140 ? 6 : power <= 155 ? 11 : 16);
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
    const of = (n: number): ClassId[] => (['warrior', 'mage', 'ranger', 'mage', 'ranger', 'warrior'] as const).slice(0, n), say = (n: number, mine: number, men: number, p: number): void => { const r = party(of(n), { power: mine, rank: rankFor(mine) }, squad(men, p)(), Math.ceil(runs / 2), skill); console.log(`${n} people at ${mine} against ${men} at ${p}`.padEnd(44) + show(r) + `${r.down.toFixed(1)} of them down`); };
    const lord = (id: string, p: number, men: number): Foe[] => [{ id, power: p + 10 }, ...squad(men, p)()], led = (n: number, mine: number, id: string, men: number, p: number): void => { const r = party(of(n), { power: mine, rank: rankFor(mine) }, lord(id, p, men), Math.ceil(runs / 2), skill); console.log(`${n} people at ${mine}: ${ENEMIES[id as EnemyId]!.name} and ${men}, ${p}`.padEnd(44) + show(r) + `${r.down.toFixed(1)} of them down`); };
    led(3, 130, 'front:orsk', 0, 130); led(3, 130, 'front:ghent', 0, 130); led(5, 130, 'front:ghent', 0, 130); led(5, 130, 'front:ghent', 4, 130); led(5, 160, 'front:maugrim', 0, 160); led(1, 130, 'front:old_grandfather_salt', 0, 90); led(2, 130, 'front:old_nobodys_bear', 0, 120);
    for (const p of [130, 160]) { say(2, p, 3, p); say(3, p, 5, p); say(5, p, 5, p); say(5, p, 8, p); say(6, p, 10, p); say(3, p - 30, 5, p); say(5, p - 30, 5, p); }
  }
}

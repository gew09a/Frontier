import { school } from './school.ts';
import { pathToFileURL } from 'node:url';
import { CLASS_IDS, ENEMIES, INTERP_DELAY_MS, mulberry32, talentPoints, treeOf, fillTree, fullSet, type ClassId, type EnemyId, type TreeId } from '@frontier/shared';
import { MARKS, MARK_LIST, PART_SLOTS, crudeKit, withMark } from '@frontier/shared/frontline';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity, PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from './arena.ts';
import { EVERYDAY, inHand, playGreedy } from './greedy.ts';
import { gap } from './rotations.ts';

/**
 * What a mark makes of somebody who is alone with it. He fights until he falls, and whoever he has brought down gets up again: what he has done
 * to them by then is how hard he hits times how long he lasts, everything counted, whatever heals him, shields him or hits back. The root of that against the
 * same person without the mark is the number: 1.00 is as strong as before. The best gear makes 1.44 to 1.48 of somebody in the crude kit.
 *   WORLD=frontline npx tsx tests/bots/frontMarks.ts [marks, all; a+b+c: together] [classes, all] [seeds 12]
 *   WORLD=frontline npx tsx tests/bots/frontMarks.ts five [marks, all] [seeds 12]: a shield, a healer and three more, one or all of them with it
 */
export interface Set_ { name: string; foes: readonly string[]; level: number }
export const SETS_: readonly Set_[] = [
  { name: 'one big', foes: ['front:breaker'], level: 17 },
  { name: 'three men', foes: ['front:spear', 'front:axe', 'front:spear'], level: 16 },
  { name: 'singers', foes: ['front:singer', 'front:singer', 'front:axe'], level: 16 },
  { name: 'a ruin', foes: ['front:bone_servant', 'front:bone_archer', 'front:bone_servant'], level: 16 },
];
const CUT: Readonly<Record<ClassId, readonly string[]>> = { warrior: ['shield_bash', 'hook_and_haul'], mage: ['hush'], ranger: ['rattling_shot'] };
const TREE: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };

export function dress(p: PlayerEntity, strength: number, rank: number, marks: readonly string[], seed: number, tree: TreeId = TREE[p.classId]): void {
  const rng = mulberry32(seed * 7919 + strength);
  let gear = strength <= 12 ? crudeKit(p.classId, () => `c${seed}`).gear : fullSet(p.classId, strength, 'rare', rng, (q) => `${seed}${q}`, p.classId === 'warrior' ? { twoHanded: false } : {});
  if (p.classId === 'mage' && strength > 12) gear = { ...gear, mainhand: { ...gear.mainhand!, base: 'staff', slot: 'twohand' }, offhand: null } as typeof gear;
  for (const id of marks) gear = Object.fromEntries(Object.entries(gear).map(([k, i]) => [k, i && PART_SLOTS[MARKS[id]!.part].includes(i.slot) ? withMark(i, id) : i])) as typeof gear;
  p.inv = { ...p.inv, gear }; school(p, rank);
  p.talents = fillTree(treeOf(tree), talentPoints(rank)); recalcStats(p); p.hp = p.stats.maxHp;
}
const THICK = 3, HABITS = { ...EVERYDAY, spills: true };
export interface Life { done: number; secs: number }
/** One life. `watch`: whatever else somebody wants to know. */
export function life(c: ClassId, set: Set_, strength: number, rank: number, marks: readonly string[], seed: number, watch?: (a: Arena, s: SimPlayer) => void): Life {
  const a = createArena(emptyField(set.foes.map((enemy, i) => ({ enemy: enemy as EnemyId, x: i * 2.2 - 2, z: 0, roam: 0, respawnMs: 1e9, level: set.level }))), seed), s: SimPlayer = a.join(c, 0, c === 'warrior' ? 3 : 9);
  dress(s.p, strength, rank, marks, seed);
  const foes = [...a.zone.enemies.values()] as EnemyEntity[], from = a.now;
  // Thick enough that no single blow ends one, and begun somewhere on the way, or every fight would end in the same phase.
  for (const e of foes) { e.stats.maxHp *= THICK; e.hp = e.stats.maxHp * (0.35 + 0.65 * a.zone.rng()); }
  let done = 0, seen = 0;
  a.run(240_000, () => {
    for (; seen < a.log.length; seen++) { const e = a.log[seen]!; if (e.e === 'dmg' && e.src === s.p.id) done += e.amt; }
    if (s.p.state === 'dead') return true;
    // Down, and up again: how long a fight is does not depend on how many there are.
    for (const e of foes) if (e.hp < e.stats.maxHp * 0.09) e.hp = e.stats.maxHp;
    const caster = foes.find((e) => e.cast?.interruptible && a.now - e.cast.start > 250 + INTERP_DELAY_MS);
    if (caster && !s.p.casting && !s.p.queued) for (const id of CUT[c]) { const d = inHand(s, id); if (d && (s.p.self.cds[id] ?? 0) <= a.now && s.p.self.res >= d.cost) { s.cast(id, caster.id); break; } }
    // The weakest first, as anybody would; the first one while they are all whole.
    const target = foes.reduce((q, e) => (e.hp < q.hp - 1 ? e : q), foes[0]!);
    if (c === 'warrior') { if (gap(s, target) > 2.4) s.walkTo(target.move.x, target.move.z); else s.halt(); }
    playGreedy(a, s, target, foes.length, HABITS);
    return false;
  });
  watch?.(a, s);
  return { done, secs: (a.now - from) / 1000 };
}

// ── Five of them ────────────────────────────────────────────────────────────────
const FIVE: readonly (readonly [ClassId, TreeId])[] = [['warrior', 'bulwark'], ['mage', 'hearthkeeper'], ['mage', 'cinderwright'], ['ranger', 'deadeye'], ['warrior', 'red_harvest']];
const PACK: Set_ = { name: 'a captain and six', foes: ['front:ghent', 'front:spear', 'front:axe', 'front:spear', 'front:shield', 'front:slinger', 'front:singer'], level: 18 };
/** Shield, healer, and three who hurt things, until nobody stands. `who`: which of them wear it; left out, all five. */
export function fiveLives(marks: readonly string[], who: readonly number[] | null, seed: number, set: Set_ = PACK): Life {
  const a = createArena(emptyField(set.foes.map((enemy, i) => ({ enemy: enemy as EnemyId, x: (i - 3) * 2.4, z: 0, roam: 0, respawnMs: 1e9, level: set.level }))), seed);
  const team = FIVE.map(([c, tree], i) => { const s = a.join(c, (i - 2) * 2, c === 'warrior' ? 3 : 13); dress(s.p, 19, 20, who === null || who.includes(i) ? marks : [], seed * 10 + i, tree); return s; }), [tank, healer] = team, foes = [...a.zone.enemies.values()] as EnemyEntity[], from = a.now, ids = new Set(team.map((s) => s.p.id));
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  for (const e of foes) { e.stats.maxHp *= THICK * 2; e.hp = e.stats.maxHp * (0.35 + 0.65 * a.zone.rng()); }
  let done = 0, seen = 0;
  a.run(400_000, () => {
    for (; seen < a.log.length; seen++) { const e = a.log[seen]!; if (e.e === 'dmg' && ids.has(e.src)) done += e.amt; }
    const up = team.filter((s) => s.p.state !== 'dead');
    if (up.length === 0) return true;
    for (const e of foes) if (e.hp < e.stats.maxHp * 0.09) e.hp = e.stats.maxHp;
    const target = foes.reduce((q, e) => (e.hp < q.hp - 1 ? e : q), foes[0]!);
    for (const s of up) {
      const { p } = s, caster = foes.find((e) => e.cast?.interruptible && a.now - e.cast.start > 300 + INTERP_DELAY_MS && gap(s, e) < (p.classId === 'warrior' ? 3.4 : 22));
      if (caster && !p.casting && !p.queued) for (const id of CUT[p.classId]) { const d = inHand(s, id); if (d && (p.self.cds[id] ?? 0) <= a.now && p.self.res >= d.cost) { s.cast(id, caster.id); break; } }
      if (s === healer) {
        const hurt = up.filter((o) => o.p.hp < o.p.stats.maxHp * (o === tank ? 0.8 : 0.65)).sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0], mend = inHand(s, 'arcane_mend');
        if (hurt && mend) { if (!p.casting && !p.queued && p.self.gcdEnd <= a.now && p.self.res >= mend.cost) s.cast('arcane_mend', hurt.p.id); continue; }
        if (p.self.res < p.self.mres * 0.35) continue;
      }
      if (s === tank) {
        const loose = foes.find((e) => e.target !== p.id && gap(s, e) < 18), stance = p.activeAuras.some((x) => x.def.id === 'defensive_stance');
        if (!stance && !p.queued && a.now % 500 === 0) { s.cast('defensive_stance'); continue; }
        if (loose && (p.self.cds.taunt ?? 0) <= a.now && a.now % 250 === 0) s.cast('taunt', loose.id);
      }
      if (p.classId === 'warrior') { if (gap(s, target) > 2.4) s.walkTo(target.move.x, target.move.z); else s.halt(); }
      playGreedy(a, s, target, foes.filter((e) => Math.hypot(e.move.x - target.move.x, e.move.z - target.move.z) < 5).length, HABITS);
    }
    return false;
  });
  return { done, secs: (a.now - from) / 1000 };
}
const mean = (v: readonly number[]): number => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
export const lives = (c: ClassId, set: Set_, strength: number, rank: number, marks: readonly string[], seeds: number): Life => { const all = Array.from({ length: seeds }, (_, i) => life(c, set, strength, rank, marks, i + 1)); return { done: mean(all.map((x) => x.done)), secs: mean(all.map((x) => x.secs)) }; };

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href && process.argv[2] === 'five') {
  const seeds = Number(process.argv[4] ?? 12), run = (m: readonly string[], who: readonly number[] | null): Life => { const all = Array.from({ length: seeds }, (_, i) => fiveLives(m, who, i + 1)); return { done: mean(all.map((x) => x.done)), secs: mean(all.map((x) => x.secs)) }; }, base = run([], null);
  console.log(`Five of them, a shield and a healer among them, against ${PACK.name}: ${base.secs.toFixed(0)} seconds, ${Math.round(base.done)} harm done`);
  for (const id of (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : MARK_LIST.map((m) => m.id))) console.log(`  ${id.padEnd(28)}${([['shield', [0]], ['healer', [1]], ['the three', [2, 3, 4]], ['all five', null]] as const).map(([n, who]) => { const r = run(id.split('+'), who); return `${n} ${Math.sqrt(r.done / base.done).toFixed(2)} (${(r.done / r.secs / (base.done / base.secs)).toFixed(2)}*${(r.secs / base.secs).toFixed(2)})`.padEnd(30); }).join('')}`);
} else if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const which = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : ['none', 'crude', ...MARK_LIST.map((m) => m.id)], classes = (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3] : CLASS_IDS.join(',')).split(',') as ClassId[], seeds = Number(process.argv[4] ?? 12);
  if (!ENEMIES['front:spear' as EnemyId]) throw new Error('WORLD=frontline, please');
  for (const c of classes) {
    const base = SETS_.map((q) => lives(c, q, 19, 20, [], seeds));
    console.log(`\n${c}: strength 19, rank 20. Seconds he lasts: ${SETS_.map((q, i) => `${q.name} ${base[i]!.secs.toFixed(0)}`).join(', ')}`);
    for (const id of which) {
      if (id === 'none') continue;
      const now = SETS_.map((q) => (id === 'crude' ? lives(c, q, 12, 20, [], seeds) : lives(c, q, 19, 20, id.split('+'), seeds)));
      console.log(`  ${id.padEnd(22)}${now.map((n, i) => `${Math.sqrt(n.done / base[i]!.done).toFixed(2)} (hits ${(n.done / n.secs / (base[i]!.done / base[i]!.secs)).toFixed(2)} lasts ${(n.secs / base[i]!.secs).toFixed(2)})`.padEnd(34)).join('')} all ${mean(now.map((n, i) => Math.sqrt(n.done / base[i]!.done))).toFixed(2)}`);
    }
  }
}

import { pathToFileURL } from 'node:url';
import { LESSONS, TREES, fillTree, knownWith, plainBuild, talentPoints, untaughtKnown, type ClassId, type EnemyId, type Talents, type TreeDef } from '@frontier/shared';
import { recalcStats, setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { dismissHound } from '../../packages/server/src/sim/combat/companions.ts';
import { damage } from '../../packages/server/src/sim/combat/damage.ts';
import { snapshotAttacker } from '../../packages/server/src/sim/combat/rules.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { forgetTalents, refreshBuild, takeTree } from '../../packages/server/src/world/talents.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from './arena.ts';
import { dress } from './balance.ts';
import { inHand, playGreedy, type Habits } from './greedy.ts';

/**
 * What a finished tree is worth, measured in the real simulation with the same careful player for
 * every build: damage of a hunter's tree, blows survived by a guard, wounds closed by a healer.
 * Target (docs/BIG_WORLD.md): +35 to +45 % at level 50, growing evenly from level 5, damage trees
 * of all classes within about 10 % of each other. Run: node --import tsx tests/bots/talentLab.ts [level,level]
 */
export const LAB_LEVELS = [5, 10, 20, 30, 40, 50] as const;

/** Uncommon gear of their level, every lesson their trainer has for it, and all points in one tree, or none. */
export function prepare(a: Arena, s: SimPlayer, level: number, tree: TreeDef | null): void {
  const { p } = s;
  dress(p, level);
  const known: Record<string, number> = { ...untaughtKnown(p.classId, level) };
  for (const l of LESSONS[p.classId]) if (l.level <= level) known[l.abil] = Math.max(known[l.abil] ?? 0, l.rank);
  p.skills = known;
  setLevel(a.zone, p, level);
  if (tree) takeTree(a.zone, p, tree.id); else forgetTalents(a.zone, p);
  refreshBuild(p);
  recalcStats(p);
  p.hp = p.stats.maxHp;
  p.self.res = p.classId === 'warrior' ? 0 : p.self.mres;
}

/** These talents, whether or not anybody could have them: for finding out what one of them is worth. */
function only(a: Arena, { p }: SimPlayer, level: number, talents: Talents): void {
  p.talents = talents;
  p.build = plainBuild(p.classId, knownWith(p.skills!, level, talents), talents);
  p.self.known = p.build.known;
  recalcStats(p);
  p.hp = p.stats.maxHp;
  if (!p.build.known.call_hound) dismissHound(a.zone, p);
}

const mean = (v: readonly number[]): number => v.reduce((n, x) => n + x, 0) / Math.max(1, v.length);

/** Things that stand there and take it. `foes` of them, close together. The first one's health falls as it would in a fight of this length. */
function dummies(classId: ClassId, level: number, foes: number, seed: number): { a: Arena; s: SimPlayer; e: EnemyEntity } {
  const a = createArena(emptyField(Array.from({ length: foes }, (_, i) => ({ enemy: 'skirmisher' as EnemyId, x: i === 0 ? 0 : Math.sin(i * 1.7) * 1.6, z: i === 0 ? 0 : -Math.abs(Math.cos(i * 1.7) * 1.2), roam: 0, level }))), seed);
  for (const e of a.zone.enemies.values()) { e.stats = { ...e.stats, maxHp: 1e9 }; e.hp = 1e9; e.def = { ...e.def, abilities: [], aggroRadius: 0, speed: 0, auto: { ...e.def.auto, range: 0.1 }, leashRadius: 1e9 }; }
  return { a, s: a.join(classId, 0, classId === 'warrior' ? 2.4 : classId === 'mage' ? 8 : 14), e: a.enemy('skirmisher') };
}

/** Damage a second over a fight of `seconds`, dummies going from full to dead. */
export function output(classId: ClassId, level: number, tree: TreeDef | null, { seconds = 60, foes = 1, runs = 3, close = false, exactly }: { seconds?: number; foes?: number; runs?: number; close?: boolean; /** These talents, whether or not anybody could have them. */ exactly?: Talents } = {}): number {
  return mean(Array.from({ length: runs }, (_, i) => {
    const { a, s, e } = dummies(classId, level, foes, i + 1);
    prepare(a, s, level, tree);
    if (exactly) only(a, s, level, exactly);
    if (close) { s.p.move.z = 2.2; a.zone.grid.update(s.p); }
    s.p.god = true;
    a.run(1000);
    const from = a.now;
    let dealt = 0, seen = a.log.length;
    a.run(seconds * 1000, () => {
      for (; seen < a.log.length; seen++) { const ev = a.log[seen]!; if (ev.e === 'dmg') dealt += ev.amt; }
      for (const d of a.zone.enemies.values()) d.hp = 1e9 * (1 - (0.98 * (a.now - from)) / (seconds * 1000));
      playGreedy(a, s, e, foes);
    });
    return dealt / seconds;
  }));
}

/** How much of what a guard is dealt really arrives, stance on, using what they have. Lower is better. Blows and spells three to one. */
export function survival(level: number, tree: TreeDef | null, seconds = 90, runs = 3, exactly?: Talents): number {
  return mean(Array.from({ length: runs }, (_, i) => {
    const { a, s, e } = dummies('warrior', level, 1, i + 1), { p } = s;
    prepare(a, s, level, tree);
    if (exactly) only(a, s, level, exactly);
    s.cast('defensive_stance');
    a.run(400);
    const by = snapshotAttacker(e), blow = p.stats.maxHp * 0.08;
    let taken = 0, n = 0, next = a.now;
    const from = a.now;
    a.run(seconds * 1000, () => {
      const before = p.hp;
      while (next <= a.now) { next += 1000; damage(a.zone, { ...by, crit: 0, power: 0 }, p, { base: blow, coeff: 0, school: ++n % 4 === 0 ? 'fire' : 'physical', abil: null, kind: 'auto' }); }
      taken += before - p.hp;
      // Somebody heals: never dead, never full for long.
      if (p.hp < p.stats.maxHp * 0.4) p.hp = p.stats.maxHp * 0.7;
      const now = p.self.cds;
      for (const id of ['last_stone', 'grit', 'brace']) { const d = inHand(s, id); if (d && (now[id] ?? 0) <= a.now && p.self.res >= d.cost && !p.queued && p.hp < p.stats.maxHp * 0.75) { s.cast(id, null); return; } }
      playGreedy(a, s, e);
      // What the shield gives back counts as not taken.
      taken -= Math.max(0, p.hp - before) > p.stats.maxHp * 0.2 ? 0 : Math.max(0, p.hp - before);
    });
    return taken / ((a.now - from) / 1000) / p.stats.maxHp;
  }));
}

/** Health a healer gives back to somebody who is always hurt, a second, wards included, with the mana they have. */
export function mending(level: number, seconds = 90, friends = 1): number {
  const { a, s } = dummies('mage', level, 1, 1), tree = TREES.mage[2]!;
  prepare(a, s, level, tree);
  const hurt = Array.from({ length: friends }, (_, i) => { const f = a.join('warrior', 2 + i, 10); prepare(a, f, level, null); return f; });
  s.p.god = true;
  a.run(500);
  let seen = a.log.length, sum = 0;
  const by = snapshotAttacker(a.enemy('skirmisher'));
  a.run(seconds * 1000, () => {
    for (; seen < a.log.length; seen++) { const ev = a.log[seen]!; if (ev.e === 'heal') sum += ev.amt; else if (ev.e === 'dmg') sum += ev.absorbed ?? 0; }
    for (const f of hurt) { f.p.hp = Math.min(f.p.hp, f.p.stats.maxHp * 0.5); if (a.now % 1000 === 0) damage(a.zone, { ...by, crit: 0, power: 0 }, f.p, { base: f.p.stats.maxHp * 0.03, coeff: 0, school: 'physical', abil: null, kind: 'direct' }); }
    if (s.p.queued || Math.max(s.p.self.gcdEnd, s.p.casting?.end ?? 0) > a.now + 250) return;
    const target = [...hurt].sort((x, y) => x.p.hp / x.p.stats.maxHp - y.p.hp / y.p.stats.maxHp)[0]!;
    for (const id of ['clear_mind', 'last_lantern', 'hearthward', 'banked_embers', ...(friends > 2 ? ['gather_round'] : []), 'arcane_mend']) {
      const d = inHand(s, id);
      if (!d || (s.p.self.cds[id] ?? 0) > a.now || s.p.self.res < d.cost || (id === 'clear_mind' && s.p.self.res > 60) || (id === 'banked_embers' && target.p.activeAuras.some((x) => x.def.id === id && x.end > a.now + 1500))) continue;
      s.cast(id, d.target === 'ally' ? target.p.id : null);
      return;
    }
  });
  return sum / seconds;
}

/** Alone against one enemy of the same level: seconds, and health left. */
export function alone(classId: ClassId, level: number, tree: TreeDef | null, enemy: EnemyId = 'skirmisher', runs = 6, habits?: Habits): { seconds: number; left: number; wins: number } {
  const sec: number[] = [], left: number[] = [];
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy, x: 0, z: 0, roam: 0, respawnMs: 1e9, level }]), seed), e = a.enemy(enemy), s = a.join(classId, 0, classId === 'warrior' ? 9 : 14);
    prepare(a, s, level, tree);
    let from = 0;
    a.run(90_000, () => {
      playGreedy(a, s, e, 1, habits);
      const d = Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
      if (classId === 'warrior' && d > 2.6 && e.state !== 'dead') s.walkTo(e.move.x, e.move.z); else s.halt();
      if (from === 0 && (s.p.casting || a.events('fire').length > 0)) from = a.now;
      return e.state === 'dead' || s.p.state === 'dead';
    });
    if (e.state === 'dead') { sec.push((a.now - from) / 1000); left.push(s.p.hp / s.p.stats.maxHp); }
  }
  return { seconds: mean(sec), left: mean(left), wins: sec.length / runs };
}

/** Where the damage of a build comes from: uses, share and size of everything. */
function sources(level: number, only?: string): void {
  for (const c of ['warrior', 'mage', 'ranger'] as const) for (const tree of [null, ...TREES[c]]) {
    if (only && (tree?.id ?? c) !== only) continue;
    const { a, s, e } = dummies(c, level, 1, 1), sum = new Map<string, { n: number; hits: number; amt: number }>(), at = (k: string) => { let x = sum.get(k); if (!x) sum.set(k, x = { n: 0, hits: 0, amt: 0 }); return x; };
    prepare(a, s, level, tree);
    if (tree?.id === 'briarfoot') { s.p.move.z = 2.2; a.zone.grid.update(s.p); }
    s.p.god = true;
    a.run(1000);
    const from = a.now;
    let seen = a.log.length, all = 0, idle = 0;
    a.run(60_000, () => {
      for (; seen < a.log.length; seen++) { const ev = a.log[seen]!; if (ev.e === 'dmg') { const x = at(`${ev.abil ?? (ev.src === s.p.id ? 'weapon' : 'hound')}${ev.kind === 'dot' ? ' (over time)' : ''}`); x.amt += ev.amt; x.hits++; all += ev.amt; } else if (ev.e === 'fire' && ev.src === s.p.id) at(ev.abil ?? 'weapon').n++; }
      e.hp = 1e9 * (1 - (0.98 * (a.now - from)) / 60_000);
      if (s.p.self.gcdEnd < a.now && !s.p.casting) idle++;
      playGreedy(a, s, e);
    });
    console.log(`\n${c} ${tree?.name ?? 'without talents'} at ${level}: ${(all / 60).toFixed(0)} dps, idle ${((idle / 1200) * 100).toFixed(0)}%, power ${s.p.stats.power.toFixed(0)} crit ${(s.p.stats.crit * 100).toFixed(0)}%`);
    console.log([...sum].sort((x, y) => y[1].amt - x[1].amt).map(([k, v]) => `   ${k.padEnd(28)} ${String(v.n).padStart(3)}x  ${((v.amt / all) * 100).toFixed(0).padStart(3)}%  ${v.hits > 0 ? (v.amt / v.hits).toFixed(0) : '-'}`).join('\n'));
  }
}

/** What each talent adds to a finished tree: with everything, and with everything but this one. */
function parts(level: number, only?: string): void {
  for (const c of ['warrior', 'mage', 'ranger'] as const) for (const tree of TREES[c]) {
    if (tree.role !== 'damage' || (only && tree.id !== only)) continue;
    const full = fillTree(tree, talentPoints(level)), close = tree.id === 'briarfoot', none = output(c, level, null), all = output(c, level, tree, { close, exactly: full }), four = output(c, level, null, { foes: 4, seconds: 30 }), allFour = output(c, level, tree, { foes: 4, seconds: 30, close, exactly: full });
    console.log(`\n${tree.name} at ${level}: one +${((all / none - 1) * 100).toFixed(0)}%, four +${((allFour / four - 1) * 100).toFixed(0)}% (${none.toFixed(0)} → ${all.toFixed(0)})`);
    console.log(tree.talents.filter((t) => full[t.id]).map((t) => { const { [t.id]: _, ...rest } = full as Record<string, number>, gone = output(c, level, tree, { close, exactly: rest }); return [((all - gone) / none) * 100, `${t.id} ${full[t.id]}/${t.max}`] as const; }).sort((x, y) => y[0] - x[0]).map(([v, n]) => `   ${v.toFixed(1).padStart(6)}  ${n}`).join('\n'));
  }
}

function main(): void {
  if (process.argv[3] === 'sources') { sources(Number(process.argv[2] ?? 50), process.argv[4]); return; }
  if (process.argv[3] === 'parts') { parts(Number(process.argv[2] ?? 50), process.argv[4]); return; }
  const levels = process.argv[2] ? process.argv[2].split(',').map(Number) : [...LAB_LEVELS], what = process.argv[3] ?? 'all';
  const pct = (v: number): string => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)}%`;
  for (const level of levels) {
    console.log(`\n── level ${level}, ${talentPoints(level)} points ──`);
    if (what !== 'fight') for (const c of ['warrior', 'mage', 'ranger'] as const) {
      const none = output(c, level, null), many = output(c, level, null, { foes: 4, seconds: 30 }), near = c === 'ranger' ? output(c, level, null, { close: true }) : none;
      console.log(`${c.padEnd(8)} without talents ${none.toFixed(1)} dps, four at once ${many.toFixed(1)}`);
      for (const tree of TREES[c]) {
        if (tree.role === 'tank') { const w = survival(level, null), t = survival(level, tree); console.log(`   ${tree.name.padEnd(14)} takes ${(t * 100).toFixed(2)}% of health a second, without ${(w * 100).toFixed(2)}%: lasts ${pct(w / t - 1)}; damage ${pct(output(c, level, tree) / none - 1)}`); continue; }
        const close = tree.id === 'briarfoot', one = output(c, level, tree, { close }), four = output(c, level, tree, { foes: 4, seconds: 30, close });
        console.log(`   ${tree.name.padEnd(14)} ${one.toFixed(1)} dps ${pct(one / none - 1)}${close ? ` (as close, without: ${pct(one / near - 1)})` : ''}, four ${pct(four / many - 1)}${tree.role === 'healer' ? `, mends ${mending(level).toFixed(1)}/s, five friends ${mending(level, 60, 5).toFixed(1)}/s` : ''}`);
      }
    }
    if (what !== 'power') for (const c of ['warrior', 'mage', 'ranger'] as const) {
      console.log(`${c.padEnd(8)}`, [null, ...TREES[c]].map((t) => { const d = alone(c, level, t); return `${(t?.name ?? 'none').padEnd(13)} ${d.seconds.toFixed(1)}s ${Math.round(d.left * 100)}%${d.wins < 1 ? ` w${Math.round(d.wins * 100)}` : ''}`; }).join(' | '));
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();

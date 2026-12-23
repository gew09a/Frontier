import { pathToFileURL } from 'node:url';
import { STAT_IDS, TREES, addStats, emptyGear, fillTree, fullSet, gearStats, hashString, mulberry32, talentPoints, type ClassId, type EnemyId, type GearRole, type ItemStats, type WornGear } from '@frontier/shared';
import { recalcStats, setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { createArena, emptyField, type Arena } from './arena.ts';
import { CARELESS, GOOD, PLAY, type Role, type Skill } from './rotations.ts';

/**
 * Balance lab: plays the real simulation at high speed with simple rotations and prints how long
 * fights take and what they cost. Run: npx tsx tests/bots/balance.ts
 */
export interface Duel { kills: number; seconds: number; hpLeft: number; worstHp: number }

const RANGED_START: Record<ClassId, number> = { warrior: 9, mage: 13, ranger: 13 };
const LIMIT_MS = 180_000;

const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);

/** `enemyLevel`: when it differs from the player's. */
export interface Style { play?: (typeof PLAY)[ClassId]; distance?: number; enemyLevel?: number }

/** Many fights with different dice; averages over the won ones. */
export function duel(classId: ClassId, enemy: EnemyId, skill: Skill, runs = 40, level?: number, { play = PLAY[classId], distance = RANGED_START[classId], enemyLevel = level }: Style = {}): Duel {
  const seconds: number[] = [], hp: number[] = [];
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy, x: 0, z: 0, roam: 0, respawnMs: 1e9, ...(enemyLevel ? { level: enemyLevel } : {}) }]), seed);
    const e = a.enemy(enemy);
    const s = a.join(classId, 0, distance);
    if (level) {
      dress(s.p, level);
      setLevel(a.zone, s.p, level);
    }
    const role: Role = { target: () => (e.state === 'dead' ? null : e) };
    let from = 0;
    a.run(LIMIT_MS, () => {
      play(a, s, role, skill);
      if (from === 0 && (s.p.casting || a.events('fire').length > 0)) from = a.now;
      return e.state === 'dead' || s.p.state === 'dead';
    });
    if (e.state !== 'dead') { hp.push(0); continue; }
    seconds.push((a.now - from) / 1000);
    hp.push(s.p.hp / s.p.stats.maxHp);
  }
  return { kills: seconds.length / runs, seconds: mean(seconds), hpLeft: mean(hp.filter((h) => h > 0)), worstHp: Math.min(...hp) };
}

/** So many outfits make an average one. */
const DRAWS = 40;
const averages = new Map<string, WornGear>();
/**
 * What someone of that level would typically wear: uncommon things of their own level in every place, the average of many
 * outfits as they are found. Not one outfit: a lab that draws one measures who was lucky, and one made with every die at a
 * half rounds all small pieces the same way. The whole sum sits on the chest, which nothing in a fight can tell.
 */
export function dress(p: PlayerEntity, level: number, role: GearRole = 'damage'): void {
  const key = `${p.classId}:${level}:${role}`;
  let gear = averages.get(key);
  if (!gear) {
    const sum: ItemStats = {};
    let worn = emptyGear();
    for (let i = 0; i < DRAWS; i++) {
      worn = fullSet(p.classId, level, 'uncommon', mulberry32(hashString(`${key}:${i}`)), (place) => place, { role });
      addStats(sum, gearStats(Object.values(worn)));
    }
    for (const k of STAT_IDS) if (sum[k]) sum[k] = Math.round(sum[k]! / DRAWS);
    for (const item of Object.values(worn)) if (item) item.stats = item.slot === 'chest' ? sum : {};
    averages.set(key, gear = worn);
  }
  p.inv = { ...p.inv, gear: { ...gear } };
}

/**
 * What each class brings to a group: somebody who holds, somebody who mends, somebody who shoots.
 * Mending is a talent. Below the level of the first one the healer is lent it, or there would be none.
 */
const GROUP_TREE: Record<ClassId, number> = { warrior: 0, mage: 2, ranger: 0 };
export function fitForGroup(p: PlayerEntity): void {
  const points = talentPoints(p.level);
  p.talents = points > 0 ? fillTree(TREES[p.classId][GROUP_TREE[p.classId]]!, points) : p.classId === 'mage' ? { learn_mend: 1 } : p.talents;
  p.build = { ...p.build, talents: p.talents, known: { ...p.build.known, ...(p.classId === 'mage' ? { arcane_mend: 1 } : {}) } };
  if (points > 0) refreshBuild(p);
}

export interface Raid { wins: number; seconds: number; deaths: number }

export interface RaidSetup {
  boss?: EnemyId;
  /** Of the boss and the party; the party wears typical gear. Undefined = the boss's own level, a naked level 1 party. */
  level?: number;
  /** First one tanks, mages keep everybody standing. */
  party?: readonly ClassId[];
}

/** A group against a boss. Default: warrior, mage and ranger against the champion. */
export function raid(skill: Skill, runs = 30, { boss: id = 'champion', level, party: classes = ['warrior', 'mage', 'ranger'] }: RaidSetup = {}): Raid {
  const seconds: number[] = [];
  let deaths = 0, wins = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy: id, x: 0, z: 0, roam: 0, respawnMs: 1e9, ...(level ? { level } : {}) }]), seed);
    const boss = a.enemy(id);
    const party = classes.map((c, i) => a.join(c, i === 0 ? 0 : (i % 2 ? 1 : -1) * (3 + i), i === 0 ? 6 : 17));
    for (const s of party) { if (level) { dress(s.p, level); setLevel(a.zone, s.p, level); } fitForGroup(s.p); if (level) recalcStats(s.p); }
    // Adds first, then the boss. The tank stays on the boss.
    const add = () => [...a.zone.enemies.values()].find((e) => e.summoner === boss.id && e.state !== 'dead') ?? null;
    const bossUp = () => (boss.state === 'dead' ? null : boss);
    const pulled = () => boss.state === 'combat';
    const from = a.now;
    a.run(LIMIT_MS * 2, () => {
      party.forEach((s, i) => {
        if (i > 0 && !(pulled() && a.now - from > 2500)) return;
        PLAY[classes[i]!](a, s, i === 0 ? { target: bossUp, tank: true } : { target: () => add() ?? bossUp(), friends: () => party }, skill);
      });
      return boss.state === 'dead' || party.every((s) => s.p.state === 'dead') || (a.now - from > 6000 && !pulled());
    });
    deaths += party.filter((s) => s.p.state === 'dead').length;
    if (boss.state === 'dead') { wins++; seconds.push((a.now - from) / 1000); }
  }
  return { wins: wins / runs, seconds: mean(seconds), deaths: deaths / runs };
}

function punchingBag(classId: ClassId, seed: number): { a: Arena; run(ms: number, stop?: () => boolean): void; dealt(): number; s: ReturnType<Arena['join']> } {
  const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]), seed);
  const e = a.enemy('skirmisher');
  e.stats = { ...e.stats, maxHp: 1e9 };
  e.hp = 1e9;
  e.def = { ...e.def, abilities: [], speed: 0, auto: { ...e.def.auto, range: 50, intervalMs: 1700 }, leashRadius: 1e9 };
  const s = a.join(classId, 0, classId === 'warrior' ? 2.4 : 16);
  s.p.god = true;
  return {
    a, s,
    run: (ms, stop) => a.run(ms, () => { PLAY[classId](a, s, { target: () => e }, GOOD); return stop?.() ?? false; }),
    dealt: () => 1e9 - e.hp,
  };
}

/** Sustained single-target damage over a typical fight length. */
export function dps(classId: ClassId, seconds = 30, runs = 20): number {
  return mean(Array.from({ length: runs }, (_, i) => {
    const b = punchingBag(classId, i + 1);
    b.run(seconds * 1000);
    return b.dealt() / seconds;
  }));
}

/** Seconds of non-stop nuking until a mage cannot afford the next spell. */
export function manaSeconds(): number {
  const b = punchingBag('mage', 1);
  const from = b.a.now;
  b.run(120_000, () => b.s.p.self.res < 9 && !b.s.p.casting);
  return (b.a.now - from) / 1000;
}

function main(): void {
  const row = (name: string, target: string, value: string): void => console.log(`${name.padEnd(34)} ${target.padEnd(26)} ${value}`);
  const show = (d: Duel): string => (d.kills === 0 ? 'always dies' : `${d.seconds.toFixed(1)} s, ${Math.round(d.hpLeft * 100)}% HP left (worst ${Math.round(d.worstHp * 100)}%)${d.kills < 1 ? `, wins ${Math.round(d.kills * 100)}%` : ''}`);
  const classes: ClassId[] = ['warrior', 'mage', 'ranger'];
  console.log('\nLevel 1, no gear\n');
  for (const c of classes) row(`${c} vs skirmisher`, '6-10 s, >45% HP', show(duel(c, 'skirmisher', GOOD)));
  for (const c of classes) row(`${c} vs cultist`, '5-9 s', show(duel(c, 'cultist', GOOD)));
  for (const c of classes) row(`${c} vs brute, dodging`, '18-30 s, survives', show(duel(c, 'brute', GOOD)));
  for (const c of classes) row(`${c} vs brute, careless`, 'dies', show(duel(c, 'brute', CARELESS)));
  for (const c of classes) row(`${c} vs champion`, 'dies', show(duel(c, 'champion', GOOD, 20)));
  const good = raid(GOOD), bad = raid(CARELESS);
  row('trio vs champion, mechanics', '45-90 s, wins', `${good.seconds.toFixed(1)} s, wins ${Math.round(good.wins * 100)}%, ${good.deaths.toFixed(1)} deaths`);
  row('trio vs champion, careless', 'wipes', `wins ${Math.round(bad.wins * 100)}%, ${bad.deaths.toFixed(1)} deaths`);
  const [w, m, r] = classes.map((c) => dps(c)) as [number, number, number];
  row('dps warrior / mage / ranger', 'ranger = mage = 1.1x war.', `${w.toFixed(1)} / ${m.toFixed(1)} / ${r.toFixed(1)}  (mage ${(m / w).toFixed(2)}x, ranger ${(r / w).toFixed(2)}x)`);
  row('mage mana, full burn', '25-40 s', `${manaSeconds().toFixed(1)} s`);
  console.log('\nEven-level skirmisher in typical gear: fights must not stretch or collapse with level\n');
  for (const level of [5, 10, 20]) for (const c of classes) row(`${c}, level ${level}`, '5-12 s', show(duel(c, 'skirmisher', GOOD, 15, level)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();

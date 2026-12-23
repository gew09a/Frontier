import { pathToFileURL } from 'node:url';
import { MAX_LEVEL, TICK_MS, TREES, xpToNext, type ClassId, type EnemySpawn } from '@frontier/shared';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { createArena, emptyField, type SimPlayer } from './arena.ts';
import { dress } from './balance.ts';
import { playGreedy } from './greedy.ts';
import { GOOD, PLAY } from './rotations.ts';
import { prepare } from './talentLab.ts';

/**
 * How long is the road to the level cap? Plays the real simulation: a field of enemies of the
 * player's own level, and somebody who does nothing but walk up to the next one, fight, loot and
 * rest. Quests will shorten this. Run: npx tsx tests/bots/leveling.ts
 */
const REACH: Record<ClassId, number> = { warrior: 9, mage: 18, ranger: 20 };
/** Rest below this share of health, until the other. */
const REST_AT = 0.5, RESTED = 0.9;
const LOOT_REACH = 3.5;

/** Two thirds skirmishers, one third cultists, about as dense as the Proving Field. */
function camp(level: number): EnemySpawn[] {
  const spawns: EnemySpawn[] = [];
  for (let i = 0; i < 25; i++) spawns.push({ enemy: i % 3 === 2 ? 'cultist' : 'skirmisher', x: ((i % 5) - 2) * 15, z: (Math.floor(i / 5) - 2) * 15, roam: 2, level: Math.max(level, i % 3 === 2 ? 2 : 1) });
  return spawns;
}

export interface Pace { xpPerHour: number; killsPerHour: number; deaths: number }

export function grind(classId: ClassId, level: number, minutes: number, seed = 1): Pace {
  const a = createArena(emptyField(camp(level)), seed);
  const s = a.join(classId, 0, 45);
  // Up to level 10 the few first buttons, from there on everything their trainer and their talents gave them.
  const grown = level > 10;
  if (grown) prepare(a, s, level, TREES[classId][classId === 'mage' ? 0 : 1]!); else { dress(s.p, level); setLevel(a.zone, s.p, level); }
  let xp = 0, kills = 0, deaths = 0;
  let foe: EnemyEntity | null = null, corpse: EnemyEntity | null = null, resting = false;
  const far = (e: EnemyEntity): number => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
  a.run(minutes * 60_000, () => {
    for (const e of a.log) if (e.e === 'xp') { xp += e.amt; kills++; }
    // The rotation searches the log every tick, and nobody here needs yesterday's.
    (a.log as unknown[]).length = 0;
    s.p.self.xp = 0;
    if (s.p.state === 'dead') { deaths++; foe = corpse = null; s.do({ t: 'respawn' }); return false; }
    if (foe?.state === 'dead') { corpse = foe.loot?.has(s.p.id) ? foe : null; foe = null; }
    // Whoever is already biting comes first.
    const attacker = [...a.zone.enemies.values()].filter((e) => e.state === 'combat' && e.target === s.p.id).sort((x, y) => far(x) - far(y))[0];
    foe = attacker ?? foe;
    const health = s.p.hp / s.p.stats.maxHp;
    if (!foe) {
      if (corpse?.loot?.has(s.p.id)) { if (far(corpse) > LOOT_REACH) walk(s, corpse); else { s.halt(); s.do({ t: 'loot', id: corpse.id }); s.p.inv = { ...s.p.inv, bag: [] }; } return false; }
      resting = resting ? health < RESTED : health < REST_AT;
      if (resting) { s.halt(); return false; }
      foe = [...a.zone.enemies.values()].filter((e) => e.state !== 'dead').sort((x, y) => far(x) - far(y))[0] ?? null;
      if (!foe) { s.halt(); return false; }
    }
    const target = foe;
    if (far(target) > REACH[classId] && !s.p.casting) walk(s, target);
    else if (!grown) PLAY[classId](a, s, { target: () => target }, GOOD);
    else { playGreedy(a, s, target); if (classId !== 'mage' && far(target) > 2.6 && !s.p.casting) walk(s, target); else s.halt(); }
    return false;
  });
  const perHour = 60 / minutes;
  return { xpPerHour: xp * perHour, killsPerHour: kills * perHour, deaths };
}

function walk(s: SimPlayer, e: EnemyEntity): void {
  s.input.yaw = Math.atan2(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
  s.walkTo(e.move.x, e.move.z);
}

export interface Road { hours: number; perLevel: { level: number; minutes: number; kills: number }[]; deaths: number }

/** Measured at a few levels, interpolated between them. */
export function timeToCap(classId: ClassId, minutes = 6, samples: readonly number[] = [1, 4, 8, 12, 20, 30, 40, 49]): Road {
  const paces = samples.map((level) => ({ level, ...grind(classId, level, minutes, level) }));
  const between = (level: number, of: (p: (typeof paces)[number]) => number): number => {
    const i = Math.max(1, paces.findIndex((p) => p.level >= level));
    const [a, b] = [paces[i - 1]!, paces[i]!];
    return of(a) + ((of(b) - of(a)) * (level - a.level)) / (b.level - a.level);
  };
  const perLevel: Road['perLevel'] = [];
  for (let level = 1; level < MAX_LEVEL; level++) {
    const hours = xpToNext(level) / between(level, (p) => p.xpPerHour);
    perLevel.push({ level, minutes: hours * 60, kills: hours * between(level, (p) => p.killsPerHour) });
  }
  return { hours: perLevel.reduce((sum, l) => sum + l.minutes, 0) / 60, perLevel, deaths: paces.reduce((n, p) => n + p.deaths, 0) };
}

function main(): void {
  console.log(`\nSolo, killing only, same-level enemies in uncommon gear (${1000 / TICK_MS} ticks/s simulation)\n`);
  const roads = (['warrior', 'mage', 'ranger'] as const).map((c) => ({ c, ...timeToCap(c) }));
  console.log(`level    xp needed   ${roads.map((r) => `${r.c.padEnd(18)}`).join('')}`);
  for (let i = 0; i < MAX_LEVEL - 1; i++) console.log(`${String(i + 1).padStart(2)} -> ${String(i + 2).padStart(2)} ${String(xpToNext(i + 1)).padStart(9)}   ${roads.map((r) => `${r.perLevel[i]!.minutes.toFixed(1).padStart(5)} min ${r.perLevel[i]!.kills.toFixed(0).padStart(4)} k `.padEnd(18)).join('')}`);
  console.log(`\ntime to ${MAX_LEVEL}:           ${roads.map((r) => `${r.hours.toFixed(1)} h`.padEnd(18)).join('')}\n`);
  if (roads.some((r) => r.deaths > 0)) console.log(`deaths while measuring: ${roads.map((r) => `${r.c} ${r.deaths}`).join(', ')}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();

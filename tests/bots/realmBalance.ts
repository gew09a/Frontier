import { pathToFileURL } from 'node:url';
import { ENEMIES, LESSONS, enemyFrom, gearFor, startingKnown, type ClassId, type EnemyDef, type EnemyDraft, type EnemyId } from '@frontier/shared';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { refreshKnown } from '../../packages/server/src/world/vale/training.ts';
import { createArena, emptyField } from './arena.ts';
import { CARELESS, GOOD, PLAY, type Skill } from './rotations.ts';

/**
 * Every kind of enemy a region can order (realm/archetypes.ts) against each class in ordinary gear of the same level.
 * Run: npx tsx tests/bots/realmBalance.ts [levels, 8,14,20,...]
 */
const CLASSES3 = ['warrior', 'mage', 'ranger'] as const;
const draft = (kind: EnemyDraft['kind'], abilities: string[], more: Partial<EnemyDraft> = {}): Omit<EnemyDraft, 'level'> => ({ name: 'Test', kind, body: 'wolf', abilities, carries: 'none', ...more });
export const SAMPLES: Readonly<Record<string, Omit<EnemyDraft, 'level'>>> = {
  fighter: draft('fighter', ['e_lunge', 'e_dirty_cut']), swift: draft('swift', ['e_hamstring']), brute: draft('brute', ['e_bone_cleave'], { hide: 'mail' }), archer: draft('archer', ['e_loose', 'e_piercing_shot']), caster: draft('caster', ['e_grave_bolt', 'e_grave_grasp'], { hide: 'bare' }),
  swarm: draft('swarm', []), elite: draft('brute', ['e_ground_slam', 'e_bone_cleave'], { rank: 'elite', hide: 'mail', scale: 1.4 }), champion: draft('fighter', ['e_sweeping_blade', 'e_ground_slam', 'e_dread_bolt'], { rank: 'champion', hide: 'mail', scale: 1.5 }),
};

export function dress(p: PlayerEntity, level: number): void {
  const piece = (slot: 'weapon' | 'chest' | 'trinket') => gearFor({ slot, ilvl: level, rarity: 'uncommon' }, p.classId, `lab:${slot}`);
  p.inv = { ...p.inv, gear: { weapon: piece('weapon'), armor: piece('chest'), trinket: piece('trinket') } };
  const known: Record<string, number> = { ...startingKnown(p.classId) };
  for (const l of LESSONS[p.classId]) if (l.level <= level) known[l.abil] = Math.max(known[l.abil] ?? 0, l.rank);
  p.skills = known;
  refreshKnown(p);
}

export interface Outcome { wins: number; seconds: number; hpLeft: number }
const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
export function duel(party: readonly ClassId[], foes: readonly EnemyDef[], level: number, skill: Skill, runs = 16): Outcome {
  const seconds: number[] = [], hp: number[] = [];
  for (const f of foes) (ENEMIES as Record<string, EnemyDef>)[f.id] = f;
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField(foes.map((f, i) => ({ enemy: f.id, x: i * 2.2, z: (i % 2) * 1.5, roam: 0, respawnMs: 1e9, level: f.level }))), seed);
    const crew = party.map((c, i) => { const s = a.join(c, (i % 2 ? 1 : -1) * i * 2.5, i === 0 && c === 'warrior' ? 9 : 16); dress(s.p, level); setLevel(a.zone, s.p, level); return s; });
    const enemies = () => [...a.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.hp > 0), pick = () => enemies().sort((x, y) => x.hp - y.hp)[0] ?? null, from = a.now;
    a.run(240_000, () => {
      crew.forEach((s, i) => { if (s.p.state !== 'dead' && (i === 0 || a.now - from > 2500)) PLAY[party[i]!](a, s, party.length > 1 ? (i === 0 ? { target: pick, tank: true } : { target: pick, friends: () => crew }) : { target: pick }, skill); });
      return enemies().length === 0 || crew.every((s) => s.p.state === 'dead');
    });
    if (enemies().length === 0) { seconds.push((a.now - from) / 1000); hp.push(mean(crew.filter((s) => s.p.state !== 'dead').map((s) => s.p.hp / s.p.stats.maxHp))); }
  }
  return { wins: seconds.length / runs, seconds: mean(seconds), hpLeft: mean(hp) };
}
export const sample = (name: string, level: number): EnemyDef => ({ ...enemyFrom('hollowdown', `lab_${name}`, { ...SAMPLES[name]!, level }), id: `hollowdown:lab_${name}` as EnemyId });

const show = (o: Outcome): string => (o.wins === 0 ? 'dies' : `${o.seconds.toFixed(1).padStart(5)}s ${String(Math.round(o.hpLeft * 100)).padStart(3)}%${o.wins < 1 ? ` w${Math.round(o.wins * 100)}` : ''}`).padEnd(17);
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const levels = (process.argv[2] ?? '6,8,14,20,30,40,50').split(',').map(Number);
  for (const l of levels) {
    console.log(`\nlevel ${l}`.padEnd(24) + CLASSES3.map((c) => c.padEnd(17)).join('') + 'careless'.padEnd(17));
    for (const n of Object.keys(SAMPLES)) console.log(n.padEnd(23) + CLASSES3.map((c) => show(duel([c], [sample(n, l)], l, GOOD, 8))).join('') + show(duel(['warrior'], [sample(n, l)], l, CARELESS, 8)));
    console.log('two fighters'.padEnd(23) + CLASSES3.map((c) => show(duel([c], [sample('fighter', l), sample('swift', l)], l, GOOD, 8))).join(''));
    console.log('champion, three of them'.padEnd(23) + ' ' + show(duel(CLASSES3, [sample('champion', l)], l, GOOD, 6)));
  }
}

import type { RegionId } from '../continent/api.ts';
import { MAX_LEVEL } from '../constants.ts';
import { xpToNext } from '../ladder.ts';
import type { EnemyDef, EnemyId } from '../data/enemies.ts';
import type { EnemyDraft, FightKind } from './draft.ts';
import { realmId } from './ids.ts';

/**
 * How strong an enemy is, from its level, its rank and the way it fights. Authors never write hit points.
 *
 * Measured, not guessed: `npx tsx tests/bots/realmBalance.ts` lets each class in ordinary gear of its level fight
 * every kind. One normal enemy lasts 6 to 9 seconds and costs a fifth to a third of one's health; an elite is a
 * serious fight alone; a champion wants a friend, or a few levels more. The curves are straight lines, as the
 * players' are. What talents add on top is answered in `enemyStats`, for all enemies alike.
 */
const HP = { at: 26, per: 57 }, POWER = { at: 6, per: 3.8 };
const hpAt = (level: number): number => HP.at + HP.per * level;
const powerAt = (level: number): number => POWER.at + POWER.per * level;

type Shape = Pick<EnemyDef, 'speed' | 'chaseSpeed' | 'radius' | 'aggroRadius' | 'assistRadius' | 'preferredRange' | 'abilityGapMs'> & { hp: number; power: number; armor: number; auto: Omit<EnemyDef['auto'], 'school'> };
const KINDS: Readonly<Record<FightKind, Shape>> = {
  fighter: { hp: 1, power: 1, armor: 24, speed: 4.2, chaseSpeed: 7.4, radius: 0.5, aggroRadius: 7, assistRadius: 6, preferredRange: 2.1, abilityGapMs: [1400, 2700], auto: { range: 2.8, intervalMs: 1700, base: 2, coeff: 0.6, impactDelayMs: 240 } },
  swift: { hp: 0.86, power: 1, armor: 10, speed: 5, chaseSpeed: 7.8, radius: 0.5, aggroRadius: 7.5, assistRadius: 8, preferredRange: 1.9, abilityGapMs: [1800, 3300], auto: { range: 2.6, intervalMs: 1450, base: 1.5, coeff: 0.55, impactDelayMs: 200 } },
  brute: { hp: 1.15, power: 1.06, armor: 34, speed: 3.4, chaseSpeed: 7, radius: 0.75, aggroRadius: 6.5, assistRadius: 3, preferredRange: 2.5, abilityGapMs: [1900, 3200], auto: { range: 3.4, intervalMs: 2400, base: 4, coeff: 0.76, impactDelayMs: 360 } },
  archer: { hp: 0.9, power: 0.98, armor: 14, speed: 4.2, chaseSpeed: 7.3, radius: 0.5, aggroRadius: 10, assistRadius: 6, preferredRange: 14, abilityGapMs: [600, 1300], auto: { range: 2.7, intervalMs: 2100, base: 1, coeff: 0.35, impactDelayMs: 240 } },
  caster: { hp: 0.92, power: 0.92, armor: 6, speed: 3.8, chaseSpeed: 7.1, radius: 0.5, aggroRadius: 9, assistRadius: 6, preferredRange: 12.5, abilityGapMs: [600, 1300], auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.35, impactDelayMs: 250 } },
  swarm: { hp: 0.36, power: 0.55, armor: 4, speed: 5.2, chaseSpeed: 7.6, radius: 0.38, aggroRadius: 8, assistRadius: 9, preferredRange: 1.6, abilityGapMs: [2200, 4200], auto: { range: 2.2, intervalMs: 1500, base: 1, coeff: 0.5, impactDelayMs: 180 } },
};
const HIDES = { bare: -10, leather: 0, mail: 14, stone: 26 } as const;

/** What a rank adds. A champion's own blows are weaker: its abilities do the work, and there is somebody to step out of them. */
const RANKS: Readonly<Record<EnemyDef['rank'], { hp: number; power: number; armor: number; xp: number; loot: string; respawnMs: number; leash: number; aggro: number; gap: number }>> = {
  normal: { hp: 1, power: 1, armor: 0, xp: 1, loot: 'common', respawnMs: 240_000, leash: 32, aggro: 0, gap: 1 },
  elite: { hp: 2.3, power: 0.95, armor: 8, xp: 2.6, loot: 'elite', respawnMs: 420_000, leash: 34, aggro: 0, gap: 1.05 },
  champion: { hp: 3.9, power: 0.5, armor: 12, xp: 6, loot: 'champion', respawnMs: 600_000, leash: 42, aggro: 2, gap: 1.1 },
  boss: { hp: 9, power: 0.8, armor: 16, xp: 14, loot: 'boss', respawnMs: 900_000, leash: 46, aggro: 3, gap: 1.1 },
};

/**
 * Whom one can take on at once. Measured with every class from level eleven on (docs/fen-hour.md): one of one's own level costs a third of
 * one's health, and two together are more than anybody is a match for. So a fight is one of them, or up to three of the small ones; and
 * whoever sets people down in the open asks here how many of them may come together (cell.ts, open.ts, alone.ts, and scenes on the server).
 */
const LITTER = 3;
export function fightsOf<T>(who: readonly T[], small: (one: T) => boolean): T[][] {
  const out = who.filter((o) => !small(o)).map((o) => [o]), little = who.filter(small);
  for (let i = 0; i < little.length; i += LITTER) out.push(little.slice(i, i + LITTER));
  return out;
}
/** So many fights in one place are a camp, and that is for two: it stays together, and a quest that leads into it says so (author.ts). */
export const CROWD = 3;

/** Experience a level takes. The last one has no next: it counts like the one before. */
export const levelCost = (level: number): number => xpToNext(Math.min(MAX_LEVEL - 1, level));
/** Kills it takes for a level if one did nothing else: 75 at the beginning of the road, 180 from the middle on. */
const killsPerLevel = (level: number): number => Math.min(180, 75 + Math.max(0, level - 8) * 6.2);
/** `xpForKill` multiplies with the level by itself; what stands here is without it. */
const xpAt = (level: number): number => levelCost(level) / killsPerLevel(level) / (1 + 0.12 * (level - 1));

/** They own nothing. Now and then something somebody else owned is found inside. */
const ANIMALS: ReadonlySet<string> = new Set([
  'boar', 'wolf', 'snow_wolf', 'greymaw', 'bear', 'ram', 'stag', 'elder_stag', 'mammoth', 'giant_ape', 'hyena', 'quillmane', 'boat_crab', 'crab_giant', 'spinner', 'spiderling', 'silkmother', 'beetle', 'moth_giant',
  'frog_giant', 'serpent_giant', 'mirejaw', 'bat_swarm', 'carrion_bird', 'roc', 'marchwing',
]);
const lootOf = (d: EnemyDraft): string => d.loot ?? (d.kind === 'swarm' ? 'none' : (d.rank ?? 'normal') === 'normal' && ANIMALS.has(d.body) ? 'scant' : RANKS[d.rank ?? 'normal'].loot);
const round = (v: number, step: number): number => Math.round(v / step) * step;

export function enemyFrom(region: RegionId, name: string, d: EnemyDraft): EnemyDef {
  const k = KINDS[d.kind], rank = RANKS[d.rank ?? 'normal'], tough = (d.tough ?? 1) * k.hp * rank.hp, fierce = (d.fierce ?? 1) * k.power * rank.power, scale = d.scale ?? 1, big = Math.max(1, scale);
  return {
    id: realmId(region, name) as EnemyId, name: d.name, ...(d.title ? { title: d.title } : {}), rank: d.rank ?? 'normal', level: d.level, body: d.body, ...(d.tint ? { tint: d.tint } : {}), scale,
    hp: Math.round(hpAt(d.level) * tough), hpPerLevel: round(HP.per * tough, 0.1), power: round(powerAt(d.level) * fierce, 0.1), powerPerLevel: round(POWER.per * fierce, 0.01),
    armor: Math.max(0, k.armor + rank.armor + HIDES[d.hide ?? 'leather'] + 6 * (d.level - 5)), speed: d.speed ?? k.speed, chaseSpeed: d.chase ?? k.chaseSpeed, radius: round(k.radius * big, 0.05),
    aggroRadius: k.aggroRadius + rank.aggro, assistRadius: d.rank === undefined || d.rank === 'normal' ? k.assistRadius : 0, ...(d.kind === 'swarm' ? { small: true as const } : {}), leashRadius: rank.leash, respawnMs: rank.respawnMs, preferredRange: k.preferredRange < 5 ? round(k.preferredRange + (big - 1) * 0.9, 0.1) : k.preferredRange,
    auto: { ...k.auto, range: round(k.auto.range + (big - 1) * 1.6, 0.1), school: d.school ?? 'physical' }, abilities: [...d.abilities], abilityGapMs: [Math.round(k.abilityGapMs[0] * rank.gap), Math.round(k.abilityGapMs[1] * rank.gap)],
    ...(d.rank === 'champion' || d.rank === 'boss' ? { stunImmune: true, crowd: 1 } : {}),
    xp: Math.max(1, Math.round(xpAt(d.level) * rank.xp * (d.kind === 'swarm' ? 0.3 : 1))), loot: lootOf(d), spoils: d.carries,
  };
}

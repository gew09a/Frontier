import type { EnemyDef } from '../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef } from '../data/types.ts';
import { overHere } from '../frontline/worth.ts';
import { enemyFrom } from '../realm/archetypes.ts';
import type { AbilityDraft, EnemyDraft } from '../realm/draft.ts';

/**
 * The three bosses of the field as the tables of all enemies want them: bodies and blows that exist already, put together anew. None of them
 * has abilities of its own choice: what they do and when is a timetable (bosses.ts), so that a group can learn it. Only in The Crossing.
 */
export type ProvingFoeId = `proving:${string}`;

const drafts = {
  golem: { name: 'Stone Golem', kind: 'brute', rank: 'boss', level: 12, body: 'stone_elemental', scale: 2.1, abilities: [], hide: 'stone', carries: 'none', loot: 'none' },
  warchief: { name: 'Vhar Warchief', kind: 'fighter', rank: 'boss', level: 12, body: 'commander', scale: 1.7, tint: ['#7d2a20', 0.35], abilities: [], hide: 'mail', carries: 'none', loot: 'none' },
  storm: { name: 'Storm Elemental', kind: 'fighter', rank: 'boss', level: 12, body: 'storm_elemental', scale: 2, abilities: [], school: 'arcane', hide: 'bare', carries: 'none', loot: 'none', speed: 3.4 },
} as const satisfies Readonly<Record<string, EnemyDraft>>;
export type BossId = keyof typeof drafts;

/** How hard the plain blow of each is: the golem asks for somebody who holds, the storm hardly does. */
const SWINGS: Readonly<Record<BossId, number>> = { golem: 1.9, warchief: 1.15, storm: 0.55 };
export const PROVING_ENEMIES = Object.fromEntries((Object.entries(drafts) as [BossId, EnemyDraft][]).map(([k, d]) => {
  const e = overHere(enemyFrom('cinderlands', `proving:${k}`, d));
  return [e.id, { ...e, auto: { ...e.auto, coeff: SWINGS[k] } }];
})) as Readonly<Record<ProvingFoeId, EnemyDef>>;

const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false, target: 'none' } as const, EVERYBODY = { k: 'aroundSelf', r: 130, maxTargets: 40 } as const;
/** `maxRange`: where his target has to be for it to make sense. */
const when = (maxRange: number): EnemyAbilityDef['ai'] => ({ minRange: 0, maxRange, weight: 0 });
const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  // ── Stone Golem ──
  /** Whoever holds him takes it, and everybody else stands somewhere else. */
  'proving:fist': { ...base, like: 'e_heavy_blow', name: 'Stone Fist', school: 'physical', area: { k: 'frontCone', r: 9, angle: 1.7, maxTargets: 40 }, range: 9, castMs: 1900, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.9 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: 1.7 }, at: 'self' }, ai: when(6) },
  /** Breaks the armor of whoever he is at: two have to take turns. */
  'proving:crush': { ...base, like: 'e_sweeping_blade', name: 'Crush', school: 'physical', target: 'enemy', area: { k: 'single' }, range: 8, castMs: 1500, cooldownMs: 0, effects: [{ t: 'damage', base: 8, coeff: 1.6 }, { t: 'aura', aura: 'proving:broken', on: 'target' }], fx: { cast: 'bash', tier: 'large' }, ai: when(6) },
  /** Nobody gets out of this one: it has to be mended. */
  'proving:quake': { ...base, like: 'e_ground_slam', name: 'Earthquake', school: 'nature', area: EVERYBODY, range: 0, castMs: 1800, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 1.25 }], fx: { cast: 'slam', tier: 'large' }, ai: when(200) },
  'proving:rocks': { ...base, like: 'e_rockfall', name: 'Rockfall', school: 'physical', area: { k: 'aroundTarget', r: 3.6, maxTargets: 40 }, range: 130, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.2 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3.6 }, at: 'target' }, ai: when(200) },
  /** To be broken off. If nobody does, a part of the work was for nothing. */
  'proving:mend': { ...base, like: 'e_mend', name: 'Mend Stone', school: 'nature', area: { k: 'single' }, range: 0, castMs: 3200, cooldownMs: 0, interruptible: true, effects: [{ t: 'aura', aura: 'proving:mending', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: when(200) },
  // ── Vhar Warchief ──
  'proving:cleave': { ...base, like: 'e_sweeping_blade', name: 'Cleave', school: 'physical', area: { k: 'frontCone', r: 8, angle: 2, maxTargets: 40 }, range: 8, castMs: 1600, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.3 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 8, angle: 2 }, at: 'self' }, ai: when(6) },
  'proving:call': { ...base, like: 'e_rally', name: 'Call for Help', school: 'physical', area: { k: 'single' }, range: 0, castMs: 1600, cooldownMs: 0, effects: [], fx: { cast: 'shout', tier: 'large' }, ai: when(200) },
  'proving:spears': { ...base, like: 'e_volley_fire', name: 'Spear Throw', school: 'physical', area: { k: 'line', r: 42, width: 3, maxTargets: 40 }, range: 130, castMs: 1900, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.3 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'line', len: 42, width: 3 }, at: 'self' }, ai: when(200) },
  'proving:roar': { ...base, like: 'e_wail', name: 'War Shout', school: 'physical', area: EVERYBODY, range: 0, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 8, coeff: 0.9 }], fx: { cast: 'shout', tier: 'large' }, ai: when(200) },
  // ── Storm Elemental ──
  'proving:bolt': { ...base, like: 'e_eruption', name: 'Lightning Strike', school: 'arcane', area: { k: 'aroundTarget', r: 4.2, maxTargets: 40 }, range: 130, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.1 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4.2 }, at: 'target' }, ai: when(200) },
  /** Away from it... */
  'proving:clap': { ...base, like: 'e_thunderclap', name: 'Thunderclap', school: 'arcane', area: { k: 'aroundSelf', r: 9, maxTargets: 40 }, range: 0, castMs: 2300, cooldownMs: 0, effects: [{ t: 'damage', base: 12, coeff: 2.6 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 9 }, at: 'self' }, ai: when(200) },
  /** ...and right up to it. */
  'proving:eye': { ...base, like: 'e_kings_ring', name: 'Storm Ring', school: 'arcane', area: { k: 'aroundSelf', r: 27, maxTargets: 40 }, range: 0, castMs: 3600, cooldownMs: 0, effects: [{ t: 'damage', base: 12, coeff: 2.6 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 7.5, r: 27 }, at: 'self' }, ai: when(200) },
  'proving:gale': { ...base, like: 'e_volley_fire', name: 'Gale', school: 'arcane', area: { k: 'line', r: 46, width: 5, maxTargets: 40 }, range: 130, castMs: 2100, cooldownMs: 0, effects: [{ t: 'damage', base: 10, coeff: 2.1 }], fx: { cast: 'shoot', tier: 'large' }, telegraph: { shape: { k: 'line', len: 46, width: 5 }, at: 'self' }, ai: when(200) },
  'proving:static': { ...base, like: 'e_thunderclap', name: 'Static Discharge', school: 'arcane', area: EVERYBODY, range: 0, castMs: 1500, cooldownMs: 0, effects: [{ t: 'damage', base: 6, coeff: 0.7 }], fx: { cast: 'nova', tier: 'medium' }, ai: when(200) },
};
export const PROVING_ABILITIES: readonly EnemyAbilityDef[] = Object.entries(ABILITIES).map(([id, a]) => ({ ...a, id, desc: '' }));

/** While his helpers stand; and what he gets back when nobody has broken off his mending: a share of his health each second, so that it is the same for three and for twenty-five. */
export const GUARDED = 'proving:guarded', MENDING = 'proving:mending', MENDS = 0.01;
export const PROVING_AURAS: readonly AuraDef[] = [
  { id: 'proving:broken', name: 'Broken Armor', desc: 'Takes 40% more physical damage per stack.', school: 'physical', harmful: true, durationMs: 26_000, maxStacks: 5, physicalTakenMult: 1.4 },
  { id: MENDING, name: 'Mending Stone', desc: 'Regains 1% of his health every second.', school: 'nature', harmful: false, durationMs: 6000, maxStacks: 1 },
  { id: GUARDED, name: 'Guarded', desc: 'Takes 70% less damage while his helpers are alive.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.3 },
  { id: 'proving:rage', name: 'Enraged', desc: 'Deals 150% more damage. The fight has lasted too long.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageDoneMult: 2.5 },
];

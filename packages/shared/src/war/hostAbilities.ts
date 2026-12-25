import { atan } from '../exact.ts';
import type { EnemyAbilityDef, School } from '../data/types.ts';
import type { AbilityDraft } from '../realm/draft.ts';

/**
 * What the Host has been taught. Each asks for one answer, as everywhere: step out of the circle, off the
 * line, in close or far away, break it, or hurry up. The names are the Host's own words for it, and most of
 * them come from a pottery.
 */
type Effects = AbilityDraft['effects'];
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const hit = (b: number, coeff: number, aura?: string): Effects => [{ t: 'damage', base: b, coeff }, ...(aura ? [{ t: 'aura', aura, on: 'target' } as const] : [])];
const tier = (r: number): 'small' | 'medium' | 'large' => (r > 4 ? 'large' : r > 2.4 ? 'medium' : 'small');

/** A circle on the ground where the target stands. */
export const drop = (name: string, school: School, r: number, castMs: number, coeff: number, o: { aura?: string; range?: number; every?: number; cast?: AbilityDraft['fx']['cast']; min?: number } = {}): AbilityDraft => ({
  ...base, name, school, target: 'enemy', area: { k: 'aroundTarget', r, maxTargets: 20 }, range: o.range ?? 20, castMs, cooldownMs: o.every ?? 11_000, effects: hit(4, coeff, o.aura), fx: { cast: o.cast ?? 'throw', tier: tier(r) }, telegraph: { shape: { k: 'circle', r }, at: 'target' }, ai: { minRange: o.min ?? 0, maxRange: o.range ?? 20, weight: 4 },
});
/** Several circles, one after the other: keep moving. */
export const rain = (name: string, school: School, r: number, count: number, castMs: number, coeff: number, o: { every?: number; cast?: AbilityDraft['fx']['cast'] } = {}): AbilityDraft => ({
  ...base, name, school, target: 'none', area: { k: 'aroundTarget', r, maxTargets: 20 }, range: 26, castMs, cooldownMs: o.every ?? 15_000, effects: hit(4, coeff), fx: { cast: o.cast ?? 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r }, at: 'scatter', count, staggerMs: 260 }, ai: { minRange: 0, maxRange: 26, weight: 4 },
});
/** Round the one who does it. */
export const round = (name: string, school: School, r: number, castMs: number, coeff: number, o: { aura?: string; every?: number; cast?: AbilityDraft['fx']['cast'] } = {}): AbilityDraft => ({
  ...base, name, school, target: 'none', area: { k: 'aroundSelf', r, maxTargets: 20 }, range: r, castMs, cooldownMs: o.every ?? 11_000, effects: hit(5, coeff, o.aura), fx: { cast: o.cast ?? 'slam', tier: tier(r) }, telegraph: { shape: { k: 'circle', r }, at: 'self' }, ai: { minRange: 0, maxRange: r - 0.4, weight: 4 },
});
/** Hollow in the middle: go in, or go far away. */
export const ring = (name: string, school: School, inner: number, r: number, castMs: number, coeff: number, o: { aura?: string; every?: number } = {}): AbilityDraft => ({
  ...base, name, school, target: 'none', area: { k: 'aroundSelf', r, maxTargets: 20 }, range: r, castMs, cooldownMs: o.every ?? 16_000, effects: hit(6, coeff, o.aura), fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner, r }, at: 'self' }, ai: { minRange: 0, maxRange: r, weight: 4 },
});
/** Straight ahead: step aside. */
export const line = (name: string, school: School, len: number, width: number, castMs: number, coeff: number, o: { aura?: string; every?: number; rush?: number; cast?: AbilityDraft['fx']['cast'] } = {}): AbilityDraft => ({
  ...base, name, school, target: 'none', area: { k: 'frontCone', r: len, angle: Math.min(1.2, (2 * atan(width / len)) * 1.4), maxTargets: 20 }, range: len, castMs, cooldownMs: o.every ?? 11_000,
  effects: [...(o.rush ? [{ t: 'dash', dir: 'forward', distance: o.rush, seconds: 0.4, hop: 0 } as const] : []), ...hit(5, coeff, o.aura)], fx: { cast: o.cast ?? (o.rush ? 'dash' : 'swing'), tier: 'large' }, telegraph: { shape: { k: 'line', len, width }, at: 'self' }, ai: { minRange: o.rush ? 3 : 0, maxRange: len - 0.5, weight: 4 },
});
export const cone = (name: string, school: School, r: number, angle: number, castMs: number, coeff: number, o: { aura?: string; every?: number; cast?: AbilityDraft['fx']['cast']; breakable?: boolean } = {}): AbilityDraft => ({
  ...base, name, school, target: 'none', area: { k: 'frontCone', r, angle, maxTargets: 20 }, range: r, castMs, cooldownMs: o.every ?? 10_000, interruptible: o.breakable ?? false, effects: hit(5, coeff, o.aura), fx: { cast: o.cast ?? 'swing', tier: r > 6 ? 'large' : 'medium' }, telegraph: { shape: { k: 'cone', r, angle }, at: 'self' }, ai: { minRange: 0, maxRange: r - 0.4, weight: 4 },
});
/** Friends, once in a fight. */
export const call = (name: string, enemy: string, count: number, belowHp: number): AbilityDraft => ({
  ...base, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, effects: [{ t: 'summon', enemy, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
/** From a distance, and one can break it. */
export const bolt = (name: string, school: School, castMs: number, coeff: number, aura?: string): AbilityDraft => ({
  ...base, name, school, target: 'enemy', area: { k: 'single' }, range: 20, castMs, cooldownMs: 0, projectileSpeed: 19, interruptible: true, effects: hit(4, coeff, aura), fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 },
});

const list: Readonly<Record<string, AbilityDraft>> = {
  // ── The ranks ──
  h_shield_shove: { ...base, name: 'Shoulder', school: 'physical', target: 'enemy', area: { k: 'single' }, range: 7, castMs: 0, cooldownMs: 12_000, impactDelayMs: 300, effects: [{ t: 'dash', dir: 'forward', distance: 4.5, seconds: 0.3, hop: 0 }, { t: 'damage', base: 3, coeff: 0.6 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 3, maxRange: 7, weight: 3 } },
  h_pike: line('Pike Drill', 'physical', 7, 1.8, 1200, 1.4, { every: 9500 }),
  h_fire_pot: drop('Fire Pot', 'fire', 2.5, 1300, 1.25, { aura: 'searing', range: 19, min: 3, every: 9000 }),
  h_quarrel: { ...base, name: 'Quarrel', school: 'physical', target: 'enemy', area: { k: 'single' }, range: 22, castMs: 1500, cooldownMs: 0, projectileSpeed: 34, effects: hit(4, 1.1), fx: { cast: 'shoot', tier: 'small' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  h_whip: line('Whip', 'physical', 9, 1.6, 1000, 1.1, { aura: 'hamstrung', every: 9000 }),
  h_brand: cone('Branding Iron', 'fire', 4.8, 1.4, 1400, 1.6, { aura: 'searing', every: 9500 }),
  h_ember: bolt('Live Ember', 'fire', 1900, 1.15, 'searing'),
  h_wet_clay: drop('Wet Clay', 'physical', 3, 1500, 0.5, { aura: 'netted', every: 15_000 }),
  // ── Their betters ──
  h_open_door: ring('Kiln Door', 'fire', 4, 11, 2000, 1.8, { aura: 'searing' }),
  h_shut_door: round('Shut the Door', 'fire', 6.2, 1700, 1.8, { every: 13_000, cast: 'nova' }),
  h_pot_rain: rain('Second Batch', 'fire', 2.8, 5, 1500, 1.35),
  h_press: drop('Handprint', 'physical', 4.4, 2100, 2.3, { every: 14_000, cast: 'slam' }),
  h_slag_pour: line('Slag Pour', 'fire', 15, 3.4, 1700, 1.8, { aura: 'searing', cast: 'throw' }),
  h_call_levies: call('Fall In', 'host:levy', 2, 0.55), h_call_hounds: call('Let Them Off', 'host:hound', 3, 0.6), h_call_sparks: call('Rake It Out', 'host:spark', 4, 0.6), h_call_fired: call('Still Warm', 'host:fired_small', 2, 0.5),
};
export const HOST_ABILITY_DRAFTS = list;
export const asAbility = (id: string, a: AbilityDraft): EnemyAbilityDef => ({ ...a, id, desc: '' });

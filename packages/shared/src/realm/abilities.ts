import type { AbilityDraft } from './draft.ts';

/**
 * What enemies of any region can do, besides the abilities Briarvale and the frontier already have. An author
 * picks two or three by name. Each asks for one answer: step out of it, break it, spread out, or hurry up.
 * Base damage is small on purpose: the coefficient grows with the level, the base does not.
 */
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const circle = (r: number) => ({ k: 'aroundTarget', r, maxTargets: 20 }) as const;
const around = (r: number) => ({ k: 'aroundSelf', r, maxTargets: 20 }) as const;
const cone = (r: number, angle: number) => ({ k: 'frontCone', r, angle, maxTargets: 20 }) as const;

const list: Readonly<Record<string, AbilityDraft>> = {
  // ── Teeth and claws ──
  e_rend: { ...base, name: 'Rend', school: 'physical', target: 'enemy', area: single, range: 3.4, castMs: 0, cooldownMs: 10_000, impactDelayMs: 220,
    effects: [{ t: 'damage', base: 2, coeff: 0.55 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3.2, weight: 3 } },
  e_leap_at: { ...base, name: 'Spring', school: 'physical', target: 'enemy', area: single, range: 12, castMs: 0, cooldownMs: 10_500, impactDelayMs: 360,
    effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.36, hop: 2.6 }, { t: 'damage', base: 3, coeff: 0.7 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 4.5, maxRange: 12, weight: 4 } },
  e_trample: { ...base, name: 'Trample', school: 'physical', target: 'none', area: cone(12, 0.42), range: 12, castMs: 1300, cooldownMs: 11_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 10, seconds: 0.4, hop: 0 }, { t: 'damage', base: 6, coeff: 1.6 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'line', len: 12, width: 3.2 }, at: 'self' }, ai: { minRange: 3, maxRange: 12, weight: 4 } },
  e_sweep_round: { ...base, name: 'Sweep', school: 'physical', target: 'none', area: around(4.6), range: 4.6, castMs: 1300, cooldownMs: 9500,
    effects: [{ t: 'damage', base: 5, coeff: 1.5 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 4.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.4, weight: 4 } },
  e_dive: { ...base, name: 'Dive', school: 'physical', target: 'enemy', area: circle(2.6), range: 18, castMs: 1200, cooldownMs: 11_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 12, seconds: 0.42, hop: 5 }, { t: 'damage', base: 5, coeff: 1.45 }], fx: { cast: 'dash', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { minRange: 5, maxRange: 18, weight: 4 } },
  e_screech: { ...base, name: 'Screech', school: 'physical', target: 'none', area: cone(8, 1.5), range: 8, castMs: 1500, cooldownMs: 13_000, interruptible: true,
    effects: [{ t: 'damage', base: 3, coeff: 0.8 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 8, angle: 1.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 7.5, weight: 3 } },
  // ── Hands and steel ──
  e_heavy_blow: { ...base, name: 'Heavy Blow', school: 'physical', target: 'none', area: cone(4.6, 1.5), range: 4.4, castMs: 1300, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 5, coeff: 1.55 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 4.6, angle: 1.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 4, weight: 3 } },
  e_hook: { ...base, name: 'Boat Hook', school: 'physical', target: 'enemy', area: single, range: 9, castMs: 900, cooldownMs: 13_000, impactDelayMs: 200,
    effects: [{ t: 'damage', base: 3, coeff: 0.7 }, { t: 'aura', aura: 'hamstrung', on: 'target' }], fx: { cast: 'throw', tier: 'small' }, ai: { minRange: 2.5, maxRange: 9, weight: 3 } },
  e_net: { ...base, name: 'Cast Net', school: 'physical', target: 'enemy', area: circle(2.6), range: 14, castMs: 1300, cooldownMs: 15_000,
    effects: [{ t: 'damage', base: 1, coeff: 0.3 }, { t: 'aura', aura: 'netted', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { minRange: 3, maxRange: 14, weight: 3 } },
  e_rally: { ...base, name: 'Rally', school: 'physical', target: 'none', area: single, range: 20, castMs: 1100, cooldownMs: 40_000,
    effects: [{ t: 'aura', aura: 'frenzy', on: 'self' }], fx: { cast: 'shout', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 50, belowHp: 0.5, oncePerFight: true } },
  e_volley_fire: { ...base, name: 'Volley', school: 'physical', target: 'none', area: circle(2.8), range: 24, castMs: 1600, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.3 }], fx: { cast: 'shoot', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 3, staggerMs: 260 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  // ── Fire ──
  e_firebolt: { ...base, name: 'Firebolt', school: 'fire', target: 'enemy', area: single, range: 20, castMs: 2000, cooldownMs: 0, projectileSpeed: 19, interruptible: true,
    effects: [{ t: 'damage', base: 4, coeff: 1.2 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  e_fire_breath: { ...base, name: 'Fire Breath', school: 'fire', target: 'none', area: cone(9, 1.1), range: 9, castMs: 1600, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 6, coeff: 1.6 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: 1.1 }, at: 'self' }, ai: { minRange: 0, maxRange: 8.5, weight: 4 } },
  e_eruption: { ...base, name: 'Eruption', school: 'fire', target: 'none', area: circle(3), range: 24, castMs: 1700, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 5, coeff: 1.5 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 4, staggerMs: 280 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  // ── Frost ──
  e_frost_shard: { ...base, name: 'Ice Shard', school: 'frost', target: 'enemy', area: single, range: 20, castMs: 1900, cooldownMs: 0, projectileSpeed: 22, interruptible: true,
    effects: [{ t: 'damage', base: 4, coeff: 1.05 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  e_frost_ring: { ...base, name: 'Ring of Frost', school: 'frost', target: 'none', area: around(9), range: 9, castMs: 1900, cooldownMs: 15_000,
    effects: [{ t: 'damage', base: 6, coeff: 1.6 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.4, r: 9 }, at: 'self' }, ai: { minRange: 0, maxRange: 9, weight: 4 } },
  // ── Storm and stone ──
  e_spark: { ...base, name: 'Spark', school: 'arcane', target: 'enemy', area: single, range: 20, castMs: 1500, cooldownMs: 0, projectileSpeed: 30, interruptible: true,
    effects: [{ t: 'damage', base: 3, coeff: 0.95 }], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  e_thunderclap: { ...base, name: 'Thunderclap', school: 'arcane', target: 'none', area: around(5.4), range: 5.4, castMs: 1500, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 5, coeff: 1.6 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 } },
  e_rockfall: { ...base, name: 'Rockfall', school: 'physical', target: 'enemy', area: circle(3), range: 20, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 6, coeff: 1.7 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 4, maxRange: 20, weight: 4 } },
  // ── Water and rot ──
  e_drag_down: { ...base, name: 'Drag Down', school: 'frost', target: 'enemy', area: circle(3), range: 18, castMs: 1500, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.3 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 18, weight: 3 } },
  e_rot_breath: { ...base, name: 'Foul Breath', school: 'nature', target: 'none', area: cone(6.5, 1.2), range: 6.5, castMs: 1400, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 3, coeff: 1 }, { t: 'aura', aura: 'festering', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 6.5, angle: 1.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 3 } },
  e_mend: { ...base, name: 'Knit Flesh', school: 'nature', target: 'none', area: single, range: 20, castMs: 2400, cooldownMs: 24_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'knitting', on: 'self' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 40, belowHp: 0.6 } },
  // ── Shadow ──
  e_shadow_bolt: { ...base, name: 'Gloom Bolt', school: 'shadow', target: 'enemy', area: single, range: 20, castMs: 2000, cooldownMs: 0, projectileSpeed: 19, interruptible: true,
    effects: [{ t: 'damage', base: 4, coeff: 1.2 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  e_dread: { ...base, name: 'Dread', school: 'shadow', target: 'none', area: circle(3.2), range: 22, castMs: 1700, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 5, coeff: 1.4 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3.2 }, at: 'scatter', count: 3, staggerMs: 300 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  e_wail: { ...base, name: 'Wail', school: 'shadow', target: 'none', area: around(10), range: 10, castMs: 2300, cooldownMs: 18_000, interruptible: true,
    effects: [{ t: 'damage', base: 8, coeff: 2 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 5 } },
};
/** Each remembers its own name, so that whatever an author makes out of it still looks and sounds like it. */
export const REALM_ABILITIES: Readonly<Record<string, AbilityDraft>> = Object.fromEntries(Object.entries(list).map(([id, a]) => [id, { ...a, like: id }]));

import type { AbilityDraft } from '../../realm/draft.ts';

/**
 * What the great ones do: the old blows, drawn for people who stand twenty paces apart. Each asks for one answer, and each of them is `like` one that has
 * a look and a sound already. Whoever stands still for one of them alone does not stand up again; that is what the others are for.
 */
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const around = (r: number) => ({ k: 'aroundSelf', r, maxTargets: 30 }) as const, spot = (r: number) => ({ k: 'aroundTarget', r, maxTargets: 30 }) as const, front = (r: number, angle: number) => ({ k: 'frontCone', r, angle, maxTargets: 30 }) as const;
const calls = (like: string, name: string, enemy: string, count: number, belowHp: number): AbilityDraft => ({ ...base, like, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 40, castMs: 1500, cooldownMs: 600_000, effects: [{ t: 'summon', enemy: `front:wild_${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 100, belowHp, oncePerFight: true } });
export const GREAT_ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** Get out from under it. */
  g_under: { ...base, like: 'e_ground_slam', name: 'All of It at Once', school: 'physical', target: 'none', area: around(10), range: 12, castMs: 2400, cooldownMs: 15_000, effects: [{ t: 'damage', base: 20, coeff: 3.4 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 10 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 5 } },
  /** Get in close. */
  g_ring: { ...base, like: 'e_kings_ring', name: 'Stand Closer', school: 'physical', target: 'none', area: around(18), range: 18, castMs: 2600, cooldownMs: 21_000, effects: [{ t: 'damage', base: 20, coeff: 2.9 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 7, r: 18 }, at: 'self' }, ai: { minRange: 0, maxRange: 18, weight: 4 } },
  /** Do not stand before it, unless that is your trade. */
  g_front: { ...base, like: 'e_sweeping_blade', name: 'Out of the Way', school: 'physical', target: 'none', area: front(12, 1.7), range: 9, castMs: 1900, cooldownMs: 9000, effects: [{ t: 'damage', base: 16, coeff: 2.6 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 12, angle: 1.7 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  /** Keep apart, and keep moving. */
  g_rain: { ...base, like: 'e_rockfall', name: 'Something Falls Off', school: 'physical', target: 'none', area: spot(4), range: 32, castMs: 1900, cooldownMs: 13_000, effects: [{ t: 'damage', base: 14, coeff: 2 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4 }, at: 'scatter', count: 8, staggerMs: 200 }, ai: { minRange: 0, maxRange: 32, weight: 4 } },
  g_fire_rain: { ...base, like: 'e_eruption', name: 'Sparks', school: 'fire', target: 'none', area: spot(4), range: 32, castMs: 1900, cooldownMs: 12_000, effects: [{ t: 'damage', base: 14, coeff: 2.1 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4 }, at: 'scatter', count: 9, staggerMs: 180 }, ai: { minRange: 0, maxRange: 32, weight: 4 } },
  /** A long way, straight, and through whatever is there. */
  g_through: { ...base, like: 'e_trample', name: 'Straight On', school: 'physical', target: 'none', area: front(22, 0.42), range: 22, castMs: 1800, cooldownMs: 17_000, effects: [{ t: 'dash', dir: 'forward', distance: 18, seconds: 0.7, hop: 0 }, { t: 'damage', base: 18, coeff: 2.8 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'line', len: 22, width: 7 }, at: 'self' }, ai: { minRange: 5, maxRange: 22, weight: 5 } },
  g_breath: { ...base, like: 'e_fire_breath', name: 'Grace before the Meal', school: 'fire', target: 'none', area: front(20, 1), range: 18, castMs: 2300, cooldownMs: 14_000, effects: [{ t: 'damage', base: 18, coeff: 2.8 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 20, angle: 1 }, at: 'self' }, ai: { minRange: 0, maxRange: 18, weight: 5 } },
  /** Cut it short, or everybody pays. */
  g_long_breath: { ...base, like: 'e_wail', name: 'Deep Breath', school: 'shadow', target: 'none', area: around(30), range: 30, castMs: 3400, cooldownMs: 34_000, interruptible: true, effects: [{ t: 'damage', base: 20, coeff: 2 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 28, weight: 6 } },
  g_call_crabs: calls('e_rally', 'Everybody Off', 'slipper_crab', 8, 0.6), g_call_ticks: calls('e_rally', 'She Is Not Alone in There', 'chaff_tick', 8, 0.6), g_call_clinkers: calls('e_rally', 'Rake Him Out', 'clinker', 9, 0.6),
  g_call_withies: calls('e_rally', 'Seedlings', 'withy', 7, 0.6), g_call_eels: calls('e_rally', 'And All of Hers', 'furrow', 3, 0.55), g_call_drakes: calls('e_rally', 'The Children\'s Table', 'hearth_drake', 7, 0.6),
};

import type { EnemyDef } from './enemies.ts';
import type { EnemyAbilityDef } from './types.ts';

/**
 * The rare ones of Briarvale: eight that people tell stories about. Each has a handful of haunts and is at one of
 * them (vale/wild.ts); once it is dead it takes most of an hour until the next turns up somewhere else. One of them
 * alone is a fight for one careful player of its level, and each has one trick of its own.
 */
export type ValeRareId = 'pudding' | 'harold' | 'reeves_stag' | 'long_tom' | 'second_shift' | 'widow_lace' | 'magistrate' | 'sergeant_nobody';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const spot = (r: number) => ({ k: 'aroundTarget', r, maxTargets: 20 }) as const;

export const VALE_RARE_ABILITIES: readonly EnemyAbilityDef[] = [
  // Pudding: nothing but forward, and a great deal of it.
  { ...base, id: 'e_pudding_run', like: 'e_sabre_rush', name: 'Straight Through', school: 'physical', target: 'none', area: { k: 'frontCone', r: 16, angle: 0.36, maxTargets: 20 }, range: 16, castMs: 1350, cooldownMs: 7500,
    effects: [{ t: 'dash', dir: 'forward', distance: 14, seconds: 0.5, hop: 0 }, { t: 'damage', base: 8, coeff: 1.35 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'line', len: 16, width: 3.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 15, weight: 5 } },
  // Harold: what falls off him, and what he still has under the ground.
  { ...base, id: 'e_windfall', like: 'e_keg_rain', name: 'Windfall', school: 'nature', target: 'none', area: spot(2.3), range: 22, castMs: 1500, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 9, coeff: 1.2 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.3 }, at: 'scatter', count: 5, staggerMs: 260 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  { ...base, id: 'e_harold_roots', like: 'e_grave_grasp', name: 'Holding On', school: 'nature', target: 'enemy', area: spot(2.9), range: 18, castMs: 1500, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 6, coeff: 0.9 }, { t: 'aura', aura: 'grasped', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.9 }, at: 'target' }, ai: { minRange: 0, maxRange: 18, weight: 3 } },
  // The stag: head down, and round again.
  { ...base, id: 'e_antlers', like: 'e_maul_swipe', name: 'Antlers', school: 'physical', target: 'none', area: { k: 'frontCone', r: 6, angle: Math.PI * 0.8, maxTargets: 20 }, range: 5.4, castMs: 1150, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 9, coeff: 1.4 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 6, angle: Math.PI * 0.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 } },
  // Widow Lace: a floor one does not want to stand on.
  { ...base, id: 'e_lacework', like: 'e_geyser', name: 'Lacework', school: 'nature', target: 'none', area: spot(2.7), range: 22, castMs: 1500, cooldownMs: 9500,
    effects: [{ t: 'damage', base: 5, coeff: 0.8 }, { t: 'aura', aura: 'webbed', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 5, staggerMs: 200 }, ai: { minRange: 0, maxRange: 22, weight: 5 } },
  // Second Shift: what is left in the bag, all of it. Three seconds to be somewhere else.
  { ...base, id: 'e_whole_bag', like: 'e_kings_ring', name: 'The Whole Bag', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 8, maxTargets: 20 }, range: 8, castMs: 2900, cooldownMs: 60_000,
    effects: [{ t: 'damage', base: 26, coeff: 2.3 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 8 }, at: 'self' }, ai: { minRange: 0, maxRange: 20, weight: 100, belowHp: 0.4, oncePerFight: true } },
  // The Magistrate: close by is safe, and far away is; in between is contempt of court.
  { ...base, id: 'e_order', like: 'e_kings_ring', name: 'Order', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 10, maxTargets: 20 }, range: 10, castMs: 1900, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.6 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.6, r: 10 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 4 } },
  // Sergeant Nobody: a step and a cut, by the book.
  { ...base, id: 'e_by_numbers', like: 'e_sweeping_blade', name: 'By Numbers', school: 'physical', target: 'none', area: { k: 'frontCone', r: 9, angle: Math.PI * 0.45, maxTargets: 20 }, range: 8, castMs: 1300, cooldownMs: 8000,
    effects: [{ t: 'dash', dir: 'forward', distance: 5, seconds: 0.3, hop: 0 }, { t: 'damage', base: 13, coeff: 1.5 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: Math.PI * 0.45 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 5 } },
];

const rare = (d: Omit<EnemyDef, 'rank' | 'leashRadius' | 'respawnMs' | 'crowd' | 'loot' | 'spoils' | 'assistRadius'> & { spoils?: string }): EnemyDef => ({ rank: 'elite', crowd: 1, leashRadius: 46, respawnMs: 45 * 60_000, assistRadius: 0, loot: d.id, spoils: 'chief', ...d });
const hit = (range: number, intervalMs: number, school: EnemyDef['auto']['school'] = 'physical'): EnemyDef['auto'] => ({ range, intervalMs, base: 3, coeff: 0.62, school, impactDelayMs: 280 });

export const VALE_RARES: Readonly<Record<ValeRareId, EnemyDef>> = {
  pudding: rare({ id: 'pudding', name: 'Pudding', title: 'Second Prize, Never Collected', level: 2, body: 'boar', tint: ['#f2d9c4', 0.78], scale: 2, hp: 400, hpPerLevel: 84, power: 11.4, powerPerLevel: 3, armor: 14, speed: 3.6, chaseSpeed: 7.3, radius: 1.05,
    aggroRadius: 6, preferredRange: 2.8, auto: hit(3.5, 2100), abilities: ['e_pudding_run'], abilityGapMs: [1600, 2800], xp: 120, spoils: 'boar' }),
  harold: rare({ id: 'harold', name: 'Harold', title: 'Up and About', level: 3, body: 'treant', tint: ['#b0713a', 0.3], scale: 0.74, hp: 500, hpPerLevel: 98, power: 12.2, powerPerLevel: 3.4, armor: 26, speed: 3, chaseSpeed: 7, radius: 1,
    aggroRadius: 7, preferredRange: 2.8, auto: hit(3.9, 2400), abilities: ['e_windfall', 'e_harold_roots'], abilityGapMs: [1700, 2900], xp: 150 }),
  reeves_stag: rare({ id: 'reeves_stag', name: 'The Reeve\'s Stag', title: 'Shot Eleven Times, Officially', level: 3, body: 'stag', tint: ['#efe6d6', 0.7], scale: 1.3, hp: 530, hpPerLevel: 94, power: 12.4, powerPerLevel: 3.4, armor: 12, speed: 5, chaseSpeed: 7.9, radius: 0.85,
    aggroRadius: 6, preferredRange: 2.6, auto: hit(3.4, 1900), abilities: ['e_antlers', 'e_boar_charge'], abilityGapMs: [1400, 2600], xp: 145 }),
  long_tom: rare({ id: 'long_tom', name: 'Long Tom', title: 'Swallowed the Ferry Bell', level: 4, body: 'frog_giant', tint: ['#c9b75a', 0.4], scale: 1.15, hp: 760, hpPerLevel: 140, power: 16.4, powerPerLevel: 3.8, armor: 18, speed: 4, chaseSpeed: 7.4, radius: 1.05,
    aggroRadius: 8, preferredRange: 2.8, auto: hit(3.8, 2200), abilities: ['e_pounce', 'e_geyser'], abilityGapMs: [1600, 2800], xp: 185, spoils: 'bogling' }),
  second_shift: rare({ id: 'second_shift', name: 'Second Shift', title: 'Nobody Told Him to Stop', level: 5, body: 'fusetosser', tint: ['#d8b06a', 0.45], scale: 1.42, hp: 900, hpPerLevel: 170, power: 14.8, powerPerLevel: 3.4, armor: 20, speed: 4, chaseSpeed: 7.2, radius: 0.8,
    aggroRadius: 9, preferredRange: 9, auto: hit(3.2, 2200), abilities: ['e_toss_keg', 'e_rock_toss', 'e_whole_bag'], abilityGapMs: [1100, 2000], xp: 220, spoils: 'burrowkin' }),
  widow_lace: rare({ id: 'widow_lace', name: 'Widow Lace', title: 'Has Buried Better', level: 5, body: 'spinner', tint: ['#f4efe6', 0.85], scale: 1.9, hp: 960, hpPerLevel: 180, power: 15.4, powerPerLevel: 3.5, armor: 20, speed: 4.6, chaseSpeed: 7.4, radius: 1.1,
    aggroRadius: 8, preferredRange: 2.8, auto: hit(3.8, 2000, 'nature'), abilities: ['e_lacework', 'e_venom_bite'], abilityGapMs: [1500, 2700], xp: 230, spoils: 'spider' }),
  magistrate: rare({ id: 'magistrate', name: 'The Magistrate', title: 'Collects Eyes, and Fines', level: 6, body: 'carrion_bird', tint: ['#2c2a3a', 0.6], scale: 1.35, hp: 1090, hpPerLevel: 190, power: 16.2, powerPerLevel: 3.6, armor: 20, speed: 4.4, chaseSpeed: 7.6, radius: 0.95,
    aggroRadius: 9, preferredRange: 2.7, auto: hit(3.6, 1900), abilities: ['e_order', 'e_pounce'], abilityGapMs: [1600, 2800], xp: 270 }),
  sergeant_nobody: rare({ id: 'sergeant_nobody', name: 'Sergeant Nobody', title: 'Still Has the Watch', level: 7, body: 'skeleton', tint: ['#7fa89a', 0.4], scale: 1.45, hp: 1330, hpPerLevel: 220, power: 18.6, powerPerLevel: 3.6, armor: 40, speed: 4, chaseSpeed: 7.2, radius: 0.75,
    aggroRadius: 8, preferredRange: 2.7, auto: hit(3.6, 2100), abilities: ['e_by_numbers', 'e_grave_grasp'], abilityGapMs: [1600, 2800], xp: 330, spoils: 'undead' }),
};
export const isValeRare = (id: string): id is ValeRareId => Object.hasOwn(VALE_RARES, id);

/** What somebody notices who has not seen it yet, but is not far off. */
export const RARE_TRACES: Readonly<Record<ValeRareId, string>> = {
  pudding: 'Every turnip in this row has been bitten once.', harold: 'There is a hole in the ground here, the shape of a man with his arms up.', reeves_stag: 'An arrow in this tree, and white hair on the arrow.', long_tom: 'Somewhere near, under something heavy, a bell rings.',
  second_shift: 'Fresh digging. It goes round in a circle.', widow_lace: 'The web across the path has a hem.', magistrate: 'The crows have stopped talking. All of them, in the middle of it.', sergeant_nobody: 'Somebody close by is counting to three, over and over.',
};

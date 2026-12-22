import type { PlayerAbilityDef } from '../types.ts';
import { INSTANT, MELEE, SELF, SHOT, talented } from './kit.ts';

/** Ranger: build focus, dump it, never stand still for long. */
export const RANGER: readonly PlayerAbilityDef[] = [
  {
    ...SHOT, id: 'quick_shot', name: 'Quick Shot', classId: 'ranger', slot: 1, levelReq: 1,
    desc: 'A snap shot for {dmg} damage. Builds {gain} Focus. Usable while moving.',
    effects: [{ t: 'damage', base: 5, coeff: 0.42 }, { t: 'resource', amount: 20 }],
    fx: { cast: 'shoot', tier: 'small' },
  },
  {
    ...SHOT, id: 'aimed_shot', name: 'Aimed Shot', classId: 'ranger', slot: 2, levelReq: 1,
    desc: 'Draw deep and loose for {dmg} damage.',
    range: 28, castMs: 1400, cost: 55, projectileSpeed: 60,
    effects: [{ t: 'damage', base: 14, coeff: 1.95 }],
    fx: { cast: 'shoot', tier: 'large' },
  },
  {
    ...SHOT, id: 'poison_arrow', name: 'Poison Arrow', classId: 'ranger', slot: 3, levelReq: 1,
    desc: 'Deal {dmg} damage and poison the target for {sec} sec.',
    school: 'nature', cooldownMs: 6000, cost: 15,
    effects: [{ t: 'damage', base: 3, coeff: 0.3 }, { t: 'aura', aura: 'poison_arrow', on: 'target' }],
    fx: { cast: 'shoot', tier: 'small' },
  },
  {
    ...SHOT, id: 'volley', name: 'Volley', classId: 'ranger', slot: 4, levelReq: 2,
    desc: 'Rain arrows around the target for {dmg} damage to everything within {r} m and slow it by 35% for {sec} sec.',
    area: { k: 'aroundTarget', r: 5, maxTargets: 8 }, cooldownMs: 8000, cost: 30, projectileSpeed: 0, impactDelayMs: 650,
    effects: [{ t: 'damage', base: 8, coeff: 0.95 }, { t: 'aura', aura: 'volley', on: 'target' }],
    fx: { cast: 'shoot', tier: 'large' },
  },
  {
    ...SELF, id: 'disengage', name: 'Disengage', classId: 'ranger', slot: 5, levelReq: 1,
    desc: 'Leap 9 m backward.',
    school: 'physical', cooldownMs: 12_000,
    effects: [{ t: 'dash', dir: 'back', distance: 9, seconds: 0.42, hop: 4.6 }],
    fx: { cast: 'dash', tier: 'medium' },
  },
  {
    ...SHOT, id: 'pinning_shot', name: 'Pinning Shot', classId: 'ranger', slot: 6, levelReq: 6,
    desc: 'Nail a boot to the ground: {dmg} damage, and the target can barely move for {sec} sec.',
    cooldownMs: 15_000, cost: 10,
    effects: [{ t: 'damage', base: 4, coeff: 0.35 }, { t: 'aura', aura: 'pinned', on: 'target' }],
    fx: { cast: 'shoot', tier: 'medium' },
  },
  {
    ...SHOT, id: 'rattling_shot', name: 'Rattling Shot', classId: 'ranger', slot: 7, levelReq: 9,
    desc: 'An arrow past the ear. Interrupts the target\'s cast, keeps it from trying again for 3 sec, and deals {dmg} damage.',
    cooldownMs: 20_000, gcd: false, projectileSpeed: 90,
    effects: [{ t: 'interrupt', lockoutMs: 3000 }, { t: 'damage', base: 3, coeff: 0.3 }],
    fx: { cast: 'shoot', tier: 'small' },
  },
  {
    ...SHOT, id: 'mark_prey', name: 'Mark the Prey', classId: 'ranger', slot: 8, levelReq: 12,
    desc: 'Point it out to everybody. The target takes {taken}% more damage for {sec} sec.',
    range: 32, cooldownMs: 8000, gcd: false, projectileSpeed: 0,
    effects: [{ t: 'aura', aura: 'marked', on: 'target' }],
    fx: { cast: 'shout', tier: 'small' },
  },
  {
    ...INSTANT, id: 'jaw_trap', name: 'Jaw Trap', classId: 'ranger', slot: 9, levelReq: 14,
    desc: 'Set a trap where you stand. The first enemy to step in it takes {dmg} damage and is held there for 4 sec, bleeding.',
    school: 'physical', target: 'none', area: { k: 'single' }, range: 0, cooldownMs: 18_000, cost: 15,
    effects: [{ t: 'field', field: 'jaw_trap' }],
    fx: { cast: 'throw', tier: 'small' },
  },
  {
    ...SELF, id: 'field_dressing', name: 'Field Dressing', classId: 'ranger', slot: 10, levelReq: 17,
    desc: 'Tie it off and keep moving. You regain {over} health over {sec} sec.',
    school: 'nature', gcd: true, cooldownMs: 75_000,
    effects: [{ t: 'aura', aura: 'field_dressing', on: 'self' }],
    fx: { cast: 'bless', tier: 'small' },
  },
  {
    ...SELF, id: 'smoke_pot', name: 'Smoke Pot', classId: 'ranger', slot: 11, levelReq: 23,
    desc: 'Everybody who was angry with you forgets most of it, and for {sec} sec you take 40% less damage.',
    school: 'nature', cooldownMs: 60_000,
    effects: [{ t: 'calm', share: 0.15 }, { t: 'aura', aura: 'smoked', on: 'self' }],
    fx: { cast: 'throw', tier: 'medium' },
  },

  // ── Deadeye ────────────────────────────────────────────────────────────────────
  talented({
    ...SHOT, id: 'last_word', name: 'Last Word', classId: 'ranger', slot: 20, levelReq: 15,
    desc: 'One arrow, no draw, {dmg} damage. More than twice as much to an enemy below 35% health.',
    range: 28, cooldownMs: 9000, cost: 25, projectileSpeed: 64,
    effects: [{ t: 'damage', base: 9, coeff: 1.15, vs: { weak: 2.2 } }],
    fx: { cast: 'shoot', tier: 'medium' },
  }),
  talented({
    ...SELF, id: 'held_breath', name: 'Held Breath', classId: 'ranger', slot: 21, levelReq: 25,
    desc: 'Your next Aimed Shot within {sec} sec needs no drawing, does 25% more damage, and is 40% likelier to find something vital.',
    school: 'physical', cooldownMs: 30_000,
    effects: [{ t: 'aura', aura: 'held_breath', on: 'self' }],
    fx: { cast: 'bless', tier: 'small' },
  }),
  talented({
    ...SHOT, id: 'through', name: 'Through and Through', classId: 'ranger', slot: 22, levelReq: 40,
    desc: 'A shot that does not stop at the first one: {dmg} damage to everything on a line of {r} m.',
    area: { k: 'line', r: 30, width: 2.6, maxTargets: 10 }, range: 28, castMs: 1800, cooldownMs: 20_000, cost: 50, projectileSpeed: 0, impactDelayMs: 160,
    effects: [{ t: 'damage', base: 24, coeff: 3.1 }],
    fx: { cast: 'shoot', tier: 'large' },
  }),

  // ── Briarfoot ──────────────────────────────────────────────────────────────────
  talented({
    ...MELEE, id: 'long_knife', name: 'Long Knife', classId: 'ranger', slot: 23, levelReq: 5,
    desc: 'Up close, where the bow is no use: {dmg} damage. Builds {gain} Focus.',
    range: 3.6, cooldownMs: 3500, impactDelayMs: 120,
    effects: [{ t: 'damage', base: 7, coeff: 0.95 }, { t: 'resource', amount: 15 }],
    fx: { cast: 'cut', tier: 'small' },
  }),
  talented({
    ...MELEE, id: 'flense', name: 'Flense', classId: 'ranger', slot: 24, levelReq: 15,
    desc: 'Two cuts, {dmg} damage each. A poisoned enemy takes 35% more.',
    range: 3.6, cost: 35, impactDelayMs: 110, repeat: { times: 2, everyMs: 150 },
    effects: [{ t: 'damage', base: 4.5, coeff: 0.68, vs: { poisoned: 1.35 } }],
    fx: { cast: 'cut', tier: 'medium' },
  }),
  talented({
    ...SHOT, id: 'thornbed', name: 'Thornbed', classId: 'ranger', slot: 25, levelReq: 25,
    desc: 'Sow thorns under the target. For {sec} sec everything within {r} m takes {dmg} damage a second and wades at half speed.',
    school: 'nature', cooldownMs: 20_000, cost: 25, projectileSpeed: 0,
    effects: [{ t: 'field', field: 'thornbed' }],
    fx: { cast: 'throw', tier: 'medium' },
  }),
  talented({
    ...INSTANT, id: 'knife_dance', name: 'Knife Dance', classId: 'ranger', slot: 26, levelReq: 40,
    desc: 'Spin through everything within {r} m, {n} times, for {dmg} damage each. For the next 8 sec Flense costs nothing and you move 20% faster.',
    school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 6, maxTargets: 10 }, range: 0, cooldownMs: 60_000, impactDelayMs: 140, repeat: { times: 3, everyMs: 230 },
    effects: [{ t: 'damage', base: 7, coeff: 0.85 }, { t: 'aura', aura: 'knife_dance', on: 'self' }],
    fx: { cast: 'swing', tier: 'large' },
  }),

  // ── Packbond ───────────────────────────────────────────────────────────────────
  talented({
    ...INSTANT, id: 'call_hound', name: 'Call the Hound', classId: 'ranger', slot: 27, levelReq: 5,
    desc: 'Two fingers and a whistle. The hound comes, stays at your side, and goes for whatever you are fighting. Nothing you meet will bother to bite it back.',
    school: 'nature', target: 'self', area: { k: 'single' }, range: 0, castMs: 1200, cooldownMs: 6000,
    effects: [{ t: 'pet', order: 'call' }],
    fx: { cast: 'shout', tier: 'small' },
  }),
  talented({
    ...SHOT, id: 'sic_em', name: 'Sic \'Em', classId: 'ranger', slot: 28, levelReq: 15,
    desc: 'The hound leaps at the target: {strike} damage, and a bite that bleeds for {sec} sec.',
    range: 28, cooldownMs: 9000, cost: 20, projectileSpeed: 0, impactDelayMs: 260, needsPet: true,
    effects: [{ t: 'pet', order: 'strike', base: 9, coeff: 1.25, aura: 'hound_bite' }],
    fx: { cast: 'shout', tier: 'small' },
  }),
  talented({
    ...SHOT, id: 'worry_heels', name: 'Worry the Heels', classId: 'ranger', slot: 29, levelReq: 20,
    desc: 'The hound hangs on to the target\'s leg for {sec} sec. It walks at half speed and hits 20% less hard.',
    range: 28, cooldownMs: 20_000, cost: 10, gcd: false, projectileSpeed: 0, impactDelayMs: 200, needsPet: true,
    effects: [{ t: 'aura', aura: 'worried', on: 'target' }],
    fx: { cast: 'shout', tier: 'small' },
  }),
  talented({
    ...SELF, id: 'both_of_us', name: 'Both of Us', classId: 'ranger', slot: 30, levelReq: 25,
    desc: 'For {sec} sec you do 12% more damage and the hound bites 40% faster.',
    school: 'nature', cooldownMs: 60_000, needsPet: true,
    effects: [{ t: 'aura', aura: 'both_of_us', on: 'self' }],
    fx: { cast: 'shout', tier: 'medium' },
  }),
  talented({
    ...SELF, id: 'old_pack', name: 'The Old Pack', classId: 'ranger', slot: 31, levelReq: 40,
    desc: 'The ones who went before come back for {pack} sec: two more hounds, pale as breath, on whatever you are fighting.',
    school: 'nature', gcd: true, cooldownMs: 90_000,
    effects: [{ t: 'pet', order: 'pack', count: 2, ms: 15_000 }],
    fx: { cast: 'shout', tier: 'large' },
  }),
];

import { CALL_ABILITIES } from '../dungeons/calls.ts';
import type { EnemyAbilityDef, School } from './types.ts';
import { PIECES_BUILT, type DungeonEnemyId } from '../dungeons/list.ts';
import { FIND_ENEMIES } from '../finds/beasts.ts';
import { REALM_ABILITIES } from '../realm/abilities.ts';
import { BOOKS } from '../realm/books.ts';
import type { RealmId } from '../realm/ids.ts';
import { VALE_ENEMIES, VALE_ENEMY_ABILITIES, type ValeEnemyId } from './valeEnemies.ts';
export { VALE_ENEMIES };
import { HOST_ABILITIES, HOST_ENEMIES, type HostId } from '../war/people.ts';
import { FRONT_ABILITY_NAMES, FRONT_ENEMIES, type FrontFoeId } from '../frontline/foes.ts';
import { FRONT_OFFICERS, OFFICER_ABILITIES } from '../frontline/officers.ts';
import { FRONT_HAUNT_FOES } from '../frontline/haunts/foes.ts';
import { FRONT_COUNTER, FRONT_OUTLAWS } from '../frontline/tales/outlaws.ts';
import { FRONT_BEASTS } from '../frontline/gear/beasts.ts';
import { DEEP_ABILITIES } from '../frontline/deep/blows.ts';
import { GREAT_ABILITIES } from '../frontline/wild/abilities.ts';
import { TROUBLE_FOES } from '../frontline/incidents/foes.ts';
import { allOverHere } from '../frontline/worth.ts';
import { PROVING_ABILITIES, PROVING_ENEMIES, type ProvingFoeId } from '../proving/bossFoes.ts';
import { AT_HOME } from '../which.ts';

export type EnemyId = 'skirmisher' | 'cultist' | 'brute' | 'champion' | 'cinderling' | 'commander' | 'worldboss' | ValeEnemyId | DungeonEnemyId | RealmId | HostId | FrontFoeId | ProvingFoeId;

export interface EnemyDef {
  id: EnemyId;
  name: string;
  title?: string;
  rank: 'normal' | 'elite' | 'champion' | 'boss';
  level: number;
  hp: number; hpPerLevel: number;
  power: number; powerPerLevel: number;
  armor: number;
  speed: number;
  radius: number;
  /** Render scale. */
  scale: number;
  /** Which body to draw, by its name in the character registry. Left out: the one named like the enemy itself. */
  body?: string;
  /** Colour laid over that body, so that one body serves several kinds: hex and how strongly, 0..1. */
  tint?: readonly [hex: string, k: number];
  aggroRadius: number;
  /** Nearby friends that join when this one is pulled. */
  assistRadius: number;
  /** One of many, a third of anybody else: up to three of them are one fight. */
  small?: true;
  leashRadius: number;
  respawnMs: number;
  /** Preferred fighting distance; ranged enemies back up to keep it. */
  preferredRange: number;
  /** What it works up to when its prey keeps running, m/s. Faster than a player: only a slow, a snare or a leap gets anyone away. */
  chaseSpeed: number;
  auto: { range: number; intervalMs: number; base: number; coeff: number; school: School; impactDelayMs: number };
  abilities: string[];
  /** Pause between abilities, min..max. Shorter = more pressure; the gap is what players act in. */
  abilityGapMs: readonly [number, number];
  /** Stuns do not stick. Interrupts still work on interruptible casts. */
  stunImmune?: boolean;
  /** Meant for one as well as for five: everybody who joins in makes it this much tougher, as a share of what it is alone. */
  crowd?: number;
  /** Stuffed with straw: stands where it stands, does nothing, and is whole again when left alone. */
  still?: true;
  xp: number;
  loot: string;
  /** What it has in its pockets besides gear (see SPOILS in goods.ts). */
  spoils: string;
}

const abilityList: EnemyAbilityDef[] = [
  {
    id: 'e_lunge', name: 'Lunge', desc: '', school: 'physical', target: 'enemy', area: { k: 'single' }, range: 8, castMs: 0, cooldownMs: 9000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 320, effects: [{ t: 'dash', dir: 'forward', distance: 5, seconds: 0.3, hop: 3 }, { t: 'damage', base: 4, coeff: 0.7 }],
    fx: { cast: 'dash', tier: 'small' }, interruptible: false, ai: { minRange: 3.6, maxRange: 8, weight: 3 },
  },
  {
    id: 'e_ash_bolt', name: 'Ash Bolt', desc: '', school: 'shadow', target: 'enemy', area: { k: 'single' }, range: 18, castMs: 2100, cooldownMs: 0, gcd: true, cost: 0,
    projectileSpeed: 17, impactDelayMs: 0, effects: [{ t: 'damage', base: 7, coeff: 1.25 }, { t: 'aura', aura: 'crippling_ash', on: 'target' }],
    fx: { cast: 'channel', tier: 'medium' }, interruptible: true, ai: { minRange: 0, maxRange: 18, weight: 3 },
  },
  {
    id: 'e_ground_slam', name: 'Ground Slam', desc: '', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5.2, maxTargets: 20 }, range: 6, castMs: 1700, cooldownMs: 8500, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'damage', base: 16, coeff: 2.5 }, { t: 'aura', aura: 'brute_daze', on: 'target' }],
    fx: { cast: 'slam', tier: 'large' }, interruptible: false, telegraph: { shape: { k: 'circle', r: 5.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 },
  },
  {
    id: 'e_hurl_rock', name: 'Hurl Boulder', desc: '', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 20, castMs: 1500, cooldownMs: 11_000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'damage', base: 13, coeff: 1.8 }],
    fx: { cast: 'throw', tier: 'large' }, interruptible: false, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 7, maxRange: 20, weight: 4 },
  },
  {
    id: 'e_sweeping_blade', name: 'Sweeping Blade', desc: '', school: 'physical', target: 'none', area: { k: 'frontCone', r: 8, angle: Math.PI * 0.6, maxTargets: 20 }, range: 6, castMs: 1500, cooldownMs: 8000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'damage', base: 14, coeff: 1.9 }],
    fx: { cast: 'swing', tier: 'large' }, interruptible: false, telegraph: { shape: { k: 'cone', r: 8, angle: Math.PI * 0.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 4 },
  },
  {
    id: 'e_cinderfall', name: 'Cinderfall', desc: '', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 3.2, maxTargets: 20 }, range: 24, castMs: 1800, cooldownMs: 14_000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'damage', base: 12, coeff: 1.6 }],
    fx: { cast: 'shout', tier: 'large' }, interruptible: false, telegraph: { shape: { k: 'circle', r: 3.2 }, at: 'scatter', count: 5, staggerMs: 260 }, ai: { minRange: 0, maxRange: 24, weight: 3 },
  },
  {
    id: 'e_dread_bolt', name: 'Dread Bolt', desc: '', school: 'shadow', target: 'enemy', area: { k: 'single' }, range: 24, castMs: 2600, cooldownMs: 16_000, gcd: true, cost: 0,
    projectileSpeed: 20, impactDelayMs: 0, effects: [{ t: 'damage', base: 24, coeff: 2.8 }],
    fx: { cast: 'channel', tier: 'large' }, interruptible: true, ai: { minRange: 0, maxRange: 24, weight: 5 },
  },
  {
    id: 'e_call_cinders', name: 'Call Cinders', desc: '', school: 'fire', target: 'none', area: { k: 'single' }, range: 30, castMs: 1200, cooldownMs: 60_000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'summon', enemy: 'cinderling', count: 2 }, { t: 'aura', aura: 'champion_enrage', on: 'self' }],
    fx: { cast: 'shout', tier: 'large' }, interruptible: false, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.5, oncePerFight: true },
  },
  {
    // Not chosen by anyone: it goes off where a burning enemy falls.
    id: 'e_burning_death', name: 'Burning Death', desc: '', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 3, maxTargets: 20 }, range: 0, castMs: 1400, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [{ t: 'damage', base: 7, coeff: 1.2 }],
    fx: { cast: 'nova', tier: 'medium' }, interruptible: false, telegraph: { shape: { k: 'circle', r: 3 }, at: 'self' }, ai: { minRange: 0, maxRange: 0, weight: 0 },
  },
];

export const ENEMY_ABILITIES: Readonly<Record<string, EnemyAbilityDef>> = Object.fromEntries([
  ...abilityList, ...VALE_ENEMY_ABILITIES, ...PIECES_BUILT.flatMap((d) => d.abilities), ...Object.entries(REALM_ABILITIES).map(([id, a]): EnemyAbilityDef => ({ ...a, id, desc: '' })), ...BOOKS.flatMap((b) => Object.values(b.abilities)),
  ...HOST_ABILITIES, ...CALL_ABILITIES, ...(AT_HOME ? [] : [...PROVING_ABILITIES, ...Object.values(OFFICER_ABILITIES), ...Object.entries({ ...GREAT_ABILITIES, ...DEEP_ABILITIES }).map(([id, a]): EnemyAbilityDef => ({ ...a, id, desc: '' }))]),
].map((a) => [a.id, !AT_HOME && Object.hasOwn(FRONT_ABILITY_NAMES, a.id) ? { ...a, name: FRONT_ABILITY_NAMES[a.id]! } : a]));

/** Enemies have a name and a rank, and nothing written under it (the owner, 30 December): what the older tables say there stays in them. */
const untitled = (all: Readonly<Record<EnemyId, EnemyDef>>): Readonly<Record<EnemyId, EnemyDef>> => Object.fromEntries(Object.entries(all).map(([id, d]) => { const { title: _title, ...rest } = d; return [id, rest]; })) as unknown as Readonly<Record<EnemyId, EnemyDef>>;
export const ENEMIES: Readonly<Record<EnemyId, EnemyDef>> = untitled({
  skirmisher: {
    id: 'skirmisher', name: 'Ashfang Skirmisher', rank: 'normal', level: 1, hp: 135, hpPerLevel: 34, power: 8, powerPerLevel: 2.3, armor: 14, speed: 5.4, chaseSpeed: 7.4, radius: 0.5, scale: 0.95,
    aggroRadius: 6.5, assistRadius: 4, leashRadius: 22, respawnMs: 18_000, preferredRange: 2.2,
    auto: { range: 2.8, intervalMs: 1700, base: 3, coeff: 0.8, school: 'physical', impactDelayMs: 260 }, abilities: ['e_lunge'], abilityGapMs: [800, 1600], xp: 34, loot: 'common', spoils: 'raider',
  },
  cultist: {
    id: 'cultist', name: 'Cinder Cultist', rank: 'normal', level: 2, hp: 108, hpPerLevel: 28, power: 7, powerPerLevel: 2.4, armor: 4, speed: 4.4, chaseSpeed: 7.2, radius: 0.5, scale: 1,
    aggroRadius: 9, assistRadius: 5, leashRadius: 22, respawnMs: 20_000, preferredRange: 12,
    auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.35, school: 'physical', impactDelayMs: 260 }, abilities: ['e_ash_bolt'], abilityGapMs: [450, 900], xp: 40, loot: 'common', spoils: 'raider',
  },
  brute: {
    id: 'brute', name: 'Slagback Brute', rank: 'elite', level: 3, hp: 340, hpPerLevel: 78, power: 9, powerPerLevel: 2.6, armor: 26, speed: 3.9, chaseSpeed: 7.0, radius: 0.95, scale: 1.45,
    aggroRadius: 7, assistRadius: 0, leashRadius: 24, respawnMs: 30_000, preferredRange: 2.9,
    auto: { range: 3.8, intervalMs: 2700, base: 5, coeff: 0.82, school: 'physical', impactDelayMs: 420 }, abilities: ['e_ground_slam', 'e_hurl_rock'], abilityGapMs: [1800, 3000], xp: 105, loot: 'elite', spoils: 'raider',
  },
  champion: {
    id: 'champion', name: 'Vargoth', title: 'Warden of Cinders', rank: 'champion', level: 5, hp: 1800, hpPerLevel: 370, power: 10, powerPerLevel: 2.7, armor: 34, speed: 4.6, chaseSpeed: 7.3, radius: 1.0, scale: 1.7,
    aggroRadius: 7.5, assistRadius: 0, leashRadius: 26, respawnMs: 60_000, preferredRange: 3.2,
    auto: { range: 4.2, intervalMs: 2300, base: 6, coeff: 0.62, school: 'physical', impactDelayMs: 380 }, abilities: ['e_sweeping_blade', 'e_cinderfall', 'e_dread_bolt', 'e_call_cinders'], abilityGapMs: [1600, 2800], stunImmune: true, xp: 320, loot: 'champion', spoils: 'raider',
  },
  cinderling: {
    id: 'cinderling', name: 'Cinderling', rank: 'normal', level: 3, hp: 45, hpPerLevel: 14, power: 6, powerPerLevel: 2, armor: 0, speed: 6, chaseSpeed: 7.5, radius: 0.35, scale: 0.6,
    aggroRadius: 14, assistRadius: 0, leashRadius: 30, respawnMs: 0, preferredRange: 1.6,
    auto: { range: 2.2, intervalMs: 1400, base: 1, coeff: 0.4, school: 'fire', impactDelayMs: 180 }, abilities: [], abilityGapMs: [1000, 2000], xp: 8, loot: 'none', spoils: 'none',
  },
  commander: {
    id: 'commander', name: 'Ashen Commander', title: 'Stronghold Lord', rank: 'champion', level: 8, hp: 22500, hpPerLevel: 1950, power: 36, powerPerLevel: 9, armor: 40, speed: 4.6, chaseSpeed: 7.3, radius: 1.0, scale: 1.75,
    aggroRadius: 9, assistRadius: 8, leashRadius: 30, respawnMs: 0, preferredRange: 3.2,
    auto: { range: 4.2, intervalMs: 2300, base: 6, coeff: 0.75, school: 'physical', impactDelayMs: 380 }, abilities: ['e_sweeping_blade', 'e_ground_slam', 'e_dread_bolt', 'e_cinderfall'], abilityGapMs: [1600, 2800], stunImmune: true, xp: 420, loot: 'champion', spoils: 'raider',
  },
  worldboss: {
    id: 'worldboss', name: 'Morghul', title: 'The Siegebreaker', rank: 'boss', level: 4, hp: 7650, hpPerLevel: 1550, power: 12, powerPerLevel: 4.6, armor: 48, speed: 4.2, chaseSpeed: 7.2, radius: 1.8, scale: 2.8,
    aggroRadius: 12, assistRadius: 0, leashRadius: 40, respawnMs: 0, preferredRange: 4.6,
    auto: { range: 5.8, intervalMs: 2600, base: 10, coeff: 1.05, school: 'physical', impactDelayMs: 450 }, abilities: ['e_sweeping_blade', 'e_cinderfall', 'e_ground_slam', 'e_dread_bolt', 'e_call_cinders'], abilityGapMs: [1500, 2500], stunImmune: true, xp: 1500, loot: 'boss', spoils: 'raider',
  },
  ...VALE_ENEMIES,
  ...Object.assign({}, ...PIECES_BUILT.map((d) => d.enemies)) as Record<DungeonEnemyId, EnemyDef>,
  ...Object.assign({}, ...BOOKS.map((b) => b.enemies)) as Record<RealmId, EnemyDef>,
  ...HOST_ENEMIES,
  ...FRONT_ENEMIES, ...FRONT_OUTLAWS, ...FRONT_COUNTER, ...FRONT_HAUNT_FOES, ...(AT_HOME ? {} : allOverHere(FRONT_BEASTS, true)), ...(AT_HOME ? {} : allOverHere(TROUBLE_FOES)), ...(AT_HOME ? {} : allOverHere(FRONT_OFFICERS)), ...(AT_HOME ? {} : PROVING_ENEMIES),
  ...Object.fromEntries(FIND_ENEMIES.map((e) => [e.id, e])) as Record<RealmId, EnemyDef>,
});

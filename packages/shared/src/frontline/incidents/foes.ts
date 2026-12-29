import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { EnemyDraft } from '../../realm/draft.ts';
import type { FrontFoeId } from '../foes.ts';

/**
 * Who comes with trouble (kinds.ts). Through a tear comes what we ran from: it has eaten the light over there and has got the smell of us.
 * Out of the old stones gets up who was laid under them before the Vhar. No imports of the war here: the book of all enemies (data/enemies.ts) takes these in.
 */
const VOID = '#241d33', DUST = '#a89c84';
const DRAFTS: Readonly<Record<string, EnemyDraft>> = {
  husk: { name: 'Husk', kind: 'fighter', level: 12, body: 'ghoul', scale: 1.02, tint: [VOID, 0.55], abilities: ['e_lunge'], school: 'shadow', hide: 'bare', carries: 'none', loot: 'none', tough: 0.62, fierce: 0.6 },
  ash_flock: { name: 'Ash Flock', kind: 'swarm', level: 12, body: 'bat_swarm', tint: [VOID, 0.6], abilities: [], school: 'shadow', hide: 'bare', carries: 'none', loot: 'none', tough: 1.1, fierce: 1 },
  left_behind: { name: 'Left Behind', kind: 'caster', level: 12, body: 'shade', scale: 1.05, tint: [VOID, 0.35], abilities: ['e_shadow_bolt'], school: 'shadow', hide: 'bare', carries: 'none', loot: 'none', tough: 0.62, fierce: 0.6 },
  lamp_eater: { name: 'Lamp Eater', title: 'We Had Street Lights Once', kind: 'brute', rank: 'elite', level: 12, body: 'lantern_eater', abilities: ['e_ground_slam', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'none', tough: 0.85, fierce: 0.72 },
  door_holder: { name: 'The One Who Holds the Door', title: 'Has Been Looking for Us', kind: 'brute', rank: 'champion', level: 12, body: 'rift_warden', scale: 1.15, tint: [VOID, 0.4], abilities: ['e_ground_slam', 'e_eruption', 'e_shadow_bolt'], school: 'shadow', hide: 'stone', carries: 'chief', tough: 0.8, fierce: 0.7 },
  // Holds the tear open, and does nothing else. It takes one person the better part of a minute.
  tear_post: { name: 'Post of the Tear', title: 'It Holds the Thing Open', kind: 'fighter', level: 12, body: 'hung_ward', scale: 0.62, tint: [VOID, 0.25], abilities: [], school: 'shadow', hide: 'mail', carries: 'none', loot: 'none', tough: 4.2 },
  stone_sleeper: { name: 'Stone Sleeper', title: 'Was Told to Wait', kind: 'brute', rank: 'elite', level: 12, body: 'tomb_guardian', scale: 1.05, tint: [DUST, 0.3], abilities: ['e_ground_slam', 'e_bone_cleave'], hide: 'stone', carries: 'undead', tough: 0.85, fierce: 0.72 },
  bone_servant: { name: 'Bone Servant', kind: 'fighter', level: 12, body: 'skeleton', scale: 1.06, tint: [DUST, 0.4], abilities: ['e_bone_cleave'], hide: 'bare', carries: 'undead', tough: 0.64, fierce: 0.62 },
  bone_archer: { name: 'Bone Archer', kind: 'archer', level: 12, body: 'bone_archer', tint: [DUST, 0.35], abilities: ['e_loose'], hide: 'bare', carries: 'undead', tough: 0.62, fierce: 0.6 },
  first_king: { name: 'Whoever Was King Here', title: 'Before the Vhar, Before Anybody', kind: 'caster', rank: 'champion', level: 12, body: 'embalmed_priest', scale: 1.3, tint: [DUST, 0.25], abilities: ['e_shadow_bolt', 'e_grave_grasp', 'e_kings_ring'], school: 'shadow', carries: 'chief', tough: 0.8, fierce: 0.7 },
};
/** Whom the game master can send (master/limits.ts): each leads a warband, and is a fight for one careful player with company. */
const LIEUTENANTS: Readonly<Record<string, EnemyDraft>> = {
  lt_korl: { name: 'Korl Ash-Hand', title: 'Has Counted You', kind: 'fighter', rank: 'champion', level: 12, body: 'champion', scale: 1.28, tint: ['#5a5652', 0.45], abilities: ['e_sweeping_blade', 'h_whip', 'e_rally'], hide: 'mail', carries: 'chief', tough: 0.7, fierce: 0.65 },
  lt_veshka: { name: 'Veshka Long Night', title: 'You Did Not Hear Her', kind: 'archer', rank: 'champion', level: 12, body: 'poacher', scale: 1.25, tint: ['#22242e', 0.55], abilities: ['h_quarrel', 'h_pot_rain', 'e_net'], hide: 'leather', carries: 'chief', tough: 0.7, fierce: 0.65 },
  lt_dorrum: { name: 'Dorrum', title: 'Went through the Gate', kind: 'brute', rank: 'champion', level: 12, body: 'brute', scale: 1.42, tint: ['#7d2a20', 0.35], abilities: ['e_ground_slam', 'e_heavy_blow'], hide: 'mail', carries: 'chief', tough: 0.7, fierce: 0.65 },
};
export const LIEUTENANT_KINDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LIEUTENANTS).map(([k, d]) => [k, d.kind]));
const make = (k: string, d: EnemyDraft): EnemyDef => {
  const e = enemyFrom('cinderlands', `front:${k}`, d);
  // Whatever only stands there neither looks round nor hits back, and nobody gets a deed for a post: the deed is the tear.
  return k === 'tear_post' ? { ...e, still: true, speed: 0, chaseSpeed: 0, aggroRadius: 0, assistRadius: 0, radius: 1.1, auto: { ...e.auto, range: 0, intervalMs: 9_000_000, base: 0, coeff: 0 }, abilityGapMs: [9_000_000, 9_000_000], xp: 0, respawnMs: 0, stunImmune: true } : { ...e, xp: Math.max(1, Math.round(e.xp * 0.6)) };
};
export const TROUBLE_FOES = Object.fromEntries(Object.entries({ ...DRAFTS, ...LIEUTENANTS }).map(([k, d]) => [`front:${k}`, make(k, d)])) as Readonly<Record<FrontFoeId, EnemyDef>>;

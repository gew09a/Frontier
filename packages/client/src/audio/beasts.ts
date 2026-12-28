import { STEEDS } from '@frontier/shared/riding';
import type { SoundDef, SoundName } from './bank.ts';
import * as R from './recipes/beasts.ts';

/** The bestiary's part of the bank, and who in it says what. Kept apart from bank.ts and table.ts, which only spread it in. */

const def = (make: SoundDef['make'], len: number, peak: number, prio: number, o: Partial<SoundDef> = {}): SoundDef => ({ make, len, peak, prio, takes: 3, ...o });
const big = { takes: 2, reach: 18 }, pain = (make: SoundDef['make'], len: number, peak = -20): SoundDef => def(make, len, peak, 1, { takes: 4 });
export const BEAST_BANK = {
  bark_ghoul: def(R.barkGhoul, 0.72, -17, 2, { takes: 4 }), pain_ghoul: pain(R.painGhoul, 0.2), death_ghoul: def(R.deathGhoul, 1.1, -16, 3),
  bark_drowned: def(R.barkDrowned, 0.95, -16, 2), pain_drowned: pain(R.painDrowned, 0.28), death_drowned: def(R.deathDrowned, 1.4, -15.5, 3), bark_hulk: def(R.barkHulk, 1.2, -12.5, 4, big),
  bark_revenant: def(R.barkRevenant, 1.1, -14.5, 3), death_revenant: def(R.deathRevenant, 1.7, -13, 4, { takes: 2 }), bark_regent: def(R.barkRegent, 1.9, -12, 5, { takes: 1, reach: 24 }), death_regent: def(R.deathRegent, 2.6, -11, 5, { takes: 1, reach: 24 }),
  bark_shade: def(R.barkShade, 0.85, -17, 2, { takes: 4 }), pain_shade: pain(R.painShade, 0.28), death_shade: def(R.deathShade, 1.4, -16, 3), bark_stalker: def(R.barkStalker, 0.9, -16.5, 2), bark_eater: def(R.barkEater, 1.2, -13.5, 3, { reach: 15 }),
  bark_choir: def(R.barkChoir, 1.6, -14, 4, { takes: 2, reach: 18 }), pain_choir: pain(R.painChoir, 0.42), death_choir: def(R.deathChoir, 2.1, -13, 4, { takes: 2, reach: 18 }), bark_eclipse: def(R.barkEclipse, 2.2, -11, 5, { takes: 1, reach: 28 }), death_eclipse: def(R.deathEclipse, 3.1, -10.5, 5, { takes: 1, reach: 28 }),
  bark_drakeling: def(R.barkDrakeling, 0.5, -17, 2, { takes: 4 }), bark_drake: def(R.barkDrake, 1.0, -13, 4, big), bark_wyrm: def(R.barkWyrm, 2.3, -10.5, 5, { takes: 2, reach: 32 }), pain_drake: pain(R.painDrake, 0.32, -19), death_drake: def(R.deathDrake, 1.9, -12, 4, big), death_wyrm: def(R.deathWyrm, 3.2, -10.2, 5, { takes: 1, reach: 32 }),
  dragon_bite: def(R.dragonBite, 0.4, -15, 3), wing_skin: def(R.wingSkin, 0.45, -23, 1, { takes: 5, reach: 12 }), wing_feather: def(R.wingFeather, 0.38, -25, 1, { takes: 5, reach: 10 }),
  bark_roc: def(R.barkRoc, 1.15, -13, 4, { takes: 2, reach: 22 }), pain_bird: pain(R.painBird, 0.2), death_bird: def(R.deathBird, 1.2, -16, 3), bark_carrion: def(R.barkCarrion, 0.68, -18, 2), bark_harpy: def(R.barkHarpy, 0.75, -16.5, 2, { takes: 4 }), bark_marchwing: def(R.barkMarchwing, 1.05, -15, 3),
  bark_bats: def(R.barkBats, 0.75, -19, 2), death_bats: def(R.deathBats, 1.0, -18, 3), bark_moth: def(R.barkMoth, 0.9, -19, 2),
} as const satisfies Record<string, SoundDef>;

/** What a body is made of, what it says when it notices somebody, is hurt, attacks, dies; how it walks and flies. */
export interface Voice { hit: SoundName; bark: SoundName | null; death: SoundName; swing: SoundName; /** Instead of a boot on the ground. */ step?: SoundName; /** Now and then, when a blow lands. */ pain?: SoundName; /** One beat of its wings. */ wing?: SoundName; /** Bigger chest below 1, smaller above. */ pitch?: number }
const dead = (bark: SoundName, o: Partial<Voice> = {}): Voice => ({ hit: 'hit_flesh', bark, death: 'death_ghoul', swing: 'swing_light', pain: 'pain_ghoul', ...o }), bones = (o: Partial<Voice> = {}): Voice => ({ hit: 'hit_slate', bark: 'bark_skeleton', death: 'death_bones', swing: 'swing_light', step: 'step_bone', ...o });
const gloam = (bark: SoundName, o: Partial<Voice> = {}): Voice => ({ hit: 'hit_flesh', bark, death: 'death_shade', swing: 'swing_light', pain: 'pain_shade', ...o }), scaled = (o: Partial<Voice> = {}): Voice => ({ hit: 'hit_flesh', bark: 'bark_drake', death: 'death_drake', swing: 'dragon_bite', pain: 'pain_drake', wing: 'wing_skin', ...o });
const bird = (bark: SoundName, o: Partial<Voice> = {}): Voice => ({ hit: 'hit_flesh', bark, death: 'death_bird', swing: 'bite', pain: 'pain_bird', wing: 'wing_feather', step: 'step_paw', ...o });
export const BEAST_VOICES: Readonly<Record<string, Voice>> = {
  ghoul: dead('bark_ghoul', { step: 'step_paw' }), drowned: dead('bark_drowned', { death: 'death_drowned', pain: 'pain_drowned', swing: 'swing_heavy', step: 'step_wet' }), drowned_monk: dead('bark_drowned', { death: 'death_drowned', pain: 'pain_drowned', step: 'step_wet', pitch: 1.12 }), drowned_monk_at_rest: dead('bark_drowned', { death: 'death_drowned', pain: 'pain_drowned', step: 'step_wet', pitch: 1.12 }),
  bone_archer: bones(), bone_mage: bones({ bark: 'bark_wight' }), revenant: { hit: 'hit_armor', bark: 'bark_revenant', death: 'death_revenant', swing: 'swing_heavy' }, charnel_hulk: dead('bark_hulk', { death: 'death_big', swing: 'swing_huge', pain: 'pain_drowned' }),
  bog_wraith: dead('bark_wight', { death: 'death_shade', pain: 'pain_shade' }), pale_regent: { hit: 'hit_slate', bark: 'bark_regent', death: 'death_regent', swing: 'swing_huge' }, frost_dead: dead('bark_ghoul', { hit: 'hit_slate', swing: 'swing_heavy', pitch: 0.72 }),
  shade: gloam('bark_shade'), gloam_stalker: gloam('bark_stalker', { swing: 'bite', step: 'step_paw' }), lantern_eater: gloam('bark_eater', { swing: 'swing_heavy', death: 'death_big' }), umbral_cultist: { hit: 'hit_flesh', bark: 'bark_cultist', death: 'death_enemy', swing: 'swing_light' }, hollow_choir: gloam('bark_choir', { death: 'death_choir', pain: 'pain_choir' }), eclipse_horror: gloam('bark_eclipse', { death: 'death_eclipse', swing: 'swing_huge' }),
  ...Object.fromEntries(STEEDS.map((s, i): [string, Voice] => [s.body, { hit: 'hit_flesh', bark: 'horse_snort', death: 'death_beast', swing: 'swing_light', step: 'step_hoof', pitch: 1.05 - i * 0.08 }])),
  mount_wyvern: scaled({ pitch: 1.08 }), drakeling: scaled({ bark: 'bark_drakeling', swing: 'bite', step: 'step_paw', pitch: 1.1 }), drake: scaled(), drake_crested: scaled({ pitch: 1.08 }), drake_spined: scaled({ pitch: 1.05 }), wyrm: scaled({ hit: 'hit_stone', bark: 'bark_wyrm', death: 'death_wyrm' }), wyrm_horned: scaled({ hit: 'hit_stone', bark: 'bark_wyrm', death: 'death_wyrm', pitch: 0.94 }),
  bone_dragon: { ...bones({ bark: 'bark_wyrm', death: 'death_king', swing: 'dragon_bite', wing: 'wing_skin', pitch: 0.86 }) }, wyrmkin: scaled({ wing: undefined, swing: 'swing_huge', pitch: 1.18 }), wyrmkin_seer: scaled({ wing: undefined, bark: 'bark_drakeling', swing: 'swing_light', pitch: 0.8 }),
  roc: bird('bark_roc', { death: 'death_big', swing: 'dragon_bite' }), carrion_bird: bird('bark_carrion'), marchwing: bird('bark_marchwing', { death: 'death_beast' }), harpy: bird('bark_harpy', { swing: 'swing_light' }), bat_swarm: bird('bark_bats', { death: 'death_bats', wing: undefined, pain: undefined }), moth_giant: bird('bark_moth', { death: 'death_spider', pain: undefined }),
};

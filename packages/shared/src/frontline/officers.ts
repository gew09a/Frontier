import type { EnemyDef } from '../data/enemies.ts';
import type { EnemyAbilityDef } from '../data/types.ts';
import { enemyFrom } from '../realm/archetypes.ts';
import type { EnemyDraft } from '../realm/draft.ts';
import { asAbility, call } from '../war/hostAbilities.ts';
import type { FrontFoeId } from './foes.ts';

/**
 * Who holds a quarter of a place of theirs (places/quarters.ts) or a stage of a town: the hard fights on the way to whoever commands there. Each asks something else
 * of a group, so that there is work for whoever holds, whoever mends and whoever shoots:
 *   gatebreaker   turns on whoever is in front of him: somebody with a shield holds him with his face to a wall, the others stay behind his back;
 *   marrow        knits himself together and wails: somebody has to break it, every time;
 *   drums         has more of them drummed out of the huts when he bleeds: whoever is quick takes those, before they take whoever mends;
 *   slings        rains stones on three places at once and will not be stood beside: spread out, and somebody goes and gets him.
 * How tough they are for how many stands in WAR.men (tuning.ts). No imports of the war's rules here: the book of all enemies takes these in.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a';
const DRAFTS: Readonly<Record<string, EnemyDraft>> = {
  gatebreaker: { name: 'Gatebreaker', title: 'Opens Them from Either Side', kind: 'brute', rank: 'champion', level: 12, body: 'brute', scale: 1.36, tint: [SOOT, 0.4], abilities: ['e_heavy_blow', 'e_ground_slam', 'h_press'], hide: 'mail', carries: 'chief', tough: 0.62, fierce: 0.72 },
  marrow: { name: 'Marrow Singer', title: 'Puts Them Back Together', kind: 'caster', rank: 'champion', level: 12, body: 'cultist', scale: 1.3, tint: [BONE, 0.55], abilities: ['h_ember', 'e_mend', 'e_wail', 'e_cinderfall'], school: 'fire', carries: 'chief', tough: 0.62, fierce: 0.7 },
  drums: { name: 'Drum Captain', title: 'They Hear Him in the Next Valley', kind: 'fighter', rank: 'champion', level: 12, body: 'champion', scale: 1.28, tint: [RED, 0.4], abilities: ['e_sweeping_blade', 'h_whip', 'fo_drum_out', 'fo_drum_again'], hide: 'mail', carries: 'chief', tough: 0.62, fierce: 0.72 },
  slings: { name: 'Master of Slings', title: 'Has Not Missed Since Spring', kind: 'archer', rank: 'champion', level: 12, body: 'poacher', scale: 1.26, tint: [HIDE, 0.5], abilities: ['h_quarrel', 'e_volley_fire', 'h_fire_pot'], hide: 'leather', carries: 'chief', tough: 0.62, fierce: 0.72 },
};
export const OFFICER_ABILITIES: Readonly<Record<string, EnemyAbilityDef>> = { fo_drum_out: asAbility('fo_drum_out', call('Drum Them Out', 'front:militia', 3, 0.7)), fo_drum_again: asAbility('fo_drum_again', call('And Again', 'front:militia', 4, 0.35)) };
export const FRONT_OFFICERS = Object.fromEntries(Object.entries(DRAFTS).map(([k, d]) => [`front:${k}`, enemyFrom('cinderlands', `front:${k}`, d)])) as Readonly<Record<FrontFoeId, EnemyDef>>;
const KINDS = Object.keys(DRAFTS) as readonly string[];
/** The `i`-th officer of a place: no two in a row fight alike, and it is always the same one there. */
export const officerFor = (seed: number, i: number): FrontFoeId => `front:${KINDS[(seed + i) % KINDS.length]!}`;
/** What a group is told on the board when it stands before him. */
export const OFFICER_SAYS: Readonly<Record<string, string>> = {
  'front:gatebreaker': 'Whoever carries a shield turns him to a wall. Nobody else stands before him', 'front:marrow': 'He mends himself and wails. Break it, every time', 'front:drums': 'He has more of them drummed out. Be quick with those', 'front:slings': 'Stones on three places at once. Spread out, and somebody goes and gets him',
};

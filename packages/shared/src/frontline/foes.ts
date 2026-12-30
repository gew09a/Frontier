import type { EnemyDef } from '../data/enemies.ts';
import { enemyFrom } from '../realm/archetypes.ts';
import type { EnemyDraft } from '../realm/draft.ts';
import type { Good, LandId, NodeDef } from './types.ts';
import { overHere } from './worth.ts';

/**
 * The people whose land this is: the Vhar. Tall, many, and at war with somebody for as long as they can count; they were at it
 * among themselves until we came, and they have eight warlords, roads, smiths and somebody who writes down who has eaten.
 * Strength follows from the rules of all enemies (realm/archetypes.ts); a spawn says its own level, 12 to 19.
 */
export type FrontFoeId = `front:${string}`;
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a';

/** What they have learned from nobody: blows of the old Host by the names they have over here, where whoever shoots has a sling. */
export const FRONT_ABILITY_NAMES: Readonly<Record<string, string>> = { h_quarrel: 'Slingstone' };

const RANKS: Readonly<Record<string, EnemyDraft>> = {
  spear: { name: 'Vhar Spearman', kind: 'fighter', level: 12, body: 'skirmisher', scale: 1.08, tint: [HIDE, 0.35], abilities: ['e_lunge'], hide: 'leather', carries: 'raider' },
  axe: { name: 'Vhar Axeman', kind: 'fighter', level: 12, body: 'skirmisher', scale: 1.14, tint: [RED, 0.3], abilities: ['e_sweeping_blade'], hide: 'leather', carries: 'raider' },
  slinger: { name: 'Vhar Slinger', kind: 'archer', level: 12, body: 'poacher', scale: 1.06, tint: [HIDE, 0.55], abilities: ['h_quarrel'], hide: 'leather', carries: 'raider', /* From afar no more than a spear does close by: two of them were death for everybody (tests/bots/frontEven.ts). */ fierce: 0.68 },
  hound: { name: 'Vhar War Hound', kind: 'swift', level: 12, body: 'snow_wolf', scale: 1.02, tint: [SOOT, 0.65], abilities: ['e_hamstring'], carries: 'wolf' },
  singer: { name: 'Vhar Shaman', kind: 'caster', level: 12, body: 'cultist', scale: 1.06, tint: [BONE, 0.45], abilities: ['h_ember'], school: 'fire', carries: 'raider', fierce: 0.7 },
  breaker: { name: 'Vhar Brute', kind: 'brute', rank: 'elite', level: 12, body: 'brute', scale: 1.2, tint: [HIDE, 0.3], abilities: ['e_ground_slam'], hide: 'mail', carries: 'raider' },
  shield: { name: 'Vhar Shieldbearer', kind: 'fighter', level: 15, body: 'skirmisher', scale: 1.2, tint: [SOOT, 0.45], abilities: ['h_shield_shove', 'e_sweeping_blade'], hide: 'mail', carries: 'raider' },
  caller: { name: 'Vhar Warcaller', kind: 'fighter', rank: 'elite', level: 12, body: 'champion', scale: 1.05, tint: [RED, 0.3], abilities: ['e_sweeping_blade', 'e_rally'], hide: 'mail', carries: 'chief' },
  // Those who live here. Everybody has an axe behind the door, and most of them have used it: a neighbour is only an enemy who has not come yet.
  hand: { name: 'Vhar Villager', kind: 'fighter', level: 12, body: 'cutthroat', scale: 1.05, tint: [HIDE, 0.5], abilities: ['e_lunge'], hide: 'bare', carries: 'raider', tough: 0.7, fierce: 0.75 },
  elder: { name: 'Vhar Elder', kind: 'fighter', level: 12, body: 'poacher', scale: 1.02, tint: [BONE, 0.5], abilities: ['e_heavy_blow'], hide: 'bare', carries: 'raider', tough: 0.65, fierce: 0.75 },
  militia: { name: 'Vhar Militia', kind: 'fighter', level: 12, body: 'cutthroat', scale: 1.08, tint: [RED, 0.35], abilities: ['e_lunge'], hide: 'leather', carries: 'raider', tough: 0.85, fierce: 0.85 },
  dog: { name: 'Village Dog', kind: 'swift', level: 12, body: 'snow_wolf', scale: 0.74, tint: [HIDE, 0.6], abilities: [], carries: 'wolf', tough: 0.45, fierce: 0.6 },
};
/**
 * What the Vhar have made for themselves out of what they offer to their gods, and what came when they called. Each of them fights exactly as the one he
 * stands in for, so nothing is harder or easier for it: `foeFor` sends one of these instead now and then, and war gates let them through first.
 */
const OFFERED: Readonly<Record<string, EnemyDraft>> = {
  imp: { ...RANKS.hound!, name: 'Blood Imp', body: 'cinderling', scale: 1.02, tint: [RED, 0.6], carries: 'raider', loot: 'scant' },
  war_bear: { ...RANKS.breaker!, name: 'Vhar War Bear', body: 'bear', tint: [SOOT, 0.55], carries: 'wolf' },
  altar: { ...RANKS.breaker!, name: 'Altar Walker', body: 'stone_elemental', tint: [SOOT, 0.45] },
  pyre: { ...RANKS.singer!, name: 'Pyre Elemental', body: 'fire_elemental', tint: undefined, carries: 'none' },
  possessed: { ...RANKS.axe!, name: 'Possessed Soldier', body: 'cutthroat', tint: [BONE, 0.45] },
};
/**
 * Elves and dwarves the Vhar hold as slaves, and make to fight for them. The same rule: each fights exactly as the one he stands in for. Who that is and
 * how many of them there are is said in `orSlave`; those who are made to work stand with the work (haunts/foes.ts).
 */
const SLAVES: Readonly<Record<string, EnemyDraft>> = {
  elf_sling: { ...RANKS.slinger!, name: 'Enslaved Elf', tint: [SOOT, 0.4] },
  elf_spear: { ...RANKS.spear!, name: 'Enslaved Elf', tint: [SOOT, 0.4] },
  dwarf_spear: { ...RANKS.spear!, name: 'Enslaved Dwarf', tint: [SOOT, 0.5] },
  dwarf_axe: { ...RANKS.axe!, name: 'Enslaved Dwarf', tint: [SOOT, 0.5] },
};
/** Whoever commands somewhere: a node names him (`lord` in the plan). Elites are a fight for one careful player; for a champion one brings somebody. */
const CAPTAINS: Readonly<Record<string, EnemyDraft>> = {
  orsk: { name: 'Captain Orsk', kind: 'fighter', rank: 'elite', level: 12, body: 'champion', scale: 1.15, tint: [HIDE, 0.4], abilities: ['e_sweeping_blade', 'h_whip'], hide: 'mail', carries: 'chief' },
  hekka: { name: 'Captain Hekka', kind: 'fighter', rank: 'elite', level: 12, body: 'champion', scale: 1.1, tint: [RED, 0.45], abilities: ['e_sabre_rush', 'e_sweeping_blade'], hide: 'leather', carries: 'chief' },
  varruk: { name: 'Overseer Varruk', kind: 'brute', rank: 'champion', level: 14, body: 'brute', scale: 1.5, tint: [SOOT, 0.5], abilities: ['e_ground_slam', 'e_cinderfall', 'e_heavy_blow'], school: 'fire', hide: 'mail', carries: 'chief' },
  sedge: { name: 'Overseer Sedge', kind: 'caster', rank: 'champion', level: 14, body: 'cultist', scale: 1.4, tint: [BONE, 0.6], abilities: ['h_ember', 'h_open_door', 'h_shut_door'], school: 'nature', carries: 'chief' },
  ghent: { name: 'Captain Ghent', kind: 'fighter', rank: 'champion', level: 14, body: 'champion', scale: 1.4, tint: [SOOT, 0.35], abilities: ['e_sweeping_blade', 'h_press', 'e_sweep_round'], hide: 'mail', carries: 'chief' },
  urda: { name: 'Captain Urda', kind: 'archer', rank: 'champion', level: 16, body: 'poacher', scale: 1.4, tint: [BONE, 0.4], abilities: ['h_quarrel', 'h_pot_rain', 'h_shut_door'], hide: 'leather', carries: 'chief' },
  lampwright: { name: 'Morvan the Firecaller', kind: 'caster', rank: 'champion', level: 16, body: 'cultist', scale: 1.45, tint: [RED, 0.5], abilities: ['h_ember', 'e_cinderfall', 'h_open_door'], school: 'fire', carries: 'chief' },
  yrsa: { name: 'Captain Yrsa', kind: 'fighter', rank: 'elite', level: 12, body: 'champion', scale: 1.12, tint: [BONE, 0.45], abilities: ['e_sabre_rush', 'h_whip'], hide: 'leather', carries: 'chief' },
  murk: { name: 'Overseer Murk', kind: 'brute', rank: 'champion', level: 14, body: 'brute', scale: 1.45, tint: [HIDE, 0.55], abilities: ['e_ground_slam', 'e_heavy_blow', 'e_sweep_round'], hide: 'leather', carries: 'chief' },
  harrak: { name: 'Warchief Harrak', kind: 'fighter', rank: 'champion', level: 17, body: 'commander', scale: 1.45, tint: [RED, 0.45], abilities: ['e_sweeping_blade', 'e_ground_slam', 'h_press', 'e_sabre_rush'], hide: 'mail', carries: 'chief' },
  ilsk: { name: 'Matron Ilsk', kind: 'archer', rank: 'champion', level: 16, body: 'poacher', scale: 1.35, tint: [HIDE, 0.35], abilities: ['h_quarrel', 'h_pot_rain', 'e_heavy_blow'], hide: 'leather', carries: 'chief' },
  hush: { name: 'Captain Vold', kind: 'fighter', rank: 'champion', level: 14, body: 'champion', scale: 1.35, tint: [SOOT, 0.5], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_heavy_blow'], hide: 'mail', carries: 'chief' },
  maugrim: { name: 'Warlord Maugrim', kind: 'fighter', rank: 'champion', level: 18, body: 'commander', scale: 1.5, tint: [RED, 0.35], abilities: ['e_sweeping_blade', 'e_sabre_rush', 'e_ground_slam', 'e_cinderfall', 'h_press'], hide: 'mail', carries: 'chief' },
  brannoch: { name: 'Brannoch Cut', kind: 'brute', rank: 'champion', level: 16, body: 'brute', scale: 1.4, tint: [BONE, 0.4], abilities: ['e_ground_slam', 'e_heavy_blow', 'h_shut_door'], hide: 'mail', carries: 'chief' },
  miller: { name: 'The Miller', kind: 'fighter', rank: 'champion', level: 17, body: 'champion', scale: 1.4, tint: [BONE, 0.6], abilities: ['e_sweeping_blade', 'h_press', 'e_heavy_blow'], hide: 'leather', carries: 'chief' },
  tallow: { name: 'Mother Tallow', kind: 'caster', rank: 'champion', level: 17, body: 'cultist', scale: 1.4, tint: [HIDE, 0.45], abilities: ['h_ember', 'e_cinderfall', 'h_shut_door'], school: 'fire', carries: 'chief' },
  skell: { name: 'Skell of the Weir', kind: 'archer', rank: 'champion', level: 18, body: 'poacher', scale: 1.4, tint: [SOOT, 0.45], abilities: ['h_quarrel', 'h_pot_rain', 'h_open_door'], hide: 'leather', carries: 'chief' },
  brede: { name: 'Hallgar Brede', kind: 'fighter', rank: 'champion', level: 18, body: 'commander', scale: 1.5, tint: [HIDE, 0.45], abilities: ['e_sweeping_blade', 'e_sweep_round', 'e_ground_slam', 'h_press'], hide: 'mail', carries: 'chief' },
};
/** How each of them fights, by name: what he keeps goes by that (gear/marks). */
export const CAPTAIN_KINDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(CAPTAINS).map(([k, d]) => [k, d.kind]));
const drafts: Readonly<Record<string, EnemyDraft>> = { ...RANKS, ...OFFERED, ...SLAVES, ...CAPTAINS };
/** They come in twos and threes, so each of them was drawn up as two thirds of what walks about alone elsewhere (as with the Host, war/people.ts); what that is worth over here is said in worth.ts, for everybody. */
const SHARE: Readonly<Record<EnemyDef['rank'], { tough: number; fierce: number; xp: number }>> = { normal: { tough: 0.66, fierce: 0.62, xp: 0.7 }, elite: { tough: 0.85, fierce: 0.72, xp: 0.9 }, champion: { tough: 0.85, fierce: 0.72, xp: 1 }, boss: { tough: 0.92, fierce: 1, xp: 1 } };
export const FRONT_ENEMIES = Object.fromEntries(Object.entries(drafts).map(([k, d]) => {
  const s = SHARE[d.rank ?? 'normal'], e = enemyFrom('cinderlands', `front:${k}`, { ...d, tough: (d.tough ?? 1) * s.tough, fierce: (d.fierce ?? 1) * s.fierce });
  return [`front:${k}`, overHere({ ...e, xp: Math.max(1, Math.round(e.xp * s.xp)) })];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** What sort of man he is, for whoever has been sent after that sort (gear/did.ts): one who sings, one in mail, one who bites and barks. */
export function sortsOf(id: string): readonly ('singer' | 'mailed' | 'hound')[] { const d = drafts[id.replace(/^front:/, '')]; return !d ? [] : [...(d.kind === 'caster' && d.body !== 'fire_elemental' ? ['singer' as const] : []), ...(d.hide === 'mail' ? ['mailed' as const] : []), ...(/wolf|hound/.test(d.body ?? '') ? ['hound' as const] : [])]; }
/** Where the plan names nobody, or somebody unknown, whoever shouts loudest commands. */
export const captainOf = (n: Pick<NodeDef, 'lord'>): FrontFoeId => (n.lord !== undefined && Object.hasOwn(CAPTAINS, n.lord) ? `front:${n.lord}` : 'front:caller');

/**
 * Whoever commands is made for the group his place is made for (size.ts), between SLIGHTLY's two numbers by who is there: so many times the health of one of
 * his kind and so many times his blows. His blows grow more slowly: two shields and two who mend share what falls on one of them. Measured with
 * tests/bots/frontPower.ts: a fight of a minute and a half for five, of three for twenty.
 */
const LORDS: Readonly<Record<EnemyDef['rank'], readonly (readonly [people: number, health: number, power: number])[]>> = {
  normal: [[1, 1, 1]], elite: [[1, 1, 1], [2, 2, 1.1], [5, 6.5, 1.3], [10, 14, 1.6], [20, 28, 2]], champion: [[1, 0.6, 0.6], [2, 1.2, 0.8], [5, 4, 1], [10, 9, 1.3], [15, 14.5, 1.5], [20, 20, 1.7]], boss: [[1, 0.4, 0.55], [2, 0.65, 0.75], [5, 1.4, 1], [10, 2.6, 1.2], [20, 5, 1.5]],
};
export function lordScale(rank: EnemyDef['rank'], people: number): { health: number; power: number } {
  const l = LORDS[rank], i = l.findIndex(([n]) => n >= people);
  if (i <= 0) { const q = i < 0 ? l.at(-1)! : l[0]!; return { health: q[1], power: q[2] }; }
  const a = l[i - 1]!, b = l[i]!, t = (people - a[0]) / (b[0] - a[0]);
  return { health: a[1] + (b[1] - a[1]) * t, power: a[2] + (b[2] - a[2]) * t };
}

/** What layouts and musters call them. `luck`: 0 to 1, the same man for the same place. */
export type FoeRole = 'foot' | 'shot' | 'hound' | 'beast' | 'fire' | 'caster' | 'heavy' | 'lead' | 'captain' | 'folk' | 'levy' | 'dog';
/** Among whom somebody stands. `man`: his number there; of two who stand next to each other one at most is a slave, so a squad is never made of slaves alone. `good`: what the place lives on. */
export interface Among { readonly land: LandId; readonly man: number; readonly good?: Good | undefined }
export function foeFor(role: FoeRole, level: number, luck: number, among?: Among): FrontFoeId { const id = soldierFor(role, level, luck); return among ? orSlave(id, luck, among) : id; }
/** Of every two one may be a slave, and one in four of those is: one in eight of their ordinary troops. */
const HELD = 0.25;
/** Dwarves where stone and ore are dug, elves where trees are felled, and elsewhere as many of the one as of the other. */
const DUG: ReadonlySet<Good | undefined> = new Set<Good>(['iron', 'stone']), FELLED: ReadonlySet<Good | undefined> = new Set<Good>(['timber', 'hides']);
export function orSlave(id: FrontFoeId, luck: number, { land, man, good }: Among): FrontFoeId {
  // The peoples of this coast. Whichever land comes next has its own.
  if (land !== 'shore' || man % 2 === 0 || (luck * 61.803) % 1 >= HELD) return id;
  const dwarf = DUG.has(good) || (!FELLED.has(good) && (luck * 97.409) % 1 < 0.6);
  return id === 'front:slinger' ? 'front:elf_sling' : id === 'front:axe' ? 'front:dwarf_axe' : id === 'front:spear' ? (dwarf ? 'front:dwarf_spear' : 'front:elf_spear') : id;
}
function soldierFor(role: FoeRole, level: number, luck: number): FrontFoeId {
  switch (role) {
    case 'shot': return 'front:slinger'; case 'hound': case 'beast': return luck < 0.25 ? 'front:imp' : 'front:hound'; case 'fire': case 'caster': return luck < 0.2 ? 'front:pyre' : 'front:singer';
    // Their altars walk only where many are offered: in the east, by the camp of the army and round the fortress.
    case 'heavy': return luck < 0.3 ? 'front:war_bear' : luck > 0.8 && level >= 15 ? 'front:altar' : 'front:breaker'; case 'lead': case 'captain': return 'front:caller'; case 'folk': return luck < 0.24 ? 'front:elder' : 'front:hand'; case 'levy': return 'front:militia'; case 'dog': return 'front:dog';
    default: return level >= 14 && luck > 0.92 ? 'front:possessed' : level >= 16 && luck < 0.45 ? 'front:shield' : luck < 0.7 ? 'front:spear' : 'front:axe';
  }
}

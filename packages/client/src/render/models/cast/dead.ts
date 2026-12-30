import type { CharacterDesc } from '../../../contracts.ts';
import type { Part, Role } from './role.ts';
import { slaveFor } from './slaves.ts';

/**
 * The dead, demons, giants, what has been built and got up, and the kin of dragons: which body of the game (EnemyDef.body) is played by which model
 * that was made by hand. docs/art-cast-dead.md says why, and what is still missing. Whoever is not in here looks as he always did.
 *
 * `height`: from the ground to the highest point of the model as it stands, horns, hats and what it carries included, metres at scale 1.
 */
type Tint = NonNullable<CharacterDesc['tint']>;
/** Colder and colder: what lies in a barrow, what a knight has left, what lies under ice. */
const COLD = '#c4eee4', STEEL = '#bcd8ff', ICE = '#d2f2ff', WET = '#c8f0dc', WARM = '#ffdcb4', EMBER = '#ffb060', SUN = '#ffe6ae', GREEN = '#d8f5b0';
const as = (r: Role, change: Partial<Role>): Role => ({ ...r, ...change });
const role = (model: string, height: number, muzzle: NonNullable<Role['muzzle']>, rim: string, rimStrength: number, tint?: Tint): Role => ({ worn: [model], height, muzzle, rim, rimStrength, ...(tint ? { tint } : {}) });

const footman = role('skeleton_footman', 1.92, { bone: 'gripR', at: [-0.2, -0.42, 0.3] }, COLD, 0.5);
/** Arrows in his ribs and somebody's thigh for a club: whoever has a load to carry, or fell where he stood. */
const rattler = role('rattlebones', 2, { bone: 'handR', at: [-0.12, -0.5, 0.15] }, COLD, 0.5);
const mage = role('bone_mage', 2.18, { bone: 'flame', at: [0, 0.08, 0] }, COLD, 0.5);
const king = role('barrow_king', 2.75, { bone: 'axe', at: [-0.3, 0.9, 0.1] }, COLD, 0.6);
const digger = role('zombie_gravedigger', 2.75, { bone: 'lantern', at: [0, -0.18, 0.06] }, '#dce6b8', 0.45);
const farmer = role('zombie_farmer', 1.88, { bone: 'jaw', at: [0, -0.08, 0.12] }, WET, 0.45);
const ghoul = role('ghoul', 1.84, { bone: 'jaw', at: [0, -0.1, 0.12] }, '#d5e6c4', 0.45);
const mummy = role('mummy', 1.98, { bone: 'handR', at: [0.05, -0.3, 0.15] }, SUN, 0.4);
const golem = role('rock_golem', 3.2, { bone: 'handL', at: [0, -0.3, 0.3] }, '#e8f6dc', 0.4);
const troll = role('cave_troll', 4.5, { bone: 'handL', at: [0, -0.3, 0.3] }, '#ffe4bd', 0.35);
const scarecrow = role('scarecrow', 2.16, { bone: 'gripR', at: [-0.17, -0.5, 0.2] }, '#ffe2b4', 0.4);
const wisp = role('grave_wisp', 2.3, { bone: 'jaw', at: [0, -0.2, 0.12] }, GREEN, 0.6);
const lich = role('lich', 3, { bone: 'gripR', at: [0, 0.45, 0] }, '#cdefff', 0.7);
const wyvern = role('wyvern', 2.75, { bone: 'jaw', at: [0, -0.02, 0.5] }, '#f2f0c8', 0.35);
const elder = role('elder_drake', 2.95, { bone: 'jaw', at: [0, 0, 0.66] }, '#ffe2c4', 0.4);
const shroud = as(mummy, { height: 1.96, rim: WET, tint: ['#4f7a64', 0.34], light: '#b6f58a' });
/** What the Empire of the Vhar has bled, bound and sewn together. */
const BLOOD = '#ffc4ae';
const celebrant = role('goat_celebrant', 2.45, { bone: 'head', at: [0, -0.1, 0.3] }, BLOOD, 0.45);
const whisperer = role('pact_whisperer', 2.35, { bone: 'head', at: [0, -0.2, 0.3] }, BLOOD, 0.5);
const fiend = role('horned_fiend', 2.45, { bone: 'handR', at: [0.05, -0.55, 0.1] }, BLOOD, 0.5);
const flesh = role('flesh_golem', 2.42, { bone: 'handR', at: [0.05, -0.6, 0.05] }, BLOOD, 0.4);
const hound = role('blood_hound', 1.42, { bone: 'jaw', at: [0, -0.05, 0.16] }, BLOOD, 0.4);
const embraced = role('embraced', 2.2, { bone: 'handR', at: [0, -0.25, 0.06] }, BLOOD, 0.4);
const bones = role('bone_golem', 3, { bone: 'handL', at: [0, -0.45, 0.3] }, COLD, 0.45);
const pyre = role('pyre_elemental', 2.4, { bone: 'handR', at: [0, -0.4, 0.06] }, EMBER, 0.6);

/** By body. */
export const DEAD: Readonly<Record<string, Role>> = {
  skeleton: footman,
  bone_archer: role('skeleton_bowman', 1.98, { bone: 'gripL', at: [0, 0.05, 0.1] }, COLD, 0.5),
  bone_mage: mage,
  // The same hood and staff: what went down with its order is green, what never left its barrow has no colour left.
  drowned_monk: as(mage, { height: 2.12, rim: WET, tint: ['#5f7f68', 0.6], light: '#b6f58a' }),
  wight: as(mage, { height: 2.22, rim: '#a8efdf', rimStrength: 0.7, tint: ['#8fb3ac', 0.6], light: '#5fe8cc' }),
  revenant: as(king, { height: 2.5, rim: STEEL, tint: ['#5a6480', 0.45], light: '#6fa8ff' }),
  barrow_guard: as(footman, { height: 2.15, rim: '#b6ead9', tint: ['#8a7a4a', 0.4] }),
  hollow_king: as(king, { height: 2.7, rim: '#b4f0e0', rimStrength: 0.75 }),
  frost_dead: as(footman, { height: 2, rim: ICE, rimStrength: 0.65, tint: ['#a9cfe6', 0.6], light: '#8fe4ff' }),
  ghoul, drowned: as(farmer, { tint: ['#5f8f7a', 0.35] }), charnel_hulk: digger, embalmed: mummy,
  embalmed_priest: role('mummy_priest', 2.45, { bone: 'staff', at: [0, 0.6, 0] }, '#ffdf9a', 0.5),
  pale_regent: as(lich, { tint: ['#bcd6ea', 0.55], light: '#7fd0ff' }),
  bog_wraith: wisp, hollow_choir: { ...role('choir', 2.78, { bone: 'bell', at: [0, -0.5, 0.1] }, '#d6c8ff', 0.6), light: '#a98cff' },
  cinderwick: role('wickling', 1.62, { bone: 'head', at: [0, -0.02, 0.22] }, '#ffcf8a', 0.5),
  cinderling: role('fire_imp', 1.38, { bone: 'flame', at: [0, 0.08, 0.05] }, EMBER, 0.45),
  hedge_strawman: scarecrow, hedge_reeve: as(scarecrow, { height: 2.5, rim: '#ffcf8a', tint: ['#4a3a34', 0.45] }),
  ogre: role('ogre', 2.85, { bone: 'handL', at: [0, -0.3, 0.15] }, WARM, 0.4),
  hill_giant: troll, frost_giant: as(troll, { rim: '#cfeaff', rimStrength: 0.55, tint: ['#a9c8dc', 0.55] }),
  stone_elemental: golem, stone_golem: as(golem, { height: 4.5, rim: '#ffe9c4', tint: ['#a08a6c', 0.45], light: '#ffb04a' }),
  drake: elder, wyrm: as(elder, { height: 6.8, rim: '#ffcfa0', rimStrength: 0.5 }), wyrm_horned: as(elder, { height: 6.8, rim: '#cfe6ff', rimStrength: 0.5, tint: ['#6a7488', 0.5], light: '#a8d0ff' }),
  drake_crested: as(wyvern, { tint: ['#4f7a4a', 0.55] }), drake_spined: as(wyvern, { rim: '#dcf4ff', rimStrength: 0.5, tint: ['#a9cbe2', 0.6], light: '#8fe4ff' }),
  drakeling: as(wyvern, { height: 1.75, rim: '#ffd9a8', tint: ['#b0602f', 0.55] }),
};

/** Some are called one thing and have the body of another, because there was no better one. For them the name decides: enemy → who plays him. */
const NAMED: Readonly<Record<string, Role>> = {
  'front:sexton': as(digger, { height: 2.4 }),
  'front:wild_beachcomber': as(digger, { height: 4.6, rim: WET }),
  'front:cave_salt_last': as(digger, { height: 4.4 }),
  'front:cave_fen_last': as(ghoul, { height: 1.7, tint: ['#4a5a30', 0.3] }),
  'front:cave_fire_last': as(elder, { height: 3.2 }),
  'front:cave_drums_last': as(king, { height: 2.75, rim: STEEL, light: '#ff8a5a' }),
  'front:cave_field_last': as(scarecrow, { height: 2.2 }), 'front:wild_rick': as(scarecrow, { height: 2.2 }),
  'front:burnt_heap': as(golem, { height: 2.75, rim: EMBER, light: '#ff7a24' }),
  'front:burnt_sweeper': role('fire_imp', 1.6, { bone: 'flame', at: [0, 0.08, 0.05] }, EMBER, 0.45),
  'front:wild_left_to_guard': as(king, { height: 2.95, rim: '#ffe0a0', tint: ['#9a9484', 0.6] }), 'front:stone_sleeper': as(king, { height: 2.95, rim: '#ffe0a0', tint: ['#9a9484', 0.6] }), 'front:great_offering': role('old_offering', 2.7, { bone: 'head', at: [0, -0.3, 0.6] }, BLOOD, 0.45), 'front:great_ninth_guest': as(bones, { height: 6.6, rim: BLOOD, light: '#ff4a2a' }),
  'front:burnt_hand': as(footman, { light: '#ff8a3c' }), 'front:burnt_carrier': as(rattler, { light: '#ff8a3c' }), 'front:burnt_bellows': as(ghoul, { light: '#ff8a3c' }), 'front:burnt_stoker': as(mage, { light: '#ff8a3c' }),
  mill_carrier: rattler, 'front:shift_carrier': rattler, 'front:not_relieved': rattler, 'dawnreach:footsore': rattler, sergeant_nobody: rattler, 'palewaste:f_kings_hound': role('bone_hound', 1.6, { bone: 'jaw', at: [0, -0.05, 0.3] }, ICE, 0.5),
  // Brothers were laid down in their shrouds, and came up in them. Their abbot kept his staff.
  drowned_brother: shroud, drowned_novice: shroud, abbot: as(lich, { height: 2.2, rim: WET, tint: ['#6f8a5a', 0.45], light: '#b6f58a' }),
  precentor: { ...role('choir', 2.78, { bone: 'bell', at: [0, -0.5, 0.1] }, WET, 0.6), light: '#a8dcf0' },
  // What the Vhar have left lying about, and what walks about because of it (shared frontline/wild).
  'front:wild_scapegoat': role('scapegoat', 1.42, { bone: 'head', at: [0, -0.05, 0.22] }, BLOOD, 0.35), 'front:wild_thrice_offered': role('thrice_offered', 1.7, { bone: 'headC', at: [0, -0.05, 0.2] }, BLOOD, 0.4),
  'front:wild_handling': role('handling', 0.95, { bone: 'rhand', at: [0.2, 0.2, 0] }, BLOOD, 0.4), 'front:wild_blood_pool': role('blood_elemental', 2.75, { bone: 'handR', at: [0, -0.5, 0.1] }, BLOOD, 0.5),
  'front:shift_upper': as(footman, { height: 1.95 }), 'front:shift_lower': as(digger, { height: 2.1 }),
  'front:old_last_sheaf': as(scarecrow, { height: 3 }), 'front:wild_night_mower': as(scarecrow, { height: 2.25, light: '#ff3a2a' }),
  'front:wild_grass_widow': as(wisp, { height: 2.15, rim: '#bdb4ec', light: '#ff6a78' }),
};
/** Of the Vhar at the front: whoever is not one of their people (people.ts). Sorts of them, and by whom each is played. */
const EMPIRE: readonly (readonly [Role, ...string[]])[] = [
  // Who sings to the gods of the Vhar, and who has bargained with them.
  [celebrant, 'singer', 'gate_singer', 'row_caller', 'mother_tow', 'tally_clerk', 'hammer_stoker', 'hammer_quencher', 'lamp_smoker', 'lamp_singer'],
  [whisperer, 'sedge', 'lampwright', 'tallow', 'ondreg', 'morva', 'marrow'],
  // Who has been made larger than people are.
  [flesh, 'breaker', 'lamp_often'], [fiend, 'varruk', 'murk', 'brannoch', 'old_seam', 'lt_dorrum', 'hobrek', 'gatebreaker'], [as(fiend, { height: 2.2 }), 'hammer_smith'],
  [embraced, 'lamp_mended', 'possessed'], [role('blood_imp', 1.5, { bone: 'handR', at: [0, -0.1, 0.05] }, BLOOD, 0.4), 'imp'],
  [role('war_bear', 2.2, { bone: 'jaw', at: [0, -0.1, 0.2] }, BLOOD, 0.35), 'war_bear'], [role('altar_walker', 2.45, { bone: 'jaw', at: [0, 0, 0.4] }, BLOOD, 0.35), 'altar'], [hound, 'hound', 'yard_hound', 'kennel_hound', 'lamp_hound'], [pyre, 'pyre'],
];
const VHAR: Readonly<Record<string, Role>> = Object.fromEntries(EMPIRE.flatMap(([r, ...who]) => who.map((id) => [`front:${id}`, r])));
const OFFERED: ReadonlySet<string> = new Set(['scapegoat', 'thrice_offered', 'handling', 'blood_elemental', 'old_offering', 'bone_golem']);
/** Of these the beasts are in charge (beasts.ts): they are called after an animal and have the body of a stone, or of mud. */
const NOT_OURS: ReadonlySet<string> = new Set(['front:wild_lodger', 'front:wild_nugget', 'front:wild_churn', 'front:wild_grey_uncle']);
/** Dead of whom there are several at a time, though their body is that of a knight: a crown on each of them would be a joke. */
const PLAIN_KNIGHT = as(footman, { height: 2.2, rim: STEEL, tint: ['#5a6480', 0.45] }), RANK_AND_FILE: ReadonlySet<string> = new Set(['front:wild_uninvited', 'front:cave_seat', 'front:wild_banked_smith', 'gloamwood:old_watch', 'palewaste:gate_sentry']);

/** Two colours, one over the other, as one: what a model has by nature when it plays this body, and what this enemy has been given on top. */
export function over(under: Tint | undefined, top: Tint | undefined): Tint | undefined {
  if (!under || !top) return top ?? under;
  const part = (h: string, i: number): number => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), k = 1 - (1 - under[1]) * (1 - top[1]), share = top[1] / k;
  return [`#${[0, 1, 2].map((i) => Math.round(part(under[0], i) * (1 - share) + part(top[0], i) * share).toString(16).padStart(2, '0')).join('')}`, Number(Math.min(0.85, k).toFixed(3))];
}

/** Who plays this enemy, or null if nobody of ours does. */
export function deadFor(body: string, enemy: string, tint?: CharacterDesc['tint']): Part | null {
  const slave = slaveFor(enemy); if (slave) return slave;
  const id = enemy.replace(/_last\d$/, '_last'), named = NAMED[id] ?? VHAR[enemy], r = named ?? (body === 'revenant' && RANK_AND_FILE.has(enemy) ? PLAIN_KNIGHT : DEAD[body]); if (!r || NOT_OURS.has(enemy)) return null;
  // The old bodies were told apart by their colour alone. What has been painted for the Vhar has colours of its own, and a breath of the other is enough.
  const t = over(r.tint, tint && (VHAR[enemy] || OFFERED.has(r.worn[0]!)) ? [tint[0], tint[1] * 0.35] : tint); return { name: named ? id : body, role: r, ...(t ? { tint: t } : {}) };
}

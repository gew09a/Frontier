import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { EnemyDraft } from '../../realm/draft.ts';
import type { FrontFoeId } from '../foes.ts';
import { overHere } from '../worth.ts';

/**
 * Those of theirs who came to work and not to fight. Each is for one person in what he was handed, one after the other all evening long: about twelve seconds, and a
 * third of his health (tests/bots/frontHaunts.ts). They belong to no place and count for no war. No imports of quests here: the book of all enemies takes them in.
 */
const foe = (id: string, d: Omit<EnemyDraft, 'level' | 'carries'> & Partial<Pick<EnemyDraft, 'carries'>>): readonly [FrontFoeId, EnemyDef] => { const key = `front:${id}` as FrontFoeId; return [key, overHere(enemyFrom('cinderlands', key, { level: 12, hide: 'leather', ...d, carries: d.carries ?? 'raider' }))]; };
const WORKERS = Object.fromEntries([
  foe('feller', { name: 'Vhar Feller', kind: 'fighter', body: 'cutthroat', scale: 1.1, tint: ['#8a5a34', 0.45], abilities: ['e_heavy_blow'], tough: 0.6, fierce: 0.5 }),
  foe('hauler', { name: 'Vhar Hauler', kind: 'fighter', body: 'skirmisher', scale: 1.16, tint: ['#6a4a38', 0.4], abilities: ['e_lunge'], tough: 0.7, fierce: 0.48 }),
  foe('barker', { name: 'Vhar Skinner', kind: 'archer', body: 'poacher', scale: 1.04, tint: ['#7a6a44', 0.5], abilities: ['h_quarrel'], tough: 0.55, fierce: 0.46 }),
  foe('yard_hound', { name: 'Yard Hound', kind: 'swift', body: 'snow_wolf', scale: 0.92, tint: ['#4a3a30', 0.6], abilities: ['e_hamstring'], hide: 'leather', carries: 'wolf', tough: 0.55, fierce: 0.5 }),
  foe('kerf', { name: 'Overseer Kerf', kind: 'fighter', rank: 'elite', body: 'champion', scale: 1.18, tint: ['#8a4a2c', 0.45], abilities: ['e_sweeping_blade', 'e_heavy_blow'], tough: 0.86, fierce: 0.54 }),
  // The Scratchings.
  foe('digger', { name: 'Vhar Digger', kind: 'fighter', body: 'cutthroat', scale: 1.08, tint: ['#6a5a50', 0.5], abilities: ['e_heavy_blow'], tough: 0.62, fierce: 0.5 }),
  foe('sifter', { name: 'Vhar Sifter', kind: 'archer', body: 'poacher', scale: 1.02, tint: ['#7a4a38', 0.5], abilities: ['h_quarrel'], tough: 0.55, fierce: 0.46 }),
  foe('old_seam', { name: 'Overseer Grund', kind: 'brute', rank: 'elite', body: 'brute', scale: 1.25, tint: ['#5a4038', 0.5], abilities: ['e_ground_slam', 'e_heavy_blow'], tough: 0.6, fierce: 0.46 }),
  // The Low Graves.
  foe('well_dressed', { name: 'Restless Dead', kind: 'fighter', body: 'skeleton', scale: 1.02, tint: ['#a89c84', 0.4], abilities: ['e_bone_cleave'], hide: 'bare', carries: 'bandit', tough: 0.6, fierce: 0.5 }),
  foe('hired_mourner', { name: 'Grave Caller', kind: 'caster', body: 'bone_mage', tint: ['#6a6478', 0.4], abilities: ['e_shadow_bolt'], school: 'shadow', hide: 'bare', carries: 'bandit', tough: 0.58, fierce: 0.45 }),
  foe('sexton', { name: 'The Gravedigger', kind: 'fighter', rank: 'elite', body: 'revenant', scale: 1.12, tint: ['#5a5a4a', 0.5], abilities: ['e_heavy_blow', 'e_bone_cleave'], hide: 'bare', carries: 'bandit', tough: 0.84, fierce: 0.54 }),
  // The Kennels.
  foe('kennel_hound', { name: 'Kennel Hound', kind: 'swift', body: 'hyena', scale: 0.95, tint: ['#5a3a30', 0.5], abilities: ['e_hamstring'], carries: 'wolf', tough: 0.6, fierce: 0.52 }),
  foe('houndkeeper', { name: 'Vhar Houndkeeper', kind: 'fighter', body: 'skirmisher', scale: 1.08, tint: ['#7a5a40', 0.45], abilities: ['e_lunge'], tough: 0.66, fierce: 0.5 }),
  foe('old_mother', { name: 'Pack Mother', kind: 'swift', rank: 'elite', body: 'snow_wolf', scale: 1.4, tint: ['#8a7a70', 0.4], abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf', tough: 0.84, fierce: 0.54 }),
  // The Red Rows.
  foe('gleaner', { name: 'Vhar Harvester', kind: 'fighter', body: 'cutthroat', scale: 1.04, tint: ['#9a4a3a', 0.45], abilities: ['e_rend'], tough: 0.6, fierce: 0.42 }),
  foe('row_caller', { name: 'Vhar Flamecaller', kind: 'caster', body: 'cultist', scale: 1.02, tint: ['#8a3a34', 0.4], abilities: ['h_ember'], school: 'fire', tough: 0.58, fierce: 0.42 }),
  foe('mother_tow', { name: 'Matron Urla', kind: 'caster', rank: 'elite', body: 'cultist', scale: 1.24, tint: ['#c0a070', 0.45], abilities: ['h_ember', 'e_rend'], school: 'fire', tough: 0.7, fierce: 0.42 }),
  // The Droves.
  foe('drover', { name: 'Vhar Drover', kind: 'fighter', body: 'skirmisher', scale: 1.1, tint: ['#7a5a34', 0.45], abilities: ['e_lunge'], tough: 0.66, fierce: 0.5 }),
  foe('drove_dog', { name: 'Herding Hound', kind: 'swift', body: 'hyena', scale: 0.86, tint: ['#6a5a3a', 0.5], abilities: ['e_hamstring'], carries: 'wolf', tough: 0.55, fierce: 0.5 }),
  foe('hask', { name: 'Hask the Drover', kind: 'fighter', rank: 'elite', body: 'champion', scale: 1.14, tint: ['#7a4a2a', 0.45], abilities: ['e_sweeping_blade', 'e_lunge'], tough: 0.86, fierce: 0.54 }),
  // The Picked Field.
  foe('picker', { name: 'Scavenger Ghoul', kind: 'swift', body: 'ghoul', scale: 0.96, tint: ['#6a5a50', 0.5], abilities: ['e_leap_at'], hide: 'bare', carries: 'bandit', tough: 0.58, fierce: 0.5 }),
  foe('not_relieved', { name: 'Fallen Soldier', kind: 'fighter', body: 'skeleton', scale: 1.08, tint: ['#7a3a30', 0.4], abilities: ['e_bone_cleave'], hide: 'bare', carries: 'bandit', tough: 0.62, fierce: 0.45 }),
  foe('paymaster', { name: 'Captain Morn', kind: 'fighter', rank: 'elite', body: 'revenant', scale: 1.16, tint: ['#8a6a3a', 0.5], abilities: ['e_heavy_blow', 'e_bone_cleave'], hide: 'bare', carries: 'bandit', tough: 0.7, fierce: 0.47 }),
  // On the roads, after whoever walks there (jobs/): the first of them for somebody alone, and one of a pair has his hands full with him who is walked home.
  foe('raider', { name: 'Vhar Raider', kind: 'fighter', body: 'skirmisher', scale: 1.06, tint: ['#6a3a2c', 0.45], abilities: ['e_lunge'], tough: 0.58, fierce: 0.42 }),
  foe('raid_slinger', { name: 'Vhar Hunter', kind: 'archer', body: 'poacher', scale: 1.04, tint: ['#6a4a34', 0.5], abilities: ['h_quarrel'], tough: 0.5, fierce: 0.4 }),
  foe('raid_hound', { name: 'Hunting Hound', kind: 'swift', body: 'snow_wolf', scale: 0.9, tint: ['#3a3230', 0.6], abilities: ['e_hamstring'], carries: 'wolf', tough: 0.45, fierce: 0.42 }),
  // At the end of a trail.
  foe('hill_bear', { name: 'Hill Bear', kind: 'brute', rank: 'elite', body: 'bear', scale: 1.3, tint: ['#4a3a30', 0.35], abilities: ['e_maul_swipe'], carries: 'wolf', tough: 0.6, fierce: 0.46 }),
  foe('ghoul_queen', { name: 'Ghoul Matron', kind: 'swift', rank: 'elite', body: 'ghoul', scale: 1.35, tint: ['#5a4a48', 0.45], abilities: ['e_leap_at', 'e_rend'], hide: 'bare', carries: 'bandit', tough: 0.8, fierce: 0.52 }),
  foe('gray_leader', { name: 'Gray Pack Leader', kind: 'swift', rank: 'elite', body: 'wolf', scale: 1.4, tint: ['#8a8a88', 0.5], abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf', tough: 0.84, fierce: 0.54 }),
  // The Ritual Ground, the Fire Hill.
  foe('acolyte', { name: 'Vhar Acolyte', kind: 'caster', body: 'cultist', scale: 1.04, tint: ['#6a1a14', 0.55], abilities: ['h_ember'], school: 'fire', tough: 0.58, fierce: 0.44 }),
  foe('cage_guard', { name: 'Vhar Cage Guard', kind: 'fighter', body: 'skirmisher', scale: 1.16, tint: ['#4a2a22', 0.5], abilities: ['e_lunge'], tough: 0.68, fierce: 0.5 }),
  foe('blood_priest', { name: 'High Priest Vorrak', kind: 'caster', rank: 'elite', body: 'cultist', scale: 1.28, tint: ['#7a1410', 0.55], abilities: ['h_ember', 'e_rend'], school: 'fire', tough: 0.72, fierce: 0.44 }),
  foe('fire_keeper', { name: 'Fire Keeper Ulgra', kind: 'fighter', rank: 'elite', body: 'champion', scale: 1.2, tint: ['#6a2a1a', 0.5], abilities: ['e_sweeping_blade', 'e_heavy_blow'], tough: 0.84, fierce: 0.52 }),
]) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** An elf of the Giant Forest, who lives there somewhat freely: nobody's soldier, but he has a knife and his people's ground under his feet. */
export const FOREST_ELF: FrontFoeId = 'front:forest_elf';
const FREE = Object.fromEntries([foe('forest_elf', { name: 'Forest Elf', kind: 'fighter', body: 'cutthroat', scale: 1, abilities: ['e_lunge'], hide: 'bare', carries: 'bandit', tough: 0.7, fierce: 0.6 })]) as Readonly<Record<FrontFoeId, EnemyDef>>;
/** Elves and dwarves who are made to work here (../foes.ts), and whose place each of them has: he fights exactly as that one does, has the same things on him, and counts as one of them wherever somebody counts. */
const IN_PLACE_OF = { elf_feller: 'feller', elf_gleaner: 'gleaner', dwarf_hauler: 'hauler', dwarf_digger: 'digger' } as const;
export const FRONT_HAUNT_FOES: Readonly<Record<FrontFoeId, EnemyDef>> = { ...WORKERS, ...FREE, ...Object.fromEntries(Object.entries(IN_PLACE_OF).map(([id, of]) => { const key: FrontFoeId = `front:${id}`, dwarf = id.startsWith('dwarf_'); return [key, { ...WORKERS[`front:${of}`]!, id: key as EnemyDef['id'], name: dwarf ? 'Enslaved Dwarf' : 'Enslaved Elf' }]; })) };
/** All who do this work, by the name of one: him and whoever is made to do it for him. */
export const allWho = (work: string): readonly string[] => [work, ...Object.entries(IN_PLACE_OF).filter(([, of]) => of === work).map(([id]) => id)];

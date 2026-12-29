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
export const FRONT_HAUNT_FOES = Object.fromEntries([
  foe('feller', { name: 'Vhar Feller', kind: 'fighter', body: 'cutthroat', scale: 1.1, tint: ['#8a5a34', 0.45], abilities: ['e_heavy_blow'], tough: 0.6, fierce: 0.5 }),
  foe('hauler', { name: 'Vhar Hauler', title: 'Has Not Put It Down Since Morning', kind: 'fighter', body: 'skirmisher', scale: 1.16, tint: ['#6a4a38', 0.4], abilities: ['e_lunge'], tough: 0.7, fierce: 0.48 }),
  foe('barker', { name: 'Vhar Barker', title: 'Bark, Not Dogs', kind: 'archer', body: 'poacher', scale: 1.04, tint: ['#7a6a44', 0.5], abilities: ['h_quarrel'], tough: 0.55, fierce: 0.46 }),
  foe('yard_hound', { name: 'Yard Hound', kind: 'swift', body: 'snow_wolf', scale: 0.92, tint: ['#4a3a30', 0.6], abilities: ['e_hamstring'], hide: 'leather', carries: 'wolf', tough: 0.55, fierce: 0.5 }),
  foe('kerf', { name: 'Kerf', title: 'Takes a Little More Each Time', kind: 'fighter', rank: 'elite', body: 'champion', scale: 1.18, tint: ['#8a4a2c', 0.45], abilities: ['e_sweeping_blade', 'e_heavy_blow'], tough: 0.86, fierce: 0.54 }),
]) as Readonly<Record<FrontFoeId, EnemyDef>>;

import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { EnemyDraft } from '../../realm/draft.ts';
import type { FrontFoeId } from '../foes.ts';
import type { Nature } from './types.ts';

/**
 * The great ones: they walk about the land, each on a way of its own through its countries (trails.ts), and each is made for five to ten people.
 * One sees them from far off, and hears of them. They are nobody's: the Vhar go round them as we do.
 */
export interface GreatOne {
  /** None of its countries is on the land that is open: it is told of nowhere, and comes back with them. */ readonly rests?: true;
  readonly id: string; readonly in: readonly Nature[]; /** In power, by day and by night. */ readonly power: number;
  /** Walks so fast, in m/s. */ readonly pace: number;
  /** What people say when it is about, `{at}` being a country. */ readonly seen: string; readonly gone: string;
  /** What nobody else has: a piece for each trade, with a name of its own. */ readonly keeps: Readonly<Record<'warrior' | 'mage' | 'ranger', readonly [base: string, name: string]>>;
  readonly draft: Omit<EnemyDraft, 'level' | 'carries' | 'rank'>;
}
const ALL_GREAT: readonly GreatOne[] = [
  { id: 'harbour', in: ['strand', 'salt'], power: 135, pace: 1.9, seen: 'The Great Shore Crab has been seen near {at}.', gone: 'The Great Shore Crab has returned to the sea.',
    keeps: { warrior: ['greataxe', 'Crab Claw Axe'], mage: ['staff', 'Pearl Staff'], ranger: ['bow', 'Crab Shell Bow'] },
    draft: { name: 'Great Shore Crab', kind: 'brute', body: 'boat_crab', scale: 4.3, abilities: ['g_front', 'g_under', 'g_rain', 'g_call_crabs'], hide: 'mail' } },
  { id: 'slow_thunder', in: ['grass', 'fen', 'steps'], power: 140, pace: 2.2, seen: 'The Thunder Mammoth has been seen near {at}.', gone: 'The Thunder Mammoth has moved on.',
    keeps: { warrior: ['shield', 'Mammoth Bone Shield'], mage: ['orb', 'Thunder Orb'], ranger: ['crossbow', 'Mammoth Bone Crossbow'] },
    draft: { name: 'Thunder Mammoth', kind: 'brute', body: 'mammoth', scale: 2.5, tint: ['#6a5a48', 0.45], abilities: ['g_through', 'g_under', 'g_ring', 'g_call_ticks'], hide: 'leather' } },
  { id: 'chimney', rests: true, in: ['fire'], power: 150, pace: 1.7, seen: 'The Fire Giant has been seen near {at}.', gone: 'The Fire Giant has gone.',
    keeps: { warrior: ['greataxe', 'Molten Axe'], mage: ['staff', 'Molten Staff'], ranger: ['crossbow', 'Molten Crossbow'] },
    draft: { name: 'Fire Giant', kind: 'brute', body: 'magma_brute', scale: 2.7, abilities: ['g_fire_rain', 'g_under', 'g_front', 'g_call_clinkers'], school: 'fire', hide: 'stone' } },
  { id: 'nine_oaks', in: ['wood', 'falls'], power: 150, pace: 1.6, seen: 'The Elder Treant has been seen near {at}.', gone: 'The Elder Treant has taken root again.',
    keeps: { warrior: ['shield', 'Living Wood Shield'], mage: ['staff', 'Living Wood Staff'], ranger: ['bow', 'Living Wood Bow'] },
    draft: { name: 'Elder Treant', kind: 'brute', body: 'treant', scale: 2.65, tint: ['#6a5a34', 0.25], abilities: ['g_ring', 'g_rain', 'g_front', 'g_call_withies'], school: 'nature', hide: 'stone' } },
  { id: 'longest', in: ['falls', 'steps', 'high', 'fen'], power: 158, pace: 2, seen: 'The Great Serpent has been seen near {at}.', gone: 'The Great Serpent has gone back underground.',
    keeps: { warrior: ['greatsword', 'Serpent Fang Greatsword'], mage: ['orb', 'Serpent Eye Orb'], ranger: ['crossbow', 'Serpent Bone Crossbow'] },
    draft: { name: 'Great Serpent', kind: 'brute', body: 'sand_worm', scale: 3, tint: ['#4a5a5a', 0.45], abilities: ['g_front', 'g_under', 'g_rain', 'g_long_breath', 'g_call_eels'], hide: 'mail' } },
  // The first that the Vhar ever gave to their gods, and it was given back. It drags itself from altar to altar, and nobody has told it to stop.
  { id: 'offering', in: ['wood', 'high', 'grass'], power: 155, pace: 1.1, seen: 'The Old Offering has been seen near {at}.', gone: 'The Old Offering has gone back to its altar.',
    keeps: { warrior: ['greatsword', 'Sacrificial Greatsword'], mage: ['orb', 'Blood Orb'], ranger: ['bow', 'Black Horn Bow'] },
    draft: { name: 'The Old Offering', kind: 'brute', body: 'worldboss', scale: 3.2, speed: 2.4, chase: 4.2, tint: ['#5a1f1c', 0.5], abilities: ['g_ring', 'g_under', 'g_fire_rain', 'g_call_hands'], school: 'fire', hide: 'leather' } },
  { id: 'ninth_guest', rests: true, in: ['seat', 'drums'], power: 172, pace: 2.1, seen: 'The Bone Colossus has been seen near {at}.', gone: 'The Bone Colossus has fallen apart.',
    keeps: { warrior: ['greatsword', 'Colossus Greatsword'], mage: ['staff', 'Colossus Staff'], ranger: ['bow', 'Colossus Bow'] },
    draft: { name: 'Bone Colossus', kind: 'brute', body: 'wyrm', scale: 1.1, tint: ['#6a1f1c', 0.75], abilities: ['g_breath', 'g_front', 'g_fire_rain', 'g_ring', 'g_long_breath', 'g_call_drakes'], school: 'fire', hide: 'stone' } },
];
/** Those that are about. */
export const GREAT_ONES: readonly GreatOne[] = ALL_GREAT.filter((g) => !g.rests);
/** What makes it more than a captain: so many times its health and its blows, on top of what `lordScale` gives it for the group that has come. */
const GREAT = { tough: 2.6, fierce: 0.27, leash: 70, back: 24 * 3_600_000 };
/** The fewest and the most it is made for: in between it goes by who has come (foes.ts `lordScale`), and beyond it does not. */
export const GREAT_FOR = [5, 12] as const;
export const greatId = (g: Pick<GreatOne, 'id'>): FrontFoeId => `front:great_${g.id}`;
export const GREAT_FOES = Object.fromEntries(ALL_GREAT.map((g) => {
  const { crowd: _, ...e } = enemyFrom('cinderlands', greatId(g), { ...g.draft, rank: 'boss', level: 12, carries: 'none', tough: GREAT.tough, fierce: GREAT.fierce }); void _;
  return [greatId(g), { ...e, leashRadius: GREAT.leash, respawnMs: GREAT.back }];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
export const greatOf = (enemy: string): GreatOne | undefined => ALL_GREAT.find((g) => greatId(g) === enemy);

/** By the clock on the wall, so that everybody knows it and nothing has to be kept: a great one is about for so long, then two in three times it is about again. */
export const GREAT_SPAN_MS = 2 * 3_600_000;
export function greatAbout(g: Pick<GreatOne, 'id'>, now: number): { span: number; about: boolean } {
  const i = GREAT_ONES.findIndex((o) => o.id === g.id), span = Math.floor(now / GREAT_SPAN_MS + i / GREAT_ONES.length);
  return { span, about: (span + i) % 3 !== 2 };
}
/** What the page is told of them (protocol): where, and how much of it is left. */
export interface WireGreat { readonly id: string; readonly x: number; readonly z: number; /** 0 to 1. */ readonly hp: number }

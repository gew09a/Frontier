import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { EnemyDraft } from '../../realm/draft.ts';
import type { FrontFoeId } from '../foes.ts';
import type { Nature } from './types.ts';

/**
 * The great ones: six of them walk about the land, each on a way of its own through its countries (trails.ts), and each is made for five to ten people.
 * One sees them from far off, and hears of them. They are nobody's: the Vhar go round them as we do.
 */
export interface GreatOne {
  readonly id: string; readonly in: readonly Nature[]; /** In power, by day and by night. */ readonly power: number;
  /** Walks so fast, in m/s. */ readonly pace: number;
  /** What people say when it is about, `{at}` being a country. */ readonly seen: string; readonly gone: string;
  /** What nobody else has: a piece for each trade, with a name of its own. */ readonly keeps: Readonly<Record<'warrior' | 'mage' | 'ranger', readonly [base: string, name: string]>>;
  readonly draft: Omit<EnemyDraft, 'level' | 'carries' | 'rank'>;
}
export const GREAT_ONES: readonly GreatOne[] = [
  { id: 'harbour', in: ['strand', 'salt'], power: 135, pace: 1.9, seen: 'There is a harbour walking about on {at}. It has a crane, and it knows how to use it.', gone: 'The Harbour has gone back into the water, for now.',
    keeps: { warrior: ['greataxe', 'Harbour Hook'], mage: ['staff', 'The Lamp at the End of the Mole'], ranger: ['bow', 'Mooring Line'] },
    draft: { name: 'Great Shore Crab', title: 'Has Been Looking for a Town', kind: 'brute', body: 'boat_crab', scale: 4.3, abilities: ['g_front', 'g_under', 'g_rain', 'g_call_crabs'], hide: 'mail' } },
  { id: 'slow_thunder', in: ['grass', 'fen', 'steps'], power: 140, pace: 2.2, seen: 'Slow Thunder is crossing {at}. One feels it in the soup.', gone: 'Slow Thunder has lain down somewhere. Nobody is going to look where.',
    keeps: { warrior: ['shield', 'Knee of Thunder'], mage: ['orb', 'What the Grass Heard'], ranger: ['crossbow', 'What the Mahout Dropped'] },
    draft: { name: 'Thunder Mammoth', title: 'The Grass Lies Down for Her', kind: 'brute', body: 'mammoth', scale: 2.5, tint: ['#6a5a48', 0.45], abilities: ['g_through', 'g_under', 'g_ring', 'g_call_ticks'], hide: 'leather' } },
  { id: 'chimney', in: ['fire'], power: 150, pace: 1.7, seen: 'The Chimney is out on {at}. Keep your washing in.', gone: 'The Chimney has gone out. In both senses, says the smith.',
    keeps: { warrior: ['greataxe', 'Poker'], mage: ['staff', 'Pilot Light'], ranger: ['crossbow', 'Blow Pipe'] },
    draft: { name: 'Magma Giant', title: 'Somebody Left Him On', kind: 'brute', body: 'magma_brute', scale: 2.7, abilities: ['g_fire_rain', 'g_under', 'g_front', 'g_call_clinkers'], school: 'fire', hide: 'stone' } },
  { id: 'nine_oaks', in: ['wood', 'falls'], power: 150, pace: 1.6, seen: 'Nine Oaks has been counted in {at}. There were eight yesterday.', gone: 'Nine Oaks has taken root again. Do not carve anything into anything.',
    keeps: { warrior: ['shield', 'Barn Door, Living'], mage: ['staff', 'The Tenth'], ranger: ['bow', 'Knows Where It Grew'] },
    draft: { name: 'Elder Treant', title: 'There Were Eight Yesterday', kind: 'brute', body: 'treant', scale: 2.65, tint: ['#6a5a34', 0.25], abilities: ['g_ring', 'g_rain', 'g_front', 'g_call_withies'], school: 'nature', hide: 'stone' } },
  { id: 'longest', in: ['falls', 'steps', 'high', 'fen'], power: 158, pace: 2, seen: 'The Longest has come up in {at}. That is, some of her has.', gone: 'The Longest has gone down again. It took most of the morning.',
    keeps: { warrior: ['greatsword', 'One of Her Teeth'], mage: ['orb', 'What She Swallowed'], ranger: ['crossbow', 'It Goes In One End'] },
    draft: { name: 'Great Serpent', title: 'Nobody Has Seen Both Ends on One Day', kind: 'brute', body: 'sand_worm', scale: 3, tint: ['#4a5a5a', 0.45], abilities: ['g_front', 'g_under', 'g_rain', 'g_long_breath', 'g_call_eels'], hide: 'mail' } },
  { id: 'ninth_guest', in: ['seat', 'drums'], power: 172, pace: 2.1, seen: 'The Ninth Guest is on her way across {at}. They always lay a place for her, and nobody ever sits beside it.', gone: 'The Ninth Guest has dined. Ask at the High Seat who is missing.',
    keeps: { warrior: ['greatsword', 'Carving Knife'], mage: ['staff', 'The Good Candlestick'], ranger: ['bow', 'Her Chair\'s Left Arm'] },
    draft: { name: 'Bone Colossus', title: 'They Always Lay a Place for Her', kind: 'brute', body: 'wyrm', scale: 1.1, tint: ['#6a1f1c', 0.75], abilities: ['g_breath', 'g_front', 'g_fire_rain', 'g_ring', 'g_long_breath', 'g_call_drakes'], school: 'fire', hide: 'stone' } },
];
/** What makes it more than a captain: so many times its health and its blows, on top of what `lordScale` gives it for the group that has come. */
const GREAT = { tough: 2.6, fierce: 0.27, leash: 70, back: 24 * 3_600_000 };
/** The fewest and the most it is made for: in between it goes by who has come (foes.ts `lordScale`), and beyond it does not. */
export const GREAT_FOR = [5, 12] as const;
export const greatId = (g: Pick<GreatOne, 'id'>): FrontFoeId => `front:great_${g.id}`;
export const GREAT_FOES = Object.fromEntries(GREAT_ONES.map((g) => {
  const { crowd: _, ...e } = enemyFrom('cinderlands', greatId(g), { ...g.draft, rank: 'boss', level: 12, carries: 'none', tough: GREAT.tough, fierce: GREAT.fierce }); void _;
  return [greatId(g), { ...e, leashRadius: GREAT.leash, respawnMs: GREAT.back }];
})) as Readonly<Record<FrontFoeId, EnemyDef>>;
export const greatOf = (enemy: string): GreatOne | undefined => GREAT_ONES.find((g) => greatId(g) === enemy);

/** By the clock on the wall, so that everybody knows it and nothing has to be kept: a great one is about for so long, then two in three times it is about again. */
export const GREAT_SPAN_MS = 2 * 3_600_000;
export function greatAbout(g: Pick<GreatOne, 'id'>, now: number): { span: number; about: boolean } {
  const i = GREAT_ONES.findIndex((o) => o.id === g.id), span = Math.floor(now / GREAT_SPAN_MS + i / GREAT_ONES.length);
  return { span, about: (span + i) % 3 !== 2 };
}
/** What the page is told of them (protocol): where, and how much of it is left. */
export interface WireGreat { readonly id: string; readonly x: number; readonly z: number; /** 0 to 1. */ readonly hp: number }

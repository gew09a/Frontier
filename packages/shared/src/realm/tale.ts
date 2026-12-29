import type { RegionId } from '../continent/api.ts';
import type { EnemyId } from '../data/enemies.ts';
import type { ItemInstance } from '../data/items.ts';
import type { MaterialId, PatternId } from '../crafts/types.ts';
import type { ClassId } from '../data/types.ts';
import type { ThingId } from '../vale/things.ts';
import type { PersonId } from '../vale/people.ts';
import type { AreaId } from '../vale/terrain.ts';
import type { FindId } from '../finds/types.ts';
import type { At } from './draft.ts';
import type { HoldId } from '../war/types.ts';
import type { FrontTerms, WarGoal } from '../frontline/tales/terms.ts';
import type { RealmId, TaleId } from './ids.ts';
import { makeUnique } from '../items/index.ts';
import { giftsFor, type GearPay } from './rewards.ts';

/**
 * What a quest is, wherever it is told. Each is done once in a character's life, except for work from a board;
 * `after` strings them together. Texts are what the person says: `text` when they ask, `wait` while it is under
 * way, `done` when it is.
 */
export type PlaceId = AreaId | RealmId;
type Stage = {
  /** Only counts once every goal of the stages before is reached. Left out: from the beginning. */ stage?: number;
  /** Several with the same word: one of them is enough, and whoever has reached one has decided against the others. */ or?: string;
  /** What it was that one decided. Stays with the character when the quest is done (`markOf`), and chooses how it ends (`ends`). */ mark?: string;
  /** Only for whoever has decided on this, in a goal before. */ given?: string;
};
export type TaleGoal = Stage & (
  | { t: 'kill'; enemies: readonly EnemyId[]; count: number; label: string; area: PlaceId; /** In a dungeon: its id. `area` is where one goes in. */ inside?: string }
  /** Something the slain have on them. Goes straight into the quest, not into the bag. */
  | { t: 'collect'; from: readonly EnemyId[]; chance: number; count: number; label: string; area: PlaceId; inside?: string }
  | { t: 'use'; thing: ThingId; count: number; label: string; area: PlaceId }
  /** Materials, from wherever they are: what is in the stores already counts (crafts/). */
  | { t: 'gather'; of: readonly MaterialId[]; count: number; label: string; area: PlaceId }
  /** Something made for whoever asks: any of these patterns. It goes to them, and not into the bag. `who`: over the work, in the window. */
  | { t: 'make'; patterns: readonly PatternId[]; count: number; label: string; area: PlaceId; who: string }
  /** Go and see somebody. Without `who` it is the one who finishes the quest; with it, somebody on the way, who has something to say. */
  | { t: 'talk'; label: string; who?: PersonId; says?: string; /** One's own words, on a button: then it counts when one says them, and not for coming by. */ say?: string }
  /** Be there. */
  | { t: 'explore'; area: PlaceId; at?: At; r: number; label: string }
  /** A find: do there what there is to do, or stand there again if that is done already. */
  | { t: 'find'; id: FindId; label: string }
  /** A tool of the quest's own, used on an enemy that is nearly beaten, or on its body. */
  | { t: 'useOn'; tool: string; doing: string; enemies: readonly EnemyId[]; when: 'weak' | 'dead'; count: number; label: string; area: PlaceId; /** They live, get up, say one of these and walk off to this person. */ leaves?: { to: PersonId; says: readonly string[] } }
  /** Working on the thing brings them, one wave after the other. Whoever stays until the last one falls has done it. */
  | { t: 'defend'; thing: ThingId; waves: readonly (readonly EnemyId[])[]; level: number; label: string; area: PlaceId }
  /** Somebody walks there, and does not walk alone. */
  | { t: 'escort'; who: PersonId; to: PlaceId; waves: readonly (readonly EnemyId[])[]; level: number; label: string; says?: string }
  /** That hold of the Host is free, by whoever's hand. */
  | { t: 'hold'; id: HoldId; label: string }
  /** Be anywhere on the ground of an area or a hold. */
  | { t: 'enter'; area: PlaceId; label: string } | { t: 'enter'; hold: HoldId; label: string }
  /** Something of the war for the Far Shore (frontline/tales). */
  | WarGoal & { count: number; label: string; area: PlaceId });

export interface TaleDef {
  id: TaleId;
  kind: 'tale';
  name: string;
  /** Null: Briarvale. */
  region: RegionId | null;
  giver: PersonId;
  /** Whoever wants to hear about it. By class: one's own trainer. */
  ender: PersonId | Readonly<Record<ClassId, PersonId>>;
  minLevel: number;
  /** Meant for about this level. */
  level: number;
  after: readonly TaleId[];
  text: string;
  wait: string;
  done: string;
  /** Called after somebody who has taken it on, or handed it in, while they walk away: a breath or two, with an empty line between them, and nothing one cannot do without. */
  calls?: string; cheers?: string;
  /** How it ends instead, for whoever has decided on this. */
  ends?: Readonly<Record<string, { done: string; cheers?: string }>>;
  goals: readonly TaleGoal[];
  /** `gear`: one place on the body, `choice`: several. Either way one thing is chosen; see taleGifts. */
  rewards: { xp: number; coins: number; /** The first thing one's trainer teaches, for nothing. */ lesson?: true; /** An ability (the second world, frontline/gear/learning.ts). */ learns?: string; goods?: Readonly<Record<string, number>>; gear?: GearPay; choice?: readonly GearPay[]; /** Something there is only one of, by class (items/uniques): instead of the others. */ named?: Readonly<Record<ClassId, string>> };
  /** Better not alone, or a level or two later. */
  hard?: boolean;
  /** Whoever has finished it is expected at the stables of this place, near or far: coaches take him there though he has never been. For the last page of a thread. */
  opens?: PlaceId;
  /** Which page this is of the thread that leads through the country, from one place to the next: in Briarvale the book one carries round the bounds. */
  page?: number;
  /** Meant for so many together. */
  group?: number;
  /** Offered to this class only. */
  classId?: ClassId;
  /** Work that is posted again after so many minutes. */
  repeat?: number;
  /** Of the second world: when the war lets it be told, and when it takes it back. */
  front?: FrontTerms;
}

/** Using a quest's own tool: below this share of its health somebody holds still long enough, and from this far. Asked by the server, and by the client before it offers. */
export const TOOL = { weak: 0.35, reachWeak: 9, reachDead: 5 } as const;

/** Meant for somebody two levels below. Whether that puts it behind him is another matter: `isPast` in tables.ts. */
export const isOutgrown = (t: Pick<TaleDef, 'level'>, level: number): boolean => level >= t.level + 2;
export const enderOf = (t: TaleDef, c: ClassId): PersonId => (typeof t.ender === 'string' ? t.ender : t.ender[c]);
export const goalCountOf = (g: TaleGoal): number => ('count' in g ? g.count : 1);
/** The one who finishes a quest is no goal to be counted: seeing them is handing it in. */
export const isLastWord = (g: TaleGoal): boolean => g.t === 'talk' && g.who === undefined;
export const goalDone = (g: TaleGoal, have: number | undefined): boolean => isLastWord(g) || (have ?? 0) >= goalCountOf(g);
/** Not for this player: another one with the same word has been reached, or it is for those who have decided otherwise. */
export const goalClosed = (t: TaleDef, parts: readonly number[], i: number): boolean => { const { or, given } = t.goals[i]!; return or !== undefined && t.goals.some((g, k) => k !== i && g.or === or && goalDone(g, parts[k])) || given !== undefined && !marksIn(t, parts).includes(given); };
export const isTaleReady = (t: TaleDef, parts: readonly number[]): boolean => t.goals.every((g, i) => goalDone(g, parts[i]) || goalClosed(t, parts, i));
/** What has been decided so far in this quest. */
export const marksIn = (t: TaleDef, parts: readonly number[]): string[] => t.goals.flatMap((g, i) => (g.mark && !isLastWord(g) && goalDone(g, parts[i]) ? [g.mark] : []));
/** Kept beside the quest in the list of what is done: `tale:wolves#home`. */
export const markOf = (id: TaleId, mark: string): string => `${id}#${mark}`;
/** What whoever finishes it says, after what one has decided. */
export const endOf = (t: TaleDef, parts: readonly number[]): { done: string; cheers?: string } => { for (const m of marksIn(t, parts)) if (t.ends?.[m]) return t.ends[m]; return t; };
/** The hold a goal is about, if it is about one. */
export const holdOfGoal = (g: TaleGoal): HoldId | null => (g.t === 'hold' ? g.id : g.t === 'enter' && 'hold' in g ? g.hold : null);
/** Which stage it has come to. */
export function stageOf(t: TaleDef, parts: readonly number[]): number {
  let at = Infinity;
  t.goals.forEach((g, i) => { if (!goalDone(g, parts[i]) && !goalClosed(t, parts, i)) at = Math.min(at, g.stage ?? 0); });
  return at === Infinity ? Math.max(0, ...t.goals.map((g) => g.stage ?? 0)) : at;
}
/** This goal counts right now: its turn has come, it is not reached yet, and nothing has been decided against it. */
export const goalOpen = (t: TaleDef, parts: readonly number[], i: number): boolean => { const g = t.goals[i]!; return !goalDone(g, parts[i]) && !goalClosed(t, parts, i) && (g.stage ?? 0) <= stageOf(t, parts); };

/**
 * The gear a quest pays, for this class: up to three things to choose from, or none. Always the same, so they can be shown
 * before anybody says yes. The `uid` only says which it is; the real thing gets one of its own.
 */
export function taleGifts(t: TaleDef, c: ClassId): readonly ItemInstance[] {
  const key = `${t.id}:${c}`, { gear, choice, named } = t.rewards;
  let gifts = known.get(key);
  if (!gifts) known.set(key, gifts = named ? [makeUnique(named[c], t.id)] : choice?.length ? giftsFor(choice, c, t.id) : gear ? giftsFor(gear, c, t.id) : []);
  return gifts;
}
const known = new Map<string, readonly ItemInstance[]>();
/** The first of them. */
export const taleGear = (t: TaleDef, c: ClassId): ItemInstance | null => taleGifts(t, c)[0] ?? null;

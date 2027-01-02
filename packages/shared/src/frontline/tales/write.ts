import type { RegionId } from '../../continent/api.ts';
import type { TaleDef, TaleGoal } from '../../realm/tale.ts';
import { FRONT_ENEMIES } from '../foes.ts';
import { questCoins } from '../trade.ts';
import type { NodeId } from '../types.ts';
import { placeId } from './people.ts';
import type { FrontTerms, Stand } from './terms.ts';

/** How a quest of the second world is written down: short names here, the long ones are made of them. */
export const ALWAYS: readonly Stand[] = ['theirs', 'taken', 'front', 'peace'], THEIRS: readonly Stand[] = ['theirs'], UNTIL_OURS: readonly Stand[] = ['theirs', 'taken'], OURS: readonly Stand[] = ['front', 'peace'], AT_FRONT: readonly Stand[] = ['front'], AT_PEACE: readonly Stand[] = ['peace'];
/** Everybody over here stands where level 12 does; the number is for old rules only, and nobody is shown it. */
const LEVEL = 12;
export interface Draft {
  name: string; giver: string; ender?: string; after?: readonly string[]; page?: number;
  text: string; wait: string; done: string; calls?: string; cheers?: string; /** What is said at the end instead, by what one has decided on (`mark` of a goal). */ ends?: TaleDef['ends'];
  goals: readonly TaleGoal[];
  /** What it is worth: always some coins (trade.ts). Where nothing else is given for it, that comes as something to eat. */ deeds: number; /** An ability, instead of all that (gear/learning.ts), and whom it is for. */ learns?: string; classId?: TaleDef['classId'];
  goods?: Readonly<Record<string, number>>; gear?: TaleDef['rewards']['gear']; choice?: TaleDef['rewards']['choice'];
  hard?: true; /** For how many (size.ts); left out: nobody has to think about it. */ group?: number; repeat?: number; /** See FrontTerms. */ late?: string; over?: string;
  open: readonly Stand[]; keep?: readonly Stand[]; takes?: FrontTerms['takes']; board?: FrontTerms['board']; aside?: true; yard?: true; not?: readonly string[]; stands?: FrontTerms['stands']; ours?: FrontTerms['ours']; least?: number; leads?: true; theirs?: FrontTerms['theirs'];
}
/** One land's quests: its name goes into every id, so that lands can each have a wolf. `country`: which of its countries a node lies in. */
export interface Pen { quest(node: NodeId, id: string, d: Draft): TaleDef }
export function penOf(land: string, country: (node: NodeId) => string): Pen {
  const tale = (id: string): `tale:${string}` => (id.startsWith('tale:') ? id : `tale:${land}:${id}`) as `tale:${string}`;
  return {
    quest: (node, id, d) => ({
      id: tale(id), kind: 'tale', name: d.name, region: country(node) as RegionId, giver: who(d.giver), ender: who(d.ender ?? d.giver), minLevel: 1, level: LEVEL, after: (d.after ?? []).map(tale),
      text: d.text, wait: d.wait, done: d.done, ...(d.calls ? { calls: d.calls } : {}), ...(d.cheers ? { cheers: d.cheers } : {}), ...(d.ends ? { ends: d.ends } : {}), goals: d.goals,
      rewards: { xp: 0, coins: questCoins(d.deeds), ...(d.learns ? { learns: d.learns } : {}), ...(d.goods ? { goods: d.goods } : d.gear || d.choice || d.learns ? {} : { goods: { stew: Math.max(1, Math.min(8, Math.round(d.deeds / 30))) } }), ...(d.gear ? { gear: d.gear } : {}), ...(d.choice ? { choice: d.choice } : {}) },
      ...(d.classId ? { classId: d.classId } : {}), ...(d.hard ? { hard: true } : {}), ...(d.group ? { group: d.group } : {}), ...(d.page ? { page: d.page } : {}), ...(d.repeat ? { repeat: d.repeat } : {}),
      front: { node, open: d.open, ...(d.late ? { late: d.late } : {}), ...(d.over ? { over: d.over } : {}), ...(d.keep ? { keep: d.keep } : {}), ...(d.takes ? { takes: d.takes } : {}), ...(d.not ? { not: d.not.map(tale) } : {}), ...(d.board ? { board: d.board } : {}), ...(d.aside ? { aside: true } : {}), ...(d.yard ? { yard: true } : {}), ...(d.stands ? { stands: d.stands } : {}), ...(d.ours ? { ours: d.ours } : {}), ...(d.least ? { least: d.least } : {}), ...(d.leads ? { leads: true } : {}), ...(d.theirs ? { theirs: d.theirs } : {}) },
    }),
  };
}
export const who = (id: string): TaleDef['giver'] => id as TaleDef['giver'];
type Area = Extract<TaleGoal, { t: 'explore' }>['area'];
/** A node, or a part of it: `_camp0`, `_mark`, `_yard`. */
export const place = (node: NodeId, part = ''): Area => placeId(node, part) as Area;
/** Something of the war, at a node. */
type War = Extract<TaleGoal, { t: 'war' }>;
export const war = (act: War['act'], node: NodeId, label: string, count = 1, more: { stage?: number; plot?: War['plot']; hall?: string; wild?: string; at?: War['at']; only?: War['only'] } = {}): TaleGoal => ({ t: 'war', act, node, count, label, area: place(node), ...more });
/** Something only he himself can do, wherever he likes. */
export const own = (act: War['act'], at: NodeId, label: string, count = 1, more: { stage?: number; plot?: War['plot']; wild?: string; what?: War['what']; kinds?: true } = {}): TaleGoal => ({ t: 'war', act, count, label, area: place(at), ...more });
/** Whoever fights for them and is nobody in particular, villagers with axes included. */
export const THEM = Object.values(FRONT_ENEMIES).filter((e) => (e.rank === 'normal' || e.rank === 'elite') && !/wolf|hound/.test(e.body ?? '')).map((e) => e.id);

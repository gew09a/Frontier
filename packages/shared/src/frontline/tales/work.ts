import { levelOf } from '../alert.ts';
import { FAMILY_OF, frontMaterial, stepFor } from '../gear/materials.ts';
import { hashString } from '../../rng.ts';
import type { TaleDef } from '../../realm/tale.ts';
import type { EnemyId } from '../../data/enemies.ts';
import { HALLS } from '../halls/list.ts';
import { isAbout } from '../halls/rules.ts';
import type { Gift } from '../halls/types.ts';
import type { WireHall } from '../halls/wire.ts';
import { servedBy } from '../halls/words.ts';
import { calledHere } from '../incidents/names.ts';
import type { TroubleKind } from '../incidents/types.ts';
import { nextPlot } from '../lend.ts';
import { linksOf } from '../paths.ts';
import { placeOf } from '../places/types.ts';
import { campNeeds } from '../war/before.ts';
import { FRONT_HOME } from '../plan.ts';
import { numberOf, type FrontPlan, type Good, type NodeDef, type NodeId } from '../types.ts';
import type { LandBook } from './book.ts';
import { STRAYS, countryIn } from './chain.ts';
import { NOTICES, RING_NOTICES } from './common/notices.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import { oneOf } from './common/names.ts';
import { OUTLAWS } from './outlaws.ts';
import { inTheOpen, type PersonRow } from './people.ts';
import { wayPart } from './places.ts';
import { FEW, groupOf } from './size.ts';
import { isHeld, lineBefore, soldiersFor, type FrontNow } from './view.ts';
import { NUMBER, fill } from './words.ts';
import { AT_FRONT, AT_PEACE, OURS, THEIRS, THEM, place, war, type Draft, type Pen } from './write.ts';

/**
 * The war board: work out of templates, for the state things are in. Every board has all the work there could ever be on it; what hangs there
 * is what there is a reason for just now (`REASON`), and of that only so much, another choice every hour. Nothing is hung up that cannot be done,
 * and what the war has made impossible is paid and taken down (told.ts). A new kind of work is a template, a reason, and a few words.
 */
export type Work = 'thin' | 'picket' | 'breach' | 'bring' | 'fire' | 'load' | 'walk' | 'raid' | 'stuff' | 'hunt' | 'thief' | 'column' | /** A hall that gives them something: which it is; and one that has been broken, with somebody else in it. */ Gift | 'quiet' | /** Something has begun at a place of the wild beside it (incidents/). */ TroubleKind;
export interface BoardTerms { work: Work; /** Where it hangs. */ on: NodeId; /** The other end of the road it is about. */ to?: NodeId; /** The place of the wild. */ wild?: string }

/** The hall it is about. At the portal nobody is sent into one before the place beside it is ours: whoever has just come has enough before him. */
const hallIn = (t: TaleDef, on: NodeId, v: FrontNow): WireHall | undefined => { const g = t.goals[0]!; return g.t === 'war' && (on !== FRONT_HOME.id || isHeld(v, g.node!)) ? v.halls.find((h) => h.id === g.hall) : undefined; };
/** It is at work: whoever clears it now takes something away from them. */
const atWork = (t: TaleDef, on: NodeId, v: FrontNow): boolean => { const w = hallIn(t, on, v); return w !== undefined && !w.broken && w.cold === undefined; };
const begun = (t: TaleDef, _on: NodeId, v: FrontNow): boolean => { const b = t.front!.board!; return v.trouble.some((o) => o.kind === b.work && o.place === b.wild); };
const REASON: Readonly<Record<Work, (t: TaleDef, on: NodeId, v: FrontNow) => boolean>> = {
  thin: (t, _on, v) => v.nodes[t.front!.node].camps.some((m) => m > 0),
  fire: (t, _on, v) => { const l = lineBefore(v, t.front!.node); return v.nodes[t.front!.node].camps.some((m) => m > 0) && (l.length === 0 || l.some((o) => o.open)); },
  // What makes sense of these is asked for every quest that wants it (told.ts, `hasSense`).
  picket: () => true, breach: () => true, bring: () => true,
  load: (t, on, v) => { const l = v.nodes[t.front!.node].load; return l !== undefined && l.from === on && l.convoy === null && l.done < 0.7; },
  walk: (_t, _on, v) => Object.keys(v.nodes).filter((id) => isHeld(v, id as NodeId)).length > 1,
  raid: (t, _on, v) => v.convoys.some((c) => c.hostile && c.via.at(-1) === t.front!.node),
  stuff: (t, on, v) => { const n = v.nodes[on], good = t.front!.takes!.good; return (n.goods[good] ?? 0) < 12 || nextPlot(n.plots) !== null; },
  hunt: () => true,
  column: (t, _on, v) => soldiersFor(v, t.front!.node) !== undefined,
  // A road between two places of ours: whoever steals on it is one of our own.
  thief: (t, _on, v) => isHeld(v, t.front!.board!.to!),
  feeds: atWork, arms: atWork, mends: atWork,
  quiet: (t, on, v) => hallIn(t, on, v)?.broken === true,
  rift: begun, den: begun, ruin: begun,
};
/** What cannot wait hangs there as long as it lasts, and does not take the place of anything else. */
const AT_ONCE: ReadonlySet<Work> = new Set<Work>(['load', 'bring', 'raid', 'column', 'feeds', 'arms', 'mends', 'rift', 'den', 'ruin']);
/** Work for whoever has a weapon of his own; the rest is for whoever has fought one of them. */
const PEACEFUL: ReadonlySet<Work> = new Set<Work>(['stuff', 'hunt', 'walk', 'load', 'quiet', 'bring']);
const MOST = 3;
/** What there is to be done there, in one line. */
const TODO: Readonly<Record<TroubleKind, string>> = { rift: 'Close the war gate at {what}', den: 'Kill the beast in {what}', ruin: 'Put the dead to rest in {what}' };

const boards = new Map<string, TaleDef[]>();
let hung: { v: FrontNow | null; ids: Map<string, ReadonlySet<string>> } = { v: null, ids: new Map() };
/** `standsOpen`: whether the node is as it has to be (told.ts). */
export function isPosted(t: TaleDef, v: FrontNow, standsOpen: (t: TaleDef) => boolean): boolean {
  if (hung.v !== v) hung = { v, ids: new Map() };
  let ids = hung.ids.get(t.giver);
  if (!ids) {
    const all = (boards.get(t.giver) ?? []).filter((o) => standsOpen(o) && REASON[o.front!.board!.work](o, o.front!.board!.on, v)), now = all.filter((o) => AT_ONCE.has(o.front!.board!.work));
    const rest = all.filter((o) => !now.includes(o)).sort((a, b) => hashString(`${v.hour} ${a.id}`) - hashString(`${v.hour} ${b.id}`)), kinds = new Set<Work>(), first: TaleDef[] = [];
    // One of a kind before two of any.
    for (const o of rest) if (!kinds.has(o.front!.board!.work)) { kinds.add(o.front!.board!.work); first.push(o); }
    hung.ids.set(t.giver, ids = new Set([...now, ...[...first, ...rest.filter((o) => !first.includes(o))].slice(0, MOST)].map((o) => o.id)));
  }
  return ids.has(t.id);
}

export const boardId = (book: Pick<LandBook, 'land'>, node: NodeId): string => `${book.land}:board${numberOf(node)}`;
export const boardsOf = (book: LandBook, nodes: readonly NodeDef[]): PersonRow[] => nodes.map((d) => ({ id: boardId(book, d.id), name: 'War Board', title: 'Orders', look: 'quest_board', node: d.id, at: 'notices', board: true, lines: ['The latest orders are posted here.'] }));

const STUFF: readonly { good: Good; word: string }[] = [{ good: 'timber', word: 'wood' }, { good: 'iron', word: 'iron' }, { good: 'hides', word: 'hides' }, { good: 'grain', word: 'fiber' }];
const REPEAT_MIN = 55;
/** Everything that could ever hang on the board of this node. */
export function workOf(book: LandBook, plan: FrontPlan, d: NodeDef, pen: Pen): TaleDef[] {
  const on = d.id, no = numberOf(on), giver = boardId(book, on), out: TaleDef[] = [], the = (n: { readonly name: string }): string => n.name.replace(/^The /, 'the '), nodeAt = (id: NodeId): NodeDef => plan.nodes.find((n) => n.id === id)!;
  // Whoever has only just arrived has one golden mark before him, and not two.
  const hang = (work: Work, at: NodeDef, tail: string, q: Pick<Draft, 'open' | 'goals'> & Partial<Draft>, o: Readonly<Record<string, string>> = {}): void => {
    const id = `${work}_${no}${tail}`, needs = PEACEFUL.has(work) ? book.first : book.ready ?? book.first, w = oneOf(FRONT_ON && work === 'picket' ? RING_NOTICES : NOTICES[work], `${book.land} ${id}`), say = (s: string): string => fill(s, { place: the(at), here: the(d), ...o }), mine = frontMaterial((['timber', 'metal', 'fibre', 'hide'] as const)[hashString(id) % 4]!, stepFor(levelOf(plan, at.id, 0)), countryIn(book, plan, on));
    out.push(pen.quest(at.id, id, { name: say(w.name), text: say(w.text), wait: say(w.wait), done: say(w.done), giver, deeds: 40 + 12 * at.ring, goods: { [mine.id]: 3, potion: 1 }, repeat: REPEAT_MIN, ...(needs ? { after: [needs] } : {}), board: { work, on }, ...q }));
  };
  for (const l of linksOf(plan, on)) {
    const b = nodeAt(l.to), tail = `_${numberOf(b.id)}`; if (b.ring === 0) continue;
    hang('thin', b, tail, { open: THEIRS, keep: THEIRS, group: FEW, goals: [{ t: 'kill', enemies: THEM, count: 8, label: `Vhar around ${the(b)}`, area: place(b.id, '_camp0') }] });
    hang('picket', b, tail, { open: THEIRS, keep: THEIRS, group: FEW, deeds: 60 + 20 * b.ring, goals: [{ ...war('picket', b.id, FRONT_ON ? `Clear a Vhar outpost near ${the(b)}` : `Clear a Vhar checkpoint on a road to ${the(b)}`), fresh: true } as Draft['goals'][number]] });
    if (!inTheOpen(plan, b.id)) hang('breach', b, tail, { open: THEIRS, keep: THEIRS, group: groupOf('line'), deeds: 90 + 20 * b.ring, goals: [{ ...war('breach', b.id, `Break the Vhar line at ${the(b)}`), fresh: true } as Draft['goals'][number]] });
    if (campNeeds(plan, b.id) > 0) hang('bring', b, tail, { open: THEIRS, keep: THEIRS, deeds: 40 + 15 * b.ring, goals: [{ ...war('bring', b.id, `Bring materials to our siege camp at ${the(b)}`), fresh: true } as Draft['goals'][number]] });
    hang('fire', b, tail, { open: THEIRS, keep: THEIRS, group: groupOf(placeOf(b)), deeds: 60 + 20 * b.ring, goals: [{ ...war('camp', b.id, `Destroy a camp around ${the(b)}`), fresh: true } as Draft['goals'][number]] });
    hang('column', b, tail, { open: THEIRS, keep: THEIRS, deeds: 100 + 20 * b.ring, group: 10, goals: [war('stop', b.id, `Stop the soldiers marching to ${the(b)}`)] });
    hang('load', b, tail, { open: ['taken'], goals: [war('load', b.id, `Load the wagons for ${the(b)}`, 5)] });
  }
  for (const l of linksOf(plan, on)) { const b = nodeAt(l.to), who = OUTLAWS[(Number(no) + Number(numberOf(b.id))) % OUTLAWS.length]!; hang('thief', d, `_${numberOf(b.id)}`, { open: OURS, keep: OURS, deeds: 90, board: { work: 'thief', on, to: b.id }, goals: [{ t: 'kill', enemies: [who.id as EnemyId], count: 1, label: `Kill ${who.name} on the road to ${the(b)}`, area: place(on, wayPart(b.id)) }] }, { place: the(b), thief: who.name }); }
  hang('walk', d, '', { open: OURS, keep: OURS, group: FEW, deeds: 90, goals: [{ t: 'war', act: 'walk', count: 1, label: 'Escort a wagon to its destination', area: place(on, '_yard') }] });
  if (d.ring > 0) hang('raid', d, '', { open: AT_FRONT, keep: OURS, group: 5, deeds: 90 + 20 * d.ring, goals: [{ t: 'war', act: 'raid', count: 1, label: `Stop the warband on the road to ${the(d)}`, area: place(on) }] });
  for (const s of STUFF) { const of = [0, 1, 2].map((k) => frontMaterial(FAMILY_OF[s.good], k, countryIn(book, plan, on)).id), n = 6; hang('stuff', d, `_${s.good}`, { open: OURS, keep: OURS, takes: { of, n, good: s.good }, goals: [{ t: 'gather', of, count: n, label: `${s.word[0]!.toUpperCase()}${s.word.slice(1)} for the stores at ${the(d)}`, area: place(on) }] }, { stuff: s.word, n: NUMBER[n]! }); }
  if (d.camps.length) hang('hunt', d, '', { open: AT_PEACE, keep: AT_PEACE, goals: [{ t: 'kill', enemies: STRAYS, count: 6, label: `Creatures around ${the(d)}`, area: place(on, '_camp0') }] });
  for (const w of plan.wilds) if (w.near === on && w.kind !== 'cache' && w.kind !== 'cave') {
    const kind = w.kind, what = calledHere(w, plan.wilds), pay = { rift: 130, den: 90, ruin: 110 }[kind];
    hang(kind, d, `_${w.id}`, { ...(kind === 'den' ? {} : { group: FEW }), /* The dead only knock where the army has gone. */ open: kind === 'ruin' ? AT_PEACE : OURS, deeds: pay + 15 * d.ring, board: { work: kind, on, wild: w.id }, goals: [war('trouble', on, fill(TODO[kind], { what, here: the(d) }), 1, { wild: w.id })] }, { what });
  }
  for (const h of HALLS) if (isAbout(plan, h, on)) {
    const goals = [war('hall', h.near, `Clear ${the(h)}`, 1, { hall: h.id })], words = { hall: the(h), place: the(nodeAt(h.near)), whom: servedBy(plan, h) }, tail = `_${h.id}`;
    hang(h.gift, d, tail, { open: OURS, deeds: 220, group: 5, goals }, words); hang('quiet', d, tail, { open: OURS, deeds: 140, group: 5, goals }, words);
  }
  boards.set(giver, out);
  return out;
}

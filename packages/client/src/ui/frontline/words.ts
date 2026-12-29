import { FRONT_PLAN, INSIDE, PLACES, READY_WORDS, STREET, isSeat, leftToGo, linkBetween, nodeOf, partMen, placeOf, streetsOf, whereIs, type NodeId, type PlotKind, type WireConvoy, type WireNode } from '@frontier/shared/frontline';
import type { FrontView, NodeNow } from '../../contracts.ts';

/** The war for the Far Shore in the words of the HUD. */
export const nodeName = (id: NodeId): string => nodeOf(FRONT_PLAN, id).name;
export const isOurs = (n: Pick<WireNode, 'phase' | 'keeping'>): boolean => n.phase === 'front' || n.phase === 'pacified' || n.keeping === true;
export const clock = (ms: number): string => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const PLOT: Readonly<Record<PlotKind, string>> = { palisade: 'palisade', barracks: 'barracks', workshop: 'workshop', shrine: 'shrine', board: 'war board' };
const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;
export const PHASE_WORDS = { enemy: 'Theirs', contested: 'Fought over', staging: 'Waiting for wagons', front: 'Ours, at the front', pacified: 'Ours, at peace' } as const;

/** Where somebody on the road is by now: told now and then, reckoned in between. */
export function convoyNow(f: FrontView, c: WireConvoy, now: number): { from: NodeId; via: readonly NodeId[]; at: number } {
  const l = c.via[0] ? linkBetween(FRONT_PLAN, c.from, c.via[0]) : null;
  return { from: c.from, via: c.via, at: Math.min(l?.length ?? 0, c.at + (c.mps * Math.max(0, now - f.convoysAt)) / 1000) };
}
export const convoyAt = (f: FrontView, c: WireConvoy, now: number): { x: number; z: number; yaw: number } => whereIs(FRONT_PLAN, convoyNow(f, c, now));
/** ms until they are there, if nobody holds them up. */
export const convoyEta = (f: FrontView, c: WireConvoy, now: number): number => (leftToGo(FRONT_PLAN, convoyNow(f, c, now)) / Math.max(0.1, c.mps || 2.2)) * 1000;
export const convoyName = (c: WireConvoy): string => (c.kind === 'pioneers' ? 'The pioneers' : c.kind === 'supply' ? 'A supply wagon' : c.hostile ? `${c.men} of them` : `${c.men} of theirs`);
export function convoyLine(f: FrontView, c: WireConvoy, now: number): string {
  const to = nodeName(c.via.at(-1)!);
  if (c.beset) return `Attacked on the road to ${to}. ${many(c.men, 'guard', 'guards')} left`;
  if (c.mps === 0) return c.ours ? `Halted on the road to ${to}` : `Camped within sight of ${to}`;
  return `${c.ours || c.hostile ? 'To' : 'On their way to'} ${to}, there in ${clock(convoyEta(f, c, now))}`;
}

/** Through a town of theirs, stage by stage (shared places/streets.ts). Null: not there yet. */
function wayThrough(n: NodeNow): Board | null {
  const q = n.street, def = streetsOf(nodeOf(FRONT_PLAN, n.id)); if (!q || !def) return null;
  if (n.cap === 'out') { const left = STREET.say.length - q.down.length; return { line: left === STREET.say.length ? `${left} have the say here, and all of them have come out. Bring them down` : `${left === 1 ? 'One of those who have the say still stands' : `${left} of those who have the say still stand`}`, bar: left / STREET.say.length, hot: true }; }
  if (q.push) { const name = def.stages[Math.max(0, q.won - 1)]!.name; return { line: q.push.out ? `They want the ${name} back. ${many(q.push.men, 'of them', 'of them')} left` : `The ${name} is ours. They gather to take it back`, bar: null, hot: true }; }
  const k = q.won; if (n.inside !== 'streets' || k === 3) return null;
  const all = q.full[k]!, men = q.men[k]!; return { line: `${k + 1} of 3: ${def.stages[k]!.line}. ${many(men, 'man', 'men')}`, bar: all ? Math.max(0, Math.min(1, 1 - men / all)) : null, hot: true };
}

export interface Board { line: string; /** 0 to 1, or null: nothing to measure. */ bar: number | null; /** It matters now. */ hot: boolean }
/** What is left to do for somebody who stands there. */
export function boardOf(f: FrontView, n: NodeNow, now: number): Board {
  const gone = now - n.at, fight = n.fight;
  if (fight?.planted) {
    const next = fight.next - gone, rest = fight.men > 0 ? `${many(fight.men, 'of them', 'of them')} left` : fight.wave === 0 ? `They are coming: ${clock(next)}` : fight.wave < fight.of ? `The next ones in ${clock(next)}` : 'That was the last of them';
    return { line: n.keeping ? `They want it back. ${rest}` : `${fight.wave ? `Wave ${fight.wave} of ${fight.of}. ` : 'Hold the banner. '}${rest}`, bar: fight.hold, hot: true };
  }
  if (fight) return { line: `Their captain is dead. Plant the banner: ${clock(fight.next - gone)}`, bar: null, hot: true };
  if (n.load) {
    const c = n.load.convoy === null ? null : f.convoys.find((q) => q.id === n.load!.convoy);
    if (n.load.convoy === null) return { line: `Loading at ${nodeName(n.load.from)}: ${clock(n.load.ms - gone)}. Every hand makes it shorter`, bar: n.load.done, hot: false };
    return { line: c ? (c.beset ? 'The wagons are being attacked on the road' : `The wagons are on the road, here in ${clock(convoyEta(f, c, now))}`) : 'They are unpacking', bar: null, hot: c?.beset === true };
  }
  if (n.phase === 'enemy') {
    const way = wayThrough(n); if (way) return way;
    if (n.cap === 'out') return { line: `Their ${isSeat(nodeOf(FRONT_PLAN, n.id)) ? 'lord' : 'captain'} has come out. Bring him down`, bar: 1, hot: true };
    const men = n.camps.reduce((a, b) => a + b, 0), left = n.camps.filter((m) => m > 0).length, all = n.full * (n.camps.length - (n.parts ?? 0)) + partMen(n.full) * (n.parts ?? 0);
    const more = n.stand ? `, and more behind them. ${n.stand} have to fall in the camps before ${isSeat(nodeOf(FRONT_PLAN, n.id)) ? 'their lord' : 'their captain'} shows himself` : '';
    return { line: left ? `${PLACES[placeOf(nodeOf(FRONT_PLAN, n.id))].word}, ${READY_WORDS[n.rdy ?? 0].toLowerCase()}. ${many(left, 'camp', 'camps')} still ${left === 1 ? 'stands' : 'stand'}, ${many(men, 'man', 'men')}${more}` : INSIDE[n.inside ?? 'men'], bar: all && men < all ? 1 - men / all : null, hot: all > 0 && men < all };
  }
  // Whoever stands in this yard could do something about it.
  if (n.yard !== undefined) { const to = [...f.nodes.values()].find((q) => q.load?.from === n.id && q.load.convoy === null); if (to) return { line: `Wagons for ${nodeName(to.id)}: ${clock(to.load!.ms - (now - to.at))}. Lend a hand at the stores`, bar: n.yard, hot: true }; }
  const next = (['board', 'shrine', 'palisade', 'barracks', 'workshop'] as const).find((k) => (n.plots[k] ?? 0) < 1);
  return { line: `${n.phase === 'pacified' ? 'At peace' : 'The front is next door'}. ${many(n.gar, 'soldier', 'soldiers')}${next ? `, building a ${PLOT[next]}` : ''}`, bar: next ? n.plots[next] ?? 0 : null, hot: false };
}

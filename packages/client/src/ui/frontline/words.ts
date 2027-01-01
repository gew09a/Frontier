import { FRONT_PLAN, INSIDE, PLACES, PLACE_SIZE, READY_WORDS, STREET, isSeat, landOf, leftToGo, linkBetween, linksOf, nodeOf, placeOf, placeSize, quartersOf, streetsOf, whereIs, type NodeId, type PlotKind, type WireConvoy, type WireNode, type WirePicket } from '@frontier/shared/frontline';
import type { FrontView, NodeNow } from '../../contracts.ts';
import { outposts } from '../../game/outpostGround.ts';

/** The war for the Far Shore in the words of the HUD. */
export const nodeName = (id: NodeId): string => nodeOf(FRONT_PLAN, id).name;
export const isOurs = (n: Pick<WireNode, 'phase' | 'keeping'>): boolean => n.phase === 'front' || n.phase === 'pacified' || n.keeping === true;
export const clock = (ms: number): string => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const PLOT: Readonly<Record<PlotKind, string>> = { palisade: 'palisade', barracks: 'barracks', workshop: 'workshop', shrine: 'shrine', board: 'war board' };
const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;
export const PHASE_WORDS = { enemy: 'Held by the Vhar', contested: 'Under attack', staging: 'Waiting for wagons', front: 'Ours, at the front', pacified: 'Ours, at peace' } as const;

/** Where somebody on the road is by now: told now and then, reckoned in between. */
export function convoyNow(f: FrontView, c: WireConvoy, now: number): { from: NodeId; via: readonly NodeId[]; at: number } {
  const l = c.via[0] ? linkBetween(FRONT_PLAN, c.from, c.via[0]) : null;
  return { from: c.from, via: c.via, at: Math.min(l?.length ?? 0, c.at + (c.mps * Math.max(0, now - f.convoysAt)) / 1000) };
}
export const convoyAt = (f: FrontView, c: WireConvoy, now: number): { x: number; z: number; yaw: number } => whereIs(FRONT_PLAN, convoyNow(f, c, now));
/** ms until they are there, if nobody holds them up. */
export const convoyEta = (f: FrontView, c: WireConvoy, now: number): number => (leftToGo(FRONT_PLAN, convoyNow(f, c, now)) / Math.max(0.1, c.mps || 2.2)) * 1000;
export const convoyName = (c: WireConvoy): string => (c.kind === 'pioneers' ? 'Settlers\' wagons' : c.kind === 'supply' ? 'Supply wagon' : c.hostile ? `${c.men} Vhar soldiers` : `${c.men} Vhar soldiers`);
export function convoyLine(f: FrontView, c: WireConvoy, now: number): string {
  const to = nodeName(c.via.at(-1)!);
  if (c.beset) return `Under attack on the road to ${to}. ${many(c.men, 'guard', 'guards')} left`;
  if (c.mps === 0) return c.ours ? `Stopped on the road to ${to}` : `Camping near ${to}`;
  return `${c.ours || c.hostile ? 'To' : 'Marching to'} ${to}, arrives in ${clock(convoyEta(f, c, now))}`;
}

/** What I have done here myself: whoever is alone sees that it counts. */
function mine(f: FrontView, n: NodeNow): string { const m = f.mine.get(n.id); return !m || (m.men < 1 && m.goods < 1) ? '' : `. Your part: ${[m.men >= 1 ? many(Math.floor(m.men), 'kill', 'kills') : '', m.goods >= 1 ? `${Math.floor(m.goods)} goods` : ''].filter(Boolean).join(', ')}`; }
/** A place of theirs: for how many it is made, what has to happen before, and which quarter stands. */
function theirs(f: FrontView, n: NodeNow): Board {
  const d = nodeOf(FRONT_PLAN, n.id), size = placeSize(d), up = [...n.camps, ...(n.quarters ?? []), ...(n.street ? n.street.men.filter((_, i) => i >= n.street!.won) : [])].reduce((a, b) => a + b, 0), share = 1 - up / size.stands, hot = n.hot === true || share > 0.02;
  const kind = `${PLACES[placeOf(d)].word} for ${size.people} players`, way = wayThrough(n), bar = share > 0.01 ? Math.min(1, share) : null;
  if (n.cap === 'out') return way ?? { line: `The ${isSeat(d) ? 'warlord' : 'captain'} has appeared. Kill him`, bar: 1, hot: true };
  if (n.inside === 'fed') { const left = linksOf(FRONT_PLAN, n.id).map((l) => f.nodes.get(l.to)).filter((o): o is NodeNow => o !== undefined && landOf(o.id) === landOf(n.id) && !isOurs(o) && (o.siege?.built ?? 0) < 1); return { line: `${kind}. Supplied by ${left.map((o) => nodeName(o.id)).join(', ')}: take or besiege these places first`, bar: null, hot: false }; }
  if (n.inside === 'camp') return { line: !n.siege ? `${kind}. Build a siege camp on the road first` : n.siege.goods < n.siege.need ? `Siege camp needs materials: ${n.siege.goods} of ${n.siege.need}${mine(f, n)}` : 'The siege camp is being built. You can help the builders', bar: n.siege ? (n.siege.goods < n.siege.need ? n.siege.goods / n.siege.need : n.siege.built) : bar, hot: n.siege !== undefined || hot };
  if (n.inside === 'rams') { const at = n.siege!, shop = (f.nodes.get(at.from)?.plots.workshop ?? 0) >= 1; return { line: shop ? `Siege engines: ${at.rams} of ${at.of}. They are built in the workshop at ${nodeName(at.from)}` : `Siege engines need a workshop, and ${nodeName(at.from)} has none yet`, bar: at.of ? (at.rams + at.next) / at.of : null, hot }; }
  if (way) return way;
  if (n.inside === 'stores' && !hot) return { line: `${kind}. ${outposts.shut(n.id) ? 'Keep it surrounded until its supplies run low' : 'Surround it until its supplies run low'}`, bar, hot };
  if (n.inside === 'ward') return { line: INSIDE.ward, bar, hot };
  // Quarter by quarter: the first that still stands, and whoever holds it.
  const camps = n.camps.filter((m) => m > 0).length, q = quartersOf(d), at = (n.quarters ?? []).findIndex((m) => m > 0), rest = `${many(up, 'soldier', 'soldiers')} in ${many(camps + (n.quarters ?? []).filter((m) => m > 0).length, 'group', 'groups')}`;
  if (!hot || at < 0) return { line: `${kind}. ${at < 0 && camps === 0 ? 'No soldiers left' : rest}${n.rdy ? `, ${READY_WORDS[n.rdy].toLowerCase()}` : ''}${mine(f, n)}`, bar, hot };
  return { line: `${camps ? `${many(camps, 'camp', 'camps')} left, then the` : 'The'} ${q[at]!.name}${n.boss?.[at] ? ', with an officer' : ''}. ${rest}${mine(f, n)}`, bar, hot: true };
}
/** A picket by the road: whose it is, and what can be done. */
export function picketBoard(p: WirePicket): Board {
  if (p.hold !== undefined) return { line: `The Vhar are attacking. ${many(p.men, 'soldier', 'soldiers')} left`, bar: p.hold, hot: true };
  return p.by === 'them' ? { line: `For 1 to 3 players. ${many(p.men, 'soldier', 'soldiers')}. The Vhar control the road from here`, bar: null, hot: p.men < PLACE_SIZE.picket.stands } : p.by === 'ours' ? { line: 'Held by our soldiers. The Vhar can\'t use this road', bar: null, hot: false } : { line: 'Cleared. Station soldiers here, or the Vhar will return', bar: null, hot: true };
}

/** Through a town of theirs, stage by stage (shared places/streets.ts). Null: not there yet. */
function wayThrough(n: NodeNow): Board | null {
  const q = n.street, def = streetsOf(nodeOf(FRONT_PLAN, n.id)); if (!q || !def) return null;
  if (n.cap === 'out') { const left = STREET.say.length - q.down.length; return { line: left === STREET.say.length ? 'The three Vhar leaders have appeared. Kill them' : `${left === 1 ? 'One Vhar leader left' : 'Two Vhar leaders left'}`, bar: left / STREET.say.length, hot: true }; }
  if (q.push) { const name = def.stages[Math.max(0, q.won - 1)]!.name; return { line: q.push.out ? `The Vhar are trying to retake the ${name}. ${many(q.push.men, 'soldier', 'soldiers')} left` : `We hold the ${name}. The Vhar are preparing to retake it`, bar: null, hot: true }; }
  const k = q.won; if (n.inside !== 'streets' || k === 3) return null;
  const all = q.full[k]!, men = q.men[k]!; return { line: `${k + 1} of 3: ${def.stages[k]!.line}. ${many(men, 'soldier', 'soldiers')}${q.boss[k] ? ' and an officer' : ''}`, bar: all ? Math.max(0, Math.min(1, 1 - men / all)) : null, hot: true };
}

export interface Board { line: string; /** 0 to 1, or null: nothing to measure. */ bar: number | null; /** It matters now. */ hot: boolean }
/** What is left to do for somebody who stands there. */
/** How long a place that is shut in still lives on what it has. */
export const storesOf = (q: { readonly left: number; readonly ms: number; readonly said: number }, now: number): string => { const min = Math.round((q.ms - (now - q.said)) / 60_000); return q.left <= 0 || min < 1 ? 'out of supplies' : min < 90 ? `supplies for ${min} ${min === 1 ? 'minute' : 'minutes'}` : min < 2880 ? `supplies for ${Math.round(min / 60)} hours` : `supplies for ${Math.round(min / 1440)} days`; };
export function boardOf(f: FrontView, n: NodeNow, now: number): Board {
  const gone = now - n.at, fight = n.fight;
  if (fight?.planted) {
    const next = fight.next - gone, rest = fight.men > 0 ? `${many(fight.men, 'soldier', 'soldiers')} left` : fight.wave === 0 ? `Attack in ${clock(next)}` : fight.wave < fight.of ? `Next wave in ${clock(next)}` : 'All waves defeated';
    return { line: n.keeping ? `The Vhar are attacking. ${rest}` : `${fight.wave ? `Wave ${fight.wave} of ${fight.of}. ` : 'Defend the banner. '}${rest}`, bar: fight.hold, hot: true };
  }
  if (fight) return { line: `The captain is dead. Plant the banner: ${clock(fight.next - gone)}`, bar: null, hot: true };
  if (n.load) {
    const c = n.load.convoy === null ? null : f.convoys.find((q) => q.id === n.load!.convoy);
    if (n.load.convoy === null) return { line: `Wagons are being loaded at ${nodeName(n.load.from)}: ${clock(n.load.ms - gone)}. You can help load them`, bar: n.load.done, hot: false };
    return { line: c ? (c.beset ? 'The wagons are under attack' : `The wagons are on the road and arrive in ${clock(convoyEta(f, c, now))}`) : 'The wagons are being unloaded', bar: null, hot: c?.beset === true };
  }
  if (n.phase === 'enemy') { const b = theirs(f, n), q = outposts.shut(n.id); return q ? { ...b, line: `Cut off, ${storesOf(q, now)}. ${b.line}` } : b; }
  // Whoever stands in this yard could do something about it.
  if (n.yard !== undefined) { const to = [...f.nodes.values()].find((q) => q.load?.from === n.id && q.load.convoy === null); if (to) return { line: `Wagons for ${nodeName(to.id)}: ${clock(to.load!.ms - (now - to.at))}. You can help load them`, bar: n.yard, hot: true }; }
  const next = (['board', 'shrine', 'palisade', 'barracks', 'workshop'] as const).find((k) => (n.plots[k] ?? 0) < 1);
  return { line: `${n.phase === 'pacified' ? 'At peace' : 'At the front'}. ${many(n.gar, 'soldier', 'soldiers')}${n.low ? '. The stores are almost empty' : next ? `. Building: ${PLOT[next]}` : ''}`, bar: next && !n.low ? n.plots[next] ?? 0 : null, hot: n.low === true };
}

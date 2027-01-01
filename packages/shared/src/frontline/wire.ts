import { tierAt, type Tier } from './alert.ts';
import type { LayoutMore } from './layouts/index.ts';
import { partsOf } from './places/answer.ts';
import { wireStreet, type WireStreet } from './places/streets.ts';
import type { Ready } from './places/types.ts';
import type { Armoury } from './gear/armoury.ts';
import type { WireSquad } from './horn.ts';
import { enginesFor, inLine, isAssault, lastsAt, whyInside, type Why } from './rules.ts';
import { WAR } from './tuning.ts';
import { isOurs, type SiegeCamp, type War } from './state.ts';
import type { WireLine } from './line/types.ts';
import type { OutpostServerMsg } from './outposts/wire.ts';
import { restsAt } from './outposts/pace.ts';
import { homeOf, idsOf } from './theatre.ts';
import { ageOf } from './refuge/homes.ts';
import type { ConvoyKind, FrontPlan, Good, Growth, LandId, LandMode, NodeId, NodeState, Phase, PlotKind } from './types.ts';

/** The war on the wire. What a node looks like is laid out from this on both sides (`seenOf`), so that they bump into the same walls: numbers are rounded here and nowhere else. */
export interface WireNode {
  id: NodeId; phase: Phase; cap: 'hidden' | 'out' | 'dead';
  /** Of theirs in each outer camp, and how many there are when it is whole. */ camps: readonly number[]; full: number;
  /** How many of these, the last ones, are parts of a war camp that has been pitched there since. */ parts?: number;
  /** Those within, quarter by quarter (places/quarters.ts), and which of them still have their officer. */ quarters?: readonly number[]; boss?: readonly boolean[]; /** Somebody of ours is about, or was until just now: what falls stays down. */ hot?: true; /** Our siege camp before it: goods, what it takes, how far it is built (in twentieths), rams that stand there and are wanted, and how far the next one is. */ siege?: { goods: number; need: number; built: number; rams: number; of: number; next: number; from: NodeId };
  /** Why whoever commands there does not come out. */ inside?: Why; /** Of a town: the way through it (places/streets.ts). */ street?: WireStreet;
  tier: Tier; /** While it is theirs: how awake (places/types.ts). */ rdy?: Ready; gar: number; /** Of ours: its stores last less than a day. */ low?: true; gro: Growth; goods: Partial<Record<Good, number>>; /** Spare gear in store for its soldiers, in tenths of an hour. */ arm?: Armoury; plots: Partial<Record<PlotKind, number>>;
  /** Ours, and somebody has come for it. */ keeping?: true; /** With the front: ours for so short a time that our army does not go on from there for so many ms, to the hour (outposts/pace.ts). */ rests?: number;
  /** Round the banner: which wave, how many of theirs are left, how firm it stands (in twentieths), and ms until the next wave. */ fight?: { planted: boolean; wave: number; of: number; men: number; hold: number; next: number };
  /** Wagons for it: where they are loaded, how far (in fiftieths), ms that will still take, and which convoy it is once they roll. */ load?: { from: NodeId; done: number; ms: number; convoy: number | null };
  /** Of the camp at the portal: how old it is, in steps of the war's clock (refuge/homes.ts); left out: new. */ age?: number;
  /** In its own yard something is loaded for somebody else, so far. */ yard?: number;
}
export interface WireConvoy { id: number; kind: ConvoyKind; ours: boolean; from: NodeId; via: readonly NodeId[]; /** Metres along the present way, and m/s; 0: they stand. */ at: number; mps: number; men: number; /** Somebody has come out of the bushes. */ beset?: true; /** Theirs: they come to fight. */ hostile?: true; hurt?: number }
/** A land as a whole. */
export interface WireLand { id: LandId; mode: LandMode; /** 0 to 100. */ alert: number; /** Its main place is ours. */ won?: true }
/** A picket (war/pickets.ts). `men`: of theirs who stand there, or have come for one of ours; `hold`: in twentieths. */
/** `line`: their line runs through it, and there is no picket for as long. */
export interface WirePicket { id: string; by: 'them' | 'ours' | 'none' | 'line'; men: number; hold?: number }
export type FrontServerMsg =
  /** `full`: every node of every land, when somebody comes in; then those that have changed. The lands are always all of them. */
  | { t: 'front'; full: boolean; nodes: WireNode[]; lands: WireLand[]; /** The same: all of them, then those that have changed. */ pickets?: WirePicket[] }
  /** What he has done for a place of theirs since we came to it. */
  | { t: 'share'; node: NodeId; men: number; goods: number }
  /** Always all of them. */
  | { t: 'convoys'; list: WireConvoy[] }
  /** Every line that stands anywhere, whenever one of them has changed (line/). */
  | { t: 'line'; list: WireLine[] }
  /** The front that moves (outposts/). */
  | OutpostServerMsg
  /** Those who march with him to whom it is sent, and ms until he may blow the horn again. */
  | { t: 'squad'; squad: WireSquad; again: number }
  /** Somebody of this node listens to what one has brought: opens the window. */
  | { t: 'depot'; npc: number; node: NodeId };

const SAYS = 3_600_000;
const at = (v: number, step: number): number => Math.round(Math.round(v / step) * step * 1000) / 1000;
/** Rounded down, so that nothing is finished before it is. */
const part = (v: number): number => Math.floor(v * 50 + 1e-6) / 50;
const whole = <K extends string>(m: Partial<Record<K, number>>, f: (v: number) => number): Partial<Record<K, number>> => Object.fromEntries(Object.entries(m).flatMap(([k, v]) => { const n = f(v as number); return n > 0 ? [[k, n]] : []; })) as Partial<Record<K, number>>;

/** Its own function, because the server puts up what stands there by it (war/yards.ts). */
export const wireSiege = (plan: FrontPlan, id: NodeId, b: SiegeCamp): NonNullable<WireNode['siege']> => ({ goods: Math.floor(b.given), need: b.need, built: at(b.built, 0.05), rams: b.engines, of: enginesFor(plan, id), next: at(b.making, 0.1), from: b.from });

export function wireNode(plan: FrontPlan, w: War, id: NodeId): WireNode {
  const n = w.nodes[id], c = n.contest, l = n.loading, inside = n.phase === 'enemy' && n.captain === 'hidden' ? whyInside(plan, w, id) : null, b = n.phase === 'front' || n.phase === 'pacified' ? undefined : n.before, yard = Math.max(-1, ...idsOf(plan).map((o) => { const q = w.nodes[o].loading; return q && q.from === id && q.convoy === null ? part(q.done) : -1; }));
  return {
    id, phase: n.phase, cap: n.captain, camps: n.camps.map((q) => Math.ceil(q.men)), full: n.camps[0]?.full ?? 0, ...(partsOf(plan, id, n) ? { parts: partsOf(plan, id, n) } : {}), tier: tierAt(plan, w, id), ...(n.ready ? { rdy: n.ready } : {}), gar: Math.ceil(n.garrison - 1e-6), gro: n.growth, goods: whole(n.goods, Math.floor), plots: whole(n.plots, part),
    ...(n.armoury && Object.values(n.armoury).some((h) => h! >= 0.1) ? { arm: whole(n.armoury, (h) => Math.floor(h * 10) / 10) } : {}),
    ...(n.phase === 'enemy' && n.siege ? { street: wireStreet(n)! } : {}), ...(inside ? { inside } : {}), ...(n.phase === 'enemy' && n.quarters.length ? { quarters: n.quarters.map((q) => Math.ceil(q.men)), boss: n.quarters.map((q) => q.officer === true) } : {}), ...(n.phase === 'enemy' && isAssault(n, w.now) && w.now > WAR.place.holds ? { hot: true as const } : {}),
    ...(b ? { siege: wireSiege(plan, id, b) } : {}), ...(isOurs(n) && lastsAt(plan, n, id) < WAR.goods.low ? { low: true as const } : {}),
    ...(c?.why === 'keeping' ? { keeping: true as const } : {}), ...(w.front && isOurs(n) && restsAt(w, plan, id) > 0 ? { rests: Math.ceil(restsAt(w, plan, id) / SAYS) * SAYS } : {}),
    ...(c ? { fight: { planted: c.planted, wave: c.wave, of: c.of, men: Math.ceil(c.left), hold: at(c.hold, 0.05), next: Math.max(0, Math.round(c.nextAt - w.now)) } } : {}),
    ...(l ? { load: { from: l.from, done: part(l.done), ms: n.until === null ? 0 : Math.max(0, Math.round(n.until - w.now)), convoy: l.convoy } } : {}),
    ...(yard >= 0 ? { yard } : {}), ...(homeOf(plan).id === id && ageOf(w.now, n.ownSince) ? { age: ageOf(w.now, n.ownSince) } : {}),
  };
}
export const wireLands = (w: War): WireLand[] => Object.entries(w.lands).map(([id, l]) => ({ id, mode: l.mode, alert: Math.round(l.alert), ...(l.wonAt !== null ? { won: true as const } : {}) }));
/** The same without what only counts down: whoever compares two of them wants to know whether anything has happened. */
export const gist = (n: WireNode): string => JSON.stringify({ ...n, fight: n.fight && { ...n.fight, next: 0 }, load: n.load && { ...n.load, ms: 0 } });
export const wireConvoys = (w: War): WireConvoy[] => w.convoys.map((c) => ({
  id: c.id, kind: c.kind, ours: c.ours, from: c.from, via: c.via, at: Math.round(c.at), mps: c.halted ? 0 : c.mps, men: Math.ceil(c.ours ? c.guard : c.count), ...(c.ambush?.out ? { beset: true as const } : {}), ...(c.hostile ? { hostile: true as const } : {}), ...(c.hurt > 0 ? { hurt: at(c.hurt, 0.05) } : {}),
}));

export const wirePickets = (plan: FrontPlan, w: War): WirePicket[] => Object.entries(w.pickets).map(([id, p]) => ({ id, by: p.by === 'them' && inLine(plan, w, id) ? 'line' : p.by, men: Math.ceil(p.fight ? p.fight.left : p.men), ...(p.fight ? { hold: at(p.fight.hold, 0.05) } : {}) }));

/** What layouts want to know. A place of ours that is attacked still stands; a banner that has not been planted yet does not. */
export function seenOf(n: WireNode): { state: NodeState; more: LayoutMore } {
  const fallen = n.camps.flatMap((m, i) => (m <= 0 ? [i] : [])), men = n.camps.reduce((a, b) => a + b, 0);
  return {
    state: {
      phase: n.keeping ? 'front' : n.phase, since: 0, until: n.fight?.planted ? 1 : null, weak: n.full ? Math.max(0, 1 - men / (n.full * Math.max(1, n.camps.length))) : 0, captain: n.cap, alert: n.tier * 25, ready: n.rdy ?? 0, garrison: n.gar, growth: n.gro, goods: n.goods, plots: n.plots,
    },
    more: { fallen, ...(n.parts ? { parts: n.parts } : {}), ...(n.street ? { street: { won: n.street.won, done: n.street.done } } : {}), ...(n.age ? { age: n.age } : {}), loading: n.yard ?? null },
  };
}

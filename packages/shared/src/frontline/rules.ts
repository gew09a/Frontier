import { forget, stirUp } from './alert.ts';
import type { ItemInstance } from '../items/types.ts';
import { NO_ARMOURY, lay, used } from './gear/armoury.ts';
import type { Gifts } from './halls/gifts.ts';
import type { News } from './news.ts';
import { leftToGo, linksOf, route } from './paths.ts';
import { ROUSE, rouse, type Rousing } from './places/alarm.ts';
import { answer, cameToCamp } from './places/answer.ts';
import { pusherFell, streetFell, thingDone } from './places/storm.ts';
import type { Stage, ThingKey } from './places/streets.ts';
import { comeHome, goOut } from './deep/men.ts';
import { MASTER } from './master/limits.ts';
import { siegeStep } from './outposts/mesh/cut.ts';
import { frontDeed, tendFront } from './outposts/war.ts';
import type { OutpostDeed } from './outposts/step.ts';
import type { Will } from './master/types.ts';
import { copyWar, freshPicket, isOurs, type ConvoyWar, type NodeWar, type War } from './state.ts';
import { idsOf, nodeOf, placeSize } from './theatre.ts';
import { WAR } from './tuning.ts';
import { wardStands } from './ward.ts';
import { landOf, type FrontPlan, type Good, type LandDef, type LandId, type LandMode, type NodeId } from './types.ts';
import { beginCamp, bring, forge, raise, tendCamp } from './war/before.ts';
import { contest, scatter } from './war/contest.ts';
import { build, ours } from './war/ours.ts';
import { man, picketFell, tendPicket } from './war/pickets.ts';
import { attack, launch } from './war/press.ts';
import { arrive, march } from './war/road.ts';
import { gone, ringOf, seatAt, send, spend, total, type Acted, type Around, type Step } from './war/step.ts';
import { backToThem, callOut, campManFell, kindAt, less, menAt, mostAt, quarterManFell, sayFell, sendOut, stormOf, theirs, wholeAt, whyInside, type Why } from './war/theirs.ts';
import { beginLoading, loading, moveIn, roomAt, settle, yardFor } from './war/wagons.ts';

/**
 * The war by rules alone (docs/FRONTLINE.md). `advance` lets time pass, `deed` is what somebody has done; both give a
 * new war and what has happened, and touch nothing else: the time comes in, and the dice are part of the war.
 * Where somebody looks on, soldiers of flesh fight it out and report (`acted`, `press`, deeds). Everywhere else it goes by numbers.
 * Every fight is made for a size of group (size.ts), and nothing goes by how many are online. In war/: theirs, pickets, before (our siege camp), contest, wagons, ours, press.
 */
export interface After { war: War; news: News[] }

/** Longest piece of time that is reckoned in one go; and while nobody is on, nobody marches on us and nothing is fought over. */
const SLICE = 5000, ASLEEP = 60_000;
export function advance(plan: FrontPlan, war: War, a: Around): After {
  const w = copyWar(war), news: News[] = [];
  if (a.online > 0 !== w.online > 0) w.onlineSince = a.now;
  w.online = a.online;
  while (w.now < a.now) {
    const dt = Math.min(a.online === 0 && !idsOf(plan).some((id) => w.nodes[id].contest?.night) ? ASLEEP : SLICE, a.now - w.now), s: Step = { plan, w, now: w.now + dt, dt, a, news };
    w.now = s.now;
    for (const l of plan.lands) tendLand(s, l);
    tendFront(s);
    for (const c of [...w.convoys]) march(s, c);
    if (w.now >= w.next) { w.next = w.now + 60_000; for (const l of plan.lands) attack(s, l); }
  }
  return { war: w, news };
}

/** What wakes a place of theirs is in places/alarm.ts. */
const rousing = (s: Step): Rousing => ({ plan: s.plan, w: s.w, now: s.now, news: s.news, march: (from, via, men) => send(s, { kind: 'warband', ours: false, from, via, count: men, guard: 0, load: {}, hostile: false }).id });

// ── A land, once a step, or once a minute where there is no front ───────────────

/** What the front makes of a land. */
export function modeOf(plan: FrontPlan, w: War, land: LandDef): LandMode {
  const near = land.nodes.flatMap((n) => linksOf(plan, n.id)).filter((l) => landOf(l.to) !== land.id), mine = land.nodes.filter((n) => isOurs(w.nodes[n.id])).length;
  if (mine === land.nodes.length && near.every((l) => isOurs(w.nodes[l.to]))) return 'rest';
  return mine === 0 && land.nodes.every((n) => w.nodes[n.id].phase === 'enemy') && !near.some((l) => isOurs(w.nodes[l.to])) ? 'far' : 'war';
}
function tendLand(s: Step, l: LandDef): void {
  const { w, now, plan } = s, q = w.lands[l.id]!, mode = modeOf(plan, w, l);
  if (mode !== q.mode) { s.news.push({ t: 'land', land: l.id, mode, was: q.mode }); q.mode = mode; q.since = now; } else if (mode !== 'war' && now - q.tendedAt < WAR.lands.look) return;
  const dt = Math.max(s.dt, now - q.tendedAt), t: Step = dt === s.dt ? s : { ...s, dt };
  q.tendedAt = now;
  forget(l, w, dt);
  for (const n of l.nodes) { rouse(rousing(t), n.id, w.nodes[n.id]); answer(rousing(t), n.id, w.nodes[n.id]); tend(t, n.id); }
  if (mode === 'war') for (const p of plan.pickets) if (landOf(p.near) === l.id) tendPicket(t, p.id);
}

/** A node, once a step. */
function tend(s: Step, id: NodeId): void {
  const n = s.w.nodes[id];
  switch (n.phase) {
    case 'enemy': tendCamp(s, id, n); return theirs(s, id, n);
    case 'contested': if (n.contest) contest(s, id, n); return;
    case 'staging': return loading(s, id, n);
    default: return ours(s, id, n);
  }
}

// ── What people do ──────────────────────────────────────────────────────────────

export type Deed =
  /** One of a camp's men has fallen, `worth` more than one if he was somebody; one of a quarter within, or its `officer`; and one who belongs there and was out for something else. */
  | { t: 'camp'; node: NodeId; camp: number; worth?: number } | { t: 'quarter'; node: NodeId; quarter: number; officer?: true; worth?: number } | { t: 'less'; node: NodeId; men: number } | { t: 'captain'; node: NodeId; /** In a town: which of those who have the say, by his key; left out: all of them. */ who?: string } | { t: 'plant'; node: NodeId }
  /** In a town of theirs: one of a stage has fallen; something there has been seen to. */
  | { t: 'street'; node: NodeId; stage: Stage; worth?: number; /** He was still on his way there. */ runs?: true; /** It was the one who has the say in it. */ officer?: true } | /** One of those who come for a stage of ours. */ { t: 'push'; node: NodeId; worth?: number } | { t: 'thing'; node: NodeId; key: ThingKey }
  /** One of those who come for a banner; one of ours who holds it; one of those at a wagon, one of its guard; one of those who march. */
  /** At a picket: one of theirs has fallen; some of ours stay there from now on. */ | { t: 'picket'; picket: string; worth?: number } | { t: 'man'; picket: string }
  /** Our camp before a place of theirs: begun; goods brought there; hands at it; hands at the rams in the workshop behind it. */
  | { t: 'dig'; node: NodeId } | { t: 'bring'; node: NodeId; n: number } | { t: 'raise'; node: NodeId; ms: number } | { t: 'forge'; node: NodeId; ms: number }
  /** What somebody has done for a place since we came to it, so that he sees that it counts: men of theirs, and goods. */ | { t: 'share'; node: NodeId; who: string; men?: number; goods?: number }
  | { t: 'foe'; node: NodeId; worth?: number } | { t: 'soldier'; node: NodeId } | { t: 'raider'; convoy: number } | { t: 'guard'; convoy: number } | { t: 'marcher'; convoy: number }
  /** The first of a party stands at the banner it has come for, whatever the clock says. */ | { t: 'there'; convoy: number }
  /** Goods handed in where wagons are loaded, or for building. */
  | { t: 'give'; node: NodeId; good: Good; n: number } /** By hand, without goods of one's own. */ | { t: 'load'; node: NodeId; n: number } | { t: 'build'; node: NodeId; ms: number }
  /** So many of a garrison march off with somebody, and so many of them have come back. */ | { t: 'muster'; node: NodeId; n: number } | { t: 'home'; node: NodeId; n: number }
  /** A piece of gear for the soldiers there; and so many of them have fought for so long in what they were given. */ | { t: 'spare'; node: NodeId; item: ItemInstance } | { t: 'worn'; node: NodeId; men: number; ms: number }
  /** The ward in its gate has been spoken down; so many have come out at whoever was at it. */ | { t: 'ward'; node: NodeId } | { t: 'sally'; node: NodeId; men: number }
  /** By hand of whoever tries it out, or of the game master. */
  /** Somebody in the place itself, and not in a camp before it, is fighting or has fallen: they ring the bell. */ | { t: 'bell'; node: NodeId }
  /** Trouble behind the lines (incidents/): so many come at a banner of ours out of a place of the wild; so much of what lies there is gone; and which places have such a door at their back. */
  | { t: 'breach'; node: NodeId; men: number; by: string } | { t: 'robbed'; node: NodeId; n: number } | { t: 'behind'; nodes: readonly NodeId[] }
  /** Behind the lines (deep/): so many set out from there to look for people of ours, and are missing there; so many of them are back, and so many will not be. */
  | { t: 'sent'; node: NodeId; men: number } | { t: 'back'; node: NodeId; men: number; fell: number }
  /** What the halls give them just now (halls/). */ | { t: 'gifts'; gifts: Gifts }
  /** At an outpost, or to those on their way there (outposts/). */ | { t: 'front'; d: OutpostDeed }
  /** The game master (master/): men out of the troops there, by road, as many as there are at most; and what they want at the moment. */
  | { t: 'order'; from: NodeId; to: NodeId; men: number; lead?: string; night?: true } | { t: 'will'; will: Will }
  | { t: 'wake'; node: NodeId; to: NodeWar['ready'] } /** A column has come to the main place of a land, or so it seems. */ | { t: 'pitch'; node: NodeId }
  | { t: 'phase'; node: NodeId; to: NodeWar['phase'] } | { t: 'attack'; to: NodeId; men?: number } | { t: 'alert'; n: number; /** Everywhere, if none is named. */ land?: LandId } | { t: 'raid'; convoy?: number };

export const INSIDE: Readonly<Record<Why, string>> = {
  fed: 'The settlements that supply this place are still in Vhar hands. Take them or build a siege camp at each of them first.', camp: 'You need a siege camp here before you can attack the walls.', rams: 'The siege camp is ready. Siege engines are being built in our nearest workshop.',
  stores: 'They still have supplies, and their leader won\'t come out. Surround the place and wait until the supplies run low.',
  ward: 'A ward protects the gate. Several players have to break it together.', streets: 'The warlord is at the end of the streets. Fight your way through them first.', men: 'Clear all quarters first. Then the captain will appear.',
};
/** Why nobody can plant a banner there; null: go on. */
export function whyNotPlant(plan: FrontPlan, w: War, id: NodeId): string | null {
  const n = w.nodes[id];
  if (isOurs(n) || n.phase === 'staging') return 'Our banner is already here.';
  if (n.contest?.planted) return 'The banner has been planted. Defend it.';
  if (n.phase !== 'contested') return n.captain === 'out' ? 'You can\'t do that while the captain is alive.' : n.camps.some((c) => c.men > 0) ? 'You can\'t do that while there are Vhar camps left.' : INSIDE[whyInside(plan, w, id) ?? 'men'];
  if (!yardFor(plan, w, id)) return linksOf(plan, id).some((l) => isOurs(w.nodes[l.to])) ? 'Our nearest settlement needs walls before it can send wagons this far.' : 'This is too far away for our wagons. Take a place next to one of our settlements first.';
  return null;
}

export function deed(plan: FrontPlan, war: War, d: Deed, a: Around = { now: war.now, online: war.online }): After {
  const w = copyWar(war), news: News[] = [], s: Step = { plan, w, now: w.now, dt: 0, a, news }, { now } = s;
  switch (d.t) {
    case 'camp': {
      const n = w.nodes[d.node]; stirUp(plan, w, d.node, WAR.alert.man, now);
      if (n.phase !== 'enemy' || !campManFell(s, d.node, d.camp, d.worth ?? 1)) break;
      stirUp(plan, w, d.node, WAR.alert.camp, now); news.push({ t: 'campFell', node: d.node, camp: d.camp });
      break;
    }
    case 'quarter': { stirUp(plan, w, d.node, WAR.alert.man * (d.worth ?? 1), now); if (w.nodes[d.node].phase === 'enemy' && quarterManFell(s, d.node, d.quarter, d.officer === true, d.worth ?? 1)) stirUp(plan, w, d.node, WAR.alert.camp, now); break; }
    case 'less': if (w.nodes[d.node].phase === 'enemy') less(w, d.node, d.men); break;
    case 'picket': { const at = plan.pickets.find((p) => p.id === d.picket); if (at) { stirUp(plan, w, at.near, WAR.alert.man * 0.5 * (d.worth ?? 1), now); picketFell(s, d.picket, d.worth); } break; }
    case 'man': man(s, d.picket); break;
    case 'dig': beginCamp(s, d.node); break;
    case 'bring': bring(s, d.node, d.n); break;
    case 'raise': raise(s, d.node, d.ms); break;
    case 'forge': forge(s, d.node, d.ms); break;
    case 'share': { const n = w.nodes[d.node], had = n.shares?.[d.who] ?? [0, 0]; if (n.phase === 'front' || n.phase === 'pacified') break; n.shares = { ...n.shares, [d.who]: [had[0] + (d.men ?? 0), had[1] + (d.goods ?? 0)] }; break; }
    case 'captain': {
      const n = w.nodes[d.node];
      if (n.phase !== 'enemy' || (d.who !== undefined && !sayFell(stormOf(s), d.node, n, d.who))) break;
      const fled = scatter(s, d.node);
      Object.assign(n, { phase: 'contested', since: now, until: null, captain: 'dead', contest: { why: 'taking', planted: false, wave: 0, of: WAR.waves.men[kindAt(plan, d.node)].length, left: 0, nextAt: now + WAR.captain.plantWithin, hold: 1, from: [], ...(siegeStep(w.front, d.node) ? { cut: true as const } : {}) } } satisfies Partial<NodeWar>);
      if (fled) news.push({ t: 'fled', node: d.node, men: fled });
      stirUp(plan, w, d.node, WAR.alert.captain, now);
      news.push({ t: 'captainDead', node: d.node });
      // Whoever was on his way to him turns round: those who come now come for the banner (draw), and nobody comes twice.
      for (const c of w.convoys.filter((o) => !o.ours && !o.hostile && o.via.at(-1) === d.node)) { gone(w, c); w.budget[c.from] = Math.min(wholeAt(plan, c.from), menAt(w, c.from) + c.count); news.push({ t: 'turned', node: d.node, from: c.from, men: Math.round(c.count), convoy: c.id }); }
      // The last one: with him their land falls apart.
      if (seatAt(s, d.node)) { const land = landOf(d.node); w.lands[land]!.wonAt = now; w.convoys = w.convoys.filter((c) => c.ours || landOf(c.from) !== land); news.push({ t: 'won', land }); moveIn(s, d.node, n); }
      break;
    }
    case 'street': { const n = w.nodes[d.node]; stirUp(plan, w, d.node, WAR.alert.man, now); if (n.phase !== 'enemy') break; n.aboutAt = now; less(w, d.node, d.worth ?? 1); streetFell(stormOf(s), d.node, n, d.stage, d.worth ?? 1, d.runs, d.officer); break; }
    case 'push': { const n = w.nodes[d.node]; stirUp(plan, w, d.node, WAR.alert.man, now); if (n.phase === 'enemy') { less(w, d.node, d.worth ?? 1); pusherFell(stormOf(s), d.node, n, d.worth); } break; }
    case 'thing': { const n = w.nodes[d.node]; if (n.phase === 'enemy') thingDone(stormOf(s), d.node, n, d.key); break; }
    case 'plant': {
      const n = w.nodes[d.node];
      if (whyNotPlant(plan, w, d.node) !== null) break;
      const c = n.contest!; Object.assign(c, { planted: true, nextAt: now + WAR.waves.first });
      // Those from our camp have run after whoever carried it.
      n.until = now + WAR.waves.first + c.of * WAR.waves.every; n.since = now; n.garrison = 4;
      news.push({ t: 'planted', node: d.node, why: 'taking' });
      break;
    }
    case 'foe': { const c = w.nodes[d.node].contest; stirUp(plan, w, d.node, WAR.alert.man, now); if (c) c.left = Math.max(0, c.left - (d.worth ?? 1)); break; }
    case 'soldier': { const n = w.nodes[d.node]; n.garrison = Math.max(0, n.garrison - 1); break; }
    case 'muster': { const n = w.nodes[d.node]; n.garrison = Math.max(0, n.garrison - d.n); break; }
    case 'home': { const n = w.nodes[d.node]; if (isOurs(n)) n.garrison += d.n; break; }
    case 'spare': { const n = w.nodes[d.node]; if (isOurs(n)) n.armoury = lay(n.armoury ?? NO_ARMOURY, d.item); break; }
    case 'worn': { const n = w.nodes[d.node]; if (n.armoury) n.armoury = used(n.armoury, d.men, d.ms); break; }
    case 'ward': { const n = w.nodes[d.node]; if (!wardStands(plan, w, d.node)) break; n.wardDown = now; stirUp(plan, w, d.node, WAR.alert.captain, now); news.push({ t: 'wardDown', node: d.node }); callOut(s, d.node, n); break; }
    // Fewer than none: they are in again. What belongs to nobody of theirs has no troops.
    case 'sally': if (w.nodes[d.node].phase === 'enemy') less(w, d.node, d.men); break;
    case 'raider': { const c = w.convoys.find((o) => o.id === d.convoy); if (c?.ambush) c.ambush.men = Math.max(0, c.ambush.men - 1); break; }
    case 'guard': { const c = w.convoys.find((o) => o.id === d.convoy); if (c) c.guard = Math.max(0, c.guard - 1); break; }
    case 'marcher': {
      const c = w.convoys.find((o) => o.id === d.convoy);
      if (!c || c.ours) break;
      c.count = Math.max(0, c.count - 1); stirUp(plan, w, c.from, WAR.alert.man, now);
      if (c.count < 0.5) { gone(w, c); if (c.hostile) news.push({ t: 'beaten', to: c.via.at(-1)!, convoy: c.id }); else news.push({ t: 'stopped', to: c.via.at(-1)!, convoy: c.id }); }
      break;
    }
    case 'there': { const c = w.convoys.find((o) => o.id === d.convoy); if (c && !c.ours && c.hostile && c.picket === undefined && w.nodes[c.via.at(-1)!].phase !== 'contested') arrive(s, c, c.via.at(-1)!); break; }
    case 'give': { const n = w.nodes[d.node]; n.goods[d.good] = (n.goods[d.good] ?? 0) + Math.min(d.n, Math.max(0, roomAt(plan, n, d.node) * 1.25 - total(n.goods))); hurry(s, d.node, d.n, true); break; }
    case 'load': hurry(s, d.node, d.n); break;
    case 'build': { const n = w.nodes[d.node]; if (isOurs(n)) build(s, d.node, n, d.ms); break; }
    case 'alert': for (const l of plan.lands) if (d.land === undefined || d.land === l.id) { const to = w.lands[l.id]!.alert = Math.max(0, Math.min(100, d.n)); for (const n of l.nodes) w.nodes[n.id].alert = Math.min(w.nodes[n.id].alert, to); } break;
    case 'attack': { const from = linksOf(plan, d.to).map((l) => l.to).filter((o) => w.nodes[o].phase === 'enemy').sort((x, y) => (w.budget[y] ?? 0) - (w.budget[x] ?? 0))[0]; if (from && isOurs(w.nodes[d.to])) { const men = d.men ?? WAR.press.five; w.budget[from] = Math.max(men, menAt(w, from)); launch(s, from, d.to, men); /* Ordered, so nobody waits outside until people have had their breakfast. */ w.onlineSince = Math.min(w.onlineSince, now - WAR.press.welcome); } break; }
    case 'raid': { const c = d.convoy === undefined ? w.convoys.find((o) => o.ours && !o.ambush) : w.convoys.find((o) => o.id === d.convoy); if (c?.ours) c.ambush = { at: Math.min(c.length - 20, c.at + 25), men: WAR.ambush.men[0], from: c.via[0]!, out: false }; break; }
    case 'breach': { const n = w.nodes[d.node]; if (!isOurs(n) || n.phase === 'contested' || ringOf(s, d.node) === 0 || d.men < 1) break; Object.assign(n, { phase: 'contested', since: now, until: null, contest: { why: 'keeping', planted: true, wave: 1, of: 1, left: Math.round(d.men), came: Math.round(d.men), nextAt: now, hold: 1, from: [], by: d.by } } satisfies Partial<NodeWar>); news.push({ t: 'planted', node: d.node, why: 'keeping' }); break; }
    case 'order': {
      const via = route(plan, d.from, d.to, (o) => w.nodes[o].phase === 'enemy'), men = Math.min(Math.round(d.men), Math.floor(menAt(w, d.from) - MASTER.home + 1e-6));
      if (!via || w.nodes[d.from].phase !== 'enemy' || !isOurs(w.nodes[d.to]) || w.nodes[d.to].phase === 'contested' || ringOf(s, d.to) === 0 || men < MASTER.least) break;
      w.budget[d.from]! -= men;
      const c = send(s, { kind: men >= WAR.press.ten ? 'siege' : 'warband', ours: false, from: d.from, via, count: men, guard: 0, load: {}, hostile: true, ...(d.lead ? { lead: d.lead } : {}), ...(d.night ? { night: true as const } : {}) });
      { const q = w.lands[landOf(d.to)]!; q.restUntil = Math.max(q.restUntil, now + WAR.press.rest); }
      news.push({ t: 'marching', from: d.from, to: d.to, men, convoy: c.id });
      break;
    }
    case 'will': if (d.will.aims.length + d.will.raids.length) w.will = d.will; else delete w.will; break;
    case 'robbed': { const n = w.nodes[d.node]; spend(n.goods, Math.min(total(n.goods), d.n)); break; }
    case 'gifts': w.gifts = d.gifts; break;
    case 'front': frontDeed(s, d.d); break;
    case 'behind': if (d.nodes.length) w.behind = [...d.nodes]; else delete w.behind; break;
    case 'pitch': { const n = w.nodes[d.node]; if (n.phase === 'enemy' && seatAt(s, d.node)) { n.answer = { nextAt: now + 60_000, column: -1 }; cameToCamp(s, d.node, -1); } break; }
    case 'sent': if (w.nodes[d.node].phase === 'enemy') { sendOut(w, d.node, d.men); goOut(w.nodes[d.node], d.men); } break;
    // A place that has changed hands meanwhile has nothing to do with them any more.
    case 'back': { const n = w.nodes[d.node]; if (n.phase !== 'enemy' || !n.hunts) break; w.budget[d.node] = Math.min(Math.max(menAt(w, d.node), mostAt(plan, w, d.node)), menAt(w, d.node) + d.men); comeHome(n, d.men, d.fell); break; }
    case 'bell': { const n = w.nodes[d.node]; if (n.phase !== 'enemy') break; n.alert = Math.max(n.alert, ROUSE.warnAt); stirUp(plan, w, d.node, WAR.alert.man, now); rouse(rousing(s), d.node, n); break; }
    case 'wake': { const n = w.nodes[d.node]; if (n.phase === 'enemy') { n.ready = d.to; n.readyAt = now; n.stirredAt = now; n.column = null; n.alert = d.to ? Math.max(n.alert, ROUSE.warnAt * 2) : 0; } break; }
    case 'phase': setPhase(s, d.node, d.to); break;
  }
  return { war: w, news };
}
/** Whoever lends a hand in a yard: `WAR.loading.goods` of it, and only a third of the waiting is left. */
function hurry(s: Step, yard: NodeId, much: number, own = false): void {
  for (const id of idsOf(s.plan)) {
    const l = s.w.nodes[id].loading, { least } = WAR.loading;
    if (!l || l.from !== yard || l.convoy !== null) continue;
    const counts = Math.min(much, Math.max(0, WAR.loading.goods - l.given));
    l.given += much; l.done = Math.min(1, l.done + (counts / WAR.loading.goods) * (1 - least));
    // Hands can do no more than that. What somebody has brought himself need not be fetched: with as much of it again only `brought` of the time is left.
    if (!own || much <= counts) continue;
    const more = Math.min(much - counts, Math.max(0, WAR.loading.goods - (l.own ?? 0)));
    l.own = (l.own ?? 0) + more; l.done = Math.min(1, l.done + (more / WAR.loading.goods) * Math.max(0, least - WAR.loading.brought));
  }
}
/** Whatever it was: from now on it is this. */
function setPhase(s: Step, id: NodeId, to: NodeWar['phase']): void {
  const { w, now } = s, n = w.nodes[id];
  w.convoys = w.convoys.filter((c) => c.via.at(-1) !== id || (c.ours && c.kind !== 'pioneers'));
  n.loading = null; n.contest = null;
  if (to === 'enemy') backToThem(s, id, 1);
  else if (to === 'contested') Object.assign(n, { phase: 'contested', since: now, until: null, captain: 'dead', contest: { why: 'taking', planted: false, wave: 0, of: WAR.waves.men[kindAt(s.plan, id)].length, left: 0, nextAt: now + WAR.captain.plantWithin, hold: 1, from: [] } } satisfies Partial<NodeWar>);
  else if (to === 'staging') { Object.assign(n, { phase: 'staging', since: now, until: null, garrison: 2, captain: 'dead' } satisfies Partial<NodeWar>); beginLoading(s, id, n, false); }
  else { settle(s, id, n); if (to === 'pacified') { n.phase = 'pacified'; n.calmSince = now - WAR.calm; } }
}
/** Seconds until whoever is on the road is there. */
export const etaOf = (plan: FrontPlan, c: ConvoyWar): number => leftToGo(plan, c) / c.mps;
export type { Acted, Around };
export * from './war/index.ts';

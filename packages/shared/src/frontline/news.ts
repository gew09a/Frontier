import { STREETS, streetsOf, type Stage, type ThingKey } from './places/streets.ts';
import { wayOf } from './pickets.ts';
import { quartersOf } from './places/quarters.ts';
import { aheadOf, isSeat, landDef, nodeOf } from './theatre.ts';
import type { FrontPlan, LandId, LandMode, NodeId, PlotKind } from './types.ts';

/** What has happened, for whoever has to act on it or say it. */
export type News =
  | { t: 'campFell'; node: NodeId; camp: number } | { t: 'captainOut'; node: NodeId } | { t: 'captainDead'; node: NodeId } | { t: 'rallied'; node: NodeId }
  | { t: 'planted'; node: NodeId; why: 'taking' | 'keeping' } | { t: 'wave'; node: NodeId; wave: number; of: number; men: number; from: readonly NodeId[] }
  | { t: 'bannerDown'; node: NodeId } | { t: 'held'; node: NodeId; why: 'taking' | 'keeping' }
  | { t: 'loading'; node: NodeId; from: NodeId; ms: number } | { t: 'rolling'; node: NodeId; from: NodeId; convoy: number } | { t: 'arrived'; node: NodeId; convoy: number } | { t: 'front'; node: NodeId; fresh: boolean } | { t: 'pacified'; node: NodeId }
  | { t: 'ambush'; convoy: number; from: NodeId; to: NodeId; men: number; what: 'pioneers' | 'supply' } | { t: 'saved'; convoy: number; what: 'pioneers' | 'supply' } | { t: 'wagonLost'; convoy: number; what: 'pioneers' | 'supply'; to: NodeId } | { t: 'supplied'; node: NodeId; from: NodeId; convoy: number }
  | { t: 'marching'; from: NodeId; to: NodeId; men: number; convoy: number } | { t: 'waiting'; to: NodeId; men: number } | { t: 'beaten'; to: NodeId; convoy: number } | /** Soldiers who were on their way to a place of their own. */ { t: 'stopped'; to: NodeId; convoy: number } | { t: 'lost'; node: NodeId } | { t: 'built'; node: NodeId; plot: PlotKind } | { t: 'grown'; node: NodeId; growth: number }
  /** Within a place of theirs: a quarter has broken, and `ran` of them with it; its officer has fallen. Our camp before it, its rams and ladders; and who of theirs has got away. */
  | { t: 'quarter'; node: NodeId; quarter: number; ran: number } | { t: 'officer'; node: NodeId; quarter: number } | { t: 'campBegun'; node: NodeId; from: NodeId } | { t: 'campUp'; node: NodeId } | { t: 'campLost'; node: NodeId } | { t: 'engine'; node: NodeId; from: NodeId; convoy: number } | { t: 'fled'; node: NodeId; men: number }
  /** Men of theirs have come to a place that was short of them. A place of ours has nothing left to eat. */ | { t: 'sends'; node: NodeId; from: NodeId; men: number } | { t: 'joined'; node: NodeId; from: NodeId; men: number; convoy: number } | { t: 'hungry'; node: NodeId }
  /** Pickets (war/pickets.ts): whose it is now; they set out for one of ours, are at it, and have not got it. */
  | { t: 'picket'; picket: string; node: NodeId; by: 'them' | 'ours' | 'none' } | { t: 'picketMarch'; picket: string; node: NodeId; from: NodeId; men: number; convoy: number } | { t: 'picketAsked'; picket: string; node: NodeId; men: number } | { t: 'picketHeld'; picket: string; node: NodeId }
  /** A place of theirs wakes up; it has sent for soldiers; they are there. */
  /** The way through a town (places/streets.ts): a stage is ours, `left` of them have run to the next; something there has been seen to; men of a camp outside come in; one of those who have the say is down; all of it is theirs again. */
  | { t: 'street'; node: NodeId; stage: Stage; left: number } | { t: 'thing'; node: NodeId; key: ThingKey } | { t: 'sent'; node: NodeId; men: number } | { t: 'sayFell'; node: NodeId; left: number } | { t: 'streetsLost'; node: NodeId } | /** They come for a stage we have just taken; they have not got it. */ { t: 'push'; node: NodeId; stage: Stage; men: number } | { t: 'pushed'; node: NodeId; stage: Stage }
  | { t: 'wardDown'; node: NodeId } | { t: 'turned'; node: NodeId; from: NodeId; men: number; convoy: number }
  | { t: 'answer'; node: NodeId } | { t: 'column'; node: NodeId; from: NodeId; men: number; convoy: number } | { t: 'camped'; node: NodeId; parts: number }
  | { t: 'bell'; node: NodeId } | { t: 'called'; node: NodeId; from: NodeId; men: number; convoy: number } | { t: 'manned'; node: NodeId; ready: number }
  | { t: 'won'; land: LandId } /** What a land is from now on (LandMode). */ | { t: 'land'; land: LandId; mode: LandMode; was: LandMode };

/** How loud it is: for everybody in a big line, for everybody as a notice, or only for those who are there. */
export type Loud = 'all' | 'land' | 'near';
const PLOT: Readonly<Record<PlotKind, string>> = { palisade: 'a palisade', barracks: 'barracks', workshop: 'a workshop', shrine: 'a shrine', board: 'a war board' };

/** The road a picket stands by, in words. */
export function picketName(plan: FrontPlan, id: string): string { const w = plan.ways[wayOf(plan, id)]; return w ? `the picket on the road from ${nodeOf(plan, w.a).name} to ${nodeOf(plan, w.b).name}` : 'the picket'; }
const Cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
/** One line each. Null: nobody needs to be told. `place`: where those have to be who only hear it nearby; `picket`: the same, at one of these. */
export function say(plan: FrontPlan, n: News): { text: string; loud: Loud; bad?: true; place?: NodeId; picket?: string } | null {
  const name = (id: NodeId): string => nodeOf(plan, id).name, head = (id: NodeId): string => (isSeat(nodeOf(plan, id)) ? 'lord' : 'captain');
  switch (n.t) {
    case 'quarter': { const at = quartersOf(nodeOf(plan, n.node)), left = at.length - 1, q = at[n.quarter]?.name ?? 'yard'; return { text: n.ran > 1 ? `The ${q} is ours. The last ${n.ran} of them have run.` : left > 0 ? `The ${q} is ours.` : 'The yard is ours.', loud: 'near', place: n.node }; }
    case 'officer': return { text: 'Their officer has fallen. Without him they will not stand long.', loud: 'near', place: n.node };
    case 'campBegun': return { text: `Our siege camp before ${name(n.node)} is marked out. It wants goods, by hand or by wagon from ${name(n.from)}.`, loud: 'land', place: n.node };
    case 'campUp': return { text: `Our siege camp before ${name(n.node)} stands.`, loud: 'land', place: n.node };
    case 'campLost': return { text: `Our siege camp before ${name(n.node)} is given up. Nobody could feed it any more.`, loud: 'land', bad: true, place: n.node };
    case 'engine': return { text: `Rams and ladders for ${name(n.node)} have left the workshop of ${name(n.from)}. See that they get there.`, loud: 'land', place: n.from };
    case 'fled': return { text: `${n.men} of them have got away from ${name(n.node)}. We will see them again.`, loud: 'near', place: n.node };
    case 'sends': return { text: `${n.men} men have left ${name(n.from)} to fill the gaps at ${name(n.node)}. They are on the road.`, loud: 'land', bad: true, place: n.node };
    case 'joined': return { text: `${n.men} men from ${name(n.from)} have marched into ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'hungry': return { text: `The stores of ${name(n.node)} are empty. People there have begun to go home.`, loud: 'all', bad: true, place: n.node };
    case 'picket': return n.by === 'ours' ? { text: `Ours hold ${picketName(plan, n.picket)}. No column of theirs gets through there.`, loud: 'land', picket: n.picket } : n.by === 'none' ? { text: `${Cap(picketName(plan, n.picket))} is burnt out. Unless some of ours stay, they will be back.`, loud: 'near', picket: n.picket } : { text: `They stand by the road again: ${picketName(plan, n.picket)}.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketMarch': return { text: `${n.men} of them have left ${name(n.from)} for ${picketName(plan, n.picket)}.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketAsked': return { text: `${n.men} of them are at ${picketName(plan, n.picket)}. Ours cannot hold it for long.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketHeld': return { text: `${Cap(picketName(plan, n.picket))} has held.`, loud: 'land', picket: n.picket };
    case 'campFell': return { text: `One camp less before ${name(n.node)}.`, loud: 'near', place: n.node };
    case 'captainOut': return { text: `Their ${head(n.node)} has come out at ${name(n.node)}.`, loud: 'near', place: n.node };
    case 'turned': return { text: `${n.men} of them were on the road to ${name(n.node)}. They have heard, and turn round.`, loud: 'land', place: n.node };
    case 'street': { const st = (streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage]; return { text: st.said, loud: 'land', place: n.node }; }
    case 'thing': { const t = (streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).things.find((o) => o.key === n.key); return t ? { text: t.said, loud: 'near', place: n.node } : null; }
    case 'push': return { text: `They want the ${(streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage].name} back. ${n.men} of them.`, loud: 'near', bad: true, place: n.node };
    case 'pushed': return { text: `The ${(streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage].name} has held.`, loud: 'near', place: n.node };
    case 'sent': return { text: 'A camp of theirs outside still stands. Some of them come in through the gate behind you.', loud: 'near', bad: true, place: n.node };
    case 'sayFell': return { text: n.left === 1 ? 'One of those who have the say still stands.' : `${n.left} of those who have the say still stand.`, loud: 'near', place: n.node };
    case 'streetsLost': return { text: `They are back in the streets of ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'wardDown': return { text: `The ward in the gate of ${name(n.node)} is down.`, loud: 'land', place: n.node };
    // With the lord of a main place its land falls: nobody has to plant anything, and that it is ours comes in the same breath.
    case 'captainDead': return { text: isSeat(nodeOf(plan, n.node)) ? `The lord of ${name(n.node)} is dead.` : `The captain of ${name(n.node)} is dead. Plant the banner before they find another.`, loud: 'near', place: n.node };
    case 'rallied': return { text: `${name(n.node)} has a new ${head(n.node)}.`, loud: 'near', place: n.node };
    case 'planted': return n.why === 'taking' ? { text: `Our banner stands at ${name(n.node)}. Hold it.`, loud: 'land', place: n.node } : { text: `They are at the gates of ${name(n.node)}. Hold the banner.`, loud: 'all', bad: true, place: n.node };
    case 'wave': return { text: n.wave === n.of ? `The last of them. ${n.men}, on the road from ${n.from.map(name).join(' and ') || 'the hills'}.` : `${n.men} more on the road from ${n.from.map(name).join(' and ') || 'the hills'}.`, loud: 'near', bad: true, place: n.node };
    case 'bannerDown': return { text: `The banner is down. ${name(n.node)} is theirs, and they have paid for it.`, loud: 'land', bad: true, place: n.node };
    case 'held': return n.why === 'taking' ? { text: `${name(n.node)} has held. Now it needs people.`, loud: 'all', place: n.node } : { text: `${name(n.node)} has held.`, loud: 'all', place: n.node };
    case 'loading': return { text: `At ${name(n.from)} they load wagons for ${name(n.node)}. Lend a hand.`, loud: 'land', place: n.from };
    case 'rolling': return { text: `The wagons for ${name(n.node)} are rolling.`, loud: 'all', place: n.from };
    case 'arrived': return { text: `The wagons are at ${name(n.node)}. They are unpacking.`, loud: 'land', place: n.node };
    case 'front': return n.fresh ? { text: `${name(n.node)} is ours. The first tents are up.`, loud: 'all', place: n.node } : { text: `The enemy is next door to ${name(n.node)} again.`, loud: 'land', bad: true, place: n.node };
    // Round the portal nobody has moved in: there was no camp of theirs.
    case 'pacified': return { text: nodeOf(plan, n.node).camps.length ? `The war has moved on from ${name(n.node)}. What is left there now bites, steals or haunts.` : `The war has moved on from ${name(n.node)}. People there have begun to hang out washing.`, loud: 'land', place: n.node };
    case 'ambush': return { text: `They have come out of the bushes at the ${n.what === 'pioneers' ? 'pioneers' : 'wagon'} between ${name(n.from)} and ${name(n.to)}.`, loud: 'land', bad: true };
    case 'saved': return { text: n.what === 'pioneers' ? 'The pioneers roll on.' : 'The wagon rolls on.', loud: 'land' };
    case 'wagonLost': return { text: n.what === 'pioneers' ? `The wagons for ${name(n.to)} are lost. They are loading again.` : `The wagon for ${name(n.to)} is lost, and what was on it.`, loud: 'land', bad: true };
    case 'marching': return { text: `${n.men} of them have left ${name(n.from)} for ${name(n.to)}.`, loud: 'all', bad: true };
    case 'waiting': return { text: `${n.men} of them have lit their fires within sight of ${name(n.to)}.`, loud: 'land', bad: true, place: n.to };
    case 'stopped': return { text: `The soldiers for ${name(n.to)} will not get there.`, loud: 'near', place: n.to };
    case 'beaten': return { text: `Those who were on their way to ${name(n.to)} will not get there.`, loud: 'land' };
    case 'lost': return { text: `${name(n.node)} is lost.`, loud: 'all', bad: true, place: n.node };
    case 'built': return { text: `${name(n.node)} has ${PLOT[n.plot]}.`, loud: 'near', place: n.node };
    case 'grown': return { text: n.growth >= 3 ? `${name(n.node)} is built of stone now.` : `${name(n.node)} has walls.`, loud: 'land', place: n.node };
    case 'answer': return { text: `They have understood. Columns are on their way to ${name(n.node)}.`, loud: 'all', bad: true, place: n.node };
    case 'column': return { text: `${n.men} of them have left ${name(n.from)} for the walls of ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'camped': return { text: n.parts > 1 ? `Their war camp before ${name(n.node)} has grown.` : `They are pitching a war camp before ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'bell': return { text: `A bell is ringing at ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'called': return { text: `${n.men} of them have left ${name(n.from)} to stand guard at ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'manned': return { text: n.ready >= 3 ? `${name(n.node)} is ready for a siege.` : `Soldiers have marched into ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'won': { const next = aheadOf(plan, n.land).map((l) => l.name); return { text: `${landDef(plan, n.land).name} is ours.${next.length ? ` The road into ${next.join(' and ')} is open.` : ''}`, loud: 'all' }; }
    // That the war has come into a new one everybody has heard already, when the one before it fell.
    case 'land': return n.mode === 'far' || n.was === 'far' ? null : n.mode === 'rest' ? { text: `There is nobody left to fight in ${landDef(plan, n.land).name}, or next to it.`, loud: 'land' } : { text: `The war is back in ${landDef(plan, n.land).name}.`, loud: 'all', bad: true };
    case 'supplied': return null;
  }
}

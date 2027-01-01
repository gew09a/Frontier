import { STREETS, streetsOf, type Stage, type ThingKey } from './places/streets.ts';
import { siteName } from './outposts/names.ts';
import type { OutpostNews } from './outposts/step.ts';
import type { SiteId } from './outposts/types.ts';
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
  /** The front (outposts/). */ | OutpostNews
  | { t: 'won'; land: LandId } /** What a land is from now on (LandMode). */ | { t: 'land'; land: LandId; mode: LandMode; was: LandMode };

/** How loud it is: for everybody in a big line, for everybody as a notice, or only for those who are there. */
export type Loud = 'all' | 'land' | 'near';
const PLOT: Readonly<Record<PlotKind, string>> = { palisade: 'a palisade', barracks: 'barracks', workshop: 'a workshop', shrine: 'a shrine', board: 'a war board' };

/** The road a picket stands by, in words. */
export function picketName(plan: FrontPlan, id: string): string { const w = plan.ways[wayOf(plan, id)]; return w ? `the checkpoint on the road from ${nodeOf(plan, w.a).name} to ${nodeOf(plan, w.b).name}` : 'the checkpoint'; }
const Cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const vhar = (n: number): string => `${Math.round(n)} Vhar ${Math.round(n) === 1 ? 'soldier' : 'soldiers'}`;
/** One line each. Null: nobody needs to be told. `place`: where those have to be who only hear it nearby; `picket`, `post`: the same, at one of these. */
export function say(plan: FrontPlan, n: News): { text: string; loud: Loud; bad?: true; place?: NodeId; picket?: string; post?: SiteId } | null {
  const name = (id: NodeId): string => nodeOf(plan, id).name, head = (id: NodeId): string => (isSeat(nodeOf(plan, id)) ? 'warlord' : 'captain');
  switch (n.t) {
    case 'quarter': { const at = quartersOf(nodeOf(plan, n.node)), left = at.length - 1, q = at[n.quarter]?.name ?? 'yards'; return { text: n.ran > 1 ? `We have taken the ${q}. The last ${n.ran} Vhar have fled.` : left > 0 ? `We have taken the ${q}.` : 'We have taken the last yard.', loud: 'near', place: n.node }; }
    case 'officer': return { text: 'A Vhar officer has been killed. The soldiers around him are weaker now.', loud: 'near', place: n.node };
    case 'campBegun': return { text: `We are building a siege camp at ${name(n.node)}. Bring materials to it.`, loud: 'land', place: n.node };
    case 'campUp': return { text: `Our siege camp at ${name(n.node)} is finished.`, loud: 'land', place: n.node };
    case 'campLost': return { text: `Our siege camp at ${name(n.node)} has been abandoned. It ran out of supplies.`, loud: 'land', bad: true, place: n.node };
    case 'engine': return { text: `Siege engines for ${name(n.node)} have left ${name(n.from)}. Protect them on the road.`, loud: 'land', place: n.from };
    case 'fled': return { text: `${n.men} Vhar have fled from ${name(n.node)}.`, loud: 'near', place: n.node };
    case 'sends': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} left ${name(n.from)} to reinforce ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'joined': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} arrived at ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'hungry': return { text: `${name(n.node)} has run out of supplies. Settlers are leaving.`, loud: 'all', bad: true, place: n.node };
    case 'picket': return n.by === 'ours' ? { text: `We hold ${picketName(plan, n.picket)}. The Vhar can't send soldiers through there.`, loud: 'land', picket: n.picket } : n.by === 'none' ? { text: `${Cap(picketName(plan, n.picket))} has been cleared. The Vhar will return unless soldiers are left there.`, loud: 'near', picket: n.picket } : { text: `The Vhar have retaken ${picketName(plan, n.picket)}.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketMarch': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} left ${name(n.from)} to attack ${picketName(plan, n.picket)}.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketAsked': return { text: `${vhar(n.men)} ${n.men === 1 ? 'is' : 'are'} attacking ${picketName(plan, n.picket)}. Our guards need help.`, loud: 'land', bad: true, picket: n.picket };
    case 'picketHeld': return { text: `Our guards have defended ${picketName(plan, n.picket)}.`, loud: 'land', picket: n.picket };
    case 'campFell': return { text: `A Vhar camp at ${name(n.node)} has been destroyed.`, loud: 'near', place: n.node };
    case 'captainOut': return { text: `The Vhar ${head(n.node)} of ${name(n.node)} has appeared.`, loud: 'near', place: n.node };
    case 'turned': return { text: `${vhar(n.men)} on the road to ${name(n.node)} ${n.men === 1 ? 'has' : 'have'} turned back.`, loud: 'land', place: n.node };
    case 'street': { const st = (streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage]; return { text: st.said, loud: 'land', place: n.node }; }
    case 'thing': { const t = (streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).things.find((o) => o.key === n.key); return t ? { text: t.said, loud: 'near', place: n.node } : null; }
    case 'push': return { text: `${vhar(n.men)} ${n.men === 1 ? 'is' : 'are'} trying to retake the ${(streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage].name}.`, loud: 'near', bad: true, place: n.node };
    case 'pushed': return { text: `We have defended the ${(streetsOf(nodeOf(plan, n.node)) ?? STREETS.town!).stages[n.stage].name}.`, loud: 'near', place: n.node };
    case 'sent': return { text: 'Vhar soldiers from a camp outside are attacking from behind.', loud: 'near', bad: true, place: n.node };
    case 'sayFell': return { text: n.left === 1 ? 'One Vhar leader left.' : `${n.left} Vhar leaders left.`, loud: 'near', place: n.node };
    case 'streetsLost': return { text: `The Vhar have retaken the streets of ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'wardDown': return { text: `The ward on the gate of ${name(n.node)} has been broken.`, loud: 'land', place: n.node };
    // With the lord of a main place its land falls: nobody has to plant anything, and that it is ours comes in the same breath.
    case 'captainDead': return { text: isSeat(nodeOf(plan, n.node)) ? `The warlord of ${name(n.node)} has been killed.` : `The captain of ${name(n.node)} has been killed. Plant the banner now.`, loud: 'near', place: n.node };
    case 'rallied': return { text: `${name(n.node)} has a new ${head(n.node)}.`, loud: 'near', place: n.node };
    case 'planted': return n.why === 'taking' ? { text: `Our banner stands at ${name(n.node)}. Defend it.`, loud: 'land', place: n.node } : { text: `The Vhar are attacking ${name(n.node)}. Defend the banner.`, loud: 'all', bad: true, place: n.node };
    case 'wave': return { text: n.wave === n.of ? `Last wave: ${n.men} Vhar from ${n.from.map(name).join(' and ') || 'the hills'}.` : `${n.men} more Vhar are coming from ${n.from.map(name).join(' and ') || 'the hills'}.`, loud: 'near', bad: true, place: n.node };
    case 'bannerDown': return { text: `The banner has fallen. The Vhar hold ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'held': return n.why === 'taking' ? { text: `${name(n.node)} has been taken. Our settlers can move in now.`, loud: 'all', place: n.node } : { text: `${name(n.node)} has been defended.`, loud: 'all', place: n.node };
    case 'loading': return { text: `Wagons for ${name(n.node)} are being loaded at ${name(n.from)}. Help load them.`, loud: 'land', place: n.from };
    case 'rolling': return { text: `The wagons for ${name(n.node)} have left.`, loud: 'all', place: n.from };
    case 'arrived': return { text: `The wagons have arrived at ${name(n.node)}.`, loud: 'land', place: n.node };
    case 'front': return n.fresh ? { text: `${name(n.node)} is ours.`, loud: 'all', place: n.node } : { text: `The Vhar are back at the border of ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    // Round the portal nobody has moved in: there was no camp of theirs.
    case 'pacified': return { text: nodeOf(plan, n.node).camps.length ? `The front has moved on from ${name(n.node)}. Beasts and undead have moved into the old camps.` : `The front has moved on from ${name(n.node)}.`, loud: 'land', place: n.node };
    case 'ambush': return { text: `The Vhar are attacking our ${n.what === 'pioneers' ? 'settlers' : 'wagon'} between ${name(n.from)} and ${name(n.to)}.`, loud: 'land', bad: true };
    case 'saved': return { text: n.what === 'pioneers' ? 'The settlers\' wagons are moving again.' : 'The wagon is moving again.', loud: 'land' };
    case 'wagonLost': return { text: n.what === 'pioneers' ? `The settlers' wagons for ${name(n.to)} have been destroyed. New ones are being loaded.` : `The supply wagon for ${name(n.to)} has been destroyed.`, loud: 'land', bad: true };
    case 'marching': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} left ${name(n.from)} to attack ${name(n.to)}.`, loud: 'all', bad: true };
    case 'waiting': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} set up camp near ${name(n.to)}.`, loud: 'land', bad: true, place: n.to };
    case 'stopped': return { text: `The Vhar soldiers on the road to ${name(n.to)} have been stopped.`, loud: 'near', place: n.to };
    case 'beaten': return { text: `The Vhar attack on ${name(n.to)} has been stopped on the road.`, loud: 'land' };
    case 'lost': return { text: `${name(n.node)} has been lost.`, loud: 'all', bad: true, place: n.node };
    case 'built': return { text: `${name(n.node)} now has ${PLOT[n.plot]}.`, loud: 'near', place: n.node };
    case 'grown': return { text: n.growth >= 3 ? `${name(n.node)} now has stone walls.` : `${name(n.node)} now has wooden walls.`, loud: 'land', place: n.node };
    case 'answer': return { text: `The Vhar are sending an army to ${name(n.node)}.`, loud: 'all', bad: true, place: n.node };
    case 'column': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} left ${name(n.from)} to defend ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'camped': return { text: n.parts > 1 ? `The Vhar war camp at ${name(n.node)} has grown.` : `The Vhar are building a war camp at ${name(n.node)}.`, loud: 'land', bad: true, place: n.node };
    case 'bell': return { text: `The alarm bell is ringing at ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'called': return { text: `${vhar(n.men)} ${n.men === 1 ? 'has' : 'have'} left ${name(n.from)} to guard ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'manned': return { text: n.ready >= 3 ? `The Vhar at ${name(n.node)} are ready for a siege.` : `Vhar soldiers have arrived at ${name(n.node)}.`, loud: 'near', bad: true, place: n.node };
    case 'won': { const next = aheadOf(plan, n.land).map((l) => l.name); return { text: `${landDef(plan, n.land).name} is ours.${next.length ? ` The road to ${next.join(' and ')} is open.` : ''}`, loud: 'all' }; }
    // That the war has come into a new one everybody has heard already, when the one before it fell.
    case 'land': return n.mode === 'far' || n.was === 'far' ? null : n.mode === 'rest' ? { text: `${landDef(plan, n.land).name} is at peace. There are no Vhar left nearby.`, loud: 'land' } : { text: `The Vhar have returned to ${landDef(plan, n.land).name}.`, loud: 'all', bad: true };
    case 'supplied': return null;
    default: return sayFront(plan, n);
  }
}
const minutes = (ms: number): string => { const m = Math.max(1, Math.round(ms / 60_000)); return m === 1 ? 'about a minute' : `about ${m} minutes`; };
/** The same of the front. What nobody has to act on is only said to those who are there. */
function sayFront(plan: FrontPlan, n: OutpostNews): { text: string; loud: Loud; bad?: true; post?: SiteId; place?: NodeId } | null {
  if (n.t === 'bandOut') {
    const to = siteName(plan, n.to as SiteId), min = Math.max(1, Math.round(n.ms / 60_000)), post = n.to as SiteId;
    if (n.side === 'theirs') return n.job !== 'take' ? null : n.why === 'relief' ? { text: `A Vhar column of ${Math.round(n.men)} has left ${siteName(plan, n.from as SiteId)} to break the ring at ${to}.`, loud: 'all', bad: true, post } : n.why === 'last' ? { text: `The last Vhar at ${siteName(plan, n.from as SiteId)} are attacking ${to}.`, loud: 'land', bad: true, post } : { text: `${vhar(n.men)} ${Math.round(n.men) === 1 ? 'has' : 'have'} left ${siteName(plan, n.from as SiteId)} to attack ${to}.`, loud: n.why === 'push' ? 'near' : 'land', bad: true, post };
    return n.job === 'join' ? { text: `Our soldiers are on their way to ${to}. They need about ${min === 1 ? 'a minute' : `${min} minutes`}.`, loud: 'near', post } : null;
  }
  if (n.t === 'shutIn') return n.shut ? { text: `${Cap(siteName(plan, n.node))} is cut off. No more Vhar soldiers or supplies can get in while the ring around it holds.`, loud: 'all', place: n.node } : { text: `The Vhar have a way into ${siteName(plan, n.node)} again.`, loud: 'all', bad: true, place: n.node };
  if (n.t === 'gathers') return { text: `About ${vhar(n.men)} ${n.men === 1 ? 'is' : 'are'} gathering at ${siteName(plan, n.from)}. They will attack ${siteName(plan, n.aim)} in ${minutes(n.ms)}.`, loud: 'land', bad: true, post: n.aim };
  if (n.t === 'gathersOff') return { text: `The Vhar at ${siteName(plan, n.from)} have called off their attack.`, loud: 'near', post: n.aim };
  if (n.t === 'helpComes') return { text: `More Vhar are on their way to ${siteName(plan, n.node)}. They come until the roads are ours or the ring around it is closed.`, loud: 'near', bad: true, place: n.node };
  if (n.t === 'outpostGoes') return null;
  const at = siteName(plan, n.id), post = n.id;
  switch (n.t) {
    case 'outpostTaken': return n.by === 'ours' ? { text: `We have taken ${at}. ${n.fight ? `Our soldiers can't come until the fight for ${siteName(plan, n.fight)} is over.` : n.alone ? (n.alone === 'far' ? 'Our soldiers don\'t come this far yet.' : 'Our soldiers can\'t reach it: the Vhar still hold the posts in between.') : 'Hold it until our soldiers arrive.'}`, loud: 'land', post } : { text: `The Vhar have stormed ${at}. Drive them out before more of them arrive.`, loud: 'land', bad: true, post };
    case 'outpostAsked': return { text: `${vhar(n.men)} ${n.men === 1 ? 'is' : 'are'} attacking ${at}.`, loud: 'land', bad: true, post };
    case 'outpostHeld': return n.by === 'ours' ? { text: `${Cap(at)} has been defended.`, loud: 'land', post } : null;
    case 'outpostGrown': return n.by === 'ours' && n.stage >= 2 ? { text: n.stage === 4 ? `Our soldiers have built a fort: ${at}.` : n.stage === 3 ? `Our soldiers have dug in at ${at.replace(/^the outpost /, 'their outpost ')}.` : `Our soldiers have set up a camp: ${at}.`, loud: n.stage === 4 ? 'land' : 'near', post } : null;
    case 'outpostStripped': return n.stage === 0 ? { text: n.by === 'ours' ? `Our soldiers have taken down ${at}. They are moving to the front.` : `The Vhar have taken down ${at}.`, loud: 'near', post } : null;
    case 'outpost': switch (n.why) {
      case 'joined': return n.by === 'ours' ? { text: `Our soldiers have arrived. ${Cap(at)} is ours.`, loud: 'land', post } : { text: `The Vhar hold ${at} again.`, loud: 'land', bad: true, post };
      case 'back': return n.by === 'ours' ? { text: `${Cap(at)} is ours again.`, loud: 'land', post } : { text: `Nobody stayed to hold it. The Vhar are back at ${at}.`, loud: 'land', bad: true, post };
      case 'starved': return n.was === 'ours' ? { text: `${Cap(at)} was cut off. Our soldiers have given it up.`, loud: 'land', bad: true, post } : { text: `The Vhar at ${at} were cut off. None of them are left.`, loud: 'land', post };
      case 'left': return { text: `The Vhar have given up ${at}.`, loud: 'near', post };
      case 'manned': return n.by === 'ours' ? { text: `Our soldiers have moved into ${at}.`, loud: 'near', post } : { text: `The Vhar have moved into ${at}.`, loud: 'near', bad: true, post };
      default: return null;
    }
  }
}

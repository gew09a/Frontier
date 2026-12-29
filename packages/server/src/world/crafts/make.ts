import { randomUUID } from 'node:crypto';
import { BENCH_NEEDS } from '@frontier/shared/frontline';
import { AT_HOME, INVENTORY_SIZE, WORLD_ABILITIES, coinText, type ClientMsg, type ItemInstance, type ProfileId } from '@frontier/shared';
import { TRADES, WORK_REACH, billOf, craftProblem, handFor, handIn, layDown, learnBy, lineName, madeItem, materialOf, patternOf, stuffOf, takeUp, tradeProblem, workshopFee, type TradeId } from '@frontier/shared/crafts';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { spendOn } from '../purse.ts';
import { inReach } from '../questGiver.ts';
import { taxSale } from '../settlements/counter.ts';
import { advance, openGoals } from '../vale/tales.ts';
import { takeShares } from '../frontline/gear/shares.ts';
import { finishMark, forgetMark, markAt } from '../frontline/gear/marks.ts';
import { begin } from './gather.ts';
import { setCrafts } from './state.ts';

/**
 * At the anvil. The client says what it wants made and of what; whether that can be, what it costs and what comes out is worked
 * out here, twice: when the hammer goes up, and again when it has come down for the last time.
 */
type Msg = Extract<ClientMsg, { t: 'craft' }>;
type Wish = Extract<Msg, { do: 'make' }>;
/** What is on the anvil. Forgotten with the work itself. */
const wishes = new WeakMap<PlayerEntity, Wish>();

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
export const openWorkshop = (p: PlayerEntity, e: NpcEntity, trade: TradeId): void => { p.outbox.push({ t: 'workshop', npc: e.id, trade }); };
/** The station itself, or somebody whose station it is. */
/** Over there one bench does for every trade: whatever he wants made is what is worked at it. */
const tradeFor = (e: NpcEntity | undefined, w: { do: string; pattern?: string } | undefined): TradeId | null => (!AT_HOME && e?.craft?.station && w?.do === 'make' ? patternOf(w.pattern ?? '')?.trade ?? null : tradeAt(e));
const tradeAt = (e: NpcEntity | undefined): TradeId | null => e?.craft?.station?.trade ?? e?.person?.craft ?? null;
/** At the thing itself: nobody forges in the street, whoever he is talking to. */
const atWork = (zone: Zone, p: PlayerEntity, id: number): NpcEntity | null => { const e = zone.npcs.get(id), s = e?.craft?.station; return e && s && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) <= WORK_REACH + 0.6 ? e : null; };

/** The quest this would do for, if it is asked for and has room for one more. */
const askedBy = (p: PlayerEntity, w: Wish): { id: string; i: number } | null => { if (w.tale === undefined) return null; const o = openGoals(p, 'make').find((x) => x.tale.id === w.tale && x.goal.patterns.includes(w.pattern)); return o ? { id: o.tale.id, i: o.i } : null; };

/** Null: it can be done. Otherwise what to tell them. */
function against(p: PlayerEntity, w: Wish, trade: TradeId, plain = false): string | null {
  const pat = patternOf(w.pattern), m = materialOf(w.of);
  if (plain && m && m.needs > BENCH_NEEDS) return `${m.name} takes more than a bench under a tent. Somebody has to build a workshop first.`;
  if (!pat || !m || pat.trade !== trade) return 'Nobody here knows how that is made.';
  if (w.tale !== undefined && !askedBy(p, w)) return 'Nobody is waiting for that any more.';
  const why = craftProblem({ pattern: w.pattern, of: w.of, cut: w.cut, crafts: p.crafts, goods: p.inv.goods, coins: w.tale === undefined ? p.inv.coins : Infinity, room: w.tale === undefined ? INVENTORY_SIZE - p.inv.bag.length : 1 });
  switch (why) {
    case null: return null;
    case 'trade': return `You would have to take up ${TRADES[pat.trade].name.toLowerCase()} first.`;
    case 'recipe': return 'Nobody teaches that. Whoever has it written down carries it with him.';
    case 'hand': return `${m.name} takes a better hand. You are ${handIn(p.crafts, pat.trade)}, it wants ${m.needs}.`;
    case 'short': { const bill = billOf(pat, m, p.inv.goods), i = bill.findIndex((l) => l.have < l.need); return `You are short of ${lineName(bill[i]!, m, i)}: ${bill[i]!.have} of ${bill[i]!.need}.`; }
    case 'coins': return `Coal and the use of the place cost ${coinText(workshopFee(madeItem(pat, m, w.cut as ProfileId, handIn(p.crafts, pat.trade), '')))}.`;
    case 'full': return 'Your bag is full. Make room first.';
    default: return 'Nobody here knows how that is made.';
  }
}

export function craftAction(zone: Zone, p: PlayerEntity, msg: Msg, at: number): void {
  if (p.state === 'dead') return;
  if (msg.do === 'share') { if (!AT_HOME) takeShares(zone, p, atWork(zone, p, msg.npc)); return; }
  if (msg.do === 'mark' || msg.do === 'unmark') { if (!AT_HOME) markAt(zone, p, msg, atWork(zone, p, msg.npc), at); return; }
  if (!AT_HOME && msg.do !== 'make') return;
  if (msg.do === 'leave') { if (p.crafts.now.includes(msg.trade) && !p.casting) setCrafts(p, layDown(p.crafts, msg.trade)); return; }
  const e = zone.npcs.get(msg.npc), trade = tradeFor(e, msg);
  if (!e || !trade || !inReach(p, e)) return refuse(p, 'You have to stand at the work to do it.');
  if (msg.do === 'take') {
    if (trade !== msg.trade) return refuse(p, 'That is not taught here.');
    const why = tradeProblem(p.crafts, trade);
    if (why === 'most') return refuse(p, 'Two trades are as many as anybody has hands for. Lay one down first: nothing you have learned is lost.');
    if (why === 'closed') return refuse(p, 'Nobody teaches that yet.');
    if (!why) setCrafts(p, takeUp(p.crafts, trade));
    return;
  }
  const place = atWork(zone, p, msg.npc);
  if (!place) return refuse(p, `Step up to ${TRADES[trade].place} for that.${TRADES[trade].where ? ` There is one in ${TRADES[trade].where}.` : ''}`);
  if (p.engaged) return refuse(p, 'Not with that on your heels.');
  if (p.casting) return;
  const no = against(p, msg, trade, place.craft?.station?.plain);
  if (no) return refuse(p, no);
  if (!AT_HOME) forgetMark(p);
  wishes.set(p, msg);
  if (!begin(zone, p, WORLD_ABILITIES[`use_craft_${trade}`], place.id, at)) wishes.delete(p);
}

/** Whoever wants to hear that somebody has made something for himself. */
export const ON_MADE: ((zone: Zone, p: PlayerEntity, /** As well as this can be made of this stuff. */ best: boolean, what: ItemInstance) => void)[] = [];
/** The last blow. Stuff, coins and the finished thing change hands in this one tick, or nothing does. */
export function finishCraft(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean {
  if (!AT_HOME) { const done = finishMark(zone, p, atWork(zone, p, e.id)); if (done !== null) return done; }
  const w = wishes.get(p), trade = tradeFor(e, w);
  wishes.delete(p);
  if (!w || !trade || w.npc !== e.id || !atWork(zone, p, e.id)) return false;
  const no = against(p, w, trade, e.craft?.station?.plain);
  if (no) { refuse(p, no); return false; }
  const pat = patternOf(w.pattern)!, m = materialOf(w.of)!, hand = handFor(p.crafts, trade, m), item = madeItem(pat, m, w.cut as ProfileId, hand, p.name, randomUUID()), order = askedBy(p, w), fee = order ? 0 : workshopFee(item);
  const cost = stuffOf(billOf(pat, m, p.inv.goods)), l = learnBy(p.crafts, pat, m, order !== null);
  p.inv = spendOn({ ...p.inv, bag: order ? p.inv.bag : [...p.inv.bag, item] }, -fee, cost);
  // Over there no points are kept, only what has been made of what.
  setCrafts(p, AT_HOME ? l.state : { ...p.crafts, made: l.state.made });
  if (order) advance(p, order.id, order.i); else taxSale(zone, e.id, p, fee);
  emitAt(zone, { e: 'crafted', item, trade, first: l.first, points: l.points, hand: l.hand, up: l.up, ...(order ? { tale: order.id } : {}) }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  if (!order) for (const tell of ON_MADE) tell(zone, p, hand > m.needs, item);
  p.saveNow = true;
  return true;
}

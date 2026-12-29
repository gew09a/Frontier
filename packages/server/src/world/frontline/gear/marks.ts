import { PEOPLE, WORLD_ABILITIES, hashString, type ClientMsg, type PersonDef, type Rng } from '@frontier/shared';
import { BEST_STUFF, MARKS, MARK_FAILS, RARES, bestBill, loreKey, loreOf, markOfStuff, markProblem, raresOn, speaksOfWar, timesDid, whereRare, withMark, withoutMark, type MarkDef } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { recalcStats } from '../../../sim/combat/progression.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { begin } from '../../crafts/gather.ts';
import { changePurse, spendOn } from '../../purse.ts';
import { refreshBuild } from '../../talents.ts';
import { did } from './did.ts';

/**
 * Marks at the bench (shared/src/frontline/gear/marks): one goes onto a thing, or comes off it again. The client names the thing and the
 * mark; whether that can be and what it takes is worked out here, when the work begins and again when it is done.
 */
type Wish = Extract<ClientMsg, { t: 'craft'; do: 'mark' | 'unmark' }>;
const wishes = new WeakMap<PlayerEntity, Wish>();
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const itemOf = (p: PlayerEntity, uid: string) => p.inv.bag.find((i) => i.uid === uid) ?? Object.values(p.inv.gear).find((i) => i?.uid === uid) ?? undefined;

/** Null: it can be done. */
function against(p: PlayerEntity, w: Wish): string | null {
  const i = itemOf(p, w.uid);
  if (!i) return 'You have not got that any more.';
  if (w.do === 'unmark') return i.mark ? null : 'There is nothing on it.';
  const why = markProblem(i, Object.hasOwn(MARKS, w.mark) ? MARKS[w.mark] : undefined, p.inv.goods, BEST_STUFF);
  return why === null ? null : MARK_FAILS[why];
}
export function markAt(zone: Zone, p: PlayerEntity, w: Wish, place: NpcEntity | null, at: number): void {
  if (!place || place.id !== w.npc) return refuse(p, 'Step up to a bench for that.');
  if (p.engaged) return refuse(p, 'Not with that on your heels.');
  if (p.casting) return;
  const no = against(p, w);
  if (no) return refuse(p, no);
  wishes.set(p, w);
  if (!begin(zone, p, WORLD_ABILITIES.use_craft_smith, place.id, at)) wishes.delete(p);
}
/** He has begun something else: what he wanted marked before, and walked away from, is not done with it. */
export const forgetMark = (p: PlayerEntity): void => { wishes.delete(p); };
/** The work is done. Null: it was other work. */
export function finishMark(zone: Zone, p: PlayerEntity, place: NpcEntity | null): boolean | null {
  const w = wishes.get(p);
  if (!w) return null;
  wishes.delete(p);
  if (!place || place.id !== w.npc) return false;
  const no = against(p, w);
  if (no) { refuse(p, no); return false; }
  const was = itemOf(p, w.uid)!, now = w.do === 'mark' ? withMark(was, w.mark) : withoutMark(was);
  // Off again: the rare thing comes back, what it was fixed with does not. That is the loss.
  const thing = { ...p.inv, bag: p.inv.bag.map((i) => (i === was ? now : i)), gear: Object.fromEntries(Object.entries(p.inv.gear).map(([k, i]) => [k, i === was ? now : i])) as typeof p.inv.gear };
  p.inv = w.do === 'mark' ? spendOn(thing, 0, { ...bestBill(p.inv.goods, BEST_STUFF)!, [MARKS[w.mark]!.of]: 1 }) : changePurse(thing, 0, rareBack(was.mark!));
  recalcStats(p);
  emitAt(zone, { e: 'marked', item: now, ...(w.do === 'mark' ? {} : { off: true as const }) }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  p.saveNow = true;
  if (w.do === 'mark') did(zone, p, 'marked');
  return true;
}
/** What is left of a mark when it comes off, or when the thing it was on has come apart. */
export const rareBack = (mark: string): Record<string, number> => (Object.hasOwn(MARKS, mark) ? { [MARKS[mark]!.of]: 1 } : {});

/** What somebody who has fallen has on him that nobody else has. */
export function rareSpoils(e: EnemyEntity, rng: Rng): Record<string, number> { const goods: Record<string, number> = {}; for (const r of raresOn(e.def.id)) if (rng() < r.chance) goods[r.id] = 1; return goods; }

// ── What people know ────────────────────────────────────────────────────────────
/** 1: he has been told of it. 2: he has it in his hands. False: he knew. */
export function learnMark(p: PlayerEntity, m: MarkDef, how: 1 | 2): boolean {
  if (!p.front || loreOf(p.front.mastery, m.id) >= how) return false;
  p.front = { ...p.front, mastery: { ...p.front.mastery, [loreKey(m.id)]: how } };
  refreshBuild(p);
  return true;
}
const lookAt = new WeakMap<Zone, number>(), purses = new WeakMap<PlayerEntity, PlayerEntity['inv']['goods']>();
/** Whoever has got hold of a rare thing, however that was, knows from then on what it is good for. */
export function runMarks(zone: Zone): void {
  if (zone.now < (lookAt.get(zone) ?? 0)) return;
  lookAt.set(zone, zone.now + 1000);
  for (const p of zone.players.values()) {
    if (purses.get(p) === p.inv.goods) continue;
    purses.set(p, p.inv.goods);
    for (const r of RARES) {
      const m = p.inv.goods[r.id] ? markOfStuff(r.id) : undefined;
      if (m && learnMark(p, m, 2)) p.outbox.push({ t: 'notice', kind: 'info', text: `${r.name}: good for a mark, "${m.name}". Any bench will do. It stands on the page of marks (K).` });
    }
  }
}
/** Only whoever has made something himself is told what one could put on it. */
const HOUR_MS = 3_600_000;
const heard = new WeakMap<PlayerEntity, Map<string, number>>();
/** What each of them has last told him of the war. */
const heardOfWar = new WeakMap<PlayerEntity, Map<string, string>>();
/** What somebody says who has nothing for him to do, or what is scratched into a board: now and then it is about a rare thing. Each of them knows one an hour. Null: small talk. */
export function hearsay(p: PlayerEntity, d: Pick<PersonDef, 'id' | 'board'>, now: number, land?: string): string | null {
  if (!p.front || timesDid(p.front.did, 'made') < 1) return null;
  // First how the war goes, if he has not heard that from this one yet; the next time he asks, where rare things are.
  if (speaksOfWar(d.id)) { let last = heardOfWar.get(p); if (!last) heardOfWar.set(p, last = new Map()); const news = PEOPLE[d.id].lines[0]!; if (last.get(d.id) !== news) { last.set(d.id, news); return null; } }
  let mine = heard.get(p);
  if (!mine) heard.set(p, mine = new Map());
  if (now - (mine.get(d.id) ?? -Infinity) < HOUR_MS) return null;
  const t = tellOfMark(p, hashString(`${d.id} ${Math.floor(now / HOUR_MS)}`), land);
  if (!t) return null;
  mine.set(d.id, now);
  p.outbox.push({ t: 'notice', kind: 'info', text: `You have heard of a mark: "${t.mark.name}". It stands on the page of marks (K).` });
  return d.board ? `Below the notices, in somebody's own hand:\n\n${t.text}` : t.text;
}
/** Somebody tells him of one he has not heard of. Null: he knows them all. */
export function tellOfMark(p: PlayerEntity, pick: number, land?: string): { mark: MarkDef; text: string } | null {
  const fresh = RARES.filter((r) => { const m = markOfStuff(r.id); return m && p.front && loreOf(p.front.mastery, m.id) === 0; });
  const r = fresh[Math.abs(Math.floor(pick)) % Math.max(1, fresh.length)];
  if (!r) return null;
  const mark = markOfStuff(r.id)!;
  learnMark(p, mark, 1);
  return { mark, text: `${r.said}\n\n${r.name}, that is what one would want of it, for a mark. ${whereRare(r, land)}.` };
}

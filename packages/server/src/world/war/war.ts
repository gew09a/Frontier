import {
  GATHER_MS, HOLDS, HOLD_RULES, RALLY, RECOVER_MS, REGIONS, breathes, comeback, fedBy, gripOn, gripWord, hashString, oddsOfLosing, priceUnder, regionAt, startOf, strengthGoal, taleCoins, taleXp, weaken,
  type HoldId, type HoldOwner, type HoldStrength, type RegionId,
} from '@frontier/shared';
import { grantXp } from '../../sim/combat/progression.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { giveActivity, townAt } from '../settlements/towns.ts';
import type { Hold, HoldRecord, MarchRecord, War, WarChange, WarSnapshot } from './types.ts';

/**
 * Who has which hold, and what follows from it. The one place that changes an owner: `freeHold` and `loseHold` mark
 * what is different, and run.ts turns that into walls, news and rows. The rules themselves are in shared/src/war.
 */
export interface WarOptions { snapshot?: WarSnapshot | null; clock?: (() => number) | null; save?: War['save']; cry?: War['cry']; everybody?: War['everybody'] }
export function createWar(zone: Zone, o: WarOptions = {}): War {
  const w: War = {
    zone, holds: new Map(), columns: [], soldiers: new Map(), clockMs: o.snapshot?.clockMs ?? 0, clock: o.clock ?? null, save: o.save ?? (() => {}), cry: o.cry ?? (() => {}), everybody: o.everybody ?? null,
    dirty: new Set(), news: new Set(), marchesDirty: false, saveSoon: false, tellSoon: true, lastAt: zone.now, stepAt: 0, saveAt: 0, toldMarches: '[]', taken: [], stragglers: new Set(), carts: [], thanks: [], walkers: [],
  };
  const known = new Map((o.snapshot?.holds ?? []).map((h) => [h.id, h])), now = clockOf(w);
  for (const def of HOLDS) {
    const r = known.get(def.id);
    w.holds.set(def.id, {
      def, s: r ? { owner: r.owner, strength: r.strength, since: r.since, held: r.held } : { owner: 'host', strength: startOf(def), since: 0, held: 0 },
      backAt: r?.backAt ?? null, tries: r?.tries ?? 0, grewAt: now, layout: null, built: '', downUntil: -Infinity, foughtAt: -Infinity, hands: new Map(), by: [], told: '',
    });
  }
  // Somebody has settled there already, from before there was a war, or behind its back.
  for (const h of w.holds.values()) if (h.s.owner === 'host' && settledOn(w, h)) { h.s = { owner: 'free', strength: 1, since: now, held: 0 }; w.dirty.add(h.def.id); w.news.add(h.def.id); }
  zone.war = w;
  return w;
}

export const clockOf = (w: War): number => w.clock?.() ?? w.clockMs;
export const ownerIn = (w: War) => (id: HoldId): HoldOwner => w.holds.get(id)?.s.owner ?? 'host';
const strengthIn = (w: War) => (id: HoldId): number => w.holds.get(id)?.s.strength ?? 0;
/** The contract with the other streams: who has it. Null on a server without a continent. */
export const holdOwner = (zone: Zone, id: HoldId): HoldOwner | null => zone.war?.holds.get(id)?.s.owner ?? null;
/** People have made a settlement of it: it is theirs, its walls are the town's, and what comes for it is a raid. */
export const settledOn = (w: War, h: Hold): boolean => h.def.site !== undefined && (w.zone.towns?.all.get(h.def.site)?.s.stage ?? 0) > 0;
/** The Host sits on this site of the land: nothing begins there until they are gone. */
export function occupied(zone: Zone, site: string): Hold | null {
  for (const h of zone.war?.holds.values() ?? []) if (h.def.site === site) return h.s.owner === 'host' ? h : null;
  return null;
}

/** What merchants ask here, against the usual. */
export function rateAt(zone: Zone, x: number, z: number): number { const w = zone.war, r = w ? regionAt(x, z) : null; return w && r ? priceUnder(r, ownerIn(w)) : 1; }

export function touch(w: War, h: Hold, soon = true): void { w.dirty.add(h.def.id); w.news.add(h.def.id); w.tellSoon = true; if (soon) w.saveSoon = true; }
export function tellRegion(w: War, region: RegionId, text: string, kind: 'zone' | 'siege' | 'info' = 'zone', near: { x: number; z: number; r: number } | null = null): void {
  for (const p of w.zone.players.values()) if (near ? Math.hypot(p.move.x - near.x, p.move.z - near.z) < near.r : regionOfPlayer(p) === region) p.outbox.push({ t: 'notice', kind, text });
}
const seen = new WeakMap<PlayerEntity, { x: number; z: number; r: RegionId | null }>();
/** In whose country somebody is, asked again after forty metres. */
export function regionOfPlayer(p: PlayerEntity): RegionId | null {
  const { x, z } = p.move, known = seen.get(p);
  if (known && Math.hypot(known.x - x, known.z - z) < 40) return known.r;
  const r = regionAt(x, z);
  seen.set(p, { x, z, r });
  return r;
}

// ── Taking one ──────────────────────────────────────────────────────────────────

/** One of theirs has fallen on its ground. */
export function struck(w: War, h: Hold, by: 'normal' | 'elite' | 'captain', earners: readonly PlayerEntity[]): void {
  const { zone } = w;
  if (h.s.owner !== 'host') return;
  h.s = { ...h.s, held: weaken(h.def.kind, h.s.held, by) };
  h.foughtAt = zone.now;
  for (const p of earners) { const e = h.hands.get(p.id) ?? { kills: 0, at: 0 }; h.hands.set(p.id, { kills: e.kills + 1, at: zone.now }); }
  if (by === 'captain') { h.downUntil = zone.now + CAPTAIN_BACK_MS; tellRegion(w, h.def.region, `The captain of ${h.def.name} is down. Put out the fire.`, 'zone', { ...h.def, r: h.def.r + 60 }); }
  touch(w, h, false);
}
/** The next one is found that fast. As long as the hold keeps its dead, and no longer. */
export const CAPTAIN_BACK_MS = 20 * 60_000, GUARD_BACK_MS = 9 * 60_000;
export const captainDown = (w: War, h: Hold): boolean => w.zone.now < h.downUntil;

/** Those who have done something for it lately, and are still about. */
function handsOf(w: War, h: Hold): PlayerEntity[] {
  const out: PlayerEntity[] = [];
  for (const [id, e] of h.hands) { const p = w.zone.players.get(id); if (p && w.zone.now - e.at < 15 * 60_000 && Math.hypot(p.move.x - h.def.x, p.move.z - h.def.z) < h.def.r + 260) out.push(p); }
  return out;
}

/** The fire is out. `by`: whoever put it out; null: nobody in particular (dev, tests). */
export function freeHold(w: War, id: HoldId, by: PlayerEntity | null): boolean {
  const h = w.holds.get(id);
  if (!h || h.s.owner === 'free') return false;
  const { def } = h, { zone } = w, owner = ownerIn(w), before = gripOn(def.region, owner), hands = new Set(handsOf(w, h));
  if (by) hands.add(by);
  h.s = { owner: 'free', strength: hands.size >= 4 ? 2 : 1, since: clockOf(w), held: 0 };
  h.by = [...hands].map((p) => p.name); h.hands = new Map(); h.tries = 0; h.downUntil = -Infinity; h.grewAt = clockOf(w);
  planComeback(w, h);
  // What hangs on it is cut off now: whoever was to come for those places has to come from further away.
  for (const f of def.feeds) { const o = w.holds.get(f)!, was = o.backAt; if (o.s.owner === 'free' && was !== null) { planComeback(w, o); o.backAt = Math.max(was, o.backAt ?? was); touch(w, o); } }
  const { worth, points } = HOLD_RULES[def.kind], xp = taleXp(def.level, worth), coins = taleCoins(def.level, worth);
  for (const p of hands) {
    // Far below one's level it is a kindness, not a lesson.
    const fair = p.level > def.level + 8 ? 0.1 : p.level > def.level + 5 ? 0.4 : 1;
    grantXp(zone, p, Math.round(xp * fair), 'objective');
    p.inv = changePurse(p.inv, Math.round(coins * fair));
    sendInventory(p);
    if (zone.towns) giveActivity(zone.towns, p, townAt(zone.towns, def.x, def.z), points);
  }
  const grip = gripOn(def.region, owner), country = REGIONS[def.region].name, first = [...hands][0]?.name;
  tellRegion(w, def.region, `${def.name} is free.${grip < before ? ` ${gripWord(grip)}.` : ''}`);
  if (def.kind === 'stronghold' || def.kind === 'kiln') w.cry(`${def.name} has fallen${first ? `, and ${hands.size > 1 ? `${first} and ${hands.size - 1} more were` : `${first} was`} seen walking out of it` : ''}. ${country} can breathe${breathes(def.region, owner) ? ' for a while' : ' a little'}.`);
  else if (def.kind === 'fort') w.cry(`The Host has lost ${def.name} in ${country}.`);
  touch(w, h);
  return true;
}

/** The Host has it again. */
export function loseHold(w: War, id: HoldId, strength: HoldStrength = 0): boolean {
  const h = w.holds.get(id);
  if (!h || h.s.owner === 'host' || settledOn(w, h)) return false;
  h.s = { owner: 'host', strength, since: clockOf(w), held: 0 };
  h.backAt = null; h.tries = 0; h.hands = new Map(); h.by = []; h.downUntil = -Infinity; h.grewAt = clockOf(w);
  const { def } = h;
  tellRegion(w, def.region, `The Host has taken ${def.name} back.`, 'siege');
  if (def.kind === 'stronghold' || def.kind === 'kiln') w.cry(`The white hand is over ${def.name} again. ${REGIONS[def.region].name} has had its rest.`);
  else if (def.kind === 'fort') w.cry(`${def.name} is the Host's again.`);
  // Whoever hangs on it may be better fed again, and whoever was waiting for them has less time now.
  touch(w, h);
  return true;
}

/** Decides when they come for it. */
export function planComeback(w: War, h: Hold): void {
  const c = comeback(h.def.id, ownerIn(w), strengthIn(w), luckOf(w, h), h.tries);
  h.backAt = c ? clockOf(w) + c.ms : null;
}
const luckOf = (w: War, h: Hold): number => (hashString(`${h.def.id}:${Math.round(clockOf(w))}:${h.tries}`) % 1000) / 999;

/** Once a second: holds grow and shrink by what they are fed, and rally when nobody bothers them. */
export function tendHolds(w: War, dtMs: number): void {
  const now = clockOf(w), owner = ownerIn(w);
  for (const h of w.holds.values()) {
    // Somebody lives there now: then nobody of the Host does.
    if (h.s.owner === 'host' && h.def.site !== undefined && settledOn(w, h)) { h.s = { owner: 'free', strength: 1, since: now, held: 0 }; h.backAt = null; touch(w, h); }
    if (h.s.held > 0 && w.zone.now - h.foughtAt > RALLY.afterMs) { const held = Math.max(0, h.s.held - (RALLY.perMinute * dtMs) / 60_000); h.s = { ...h.s, held }; if (held === 0) touch(w, h, false); else { w.news.add(h.def.id); w.tellSoon = true; } }
    if (now - h.grewAt < (h.s.owner === 'free' ? GATHER_MS : RECOVER_MS)) continue;
    h.grewAt = now;
    const goal = strengthGoal(h.def, owner), { strength } = h.s;
    // Not under somebody's eyes: tents do not come out of the ground. Neighbours do walk in, only not between one's feet.
    if (goal === strength || w.zone.now - h.foughtAt < RALLY.afterMs || watched(w, h, h.s.owner === 'free' ? -h.def.r + 26 : 110)) continue;
    h.s = { ...h.s, strength: (strength + Math.sign(goal - strength)) as HoldStrength };
    touch(w, h);
  }
}
export function watched(w: War, h: Hold, more = 110): boolean { for (const p of w.zone.players.values()) if (Math.hypot(p.move.x - h.def.x, p.move.z - h.def.z) < h.def.r + more) return true; return false; }

/** What a party does that arrives where nobody looks. */
export function settleUnseen(w: War, h: Hold, men: number, strength: number): 'taken' | 'held' {
  if (h.s.owner === 'host') return 'held';
  if (w.zone.rng() < oddsOfLosing(men, h.def, h.s.strength)) { loseHold(w, h.def.id, Math.max(0, strength - 1) as HoldStrength); return 'taken'; }
  repelled(w, h);
  return 'held';
}
/** They have come and gone again, or not gone. */
export function repelled(w: War, h: Hold): void {
  h.tries++;
  h.s = { ...h.s, strength: Math.max(1, Math.min(3, h.s.strength)) as HoldStrength };
  planComeback(w, h);
  tellRegion(w, h.def.region, `${h.def.name} has held.`);
  touch(w, h);
}
// ── Saving ──────────────────────────────────────────────────────────────────────

const recordOf = (h: Hold): HoldRecord => ({ id: h.def.id, owner: h.s.owner, strength: h.s.strength, since: h.s.since, held: Math.round(h.s.held * 1000) / 1000, backAt: h.backAt, tries: h.tries });
export const marchesOf = (w: War): MarchRecord[] => w.columns.flatMap((c) => (c.party ? [{ id: c.id, from: c.from, to: c.to, s: Math.round(c.s), strength: c.party.strength, men: [...c.men] }] : []));
export function saveWar(w: War, all = false): void {
  const change: WarChange = { holds: [...w.dirty].map((id) => recordOf(w.holds.get(id)!)), ...(w.marchesDirty || all ? { marches: marchesOf(w) } : {}) };
  w.dirty.clear(); w.marchesDirty = false; w.saveSoon = false;
  if (change.holds.length > 0 || change.marches) w.save(change);
}
export const nearestHold = (w: War, x: number, z: number): Hold => { let best: Hold | null = null, d = Infinity; for (const h of w.holds.values()) { const q = Math.hypot(h.def.x - x, h.def.z - z); if (q < d) { d = q; best = h; } } return best!; };
export const describe = (w: War, h: Hold): string => `${h.def.name} (${h.def.id}): ${HOLD_RULES[h.def.kind].a}, level ${h.def.level}, ${h.s.owner === 'host' ? `the Host's, strength ${h.s.strength}${h.s.held > 0 ? `, weakened ${Math.round(h.s.held * 100)}%` : ''}` : `free, strength ${h.s.strength}${h.backAt !== null ? `, they set out in ${Math.max(0, Math.round((h.backAt - clockOf(w)) / 60_000))} min` : ''}`}, supplied by ${fedBy(h.def.id)?.name ?? 'nobody'}`;

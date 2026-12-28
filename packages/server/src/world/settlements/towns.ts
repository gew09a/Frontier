import { hashString, isSteed, regionAt } from '@frontier/shared';
import {
  aThing,
  DAY_MS, advanceWorks, awayFrom, credit, decay, fitBuildings, foundingSites, handsOf, isPlanned, layOf, nameFor, neighboursOf, newSettlement, peopleBuild, seatAt, settleAccounts, setStage, stageDef, stageName, surveyCountry,
  townNameLook, worthOf, BUILDINGS, WORK_PER_POINT_MS, ABSENT_DAYS, WARN_ABSENT_DAYS, SHUT_DAYS, TRACKS, isOpen,
  type ActivityKind, type Seat, type SettlementState, type Stage,
} from '@frontier/shared/settlements';
import { isActive } from '../../sim/activity.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { occupied } from '../war/war.ts';
import { keepsNear } from './regions.ts';
import { EMPTY_FOLK, type DeedRecord, type FolkRecord, type Town, type TownChange, type TownSnapshot, type Towns } from './types.ts';

/**
 * The settlements of the continent. One rule keeps them honest: whatever changes one marks it (`touch`), and only
 * `runTowns` turns that into walls, people, news and rows in the database. The rules themselves are in shared.
 */
const blank = (s: SettlementState, written?: number): Town => ({ s, deeds: new Map(), layout: null, builtKey: '', folkKey: '', safe: null, told: '', heldAt: -Infinity, raid: null, fitted: false, written });
const seatOf = (s: SettlementState): Seat => ({ id: s.id, x: s.x, z: s.z, stage: s.stage, ...(isOpen(s, 'spire') ? { far: true } : {}) });

export interface TownsOptions { snapshot?: TownSnapshot | null; clock?: (() => number) | null; save?: Towns['save']; log?: Towns['log']; cry?: Towns['cry']; raids?: boolean; everybody?: Towns['everybody'] }
export function createTowns(zone: Zone, o: TownsOptions = {}): Towns {
  const w: Towns = {
    zone, all: new Map(), folk: new Map(), country: null, seats: new Map(), clockMs: o.snapshot?.clockMs ?? 0, clock: o.clock ?? null, save: o.save ?? (() => {}), log: o.log ?? (() => {}), cry: o.cry ?? (() => {}), raids: o.raids ?? false, everybody: o.everybody ?? null, trodden: { day: -1, by: new Map() },
    dirty: new Set(), gone: new Set(), dirtyDeeds: new Map(), dirtyFolk: new Set(), linked: new Set(), saveSoon: false, tellSoon: true,
    lastAt: zone.now, stepAt: 0, tellAt: 0, saveAt: 0, raidAt: zone.now + 60_000, readers: new Map(),
  };
  // A founding site goes where the land has it now: the land may have been worked over since. What stood there is fitted in when it is laid out.
  const sites = new Map(foundingSites().map((s) => [s.id, s]));
  for (const s of o.snapshot?.towns ?? []) { const at = s.origin === 'site' ? sites.get(s.id) : undefined; w.all.set(s.id, blank({ ...s, ...(at ? { x: at.x, z: at.z, yaw: at.yaw, region: at.region } : {}) }, o.snapshot?.written?.[s.id])); }
  for (const d of o.snapshot?.deeds ?? []) w.all.get(d.town)?.deeds.set(d.characterId, { ...d });
  for (const f of o.snapshot?.folk ?? []) w.folk.set(f.characterId, { ...f, home: f.home !== null && w.all.has(f.home) ? f.home : null });
  // Where the land suggests a place, something can begin: nothing is there yet, but what is done around it counts.
  const names = new Set([...w.all.values()].map((t) => t.s.name.toLowerCase()));
  for (const site of foundingSites()) {
    if (w.all.has(site.id)) continue;
    const name = nameFor(site.id, site.region, names);
    names.add(name.toLowerCase());
    w.all.set(site.id, blank(newSettlement({ id: site.id, origin: 'site', x: site.x, z: site.z, yaw: site.yaw, region: site.region, name })));
  }
  for (const t of w.all.values()) { t.s.keeps = keepsNear(t.s.x, t.s.z); w.seats.set(t.s.id, seatOf(t.s)); }
  zone.towns = w;
  return w;
}

export const clockOf = (w: Towns): number => w.clock?.() ?? w.clockMs;
const today = (w: Towns): number => Math.floor(clockOf(w) / DAY_MS);

/** Something about this place is different: it will be built, told and saved. */
export function touch(w: Towns, t: Town, together: string | null = null): void {
  w.dirty.add(t.s.id);
  w.tellSoon = true;
  if (together !== null) w.linked.add(together);
  w.saveSoon = true;
}
/** Bigger, smaller, or new: its country is another one, and so is that of its neighbours. */
export function resized(w: Towns, t: Town): void {
  w.seats.set(t.s.id, seatOf(t.s));
  w.country = null;
}
const NEWS_KEPT = 14;
export function note(w: Towns, t: Town, text: string): void { t.s.news = [{ at: clockOf(w), text }, ...t.s.news].slice(0, NEWS_KEPT); }

export function folkOf(w: Towns, p: PlayerEntity): FolkRecord {
  const id = idOf(p);
  return w.folk.get(id) ?? EMPTY_FOLK(id);
}
export const homeOf = (zone: Zone, p: PlayerEntity): string | null => (zone.towns ? folkOf(zone.towns, p).home : null);
export function setFolk(w: Towns, f: FolkRecord): void { w.folk.set(f.characterId, f); w.dirtyFolk.add(f.characterId); w.saveSoon = true; }
/** Characters of the sandbox have no id of their own; they are forgotten with the server anyway. */
export const idOf = (p: PlayerEntity): string => p.characterId ?? `~${p.id}`;

/** In whose country somebody stands: a real settlement, or a place that could still become one. */
export function townAt(w: Towns, x: number, z: number): Town | null {
  w.country ??= surveyCountry([...w.seats.values()].filter((s) => s.stage > 0 || !shadowed(w, s)));
  const seat = seatAt(w.country, x, z);
  return seat ? w.all.get(seat.id) ?? null : null;
}
/** Nothing begins by itself where a settlement stands already. */
function shadowed(w: Towns, s: Seat): boolean {
  for (const o of w.seats.values()) if (o.id !== s.id && o.stage > 0 && Math.hypot(o.x - s.x, o.z - s.z) < 900 && awayFrom(o, s) < 520) return true;
  return false;
}
/** The place itself, not its country: within its houses. */
export function townHere(w: Towns, x: number, z: number, margin = 10): Town | null {
  for (const t of w.all.values()) if (t.s.stage > 0 && Math.hypot(t.s.x - x, t.s.z - z) < Math.max(26, (t.layout?.radius ?? 30) + margin)) return t;
  return null;
}

/** Known for its faith: whoever wakes up there from the dead has been prayed for. */
export const wakesBlessed = (zone: Zone, p: PlayerEntity): boolean => (zone.towns ? townHere(zone.towns, p.move.x, p.move.z)?.s.policy.faith ?? 0 : 0) >= 3;

/** Somebody has done something out here. This is what every hook in the game calls. */
export function countDeed(zone: Zone, p: PlayerEntity, kind: ActivityKind, at: { x: number; z: number } = p.move, foe?: number): void {
  const w = zone.towns;
  if (w) giveActivity(w, p, townAt(w, at.x, at.z), worthOf(kind, { level: p.level, ...(foe === undefined ? {} : { foe }) }));
}
/** Squares of so many metres; ground somebody has not walked on today counts for whose country it is. */
const SQUARE_M = 160, MOST_SQUARES = 60;
/** Once a second: exploring, on foot. */
export function onExplored(w: Towns): void {
  const day = today(w);
  if (w.trodden.day !== day) w.trodden = { day, by: new Map() };
  for (const p of w.zone.players.values()) {
    if (p.state === 'dead' || (p.mount !== null && !isSteed(p.mount)) || !isActive(w.zone, p)) continue;
    const id = idOf(p), key = Math.floor(p.move.x / SQUARE_M) * 1000 + Math.floor(p.move.z / SQUARE_M);
    let been = w.trodden.by.get(id);
    if (!been) { w.trodden.by.set(id, new Set([key])); continue; }
    if (been.has(key) || been.size >= MOST_SQUARES) continue;
    been.add(key);
    giveActivity(w, p, townAt(w, p.move.x, p.move.z), worthOf('explore'));
  }
}
export function giveActivity(w: Towns, p: PlayerEntity, t: Town | null, points: number): void {
  if (!t || !(points > 0)) return;
  const camp = t.s.stage === 0 ? occupied(w.zone, t.s.id) : null;
  if (camp) {
    // Whatever people do around it: nobody lights a fire next to that one.
    if (w.zone.now - t.heldAt > 10 * 60_000) { t.heldAt = w.zone.now; p.outbox.push({ t: 'notice', kind: 'zone', text: `People would settle at ${t.s.name}, but the Host sits on the spot: ${camp.def.name}.` }); }
    return;
  }
  const { s } = t, id = idOf(p), day = today(w);
  let deed = t.deeds.get(id);
  if (!deed) t.deeds.set(id, deed = { town: s.id, characterId: id, name: p.name, total: 0, day, today: 0 });
  deed.name = p.name;
  const near = neighboursOf(w.seats.get(s.id)!, w.seats.values()), r = credit(s, deed, points, day, handsOf(t.deeds.values(), day), near);
  w.dirtyDeeds.set(`${s.id}|${id}`, deed);
  w.dirty.add(s.id);
  advance(w, t, points * WORK_PER_POINT_MS);
  if (r.up !== null) grown(w, t, r.up);
  if (r.spill > 0 && r.cappedBy) {
    // What it cannot use goes where people would rather live anyway, half of it.
    const big = w.all.get(r.cappedBy);
    if (big && big.s.stage > s.stage) { big.s.xp += r.spill / 2; big.s.pulse += r.spill / 8; w.dirty.add(big.s.id); }
    if (w.zone.now - t.heldAt > 10 * 60_000) { t.heldAt = w.zone.now; p.outbox.push({ t: 'notice', kind: 'zone', text: `${s.name} cannot become more than ${stageDef(s.stage).a} while ${big?.s.name ?? 'its neighbour'} is ${big ? stageDef(big.s.stage).a : 'so close'}.` }); }
  }
}

const FIRST: Readonly<Partial<Record<Stage, string>>> = { 1: 'Somebody has lit a fire at', 2: 'Tents have gone up at' };
/** It has reached a new stage: news, and what the people build by themselves. */
export function grown(w: Towns, t: Town, to: Stage): void {
  const { s } = t;
  for (const kind of peopleBuild(s)) note(w, t, `The people have built ${aThing(BUILDINGS[kind].name)}.`);
  fitBuildings(s);
  const text = to <= 2 ? `${FIRST[to]} ${s.name}.` : `${s.name} has become ${stageDef(to).a}.`;
  note(w, t, text);
  if (to >= 3) w.cry(text);
  resized(w, t);
  touch(w, t);
}
function shrunk(w: Towns, t: Town, to: Stage): void {
  const { s } = t;
  if (to === 0) return vanish(w, t);
  fitBuildings(s);
  const text = `People are leaving ${s.name}. It is only ${stageDef(to).a} now.`;
  note(w, t, text);
  if (to >= 2) w.cry(text);
  if (s.steward && to < 3) { note(w, t, `${s.steward.name} runs it no longer. There is nothing left to run.`); s.steward = null; s.helpers = []; }
  resized(w, t);
  touch(w, t);
}
/** The last fire has gone out. A site of the land waits for the next one; a chartered place is no more. */
export function vanish(w: Towns, t: Town): void {
  const { s } = t;
  s.stage = 0; s.xp = 0; s.pulse = 0; s.steward = null; s.helpers = []; s.built = []; s.works = []; s.study = null; s.policy = {}; s.treasury = 0;
  for (const f of w.folk.values()) if (f.home === s.id) setFolk(w, { ...f, home: null });
  resized(w, t);
  touch(w, t);
  if (s.origin === 'charter') { w.gone.add(s.id); w.dirty.delete(s.id); for (const k of w.dirtyDeeds.keys()) if (k.startsWith(`${s.id}|`)) w.dirtyDeeds.delete(k); w.seats.delete(s.id); }
}

/** Works go on by the clock, and faster while the place is busy. */
export function advance(w: Towns, t: Town, ms: number): void {
  const { s } = t;
  for (const kind of advanceWorks(s, ms)) {
    const text = `${BUILDINGS[kind].name} finished in ${s.name}.`;
    note(w, t, text);
    tellThere(w, t, text);
    if (kind === 'spire') resized(w, t);
    touch(w, t);
  }
  if (!s.study) return;
  const left = s.study.left - ms;
  if (left > 0) { s.study = { ...s.study, left }; return; }
  const { track } = s.study, step = (s.policy[track] ?? 0) + 1;
  s.policy = { ...s.policy, [track]: step };
  s.study = null;
  note(w, t, `${s.name} is known for ${TRACKS[track].name.toLowerCase()} now: ${TRACKS[track].steps[step - 1]}`);
  tellThere(w, t, `${s.name}: ${TRACKS[track].steps[step - 1]}`);
  touch(w, t);
}
export function tellThere(w: Towns, t: Town, text: string, kind: 'zone' | 'info' | 'siege' = 'zone'): void {
  for (const p of w.zone.players.values()) if (townAt(w, p.move.x, p.move.z) === t) p.outbox.push({ t: 'notice', kind, text });
}

/** Days go by for one place, in steps of six hours at most: `days` may be weeks (dev), or a second. */
export function passTime(w: Towns, t: Town, days: number): void {
  const { s } = t;
  if (s.stage === 0 && s.xp === 0) return;
  for (let left = days; left > 1e-12; left -= 0.25) {
    const step = Math.min(0.25, left), fell = decay(s, step);
    advance(w, t, step * DAY_MS);
    if (fell !== null) shrunk(w, t, fell);
    if (s.stage === 0) return;
    if (!s.steward) continue;
    const r = settleAccounts(s, step), was = s.steward.name;
    if (r.shut) { note(w, t, `The bills have not been paid for ${SHUT_DAYS} days. Doors are closing.`); touch(w, t); tellSteward(w, t, `Nobody has been paid in ${s.name} for ${SHUT_DAYS} days. The doors are closed.`); }
    if (r.reopened) { note(w, t, 'The bills are paid, and the doors are open again.'); touch(w, t); }
    if (r.lost) unseat(w, t, `${was} could not pay for ${s.name} any longer. It runs itself again.`);
  }
}
export function unseat(w: Towns, t: Town, text: string): void {
  const { s } = t;
  s.steward = null; s.helpers = []; s.owed = 0;
  s.built = s.built.map((b) => { const { shut: _, ...rest } = b; return rest; });
  note(w, t, text);
  w.cry(text);
  tellThere(w, t, text);
  touch(w, t);
}
const tellSteward = (w: Towns, t: Town, text: string): void => { for (const p of w.zone.players.values()) if (idOf(p) === t.s.steward?.id) p.outbox.push({ t: 'notice', kind: 'siege', text }); };

/** Is whoever runs it still around? `online`: ids of the characters in the world. */
export function checkStewards(w: Towns, online: ReadonlySet<string>): void {
  const now = clockOf(w);
  for (const t of w.all.values()) {
    const { steward } = t.s;
    if (!steward) continue;
    if (online.has(steward.id)) { if (now - steward.seenAt > 60_000) { t.s.steward = { ...steward, seenAt: now }; w.dirty.add(t.s.id); } continue; }
    const days = (now - steward.seenAt) / DAY_MS;
    if (days > ABSENT_DAYS) unseat(w, t, `Nobody has seen ${steward.name} for a month. ${t.s.name} runs itself again.`);
    else if (days > WARN_ABSENT_DAYS && !t.s.news.some((n) => n.at > steward.seenAt && n.text.startsWith('Where is'))) { note(w, t, `Where is ${steward.name}? Nobody has seen them for three weeks.`); w.dirty.add(t.s.id); }
  }
}
/** A character has been deleted, and must not go on running a town. */
export function forgetCharacter(w: Towns, id: string): void {
  for (const t of w.all.values()) {
    if (t.s.steward?.id === id) unseat(w, t, `${t.s.steward.name} is gone. ${t.s.name} runs itself again.`);
    if (t.s.helpers.some((h) => h.id === id)) { t.s.helpers = t.s.helpers.filter((h) => h.id !== id); touch(w, t); }
    if (t.s.founder?.id === id) { t.s.founder = null; touch(w, t); }
    t.deeds.delete(id);
    w.dirtyDeeds.delete(`${t.s.id}|${id}`);
  }
  w.folk.delete(id);
  w.dirtyFolk.delete(id);
}

/** Names as they look, so that no two are alike at a glance. */
export const takenNames = (w: Towns, but: string | null = null): Set<string> => new Set([...w.all.values()].filter((t) => t.s.id !== but).map((t) => townNameLook(t.s.name)));
/** A new place where nobody suggested one. */
export function addTown(w: Towns, o: { x: number; z: number; yaw: number; name: string; founder: { id: string; name: string } | null }): Town {
  const x = Math.round(o.x * 10) / 10, z = Math.round(o.z * 10) / 10, id = `c_${hashString(`${x}|${z}|${clockOf(w)}|${o.founder?.id ?? ''}`).toString(36)}${w.all.size.toString(36)}`;
  const t = blank(newSettlement({ id, origin: 'charter', x, z, yaw: Math.round(o.yaw * 100) / 100, region: regionAt(x, z) ?? 'hollowdown', name: o.name, founder: o.founder, at: clockOf(w) }));
  t.s.keeps = keepsNear(x, z);
  w.all.set(id, t);
  resized(w, t);
  touch(w, t);
  return t;
}
/** Dev: as if it had grown there. */
export function forceStage(w: Towns, t: Town, stage: Stage): void {
  const up = stage > t.s.stage;
  if (stage === 0) return vanish(w, t);
  setStage(t.s, stage);
  if (up) grown(w, t, stage); else { fitBuildings(t.s); note(w, t, `${t.s.name} is ${stageDef(stage).a} now.`); resized(w, t); touch(w, t); }
}
export const describe = (t: Town): string => `${t.s.name} (${t.s.id}): ${stageName(t.s.stage)}, ${Math.round(t.s.xp)} points, ${t.s.steward ? `run by ${t.s.steward.name}` : 'runs itself'}`;

// ── Saving ──────────────────────────────────────────────────────────────────────

export function takeChanges(w: Towns, all = false): TownChange {
  // Nothing worth a row has happened where nobody has been.
  if (all) for (const t of w.all.values()) if (t.s.xp > 0 || t.s.stage > 0) w.dirty.add(t.s.id);
  const change: TownChange = {
    // With every save goes where the lots lie, of what has been built with nobody near as well (raise.ts).
    towns: [...w.dirty].flatMap((id) => { const t = w.all.get(id); if (!t) return []; if (t.fitted && t.s.built.length + t.s.works.length > 0 && isPlanned(t.s)) t.s.lay = layOf(t.s); return [{ ...t.s }]; }), gone: [...w.gone],
    deeds: [...w.dirtyDeeds.values()].filter((d) => !d.characterId.startsWith('~')).map((d: DeedRecord) => ({ ...d })), folk: [...w.dirtyFolk].flatMap((id) => { const f = w.folk.get(id); return f && !id.startsWith('~') ? [f] : []; }),
  };
  for (const id of w.gone) w.all.delete(id);
  w.dirty.clear(); w.gone.clear(); w.dirtyDeeds.clear(); w.dirtyFolk.clear();
  return change;
}
export function saveTowns(w: Towns, all = false): void {
  const characters = [...w.linked].filter((id) => !id.startsWith('~'));
  w.linked.clear();
  w.saveSoon = false;
  const change = takeChanges(w, all);
  if (change.towns.length || change.gone.length || change.deeds.length || change.folk.length || characters.length) w.save(change, characters);
}

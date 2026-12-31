import { ENEMIES, OUT_OF_SIGHT_M, clearThreat, type EnemyId } from '@frontier/shared';
import { DEEP, alongWay, answerFor, foeFor, landOf, levelOf, nodeOf, onWay, outpostNet, outpostOf, placeBefore, roleIn, setsOutIn, sendersFor, tierAt, wayLengthOf, wornBy, type AnswerKind, type NodeId, type OutpostId, type SiteId, type Pt, type WireHunt } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import type { CellSpawn } from '../../../sim/regions.ts';
import { addEntity, createSlot, removeEntity } from '../../../sim/zone.ts';
import { COMING } from '../line/coming.ts';
import { luckOf, nearestTo, note, type FrontWar } from '../war/state.ts';
import { behind, menOf, giveBack, placeAt, placesNear, postsWithMen, takeMen, wayTo } from './front.ts';
import { deepIn, type Alarm, type Deep } from './state.ts';

/**
 * Who comes when somebody has got through (shared frontline/deep/answer.ts: how many and what sort). They are men of the places round about, taken out of these the
 * moment they set out, and missing there until they are back. As long as nobody is near they are a number on a way; where somebody is they walk there. Who falls is
 * gone for good; who finds nobody goes home and stands there again.
 */
export interface Hunt {
  readonly n: number; readonly kind: AnswerKind; readonly of: NodeId; /** Out of that place, or out of an outpost before it (where the front moves): there they are missing. */ readonly from: SiteId; /** Together with these it is one answer. */ readonly alarm: number; /** Where they look for us. */ at: Pt; men: number; readonly set: number; way: readonly Pt[]; /** It has been looked for, round rock and water. */ found: boolean; long: number; m: number; movedAt: number;
  phase: 'muster' | 'out' | 'search' | 'home'; until: number; /** Entity ids and places in the party. */ flesh: Map<number, number> | null; fallen: Set<number>; readonly aside: number; noseAt: number; readonly since: number;
}
/** So much longer than straight on a way on foot is, over there. */
const ROUND = 1.2;
const APPEAR_M = OUT_OF_SIGHT_M, VANISH_M = OUT_OF_SIGHT_M + 45, FILE_M = 2.1, spot = { x: 0, z: 0, yaw: 0, next: 1 };
const pt = (h: Hunt, m: number): Pt & { yaw: number; next: number } => onWay(h.way, m, { ...spot });

/** Outposts so far off send somebody. */
const POSTS_M = 700, placeOfSite = (f: FrontWar, id: SiteId): NodeId => { const d = id.includes('.') ? undefined : outpostOf(outpostNet(f.plan), id as OutpostId); return d ? placeBefore(f.plan, d) : (id as NodeId); };
/** An alarm has been raised: who sets out, from where. */
export function send(f: FrontWar, d: Deep, a: Alarm): Hunt[] {
  const { zone } = f, want = answerFor(a.people), near = placesNear(f, a.at.x, a.at.z).slice(0, 7);
  if (new Set(d.hunts.filter((h) => h.phase !== 'home').map((h) => h.alarm)).size >= DEEP.answer.atOnce) return [];
  // How far that is on foot is a guess for now: their ways are looked for while they fall in, one at a time.
  // For a few of us those at the next fires are enough.
  const about: SiteId[] = want.kind === 'patrol' ? [...postsWithMen(f, a.at.x, a.at.z, POSTS_M), ...near] : near;
  const list = about.flatMap((id) => { const spare = menOf(f, id).spare, p = placeAt(f, id); return spare < 3 ? [] : [{ id, spare, far: Math.hypot(p.x - a.at.x, p.z - a.at.z) * ROUND }]; });
  const out = sendersFor(want, list).map((s, i): Hunt => { takeMen(f, s.id, s.men); return { n: ++d.count, kind: want.kind, of: placeOfSite(f, s.id), from: s.id, alarm: a.n, at: a.at, men: s.men, set: s.men, way: [placeAt(f, s.id), a.at], found: false, long: s.far, m: 0, movedAt: zone.now, phase: 'muster', until: zone.now + setsOutIn(s.far), flesh: null, fallen: new Set(), aside: i, noseAt: 0, since: zone.now }; });
  d.hunts.push(...out); return out;
}
const kindOf = (f: FrontWar, h: Hunt, i: number): EnemyId => { const role = roleIn(h.kind, i), tier = tierAt(f.plan, f.war, h.of); return foeFor(tier === 0 && role === 'heavy' ? 'foot' : role, levelOf(f.plan, h.of, tier, 'scout'), luckOf(`${h.n}:${i}`), { land: landOf(h.of), man: i }) as EnemyId; };
const wide = (h: Hunt): number => (h.set > 16 ? 4 : 2);
function appear(f: FrontWar, h: Hunt): void {
  const { zone, plan } = f, tier = tierAt(plan, f.war, h.of), level = levelOf(plan, h.of, tier, h.kind === 'column' || h.kind === 'army' ? undefined : 'scout'), w = wide(h); h.flesh = new Map();
  for (let i = 0; i < h.set; i++) {
    if (h.fallen.has(i)) continue; const enemy = kindOf(f, h, i), aside = ((i % w) - (w - 1) / 2) * 1.7, q = pt(h, Math.max(0, h.m - Math.floor(i / w) * FILE_M)), x = q.x + Math.cos(q.yaw) * aside, z = q.z - Math.sin(q.yaw) * aside;
    // Five and five are one squad: whoever strikes one of them has that squad on him, and not all of an army in the same moment.
    const slot = createSlot({ key: `hunt:${h.n}.${i}`, enemy, x, z, level, roam: 3, respawnMs: 0, worn: wornBy(plan, landOf(h.of), enemy, tier), stage: 0, party: `hunt:${h.n}`, camp: 9_000_000 + (h.n % 10_000) * 32 + Math.floor(i / 5) } as unknown as CellSpawn);
    const e = createEnemy(zone.nextId(), ENEMIES[enemy], level, x, z, q.yaw, 3, slot, zone.collision); slot.entityId = e.id; e.awakeUntil = Infinity; addEntity(zone, e); h.flesh.set(e.id, i); walk(h, e, i);
  }
}
/** On along the way from where he is, in his file; at its end he looks about. */
function walk(h: Hunt, e: EnemyEntity, i: number): void {
  const w = wide(h), aside = ((i % w) - (w - 1) / 2) * 1.7, home = h.phase === 'home', rest = home ? [...h.way.slice(0, pt(h, h.m).next)].reverse() : h.way.slice(pt(h, h.m).next), end = home ? h.way[0]! : h.at;
  e.march = { path: [{ x: e.move.x, z: e.move.z }, ...(rest.length ? rest : [end])].map((p) => ({ ...p })), next: 1, aside: h.phase === 'search' ? 0 : aside, arrived: false, siege: `hunt:${h.n}`, patrol: false, run: home ? DEEP.answer.home : DEEP.answer.mps, gate: 0, yard: home ? null : { x: h.at.x, z: h.at.z, from: 4, to: DEEP.answer.about }, prowlAt: 0 };
  e.awakeUntil = Infinity; requestState(e, 'march');
}
/** Where they are, thought of as one. */
export const huntAt = (h: Hunt): Pt => pt(h, h.m);

/** Once a second. */
export function tendHunts(f: FrontWar, d: Deep): void {
  const { zone } = f, lost = d.hunts.find((h) => !h.found);
  if (lost) { const way = wayTo(lost.way[0]!, lost.at); lost.found = true; if (way) { lost.way = way; lost.long = wayLengthOf(way); lost.until = Math.max(zone.now, lost.since + setsOutIn(lost.long)); } else { end(f, d, lost); return; } }
  for (const h of [...d.hunts]) {
    const dt = zone.now - h.movedAt; h.movedAt = zone.now; let up = 0, fights = false, near = Infinity, lead: EnemyEntity | null = null;
    if (h.flesh) for (const [id, i] of h.flesh) {
      const e = zone.enemies.get(id); if (!e) { h.flesh.delete(id); continue; } if (e.state === 'dead') { if (!h.fallen.has(i)) { h.fallen.add(i); h.men--; } continue; }
      up++; near = Math.min(near, nearestTo(zone, e.move.x, e.move.z)); if (e.threat.entries.size > 0) { fights = true; continue; }
      if (!e.march) walk(h, e, i); else if (h.phase === 'home' && e.march.arrived) { near = Infinity; } lead ??= e;
    }
    if (h.men <= 0 || (h.flesh && up === 0)) { end(f, d, h); continue; }
    if (h.phase === 'muster') { if (h.found && zone.now >= h.until) { h.phase = 'out'; } continue; }
    const from = h.m;
    if (h.phase === 'out') { h.m = Math.min(h.long, h.m + (DEEP.answer.mps * dt) / 1000); if (h.flesh && lead) h.m = lead.march?.arrived ? h.long : Math.max(from, alongWay(h.way, lead.move.x, lead.move.z)); if (fights) h.m = from; if (h.m >= h.long - 1) { h.phase = 'search'; h.until = zone.now + DEEP.answer.searchMs; } }
    else if (h.phase === 'search') { if (!fights && h.kind === 'hunters') scent(f, d, h); if (fights) h.until = Math.max(h.until, zone.now + 45_000); else if (zone.now >= h.until) { h.phase = 'home'; if (h.flesh) for (const [id, i] of h.flesh) { const e = zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size === 0) walk(h, e, i); } } }
    else if (!fights) { h.m = Math.max(0, h.m - (DEEP.answer.home * dt) / 1000); if (h.m <= 1) { end(f, d, h); continue; } }
    const p = pt(h, h.m);
    if (h.flesh) { if (!fights && near > VANISH_M) { for (const id of h.flesh.keys()) if (zone.enemies.get(id)?.state !== 'dead') removeEntity(zone, id); h.flesh = null; } }
    else if (nearestTo(zone, p.x, p.z) < APPEAR_M && (zone.land?.warm(p.x, p.z, 14, 1) ?? 0) === 0) appear(f, h);
  }
}
/** Hounds: they go where we went, some way behind us, as long as we are not too far off. */
const NOSE_MS = 6000;
function scent(f: FrontWar, d: Deep, h: Hunt): void {
  const { zone } = f; if (zone.now < h.noseAt) return; h.noseAt = zone.now + NOSE_MS; let best: Pt | null = null, near: number = DEEP.answer.scent;
  for (const p of zone.players.values()) { const l = d.trails.get(p.id), at = l?.[0], m = Math.hypot(p.move.x - h.at.x, p.move.z - h.at.z); if (!at || p.state === 'dead' || m > near || !behind(f, p.move.x, p.move.z)) continue; near = m; best = at; }
  if (!best || Math.hypot(best.x - h.at.x, best.z - h.at.z) < 10) return;
  h.at = best; h.until = Math.max(h.until, zone.now + 40_000);
  if (h.flesh) for (const [id, i] of h.flesh) { const e = zone.enemies.get(id); if (!e || e.state === 'dead' || e.threat.entries.size > 0) continue; walk(h, e, i); e.march!.path = [{ x: e.move.x, z: e.move.z }, { ...h.at }]; e.march!.next = 1; }
  // Nobody sees them: they are where their noses are.
  else { h.way = [...h.way, best]; h.long = wayLengthOf(h.way); h.m = h.long; }
}
/** They are home again, or nobody is left of them. */
function end(f: FrontWar, d: Deep, h: Hunt): void {
  if (h.flesh) for (const id of h.flesh.keys()) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead') { clearThreat(e.threat); removeEntity(f.zone, id); } }
  giveBack(f, h.from, Math.max(0, h.men), h.set - Math.max(0, h.men)); d.hunts = d.hunts.filter((o) => o !== h);
}
/** Everybody back where he belongs, at once: the switch is off, or the server goes. */
export function callHome(f: FrontWar, d: Deep): void { for (const h of [...d.hunts]) end(f, d, h); }
/** For the page: everybody sees the large ones, whoever is near the small ones. */
export const wireHunts = (d: Deep): WireHunt[] => d.hunts.filter((h) => h.phase !== 'muster').map((h) => { const p = huntAt(h), r = (v: number): number => Math.round(v / 8) * 8; return { id: h.n, kind: h.kind, men: h.men, x: r(p.x), z: r(p.z), from: [h.of], ...(h.phase === 'home' ? { home: true as const } : {}) }; });
/** The gates of their line open for them. */
export function gatesOpen(): void { COMING.push(function* (f) { for (const h of deepIn(f.zone).hunts) if (h.flesh) for (const id of h.flesh.keys()) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size === 0) yield e.move; } }); }

/** What everybody is told when many men have left somewhere: that is the moment for whoever waits before it. */
const WORDS: Readonly<Record<AnswerKind, string>> = { patrol: 'A patrol', hunters: 'A hunting party', column: 'A column', army: 'An army' };
export function tellOf(f: FrontWar, hunts: readonly Hunt[]): void {
  const h = hunts[0]; if (!h) return; const men = hunts.reduce((n, o) => n + o.set, 0), names = hunts.map((o) => placeAt(f, o.from).name), from = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!, large = h.kind === 'column' || h.kind === 'army';
  for (const p of f.zone.players.values()) { const by = Math.hypot(p.move.x - h.at.x, p.move.z - h.at.z) < 420; if (by) p.outbox.push({ t: 'notice', kind: 'siege', text: `${WORDS[h.kind]} of ${men} men is coming from ${from}.` }); else if (large) p.outbox.push({ t: 'notice', kind: 'zone', text: `Scouts report: ${men} men have left ${from}. ${names.length > 1 ? 'They are' : 'It is'} weaker until they return.` }); }
  if (large) note(f, { node: h.of, kind: 'deep.army', text: `${men} Vhar left ${from} to hunt our people behind the lines.` });
}

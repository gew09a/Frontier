import { CELL_M, WORLD_ABILITIES, clearThreat, type EnemyId, type InteractMeta } from '@frontier/shared';
import { ON_DEED } from '../war/run.ts';
import { LINE, borderOf, burn, cutOff, fallen, foeFor, idsOf, landOf, levelOf, lineFrom, nodeOf, phasesOf, roadStretch, stretchesIn, stretchOf, tendLine, tierAt, viewAt, viewKey, whereIs, wireLines, worksBuilt, worksOf, wornBy, type BorderId, type FoeRole, type LineState, type LineView, type NodeId, type SquadId, type Stretch, type StretchId, type Tier, type WireLine } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { createNpc, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addLife, stir, type CellFigure, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { rouse, type SpawnSlot, type Zone } from '../../../sim/zone.ts';
import type { FrontPart } from '../settle.ts';
import { COMING } from './coming.ts';
import { tendHunt } from './hunt.ts';
import { beginOurs, tendOurs } from './ours.ts';
import { tendRaids } from './raids.ts';
import { partyFell, rollCarts, tendTraffic } from './traffic.ts';
import { lendHand, luckOf, warIn, type FrontWar } from '../war/state.ts';

/**
 * The line they hold against us (shared/src/frontline/line), as flesh and timber for whoever is near enough to see it. What nobody is near is a few
 * numbers: who has fallen where, and how long a breach stays open. The war keeps them (`War.line`) and saves them.
 */
export interface LineSpawn extends CellSpawn { line: StretchId; man: number; squad: SquadId; up?: number; stage: 0 }
export const lineSpawn = (s: object | null | undefined): LineSpawn | null => (s && 'line' in s ? (s as LineSpawn) : null);
interface Mine { stepAt: number; told: string; built: Map<StretchId, string>; /** What lives in a stretch, as text: when it changes its cells are asked again. */ lives: Map<StretchId, string>; /** Their own people are about to go through this gate, until then. */ passing: Map<StretchId, number>; /** The guard has fallen; when those behind the gate are on their feet. */ sallies: Map<StretchId, number>; /** Since when a stretch has been fighting, when its fire was lit last, and who has come from next door. */ fights: Map<StretchId, Fight> }
interface Fight { since: number; seen: number; litAt: number; helpers: Set<number> }
const mine = new WeakMap<Zone, Mine>();
const STEP_MS = 1000, NEVER_MS = 24 * 3_600_000;
/** Walls are there before one gets there; whoever is so near counts as being there, and nobody is replaced under his eyes. */
const BUILD_M = 210, THERE_M = 170, GONE_M = 420;

/** Who stands where in a squad, by how alert they are. A squad is a fight for a party (size.ts, `line`). */
const WHO: Readonly<Record<SquadId, readonly (readonly [calm: FoeRole, awake: FoeRole])[]>> = {
  gate: [['foot', 'heavy'], ['foot', 'foot'], ['foot', 'foot'], ['shot', 'shot'], ['beast', 'beast']],
  left: [['foot', 'foot'], ['shot', 'shot'], ['foot', 'caster'], ['foot', 'foot'], ['foot', 'foot']], right: [['foot', 'foot'], ['foot', 'foot'], ['shot', 'shot'], ['beast', 'heavy'], ['foot', 'foot']],
  back: [['lead', 'lead'], ['foot', 'heavy'], ['foot', 'foot'], ['shot', 'shot'], ['foot', 'caster'], ['foot', 'foot']], wall: [['shot', 'shot'], ['shot', 'shot'], ['shot', 'shot']], dig: [['folk', 'folk'], ['folk', 'folk'], ['folk', 'folk'], ['folk', 'folk'], ['folk', 'folk']],
};
const FIRST: Readonly<Record<SquadId, number>> = { gate: 0, left: 5, right: 10, back: 15, wall: 21, dig: 24 }, SQUAD_NO: Readonly<Record<SquadId, number>> = { gate: 0, left: 1, right: 2, back: 3, wall: 4, dig: 5 };
export const stateOf = (f: FrontWar): LineState | undefined => f.war.line;
const viewOf = (f: FrontWar, s: Stretch): (LineView & { held: NodeId }) | null => { const v = f.war.line ? viewAt(f.war.line, s, f.war.now) : null; return v?.look === 'whole' && mine.get(f.zone)?.passing.has(s.id) ? { ...v, look: 'sally' } : v; };
/** As the page is told: with the gates that stand open for their own people. */
const linesOf = (f: FrontWar): WireLine[] => { const list = wireLines(f.plan, f.war.line!, f.war.now); for (const id of mine.get(f.zone)?.passing.keys() ?? []) { const s = stretchOf(f.plan, id)!, l = list.find((q) => q.id === s.border && !q.ruin); if (l && !l.open?.some(([n]) => n === s.n)) l.open = [...(l.open ?? []), [s.n, 'sally']]; } return list; };
const reachOf = (s: Stretch): number => s.r + 46;

/** The same number for the same squad: whoever is struck calls these, and nobody else (sim/combat/threat.ts). */
const campNo = (s: Stretch, squad: SquadId): number => (s.x * 7919 + s.z * 104_729 | 0) * 8 + SQUAD_NO[squad];
/** As strong as halfway between those who sit in the place behind it and those who are out on its roads. */
function spawnsIn(f: FrontWar, s: Stretch, cx: number, cz: number, out: CellSpawn[]): void {
  const v = viewOf(f, s); if (!v || v.look === 'ruin') return;
  const down = f.war.line!.stretches[s.id]?.fallen, tier: Tier = tierAt(f.plan, f.war, v.held), level = (levelOf(f.plan, v.held, tier) + levelOf(f.plan, v.held, tier, 'scout')) / 2;
  for (const p of worksOf(s, v.held).posts) {
    if (p.from > v.step || v.step > (p.to ?? 4) || Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz || down?.includes(p.man) || (p.squad === 'wall' && v.look !== 'whole' && v.look !== 'sally')) continue;
    const role = WHO[p.squad][p.man - FIRST[p.squad]]![tier > 0 ? 1 : 0], key = `${s.id}.${p.man}`, enemy = foeFor(role, level, luckOf(key)) as EnemyId;
    out.push({ key, line: s.id, man: p.man, squad: p.squad, stage: 0, enemy, worn: wornBy(f.plan, landOf(v.held), enemy, tier), x: p.x, z: p.z, level, roam: p.roam, respawnMs: NEVER_MS, ...({ camp: campNo(s, p.squad) }), ...(p.up !== undefined ? { up: p.up } : {}), ...(p.route ? { route: p.route } : {}), ...(p.fire ? { habit: { doing: p.squad === 'dig' ? (p.man % 2 ? 'hammer' : 'dig') : 'sit', ...p.fire } } : {}) } as LineSpawn);
  }
}
const lineLife = (f: FrontWar): LifeSource => ({
  id: 'line',
  cell(cx, cz) { const spawns: CellSpawn[] = [], figures: CellFigure[] = []; for (const s of stretchesIn(f.plan, cx, cz)) { spawnsIn(f, s, cx, cz, spawns); figuresIn(f, s, cx, cz, figures); } return spawns.length + figures.length ? { spawns, figures } : null; },
  // The beasts keep away from where so many people live.
  owns: (x, z) => stretchesIn(f.plan, Math.floor(x / CELL_M), Math.floor(z / CELL_M)).some((s) => viewOf(f, s) !== null && s.points.some((p, i) => i % 5 === 0 && Math.hypot(p.x - x, p.z - z) < 45)),
});

/** What one can do something with there: the works beside a gate that stands open. */
const fires = new WeakMap<NpcEntity, StretchId>();
function figuresIn(f: FrontWar, s: Stretch, cx: number, cz: number, out: CellFigure[]): void {
  const v = viewOf(f, s), q = f.war.line?.stretches[s.id]; if (!v || v.look !== 'open' || q?.openUntil == null) return;
  const { gate: g } = worksOf(s, v.held), x = g.x + Math.cos(g.yaw) * 5.6 + Math.sin(g.yaw) * 1.9, z = g.z - Math.sin(g.yaw) * 5.6 + Math.cos(g.yaw) * 1.9; if (Math.floor(x / CELL_M) !== cx || Math.floor(z / CELL_M) !== cz) return;
  out.push({ key: `${s.id}/burn`, make: (zone) => { const e = createNpc(zone.nextId(), 'thing', 'Works of the Vhar', null, x, z, g.yaw, zone.collision, { body: 'find' }); e.kind = 'object'; e.wire.k = 'object'; fires.set(e, s.id); return e; } });
}
const BURN: Readonly<Record<string, string | number | boolean | null>> = { ...({ use: 'work', usable: true, ms: WORLD_ABILITIES.use_front_burn.castMs, quest: null, mark: null, prompt: 'Set fire to the works' } satisfies InteractMeta), ghost: true };
/** It takes them three times as long to come back to ashes. */
function setFire(f: FrontWar, id: StretchId, p: PlayerEntity): boolean {
  const s = stretchOf(f.plan, id), l = f.war.line; if (!s || !l) return false; const line = burn(l, id, f.war.now); if (line === l) return false;
  f.war = { ...f.war, line }; mine.get(f.zone)!.stepAt = 0; lendHand(f, `line:${id}`, [p]); f.saveAt = Math.min(f.saveAt, f.zone.now + 500);
  hearNear(f.zone, s, `It burns. They will need ${Math.round(LINE.burnt / 60_000)} minutes to stand here again.`); return true;
}

const near = (zone: Zone, s: Stretch, m: number): boolean => { for (const p of zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + m) return true; return false; };
/** Every stretch that stands and has somebody within `m` metres of it. */
function* standing(f: FrontWar, m: number): Generator<Stretch> {
  const l = f.war.line; if (!l) return;
  for (const id of new Set([...Object.keys(l.fronts), ...Object.keys(l.ruins)]) as Set<BorderId>) for (const s of borderOf(f.plan, id)?.stretches ?? []) if (near(f.zone, s, m)) yield s;
}
function step(f: FrontWar, m: Mine): void {
  const { zone, plan } = f, there = new Set<StretchId>(); for (const s of standing(f, THERE_M)) there.add(s.id);
  const kept = new Set<StretchId>(); for (const id of idsOf(plan)) { const from = (f.war.nodes[id] as { before?: { from: NodeId } | null }).before?.from, s = from && roadStretch(plan, from, id); if (s) kept.add(s.id); }
  const line = tendLine(plan, phasesOf(f.war), f.war.line, f.war.now, there, kept); if (line !== f.war.line) { for (const id of Object.keys(f.war.line?.stretches ?? {}) as StretchId[]) if (!line.stretches[id]) goIn(zone, id); f.war = { ...f.war, line }; }
  for (const [id, at] of m.sallies) if (zone.now >= at) { m.sallies.delete(id); const s = stretchOf(plan, id); if (s) comeOut(f, s); }
  tendTraffic(f); tendHunt(f); tendRaids(f); letThrough(f, m); tell(f, m);
  for (const s of standing(f, BUILD_M)) {
    watchFire(f, m, s);
    const v = viewOf(f, s)!, l = f.war.line!, life = `${v.held}${viewKey(v)}${v.look === 'ruin' ? '' : tierAt(plan, f.war, v.held)}|${l.stretches[s.id]?.fallen.join() ?? ''}`;
    if (m.lives.get(s.id) !== life) { m.lives.set(s.id, life); stir(zone, s.x, s.z, reachOf(s)); }
  }
}
function tell(f: FrontWar, m: Mine): void { const list = linesOf(f), text = JSON.stringify(list); if (text === m.told) return; m.told = text; f.tell({ t: 'line', list }); }
/** At most one new one in a tick; what has changed goes at once. */
function build(f: FrontWar, m: Mine): void {
  let laid = false;
  for (const s of standing(f, BUILD_M)) { const v = viewOf(f, s)!, key = `${v.held}${viewKey(v)}`, was = m.built.get(s.id); if (was === key || (was === undefined && laid)) continue; laid = true; m.built.set(s.id, key); if (f.zone.land) buildOn(f.zone, `line:${s.id}`, worksBuilt(worksOf(s, v.held), v)); }
  if (f.zone.tick % 40 === 3) for (const id of m.built.keys()) { const s = stretchOf(f.plan, id); if (s && viewOf(f, s) && near(f.zone, s, GONE_M)) continue; m.built.delete(id); m.lives.delete(id); if (f.zone.land) buildOn(f.zone, `line:${id}`, null); }
}
/** Whoever stands on a deck stands on it. */
function perch(zone: Zone): void {
  for (const s of zone.slots) { const q = s.entityId === null ? null : lineSpawn(s.spawn); if (q?.up === undefined) continue; const e = zone.enemies.get(s.entityId!); if (!e || e.perch !== undefined || e.state === 'dead') continue; e.perch = zone.collision.height(q.x, q.z) + q.up; e.move.x = e.home.x = q.x; e.move.z = e.home.z = q.z; e.move.y = e.perch; }
}
function fell(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  const f = warIn(zone); if (f && partyFell(f, slot, e, earners)) return; const q = lineSpawn(slot?.spawn), s = f && q && stretchOf(f.plan, q.line); if (!f || !q || !s || !f.war.line) return;
  lendHand(f, `line:${s.id}`, earners);
  const r = fallen(f.plan, f.war.line, q.line, q.man, f.war.now); f.war = { ...f.war, line: r.line };
  if (r.sally) { mine.get(zone)!.sallies.set(s.id, zone.now + ARMING_MS); hearNear(zone, s, 'The guard is down. Behind the gate somebody shouts, and they are getting up.'); }
  if (r.sally || r.through) mine.get(zone)!.stepAt = 0;
  if (!r.through) return;
  runOff(f, s);
  f.saveAt = Math.min(f.saveAt, zone.now + 500);
  const v = viewOf(f, s); for (const id of f.hands.get(`line:${s.id}`)?.keys() ?? []) { const p = zone.players.get(id); if (p && v) for (const say of ON_DEED) say(zone, p, 'breach', v.held); }
  for (const p of zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + 130) p.outbox.push({ t: 'notice', kind: 'zone', text: `Their line is broken before ${nodeOf(f.plan, v!.held).name}. It will not stay so for long.` });
}
const ofStretch = (zone: Zone, id: StretchId, squad?: SquadId): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const q of zone.slots) { const p = q.entityId === null ? null : lineSpawn(q.spawn); if (!p || p.line !== id || (squad && p.squad !== squad)) continue; const e = zone.enemies.get(q.entityId!); if (e && e.state !== 'dead') out.push(e); } return out; };
/** A column or a cart of theirs comes to the line: somebody opens for them, and shuts behind the last. For whoever lies in the grass that is a moment to slip in. */
const GATE_M = 34, HOLD_MS = 9000;
function letThrough(f: FrontWar, m: Mine): void {
  for (const [id, until] of m.passing) if (until < f.zone.now) m.passing.delete(id);
  const ask = (x: number, z: number): void => { for (const s of stretchesIn(f.plan, Math.floor(x / CELL_M), Math.floor(z / CELL_M))) if (s.road && f.war.line!.fronts[s.border]) { const g = s.points[s.gate]!; if (Math.hypot(g.x - x, g.z - z) < GATE_M) m.passing.set(s.id, f.zone.now + HOLD_MS); } };
  for (const c of f.war.convoys) if (!c.ours && f.carts.has(c.id)) { const p = whereIs(f.plan, c); ask(p.x, p.z); for (const id of f.carts.get(c.id)!.men) { const e = f.zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size === 0) ask(e.move.x, e.move.z); } }
  for (const p of COMING) for (const q of p(f)) ask(q.x, q.z);
}

/** Somebody has struck at a stretch, and one of those up on the wall still stands after so long: he lights the fire, and the next stretch sends whoever sits nearest. */
const LIT_MS = 40_000, HELPERS = 3, AGAIN_MS = 4 * 60_000, QUIET_MS = 15_000, HELP_RUN = 4.6;
function watchFire(f: FrontWar, m: Mine, s: Stretch): void {
  const { zone } = f, now = zone.now, men = ofStretch(zone, s.id), on = men.filter((e) => e.threat.entries.size > 0); let q = m.fights.get(s.id);
  if (!on.length) { if (q && now - q.seen > QUIET_MS) { for (const id of q.helpers) { const e = zone.enemies.get(id); if (e && e.state !== 'dead' && e.threat.entries.size === 0) sendHome(zone, e); } if (now - q.litAt > AGAIN_MS) m.fights.delete(s.id); else { q.since = Infinity; q.helpers.clear(); } } return; }
  if (!q || q.since === Infinity) m.fights.set(s.id, q = { since: now, seen: now, litAt: q?.litAt ?? -Infinity, helpers: q?.helpers ?? new Set() }); q.seen = now;
  if (now - q.since < LIT_MS || now - q.litAt < AGAIN_MS || f.war.line!.stretches[s.id]?.out !== undefined || !men.some((e) => lineSpawn(e.slot?.spawn)!.squad === 'wall')) return;
  q.litAt = now; const at = on[0]!.move, next = [s.n - 1, s.n + 1].flatMap((n) => { const o = borderOf(f.plan, s.border)!.stretches[n]; return o ? (['left', 'right'] as const).map((k) => ofStretch(zone, o.id, k).filter((e) => e.threat.entries.size === 0)) : []; }).filter((l) => l.length > 1).sort((a, b) => Math.hypot(a[0]!.move.x - at.x, a[0]!.move.z - at.z) - Math.hypot(b[0]!.move.x - at.x, b[0]!.move.z - at.z))[0];
  hearNear(zone, s, next ? 'Their watch fire burns. Some of the next ones are on their way.' : 'Their watch fire burns, and nobody is left to come.');
  const g = s.points[s.gate] ?? s, to = { x: at.x + (g.x - at.x) * 0.2, z: at.z + (g.z - at.z) * 0.2 };
  next?.slice(0, HELPERS).forEach((e, i) => { q!.helpers.add(e.id); e.march = { path: [{ x: e.move.x, z: e.move.z }, to], next: 1, aside: ((i % 3) - 1) * 1.2, arrived: false, siege: `line:${s.id}`, patrol: false, run: HELP_RUN + (i % 3) * 0.2, gate: 0, yard: { x: to.x, z: to.z, from: 2, to: 10 }, prowlAt: 0 }; setOff(f.zone, e); });
}
const hearNear = (zone: Zone, s: Stretch, text: string): void => { for (const p of zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + 70) p.outbox.push({ t: 'notice', kind: 'siege', text }); };
/** He goes back to where he belongs, and is there again. */
function sendHome(zone: Zone, e: EnemyEntity): void { const p = e.slot?.spawn; if (!p) return; e.march = { path: [{ x: e.move.x, z: e.move.z }, { x: p.x, z: p.z }], next: 1, aside: 0, arrived: false, siege: 'line:home', patrol: false, run: 2.6, gate: 0, yard: null, prowlAt: 0 }; setOff(zone, e); }
/** Up on his feet, wherever nobody was near enough to have woken him. */
function setOff(zone: Zone, e: EnemyEntity): void { e.ai.doing = null; rouse(zone, e); e.awakeUntil = Infinity; requestState(e, 'march'); }

/** The gate goes up, and whoever sat behind it comes out through it, at whoever is before it. */
const RUN = 4.8, /** Time to drag the wounded back, or to go out of their way. */ ARMING_MS = 9000;
function comeOut(f: FrontWar, s: Stretch): void {
  const v = viewOf(f, s); if (!v) return; const { gate: g } = worksOf(s, v.held), sx = Math.sin(g.yaw), sz = Math.cos(g.yaw), at = (ahead: number): { x: number; z: number } => ({ x: g.x + sx * ahead, z: g.z + sz * ahead });
  ofStretch(f.zone, s.id, 'back').forEach((e, i) => {
    if (e.threat.entries.size > 0) return; const to = at(9);
    e.march = { path: [{ x: e.move.x, z: e.move.z }, at(-5), at(2.5), to], next: 1, aside: ((i % 3) - 1) * 0.7, arrived: false, siege: `line:${s.id}`, patrol: false, run: RUN + (i % 3) * 0.25, gate: 0, yard: { x: to.x, z: to.z, from: 1.5, to: 9 }, prowlAt: 0 }; setOff(f.zone, e);
  });
  hearNear(f.zone, s, 'The gate goes up. They are coming out.');
}
/** The way is open: whoever still stands up on the wall climbs down on the far side and is gone. */
function runOff(f: FrontWar, s: Stretch): void {
  const v = viewOf(f, s); if (!v) return; const { gate: g } = worksOf(s, v.held), x = Math.sin(g.yaw), z = Math.cos(g.yaw);
  for (const e of ofStretch(f.zone, s.id, 'wall')) {
    clearThreat(e.threat); e.target = null; if (e.slot) e.slot.entityId = null; e.slot = null; delete e.perch; e.mild = true; const at = { x: e.move.x - x * 4, z: e.move.z - z * 4 }; e.move.x = at.x; e.move.z = at.z; e.move.y = f.zone.collision.height(at.x, at.z);
    e.march = { path: [at, { x: at.x - x * 90, z: at.z - z * 90 }], next: 1, aside: 0, arrived: false, siege: 'line:gone', patrol: false, run: 5, gate: 0, yard: null, prowlAt: 0 }; setOff(f.zone, e); f.stragglers.add(e.id);
  }
}
/** It is quiet again before a stretch: whoever is still out there goes back to where he belongs. */
function goIn(zone: Zone, id: StretchId): void { for (const e of ofStretch(zone, id)) if (e.march && e.threat.entries.size === 0) sendHome(zone, e); }
/** Every few ticks: whoever is back where he belongs sits down again. */
function settleDown(zone: Zone): void { for (const s of zone.slots) { if (s.entityId === null || !lineSpawn(s.spawn)) continue; const e = zone.enemies.get(s.entityId); if (!e?.march?.arrived || e.march.siege !== 'line:home') continue; e.march = null; e.home.x = s.spawn.x; e.home.z = s.spawn.z; e.awakeUntil = 0; e.state = 'idle'; requestState(e, 'idle'); } }
export const isCutOff = (zone: Zone, at: { x: number; z: number }): boolean => { const f = warIn(zone); return f !== undefined && cutOff(f.plan, f.war, at.x, at.z); };

export const lineOfTheShore: FrontPart = {
  id: 'line',
  settle(zone) {
    const f = warIn(zone); if (!f) return;
    if (f.war.line) f.war = { ...f.war, line: lineFrom(f.plan, f.war.line) };
    mine.set(zone, { stepAt: 0, told: '', built: new Map(), lives: new Map(), passing: new Map(), sallies: new Map(), fights: new Map() }); f.war = { ...f.war, line: tendLine(f.plan, phasesOf(f.war), f.war.line, f.war.now, new Set()) };
    addLife(zone, lineLife(f)); beginOurs(f);
  },
  run(zone) { const f = warIn(zone), m = mine.get(zone); if (!f || !m) return; if (zone.now >= m.stepAt) { m.stepAt = zone.now + STEP_MS; step(f, m); } build(f, m); if (zone.tick % 3 === 0) perch(zone); rollCarts(f); tendOurs(f); if (zone.tick % 7 === 2) settleDown(zone); },
  arrived(zone, p) { const f = warIn(zone); if (f?.war.line) p.outbox.push({ t: 'line', list: linesOf(f) }); },
  fell,
  use(zone, p, e, at) { const id = fires.get(e); if (!id) return false; if (!p.casting && !p.mods.stunned && !p.control.moving) startWork(zone, p, WORLD_ABILITIES.use_front_burn, e.id, at); return true; },
  finish(zone, p, e) { const id = fires.get(e), f = warIn(zone); return id && f ? setFire(f, id, p) : null; },
  meta: (_zone, _p, e) => (fires.has(e) ? BURN : null),
};

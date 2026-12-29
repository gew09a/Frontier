import { CELL_M, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN, borderOf, cutOff, fallen, foeFor, landOf, levelOf, lineFrom, nodeOf, phasesOf, stretchesIn, stretchOf, squadOf, tendLine, tierAt, viewAt, viewKey, wireLines, worksBuilt, worksOf, wornBy, type BorderId, type FoeRole, type LineState, type LineView, type NodeId, type SquadId, type Stretch, type StretchId, type Tier } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { requestState } from '../../../sim/ai/types.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { addLife, stir, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import type { SpawnSlot, Zone } from '../../../sim/zone.ts';
import type { FrontPart } from '../settle.ts';
import { lendHand, luckOf, warIn, type FrontWar } from '../war/state.ts';

/**
 * The line they hold against us (shared/src/frontline/line), as flesh and timber for whoever is near enough to see it. What nobody is near is a few
 * numbers: who has fallen where, and how long a breach stays open. The war keeps them (`War.line`) and saves them.
 */
export interface LineSpawn extends CellSpawn { line: StretchId; man: number; squad: SquadId; up?: number; stage: 0 }
export const lineSpawn = (s: object | null | undefined): LineSpawn | null => (s && 'line' in s ? (s as LineSpawn) : null);
interface Mine { stepAt: number; told: string; built: Map<StretchId, string>; /** What lives in a stretch, as text: when it changes its cells are asked again. */ lives: Map<StretchId, string>; perches: Set<number> }
const mine = new WeakMap<Zone, Mine>();
const STEP_MS = 1000, NEVER_MS = 24 * 3_600_000;
/** Walls are there before one gets there; whoever is so near counts as being there, and nobody is replaced under his eyes. */
const BUILD_M = 210, THERE_M = 170, GONE_M = 420;

/** Who stands where in a squad, by how alert they are. A squad is a fight for a party (size.ts, `line`). */
const WHO: Readonly<Record<SquadId, readonly (readonly [calm: FoeRole, awake: FoeRole])[]>> = {
  gate: [['foot', 'heavy'], ['foot', 'foot'], ['foot', 'foot'], ['shot', 'shot'], ['beast', 'beast']],
  left: [['foot', 'foot'], ['shot', 'shot'], ['foot', 'caster'], ['foot', 'foot'], ['foot', 'foot']], right: [['foot', 'foot'], ['foot', 'foot'], ['shot', 'shot'], ['beast', 'heavy'], ['foot', 'foot']],
  back: [['lead', 'lead'], ['heavy', 'heavy'], ['foot', 'foot'], ['shot', 'shot'], ['foot', 'caster'], ['foot', 'foot']], wall: [['shot', 'shot'], ['shot', 'shot'], ['shot', 'shot']],
};
const FIRST: Readonly<Record<SquadId, number>> = { gate: 0, left: 5, right: 10, back: 15, wall: 21 }, SQUAD_NO: Readonly<Record<SquadId, number>> = { gate: 0, left: 1, right: 2, back: 3, wall: 4 };
export const stateOf = (f: FrontWar): LineState | undefined => f.war.line;
const viewOf = (f: FrontWar, s: Stretch): (LineView & { held: NodeId }) | null => (f.war.line ? viewAt(f.war.line, s, f.war.now) : null);
const reachOf = (s: Stretch): number => s.r + 46;

/** The same number for the same squad: whoever is struck calls these, and nobody else (sim/combat/threat.ts). */
const campNo = (s: Stretch, squad: SquadId): number => (s.x * 7919 + s.z * 104_729 | 0) * 8 + SQUAD_NO[squad];
function spawnsIn(f: FrontWar, s: Stretch, cx: number, cz: number, out: CellSpawn[]): void {
  const v = viewOf(f, s); if (!v || v.look === 'ruin') return;
  const down = f.war.line!.stretches[s.id]?.fallen, tier: Tier = tierAt(f.plan, f.war, v.held), level = levelOf(f.plan, v.held, tier);
  for (const p of worksOf(s, v.held).posts) {
    if (p.from > v.step || Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz || down?.includes(p.man) || (p.squad === 'wall' && v.look !== 'whole' && v.look !== 'sally')) continue;
    const role = WHO[p.squad][p.man - FIRST[p.squad]]![tier > 0 ? 1 : 0], key = `${s.id}.${p.man}`, enemy = foeFor(role, level, luckOf(key)) as EnemyId;
    out.push({ key, line: s.id, man: p.man, squad: p.squad, stage: 0, enemy, worn: wornBy(f.plan, landOf(v.held), enemy, tier), x: p.x, z: p.z, level, roam: p.roam, respawnMs: NEVER_MS, ...({ camp: campNo(s, p.squad) }), ...(p.up !== undefined ? { up: p.up } : {}), ...(p.route ? { route: p.route } : {}), ...(p.fire ? { habit: { doing: 'sit', ...p.fire } } : {}) } as LineSpawn);
  }
}
const lineLife = (f: FrontWar): LifeSource => ({
  id: 'line',
  cell(cx, cz) { const spawns: CellSpawn[] = []; for (const s of stretchesIn(f.plan, cx, cz)) spawnsIn(f, s, cx, cz, spawns); return spawns.length ? { spawns } : null; },
  // The beasts keep away from where so many people live.
  owns: (x, z) => stretchesIn(f.plan, Math.floor(x / CELL_M), Math.floor(z / CELL_M)).some((s) => viewOf(f, s) !== null && s.points.some((p, i) => i % 5 === 0 && Math.hypot(p.x - x, p.z - z) < 45)),
});

const near = (zone: Zone, s: Stretch, m: number): boolean => { for (const p of zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + m) return true; return false; };
/** Every stretch that stands and has somebody within `m` metres of it. */
function* standing(f: FrontWar, m: number): Generator<Stretch> {
  const l = f.war.line; if (!l) return;
  for (const id of new Set([...Object.keys(l.fronts), ...Object.keys(l.ruins)]) as Set<BorderId>) for (const s of borderOf(f.plan, id)?.stretches ?? []) if (near(f.zone, s, m)) yield s;
}
function step(f: FrontWar, m: Mine): void {
  const { zone, plan } = f, there = new Set<StretchId>(); for (const s of standing(f, THERE_M)) there.add(s.id);
  const line = tendLine(plan, phasesOf(f.war), f.war.line, f.war.now, there); if (line !== f.war.line) { for (const id of Object.keys(f.war.line?.stretches ?? {}) as StretchId[]) if (!line.stretches[id]) goIn(zone, id); f.war = { ...f.war, line }; }
  tell(f, m);
  for (const s of standing(f, BUILD_M)) {
    const v = viewOf(f, s)!, l = f.war.line!, life = `${v.held}${viewKey(v)}${v.look === 'ruin' ? '' : tierAt(plan, f.war, v.held)}|${l.stretches[s.id]?.fallen.join() ?? ''}`;
    if (m.lives.get(s.id) !== life) { m.lives.set(s.id, life); stir(zone, s.x, s.z, reachOf(s)); }
  }
}
function tell(f: FrontWar, m: Mine): void { const list = wireLines(f.plan, f.war.line!, f.war.now), text = JSON.stringify(list); if (text === m.told) return; m.told = text; f.tell({ t: 'line', list }); }
/** At most one new one in a tick; what has changed goes at once. */
function build(f: FrontWar, m: Mine): void {
  let laid = false;
  for (const s of standing(f, BUILD_M)) { const v = viewOf(f, s)!, key = `${v.held}${viewKey(v)}`, was = m.built.get(s.id); if (was === key || (was === undefined && laid)) continue; laid = true; m.built.set(s.id, key); if (f.zone.land) buildOn(f.zone, `line:${s.id}`, worksBuilt(worksOf(s, v.held), v)); }
  if (f.zone.tick % 40 === 3) for (const id of m.built.keys()) { const s = stretchOf(f.plan, id); if (s && viewOf(f, s) && near(f.zone, s, GONE_M)) continue; m.built.delete(id); m.lives.delete(id); if (f.zone.land) buildOn(f.zone, `line:${id}`, null); }
}
/** Whoever stands on a deck stands on it. */
function perch(zone: Zone, m: Mine): void {
  for (const s of zone.slots) { const q = s.entityId === null ? null : lineSpawn(s.spawn); if (q?.up === undefined) continue; const e = zone.enemies.get(s.entityId!); if (!e || e.perch !== undefined || e.state === 'dead') continue; e.perch = zone.collision.height(q.x, q.z) + q.up; e.move.x = e.home.x = q.x; e.move.z = e.home.z = q.z; e.move.y = e.perch; m.perches.add(e.id); }
}
function fell(zone: Zone, _e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  const f = warIn(zone), q = lineSpawn(slot?.spawn), s = q && stretchOf(FRONT_PLAN, q.line); if (!f || !q || !s || !f.war.line) return;
  lendHand(f, `line:${s.id}`, earners);
  const r = fallen(f.plan, f.war.line, q.line, q.man, f.war.now); f.war = { ...f.war, line: r.line };
  if (r.sally) comeOut(f, s);
  if (r.sally || r.through) mine.get(zone)!.stepAt = 0;
  if (!r.through) return;
  f.saveAt = Math.min(f.saveAt, zone.now + 500);
  const v = viewOf(f, s); for (const p of zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + 130) p.outbox.push({ t: 'notice', kind: 'zone', text: `Their line is broken before ${nodeOf(f.plan, v!.held).name}. It will not stay so for long.` });
}
const ofStretch = (zone: Zone, id: StretchId, squad?: SquadId): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const q of zone.slots) { const p = q.entityId === null ? null : lineSpawn(q.spawn); if (!p || p.line !== id || (squad && p.squad !== squad)) continue; const e = zone.enemies.get(q.entityId!); if (e && e.state !== 'dead') out.push(e); } return out; };
/** The gate goes up, and whoever sat behind it comes out through it, at whoever is before it. */
const RUN = 4.8;
function comeOut(f: FrontWar, s: Stretch): void {
  const v = viewOf(f, s); if (!v) return; const { gate: g } = worksOf(s, v.held), sx = Math.sin(g.yaw), sz = Math.cos(g.yaw), at = (ahead: number): { x: number; z: number } => ({ x: g.x + sx * ahead, z: g.z + sz * ahead });
  ofStretch(f.zone, s.id, 'back').forEach((e, i) => {
    if (e.threat.entries.size > 0) return; const to = at(9);
    e.march = { path: [{ x: e.move.x, z: e.move.z }, at(-5), at(2.5), to], next: 1, aside: ((i % 3) - 1) * 0.7, arrived: false, siege: `line:${s.id}`, patrol: false, run: RUN + (i % 3) * 0.25, gate: 0, yard: { x: to.x, z: to.z, from: 1.5, to: 9 }, prowlAt: 0 }; e.ai.doing = null; e.awakeUntil = Infinity; requestState(e, 'march');
  });
  for (const p of f.zone.players.values()) if (Math.hypot(p.move.x - s.x, p.move.z - s.z) < s.r + 70) p.outbox.push({ t: 'notice', kind: 'siege', text: 'The gate goes up. They are coming out.' });
}
/** It is quiet again before a stretch: whoever is still out there goes back to where he belongs. */
function goIn(zone: Zone, id: StretchId): void { for (const e of ofStretch(zone, id)) if (e.march && e.threat.entries.size === 0) { e.march = null; const p = e.slot!.spawn; e.home.x = p.x; e.home.z = p.z; e.awakeUntil = 0; requestState(e, 'idle'); } }
export const isCutOff = (zone: Zone, at: { x: number; z: number }): boolean => { const f = warIn(zone); return f !== undefined && cutOff(f.plan, f.war, at.x, at.z); };
export { squadOf };

export const lineOfTheShore: FrontPart = {
  id: 'line',
  settle(zone) {
    const f = warIn(zone); if (!f) return;
    if (f.war.line) f.war = { ...f.war, line: lineFrom(f.plan, f.war.line) };
    mine.set(zone, { stepAt: 0, told: '', built: new Map(), lives: new Map(), perches: new Set() }); f.war = { ...f.war, line: tendLine(f.plan, phasesOf(f.war), f.war.line, f.war.now, new Set()) };
    addLife(zone, lineLife(f));
  },
  run(zone) { const f = warIn(zone), m = mine.get(zone); if (!f || !m) return; if (zone.now >= m.stepAt) { m.stepAt = zone.now + STEP_MS; step(f, m); } build(f, m); perch(zone, m); },
  arrived(zone, p) { const f = warIn(zone); if (f?.war.line) p.outbox.push({ t: 'line', list: wireLines(f.plan, f.war.line, f.war.now) }); },
  fell,
};

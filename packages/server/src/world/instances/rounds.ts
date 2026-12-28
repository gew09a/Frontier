import { clearThreat, collisionForZone, copyNav, dungeonZone, gateColliderFor, groundFor, isPhase, layTrack, mendNav, onTrack, postOf, membersFor, sheetOf, trueDx, trueX, onSheet, type ClockPhase, type Doing, type DungeonDef, type NavGrid, type OnTrack, type PackDef, type Track } from '@frontier/shared';
import { requestState, stopMoving } from '../../sim/ai/types.ts';
import { removeAuras } from '../../sim/combat/auras.ts';
import { stopCasting } from '../../sim/combat/stopCasting.ts';
import { dismissSummons } from '../../sim/combat/summon.ts';
import { cancelTelegraphs } from '../../sim/combat/telegraphs.ts';
import { wrapAngle, type EnemyEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import type { PackRun } from './foes.ts';
import type { DungeonLife } from './life.ts';
import { isCalm } from './pulse.ts';
import { happen } from './script.ts';

/**
 * Rounds and errands. Where a pack is follows from how far it has gone on its track (shared/dungeons/rounds.ts), so it costs next to
 * nothing, goes on where nobody is near, and is the same round every time: one can watch it, learn it and slip through behind it.
 * Whoever disturbs it finds enemies like any others; what is left of them goes on from where they were.
 */
export interface Walk {
  track: Track; pace: number; file: number | undefined; halts: ClockPhase | undefined;
  u: number;
  /** The stop it comes to next, and whether it has just stood there. */
  next: number; stood: boolean;
  until: number; phase: ClockPhase | null; doing: Doing | null;
  /** Its members have been set down on it. */
  begun: boolean;
  /** Back from an errand: everybody to where he stood. */
  home: boolean;
  /** Called out of a fight, and not there yet: where they stood before it. Until then nobody can touch them, as with anybody who gives up. */
  leaves: { x: number; z: number } | null;
}
/** m/s: somebody on his round, and somebody who has been sent. */
const PACE = 1.7, SENT_PACE = 2.6;
/** So much faster whoever has fallen behind catches up. */
const CATCH_UP = 1.5;
/** Unseen they are set on four times less often. */
const UNSEEN_TICKS = 4;
/** So near his place in the ranks he counts as being there. */
const THERE_M = 0.3;
const DT = 0.05, TURN = 3.4;

const tracks = new WeakMap<PackDef, Track>(), throughGates = new WeakMap<DungeonDef, NavGrid>();
/** So far beside a gate it is felt whether it is there, metres. */
const ROUND_GATE_M = 3;
/** The ways as they are with every gate open, for a round with `gates: 'open'`. Worked out once for each dungeon. */
function openWays({ def, nav }: DungeonLife): NavGrid {
  if (def.gates.length === 0) return nav;
  let g = throughGates.get(def); if (g) return g;
  throughGates.set(def, g = copyNav(nav)); const world = collisionForZone(dungeonZone(def)), { inside } = groundFor(def);
  for (const d of def.gates) { const c = gateColliderFor(def, d.id); mendNav(g, world, inside, c.x, c.z, d.w / 2 + ROUND_GATE_M); }
  return g;
}
export function roundOf(life: DungeonLife, def: PackDef): Walk | null {
  if (!def.round) return null;
  let track = tracks.get(def); if (!track) tracks.set(def, track = layTrack(def.round, def.round.gates === 'open' ? openWays(life) : life.nav));
  return begin(track, def.round.pace ?? PACE, def.round.at ?? 0, def.round.file, def.round.halts);
}
function begin(track: Track, pace: number, u: number, file?: number, halts?: ClockPhase): Walk {
  const next = track.stops.findIndex((s) => s.u >= u);
  return { track, pace, file, halts, u, next: Math.max(0, next), stood: false, until: 0, phase: null, doing: null, begun: false, home: false, leaves: null };
}
/** There, a while, and back to what they were at. `breaks`: out of a fight, too, with the wounds they have. */
export function sendPack(life: DungeonLife, id: string, mark: string, ms: number, breaks = false): void {
  const run = life.packs.get(id), to = life.def.marks[mark]!, all = run ? livingOf(life.zone, run) : []; if (!run || all.length === 0) return;
  const fights = !all.every(isCalm); if (fights && !breaks) return;
  const { x, z } = all[0]!.move, leaves = fights ? run.errand?.leaves ?? { x: all[0]!.home.x, z: all[0]!.home.z } : null;
  if (fights) for (const e of all) leaveFight(life.zone, e);
  run.errand = { ...errandTo(life, x, z, to, ms), leaves };
}
const errandTo = (life: DungeonLife, x: number, z: number, to: { x: number; z: number }, ms: number): Walk => ({ ...begin(layTrack({ line: [[x, z], [to.x, to.z]], stops: [{ at: 1, ms }] }, life.nav), SENT_PACE, 0), begun: true });
/** As when he gives up (sim/ai/evade.ts), but he is not healed, and who has fought him is not forgotten. What burns or bleeds goes out: it would call him back. */
function leaveFight(zone: Zone, e: EnemyEntity): void {
  if (e.state === 'evade' && e.led) return;
  stopCasting(zone, e, 'cancelled'); cancelTelegraphs(zone, e.id, true); dismissSummons(zone, e); removeAuras(zone, e, (a) => a.def.harmful);
  clearThreat(e.threat); e.target = null; e.victorious = false; e.ai.rush = 0; e.ai.quits = null;
  stopMoving(e.ai); requestState(e, 'idle'); e.state = 'evade';
  emitAt(zone, { e: 'evade', id: e.id }, e.move.x, e.move.z);
}
/** They are where they were sent: from here on they are enemies like any others, and go back not to where they fought but to where they stood before. */
function arrive(life: DungeonLife, run: PackRun, w: Walk, all: readonly EnemyEntity[]): void {
  const s = w.track.stops[0]!, over = w.u > s.u; if (!over && !w.stood) return;
  if (!over && all.some((e) => Math.hypot(trueDx(e.move.x, e.home.x), e.home.z - e.move.z) > THERE_M)) return;
  for (const e of all) e.state = 'idle';
  const { x, z } = w.leaves!, [tx, tz] = w.track.pts.at(-1)!, back = errandTo(life, x, z, { x: tx, z: tz }, 0);
  run.errand = { ...back, u: back.track.stops[0]!.u, stood: true, until: w.until };
}

export const livingOf = (zone: Zone, run: PackRun): EnemyEntity[] => { const out: EnemyEntity[] = []; for (const id of run.alive) { const e = zone.enemies.get(id); if (e && e.state !== 'dead') out.push(e); } return out; };
const mod = (v: number, m: number): number => ((v % m) + m) % m;

export function runRounds(life: DungeonLife): void {
  const { zone } = life;
  for (const run of life.packs.values()) {
    const w = run.errand ?? run.walk; if (!w) continue;
    const all = livingOf(zone, run); if (all.length === 0) continue;
    // One of them has something else to do: the others are with him, and nobody goes on without them.
    if (!w.leaves && !all.every(isCalm)) { run.walking = false; run.stands = null; for (const e of all) e.led = false; continue; }
    const unseen = zone.sleeps && all.every((e) => zone.now > e.awakeUntil), k = unseen ? UNSEEN_TICKS : 1; if (unseen && zone.tick % UNSEEN_TICKS !== 0) continue;
    const before = w.u, pace = w.pace * run.heed.pace; if (!w.home) go(life, run, w, pace * DT * k); run.walking = w.home || w.u !== before; run.stands = w;
    if (run.errand && w.u >= w.track.whole) { if (run.walk) run.errand = null; else w.home = true; }
    seat(life, run, all, w, !w.begun ? Infinity : Math.max(pace, PACE) * CATCH_UP * DT * k, k); w.begun = true;
    if (w.leaves) { arrive(life, run, w, all); continue; }
    if (w.home && all.every((e) => !e.led)) { run.errand = null; run.walking = false; run.stands = null; }
  }
}
function go(life: DungeonLife, run: PackRun, w: Walk, step: number): void {
  const { zone: { now }, def } = life, { track } = w, { whole } = track;
  if (step <= 0 || now < w.until || (w.halts && isPhase(def, life.clocks, w.halts, now))) return;
  if (w.phase) { if (!isPhase(def, life.clocks, w.phase, now)) return; w.phase = null; }
  w.doing = null; if (whole <= 0) return;
  const s = track.stops[w.next];
  if (s) {
    const gap = mod(s.u - w.u, whole), dist = gap < 1e-6 && w.stood ? whole : gap;
    if (dist <= step) {
      w.u += dist; w.stood = true; w.until = now + (s.stop.ms ?? 0); w.phase = s.stop.until ?? null; w.doing = s.stop.doing ?? null; w.next = (w.next + 1) % track.stops.length;
      if (s.stop.word) happen(life, `round:${run.def.id}:${s.stop.word}`);
      return;
    }
  }
  w.u += step; w.stood = false;
  // An errand ends where it began; a round never does.
  if (w !== run.errand && w.u >= whole) w.u -= whole;
}

const at: OnTrack = { x: 0, z: 0, yaw: 0 };
/** Everybody a step nearer to where he belongs. `most`: no further than this at once. */
function seat(life: DungeonLife, run: PackRun, all: readonly EnemyEntity[], w: Walk, most: number, k: number): void {
  const { zone } = life, { floors } = zone.collision, who = membersFor(run.def, run.size), ids = [...run.alive];
  for (const e of all) {
    const i = ids.indexOf(e.id), m = who[run.places.get(e.id) ?? i] ?? who[0]!;
    if (w.home) { const p = postOf(run.def, run.places.get(e.id) ?? 0, who); at.x = p.x; at.z = p.z; at.yaw = m.yaw ?? p.yaw; }
    else if (w.file !== undefined) onTrack(w.track, w.u - i * w.file, at);
    else { onTrack(w.track, w.u + m.dz, at, m.dx); if (m.dx !== 0 && !life.free(at.x, at.z)) { onTrack(w.track, w.u + m.dz, at, m.dx / 2); if (!life.free(at.x, at.z)) onTrack(w.track, w.u + m.dz, at); } }
    const v = e.move, dx = trueDx(v.x, at.x), dz = at.z - v.z, d = Math.hypot(dx, dz), f = d > most ? most / d : 1;
    let x = f === 1 ? at.x : onSheet(trueX(v.x) + dx * f, sheetOf(v.x)); const z = v.z + dz * f;
    if (floors && f !== 1) { const y = zone.collision.height(x, z); x += floors.shift(x, z, Math.max(y, v.y - 0.3)); }
    e.spd = most === Infinity ? 0 : (d * f) / (DT * k); if (e.spd < 0.05) e.spd = 0;
    v.x = x; v.z = z; v.y = zone.collision.height(x, z); v.vx = v.vz = v.vy = 0; v.grounded = true;
    const yaw = f < 1 && d > 0.3 ? Math.atan2(dx, dz) : at.yaw, turn = wrapAngle(yaw - v.yaw), max = most === Infinity ? Math.PI : TURN * DT * k; v.yaw = wrapAngle(v.yaw + Math.max(-max, Math.min(max, turn)));
    e.ai.lookYaw = v.yaw; e.ai.wishPace = 0; e.ai.pace = 0;
    e.home.x = at.x; e.home.z = at.z; e.led = !(w.home && f === 1 && Math.abs(turn) <= max);
  }
}

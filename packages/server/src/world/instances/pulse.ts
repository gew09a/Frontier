import { clockAt, isPhase, phaseStart, placed, roundMs, trueDx, type Act, type DungeonDef, type PackDef, type SenseDef, type WireClock } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import type { PackRun } from './foes.ts';
import type { DungeonLife } from './life.ts';
import { happen } from './script.ts';

/** What a place goes by, and what it does to those who live there: clocks, and the hands on their senses. */

export const createClocks = (def: DungeonDef, now: number): Record<string, WireClock> => Object.fromEntries((def.clocks ?? []).map((c) => [c.id, { from: now - (c.at ?? 0), ...(c.stopped ? { stands: c.at ?? 0 } : {}) }]));

export function runClocks(life: DungeonLife): void {
  for (const c of life.def.clocks ?? []) {
    const { phase } = clockAt(c, life.clocks[c.id]!, life.zone.now), was = life.phases.get(c.id); if (phase === was) continue;
    life.phases.set(c.id, phase); if (was !== undefined) happen(life, `clock:${c.id}:${phase}`);
  }
}
export function turnClock(life: DungeonLife, act: Extract<Act, { t: 'clock' }>): void {
  const c = life.def.clocks!.find((q) => q.id === act.id)!, w = life.clocks[act.id]!, { now } = life.zone, t = act.to !== undefined ? phaseStart(c, act.to) : w.stands ?? (now - w.from) % roundMs(c), run = act.run ?? w.stands === undefined;
  life.clocks[act.id] = { from: now - t, ...(run ? {} : { stands: t }) };
  // Set to a phase: it begins, even if it was in it before.
  if (act.to !== undefined) life.phases.set(act.id, '');
  life.version++;
}

// ── The senses ──

/** How they are at the moment: so many times as far do they see, hear, and so many times as fast do they walk. */
export interface Heed { see: number; hear: number; pace: number; asleep: boolean }
export const WIDE_AWAKE: Heed = { see: 1, hear: 1, pace: 1, asleep: false };
/** Whoever sleeps notices who bumps into him. */
const TOUCH_M = 1.1;
const EVERY_TICKS = 5;

const means = (s: SenseDef, pack: string | undefined, room: string, district: string | undefined): boolean =>
  (!s.packs && !s.rooms && !s.districts) || (pack !== undefined && s.packs?.includes(pack) === true) || s.rooms?.includes(room) === true || (district !== undefined && s.districts?.includes(district) === true);
const leaderOf = (life: DungeonLife, run: PackRun | undefined): EnemyEntity | undefined => { for (const id of run?.alive ?? []) { const e = life.zone.enemies.get(id); if (e && e.state !== 'dead') return e; } return undefined; };

function heedOf(life: DungeonLife, pack: PackDef | undefined, room: string, at: EnemyEntity | undefined): Heed {
  const { def, zone: { now } } = life, h: Heed = { see: 1, hear: 1, pace: 1, asleep: pack?.sleeps === true || (typeof pack?.sleeps === 'string' && isPhase(def, life.clocks, pack.sleeps, now)) };
  const district = life.def.rooms.find((r) => r.id === room)?.district;
  for (const s of def.senses ?? []) {
    if (!means(s, pack?.id, room, district)) continue;
    if (s.near && at && pack) {
      const by = leaderOf(life, life.packs.get(s.near.pack));
      if (by && by !== at && Math.hypot(trueDx(at.move.x, by.move.x), by.move.z - at.move.z) <= s.near.m) life.passed.set(`${s.id}:${pack.id}`, now + s.near.ms);
    }
    if (!((life.hands.get(s.id) ?? 0) > now || (s.during && isPhase(def, life.clocks, s.during, now)) || (pack && (life.passed.get(`${s.id}:${pack.id}`) ?? 0) > now))) continue;
    h.see *= s.see ?? 1; h.hear *= s.hear ?? 1; h.pace *= s.pace ?? 1;
  }
  return h;
}
export const isCalm = (e: EnemyEntity): boolean => e.state === 'idle' && e.ai.state === 'idle' && e.threat.entries.size === 0;

/** Four times a second: how they are, and what one sees them do. */
export function runSenses(life: DungeonLife): void {
  const { zone, def } = life; if (zone.tick % EVERY_TICKS !== 0) return;
  for (const run of life.packs.values()) {
    const p = run.def, plain = !def.senses?.length && p.sleeps === undefined && p.sight === undefined && !p.doing && !p.members.some((m) => m.doing); if (plain && !p.calls && !run.come && !run.walk && !run.errand) continue;
    const h = run.heed = plain ? WIDE_AWAKE : heedOf(life, p, p.room, leaderOf(life, run)); let calm = true;
    for (const id of run.alive) {
      const e = zone.enemies.get(id); if (!e || e.state === 'dead') continue;
      e.notice = h.asleep ? e.radius + TOUCH_M : p.sight === undefined && h.see === 1 ? null : (p.sight ?? e.def.aggroRadius) * h.see;
      if (!isCalm(e)) { calm = false; continue; }
      const doing = life.truce && !p.friend ? (p.sleeps ? 'sleep' : 'sit') : h.asleep ? 'sleep' : run.stands?.doing ?? (run.walking ? null : run.does.get(id) ?? p.doing ?? null);
      // Whoever is at something does not look about.
      if (e.ai.doing !== doing) { e.ai.doing = doing; e.ai.nextLookAt = doing ? Infinity : zone.now + 600; }
    }
    if (calm) { run.called = false; if (run.come) { run.come = false; for (const id of run.alive) { const e = zone.enemies.get(id); if (e) e.far = 0; } } }
  }
  if (def.senses?.length) for (const b of life.bosses.values()) { const e = b.entity === null ? undefined : zone.enemies.get(b.entity); if (e) { const { see } = heedOf(life, undefined, b.def.room, undefined); e.notice = see === 1 ? null : e.def.aggroRadius * see; } }
}

// ── Not being noticed ──

interface Still { x: number; z: number; since: number }
const stills = new WeakMap<PlayerEntity, Still>(), spots = new WeakMap<DungeonDef, readonly (readonly [number, number])[]>();
/** Whoever fidgets by less than this has kept still. */
const STILL_M = 0.12;
export function runHiding(life: DungeonLife): void {
  const { zone, def } = life, { hiding: h } = def; if (!h || zone.tick % EVERY_TICKS !== 2) return;
  let list = spots.get(def); if (!list) spots.set(def, list = def.props.filter((p) => h.by.includes(p.kind)).map((p) => [placed(def, p), p.z] as const));
  for (const p of zone.players.values()) {
    const { x, z } = p.move, was = stills.get(p); let hid = false;
    if (!was || Math.abs(was.x - x) + Math.abs(was.z - z) > STILL_M) stills.set(p, { x, z, since: zone.now });
    else hid = zone.now - was.since >= h.ms && p.state === 'idle' && list.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 <= h.m * h.m) && ![...zone.enemies.values()].some((e) => e.threat.entries.has(p.id));
    if (hid === life.hidden.has(p.id)) continue;
    if (hid) life.hidden.add(p.id); else life.hidden.delete(p.id);
    life.version++;
  }
}

// ── Lines on the floor ──

interface Step { x: number; z: number; high: boolean }
const steps = new WeakMap<PlayerEntity, Step>();
const JUMPS_M = 0.3, /** Nobody runs so far in one tick. */ RUNS_M = 3;
const across = (a: readonly [number, number], b: readonly [number, number], p: Step, q: Step): boolean => {
  const side = (ax: number, az: number, bx: number, bz: number, x: number, z: number): number => (bx - ax) * (z - az) - (bz - az) * (x - ax);
  return side(a[0], a[1], b[0], b[1], p.x, p.z) > 0 !== side(a[0], a[1], b[0], b[1], q.x, q.z) > 0 && side(p.x, p.z, q.x, q.z, a[0], a[1]) > 0 !== side(p.x, p.z, q.x, q.z, b[0], b[1]) > 0;
};
export function runLines(life: DungeonLife): void {
  const { zone, def: { lines } } = life; if (!lines?.length) return;
  for (const p of zone.players.values()) {
    const m = p.move, now: Step = { x: m.x, z: m.z, high: !m.grounded && m.y - zone.collision.height(m.x, m.z) > JUMPS_M }, was = steps.get(p); steps.set(p, now);
    if (!was || p.state === 'dead' || was.high || now.high || (was.x === now.x && was.z === now.z) || Math.abs(was.x - now.x) + Math.abs(was.z - now.z) > RUNS_M) continue;
    for (const l of lines) if (!(l.until && life.done.has(l.until)) && across(l.from, l.to, was, now)) happen(life, `line:${l.id}`);
  }
}

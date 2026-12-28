import { groundFor, inConvex, isPhase, liftHolds, liftSheet, sheetOf, trueDx, type DungeonDef, type FixtureDef } from '@frontier/shared';
import { damage } from '../../sim/combat/damage.ts';
import { nobody } from '../../sim/combat/model.ts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import type { DungeonLife } from './life.ts';

/** What it costs to go over an edge, and the way back from where there is no ground. docs/dungeon-ground.md */
export const FALLS: NonNullable<DungeonDef['falls']> = { free: 7, per: 0.03, most: 0.6 };
const BACK_MS = 900;
/** Nobody dies of it: so much of his health somebody keeps. */
const KEEPS = 0.02;
/** Firm ground has ground round about it, so far to every side and no more than a step up or down; and no water ever comes there. */
const FIRM_M = 0.9, FIRM_STEP = 1;
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;

/** Nobody falls or runs so far in one tick. */
const MOVED_M = 9;
interface Footing { x: number; y: number; z: number; /** The highest he has been since he left the ground; null: he stands. */ top: number | null; /** The lift he stood on last, and what it costs to fall through it. */ sheet: number; price: number | null; firm: { x: number; z: number; yaw: number }; /** When he is brought back, and out of which. */ sunk: { at: number; id: string } | null }
const feet = new WeakMap<PlayerEntity, Footing>();

function isFirm(life: DungeonLife, x: number, z: number): boolean {
  const { collision } = life.zone, y = collision.height(x, z);
  return ROUND.every(([dx, dz]) => Math.abs(collision.height(x + dx * FIRM_M, z + dz * FIRM_M) - y) < FIRM_STEP);
}
type Deep = NonNullable<DungeonDef['deeps']>[number];
/** `ever`: one that is only in at times, or has yet to come in, counts as well. */
const deepAt = (life: DungeonLife, x: number, y: number, z: number, ever = false): Deep | undefined => life.def.deeps?.find((d) => y < d.y && !(d.until && life.done.has(d.until)) && (ever || ((!d.from || life.done.has(d.from)) && (!d.during || isPhase(life.def, life.clocks, d.during, life.zone.now)))) && (d.shapes ? d.shapes.some((s) => inConvex(s, x, z)) : !groundFor(life.def).inside(x, z)));
/** So much of his full health, but never the last of it. */
function hurt(life: DungeonLife, p: PlayerEntity, share: number, abil: string): void {
  const amount = Math.min(p.stats.maxHp * share, p.hp - p.stats.maxHp * KEEPS); if (amount <= 0) return;
  damage(life.zone, nobody(p.level), p, { base: amount, coeff: 0, sure: true, school: 'physical', abil, kind: 'direct' });
}

/** Has what he stood on let go of him? Then it costs what is written there. */
function priceOf(life: DungeonLife, sheet: number): number | null {
  const { lifts } = life.def, l = lifts?.[sheet - liftSheet(life.def, 0)]; return l?.costs !== undefined && !liftHolds(life.def, l, life, life.zone.now) ? l.costs : null;
}

export function runFalls(life: DungeonLife): void {
  if (!life.zone.collision.floors) return;
  const { zone, def } = life, falls = def.falls ?? FALLS;
  for (const p of zone.players.values()) {
    const m = p.move; let f = feet.get(p); if (!f) feet.set(p, f = { x: m.x, y: m.y, z: m.z, top: null, sheet: 0, price: null, firm: { x: m.x, z: m.z, yaw: m.yaw }, sunk: null });
    // Set down somewhere else since: that was no fall.
    const leapt = Math.abs(trueDx(m.x, f.x)) + Math.abs(m.y - f.y) + Math.abs(m.z - f.z) > MOVED_M; f.x = m.x; f.y = m.y; f.z = m.z;
    if (p.state === 'dead' || leapt || p.aboard) { f.top = null; f.sunk = null; continue; }
    if (f.sunk) {
      if (zone.now < f.sunk.at) continue;
      const d = def.deeps!.find((q) => q.id === f!.sunk!.id)!, to = d.back && d.back !== 'edge' ? def.marks[d.back]! : f.firm;
      f.sunk = null; f.top = null;
      // Out of it again by himself: somebody who only walked by the edge of it.
      if (deepAt(life, m.x, m.y, m.z)?.id !== d.id) continue;
      teleportPlayer(zone, p, to.x, to.z, 'yaw' in to ? to.yaw ?? m.yaw : m.yaw); hurt(life, p, d.hurt, 'deep');
      continue;
    }
    const d = def.deeps?.length ? deepAt(life, m.x, m.y, m.z) : undefined;
    if (d) { f.sunk = { at: zone.now + (d.ms ?? BACK_MS), id: d.id }; continue; }
    if (!m.grounded && zone.collision.vents?.(m.x, m.y, m.z)) { f.top = m.y; continue; }
    if (!m.grounded) { if (f.top === null) f.price = priceOf(life, f.sheet); f.top = Math.max(f.top ?? m.y, m.y); continue; }
    f.sheet = sheetOf(m.x);
    if (f.top !== null) { const down = f.top - m.y - falls.free; f.top = null; if (f.price !== null) hurt(life, p, f.price, 'fall'); else if (down > 0) hurt(life, p, Math.min(falls.most, down * falls.per), 'fall'); }
    if (zone.tick % 4 === p.id % 4 && m.dashT <= 0 && !m.on && isFirm(life, m.x, m.z) && !deepAt(life, m.x, m.y, m.z, true)) f.firm = { x: m.x, z: m.z, yaw: m.yaw };
  }
  if (!def.deeps?.length || zone.tick % 10 !== 0) return;
  // Whoever has been pushed over goes home, and nobody has beaten him.
  for (const e of zone.enemies.values()) if (e.state !== 'dead' && deepAt(life, e.move.x, e.move.y, e.move.z) && !deepAt(life, e.home.x, zone.collision.height(e.home.x, e.home.z), e.home.z)) sendHome(life, e);
}
function sendHome(life: DungeonLife, e: EnemyEntity): void {
  const m = e.move; m.x = e.home.x; m.z = e.home.z; m.y = life.zone.collision.height(m.x, m.z); m.vx = m.vy = m.vz = m.dashT = 0; m.grounded = true; m.on = false;
  life.zone.grid.update(e);
}
/** A rope, a ladder, a crane: whoever has used it is at the other end. */
export function lead(life: DungeonLife, p: PlayerEntity, f: FixtureDef): void {
  const to = f.leads ? life.def.marks[f.leads] : undefined; if (!to) return;
  const g = feet.get(p); if (g) { g.top = null; g.sunk = null; g.firm = { x: to.x, z: to.z, yaw: to.yaw ?? 0 }; }
  teleportPlayer(life.zone, p, to.x, to.z, to.yaw ?? p.move.yaw);
}

import { onRide, rideOver, trueDx, type FixtureDef, type OnRide, type RideDef, type WireRide } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { lead } from './falls.ts';
import type { DungeonLife } from './life.ts';
import { happen } from './script.ts';

/** Being carried somewhere: boats, baskets, lines (shared/dungeons/rides.ts). Nobody strikes whoever is on one, and he strikes nobody. */
const COMPANY_M = 4;

/** Somebody has got on. If it waits before it casts off, whoever stands beside it by then comes along. */
export function board(life: DungeonLife, p: PlayerEntity, f: FixtureDef): void {
  const from = life.zone.now + (f.rides!.boards ?? 0);
  for (const r of life.riders.values()) if (r.fixture === f.id && r.from > life.zone.now) return;
  sit(life, p, { fixture: f.id, from, seat: 0 });
}
const sit = (life: DungeonLife, p: PlayerEntity, w: WireRide): void => { life.riders.set(p.id, w); p.aboard = true; life.version++; };
export const getsOff = (life: DungeonLife, p: PlayerEntity): void => { if (life.riders.delete(p.id)) life.version++; p.aboard = false; };
const at: OnRide = { x: 0, y: 0, z: 0, yaw: 0 };
/** Beside him who has got on, or where he got on: the boat may lie further down than the quay is wide. */
const beside = (q: PlayerEntity, x: number, z: number, y: number): boolean => Math.hypot(trueDx(x, q.move.x), q.move.z - z) < COMPANY_M && Math.abs(q.move.y - y) < COMPANY_M;
export function runRides(life: DungeonLife): void {
  if (life.riders.size === 0) return;
  const { zone, def } = life;
  for (const [id, w] of [...life.riders]) {
    const p = zone.players.get(id), f = def.fixtures.find((q) => q.id === w.fixture)!, r = f.rides!;
    if (!p) { life.riders.delete(id); life.version++; continue; }
    if (p.state === 'dead') { getsOff(life, p); continue; }
    if (w.seat === 0 && r.boards && zone.now >= w.from && zone.now - w.from < 50) {
      let seat = 0; for (const q of zone.players.values()) if (q !== p && q.state !== 'dead' && !life.riders.has(q.id) && (beside(q, p.move.x, p.move.z, p.move.y) || beside(q, f.x, f.z, zone.collision.height(f.x, f.z)))) sit(life, q, { ...w, seat: ++seat });
    }
    if (rideOver(r, w, zone.now)) { getsOff(life, p); lead(life, p, f); happen(life, `ride:${f.id}`, null, true); continue; }
    seatOn(life, p, r, w);
  }
}
/** Where the time has him. */
function seatOn(life: DungeonLife, p: PlayerEntity, r: RideDef, w: WireRide): void {
  const m = p.move; onRide(r, w, life.zone.now, at); m.x = at.x; m.y = at.y; m.z = at.z; m.vx = m.vy = m.vz = m.dashT = 0; m.grounded = false; m.on = false;
}

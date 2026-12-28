import type { DungeonGround, RoomDef } from '@frontier/shared';
import type { Look } from '../looks/types.ts';
import { mixLay, type Lay } from '../mesh.ts';
import { boardLintel, boardWall } from './boards.ts';
import { clamp, dice } from './dice.ts';
import type { V3 } from './field.ts';
import { arch, ashlar, course, dressed, PANES, pierced, STONES, trimmed, window, type Opening, type Stone } from './gothic.ts';
import { niche } from './hall.ts';
import type { Mason } from './mason.ts';
import { depthOf, on, sheet, type Sheet } from './sheet.ts';

/**
 * Houses out of the plan alone: every wall of the data with an inside and an outside, windows where there is air behind it, a passage where one goes
 * through, and over it all a roof whose height is its distance to the walls. So a room of any outline has one, and none is a box with a lid.
 */
type Tier = DungeonGround['tiers'][number];
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
export interface RoomsPlan { stone: Stone; /** Rooms with something right before their walls: no windows. */ blind?: ReadonlySet<string>; /** Is there open air at a place behind a wall. */ outside: (x: number, y: number, z: number) => boolean; roomOf: (id: string) => RoomDef; tiers: readonly Tier[]; /** Left open for something that is let into the wall. */ openings?: Look['openings']; capped?: Look['capped']; /** Left to somebody else. */ bare: ReadonlySet<string>; /** Rooms with walls of boards; all others have theirs of stone. */ timber?: ReadonlySet<string>; seed: number }
/** The floor at its two ends, asked a hand's breadth inside the room: right in a corner there may be none, and then it would reach down into the deep. */
export function footed(t: Tier): Tier['walls'][number][] {
  return t.walls.map((w) => {
    const l = Math.hypot(w.bx - w.ax, w.bz - w.az) || 1, e = Math.min(0.2, l / 3), ux = ((w.bx - w.ax) / l) * e, uz = ((w.bz - w.az) / l) * e, a = t.at(w.ax + ux + w.nx * 0.12, w.az + uz + w.nz * 0.12), b = t.at(w.bx - ux + w.nx * 0.12, w.bz - uz + w.nz * 0.12), ya = a?.y ?? b?.y ?? Math.max(w.ya, w.yb), yb = b?.y ?? ya;
    return { ...w, ya, yb };
  });
}
/** Up to where a wall is built. Under the open sky it is as high as a wall is, not as the sky; along a passage that climbs it climbs with it. */
export const wallTop = (w: Tier['walls'][number], room: RoomDef, seed: number): number => { const floor = Math.max(w.ya, w.yb); return room.roof !== 'water' && room.roof !== 'open' ? Math.max(room.top, floor + 3.8) : Math.min(room.top, floor + 4.4 + 1.6 * dice(Math.round(w.ax), Math.round(w.az), seed, 9)); };
/** So thick may it be: up to where the next room begins. */
export const wallDeep = (tiers: readonly Tier[], w: Tier['walls'][number]): number => {
  const y = Math.max(w.ya, w.yb); let deep = 0.9;
  for (const k of [0.15, 0.5, 0.85]) { const x = w.ax + (w.bx - w.ax) * k, z = w.az + (w.bz - w.az) * k; for (let d = 0.1; d < deep; d += 0.1) if (tiers.some((t) => { const s = t.at(x - w.nx * d, z - w.nz * d); return s !== null && Math.abs(s.y - y) < 4; })) { deep = d - 0.04; break; } }
  return deep;
};
/** Whatever stone there was when something had to be mended. */
const WORN: Stone = { pale: '#7d7768', dark: '#58544a', trim: '#8a8371' };
/** What four hundred years have done to a wall: a door that was walled up in another stone, a patch, holes where the scaffold stood, a tie of iron, somebody in a niche. In the frame of the wall; `free`: nothing else is at this place. */
function lived(m: Mason, long: number, floor: number, high: number, s: Stone, seed: number, free: (x: number, half: number) => boolean): void {
  const n = Math.floor(long / 6.5), others = [STONES.ash, WORN, STONES.sand].filter((o) => o !== s); if (n < 1 || high < 3.2) return;
  for (let i = 0; i < n; i++) {
    const d = (a: number): number => dice(i, a, seed, 71), x = ((i + 0.3 + 0.4 * d(1)) * long) / n, o = others[Math.floor(d(2) * others.length)]!, what = d(3);
    if (what < 0.24 && free(x, 1.3)) {
      const half = 0.75 + 0.35 * d(4), q: Opening = { x, half, sill: floor, spring: floor + 1.7 + 0.4 * d(5), rise: half * 1.25 }, line = arch(half, q.rise, 5); dressed(m, q, s, { rolls: 1, hood: d(6) > 0.5, r: 0.12, n: 5, foot: true });
      for (let k = 0; k + 1 < line.length; k++) { const [ax, ay] = line[k + 1]!, [bx, by] = line[k]!; m.quad([x + ax, floor, 0.03], [x + bx, floor, 0.03], [x + bx, q.spring + by, 0.03], [x + ax, q.spring + ay, 0.03], ashlar(o, x + k, seed, 0.9), { plain: true }); }
    } else if (what < 0.5 && !m.plain && free(x, 1.6)) {
      // A patch: a few courses of whatever stone there was, none as long as the next.
      const y0 = floor + (high - 1.8) * d(4), rows = 3 + Math.floor(3 * d(5)); for (let k = 0; k < rows; k++) { const w = 0.6 + 1.1 * dice(i, k, seed, 72), at = x + 0.7 * (dice(i, k, seed, 73) - 0.5); m.quad([at - w, y0 + k * 0.36, 0.022], [at + w, y0 + k * 0.36, 0.022], [at + w, y0 + k * 0.36 + 0.36, 0.022], [at - w, y0 + k * 0.36 + 0.36, 0.022], ashlar(o, x + k * 3, seed, 0.95), { plain: true }); }
    } else if (what < 0.64 && high > 3.8 && free(x, 0.8)) niche(m, x, floor + 1.5, Math.min(2.1, high * 0.42), 0.46, s, seed + i, 0.45);
    else if (what < 0.78 && !m.plain && high > 4.4 && free(x, 0.7)) { const y = floor + high * 0.7, iron = mixLay('#2c2a29', '#4a3022', d(4), 0.9, 'metal', L); m.beam([x - 0.42, y - 0.42, 0.06], [x + 0.42, y + 0.42, 0.06], 0.11, 0.07, iron); m.beam([x - 0.42, y + 0.42, 0.06], [x + 0.42, y - 0.42, 0.06], 0.11, 0.07, iron); m.box(x - 0.1, y - 0.1, 0, x + 0.1, y + 0.1, 0.13, iron, 'b'); }
  }
  // Holes of the scaffold, a man's height apart: nobody ever filled them in.
  if (!m.plain && long > 7 && high > 4 && dice(seed, 7, 9) > 0.4) { const dark = mixLay('#1c1a18', '#141312', 0.5, 0.5, 'mud', L), gap = 2.1 + 0.5 * dice(seed, 8, 9); for (let y = floor + 2.4; y < floor + high - 0.8; y += 1.9) for (let x = gap * 0.6; x < long - 0.4; x += gap) if (dice(Math.round(x * 5), Math.round(y * 5), seed, 74) > 0.3 && free(x, 0.2)) m.quad([x - 0.1, y, 0.012], [x + 0.1, y, 0.012], [x + 0.1, y + 0.2, 0.012], [x - 0.1, y + 0.2, 0.012], dark, { plain: true }); }
}
export const lintelTop = (l: Tier['lintels'][number], room: RoomDef): number => (room.roof === 'water' || room.roof === 'open' ? Math.min(l.top, l.from + 1.6) : l.top);
export function houseWalls(m: Mason, t: Tier, p: RoomsPlan): void {
  const s = p.stone;
  for (const w of footed(t)) {
    if (w.kind !== 'wall' || p.bare.has(w.room)) continue;
    const long = Math.hypot(w.bx - w.ax, w.bz - w.az), room = p.roomOf(w.room), indoors = room.roof !== 'water' && room.roof !== 'open'; if (long < 0.05) continue;
    const right = ((w.bx - w.ax) * w.nz - (w.bz - w.az) * w.nx) > 0, ox = right ? w.ax : w.bx, oz = right ? w.az : w.bz, ya = right ? w.ya : w.yb, yb = right ? w.yb : w.ya, floor = Math.max(ya, yb), cx = (w.ax + w.bx) / 2, cz = (w.az + w.bz) / 2, cap = indoors ? undefined : p.capped?.find((q) => Math.hypot(q.x - cx, q.z - cz) < q.r), top = Math.min(wallTop(w, room, p.seed), cap?.top ?? Infinity), high = top - floor, open = p.outside(cx - w.nx * 2.6, floor, cz - w.nz * 2.6), key = Math.round(cx * 7), key2 = Math.round(cz * 7);
    if (high < 0.6) continue;
    if (p.timber?.has(w.room)) { m.at(ox, 0, oz, Math.atan2(w.nx, w.nz), () => boardWall(m, { long, y0: Math.min(ya, yb) - 0.4, floor, top, thick: open ? 0.5 : Math.min(0.5, wallDeep(p.tiers, w)), open, windows: indoors && !p.blind?.has(w.room), seed: key * 31 + key2 })); continue; }
    m.at(ox, 0, oz, Math.atan2(w.nx, w.nz), () => {
      const n = indoors && open && !p.blind?.has(w.room) && long > 2.6 && high > 3.4 ? Math.max(1, Math.round(long / 4.4)) : 0, gap = long / Math.max(1, n), tall = high > 14, list: Opening[] = [];
      for (let i = 0; i < n; i++) { if (dice(key, key2, i, p.seed) > 0.86) continue; const half = Math.min(gap * 0.24, tall ? 1.15 : 0.8); list.push({ x: (i + 0.5) * gap, half, sill: floor + high * (tall ? 0.18 : 0.34), spring: floor + high * 0.66, rise: half * 1.5 }); }
      // Something of the look's own is let into it here.
      const ex = (right ? w.bx - w.ax : w.ax - w.bx) / long, ez = (right ? w.bz - w.az : w.az - w.bz) / long, let1 = (p.openings ?? []).flatMap((q): Opening[] => { const x = (q.x - ox) * ex + (q.z - oz) * ez, off = Math.abs((q.x - ox) * ez - (q.z - oz) * ex); return off < 0.6 && x > q.half && x < long - q.half && q.sill > Math.min(ya, yb) - 1 && q.spring < top ? [{ x, half: q.half, sill: q.sill, spring: q.spring, rise: q.rise }] : []; }), all = [...list, ...let1];
      const y0 = Math.min(ya, yb) - 0.4, thick = open ? 0.9 : wallDeep(p.tiers, w);
      pierced(m, 0, long, y0, top, all, thick, s, { n: 5, splay: Math.min(0.15, thick * 0.2) });
      for (const [i, q] of list.entries()) { dressed(m, q, s, { rolls: 1, hood: tall, r: 0.11, n: 5, foot: true }); window(m, q, -0.6, s, dice(key, i, key2, 4) > 0.3 ? PANES.warm! : PANES.dead!, key + i, { lights: tall ? 2 : 1 }); }
      if (long > 1.4 && high > 3 && !let1.length) { course(m, 0, long, floor + Math.min(1.1, high * 0.2), s, 0.24, 0.12); if (high > 6) course(m, 0, long, floor + high * 0.78, s, 0.34, 0.2); }
      lived(m, long, floor, high, s, key * 31 + key2, (x, half) => x > half && x < long - half && all.every((q) => Math.abs(q.x - x) > q.half + half + 0.3));
      if (!indoors && !m.plain && long > 0.8) {
        // Under the sky it wears a coping, and where a stone of that has gone the wet gets in.
        const n = Math.max(1, Math.round(long / 1.15)); for (let i = 0; i < n; i++) { const q = dice(key + i, key2, 5); if (q > 0.9) continue; const a = (i / n) * long, b = ((i + 1) / n) * long, tip = 0.05 * q; m.box(a + 0.012, top - 0.05, -thick - 0.1, b - 0.012, top + 0.17 + tip, 0.1, trimmed(s, q), 'b'); }
      }
      if (!open) { m.quad([0, top, 0], [long, top, 0], [long, top, -thick], [0, top, -thick], trimmed(s, 0.5)); return; }
      // From outside: down to whatever it stands on, a foot, a course under the eaves, a buttress now and then.
      m.at(long, 0, -thick, Math.PI, () => {
        pierced(m, 0, long, y0 - 5, top, list.map((q) => ({ ...q, x: long - q.x })), 0.3, s, { n: 5 }); for (const q of list) dressed(m, { ...q, x: long - q.x }, s, { rolls: 1, hood: true, r: 0.13, n: 5, foot: true });
        course(m, 0, long, floor - 0.2, s, 0.5, 0.3); course(m, 0, long, top - 0.5, s, 0.5, 0.36);
        for (let i = 0; i <= n && long > 4; i++) { const x = Math.max(0.5, Math.min(long - 0.5, i * gap)), up = floor + high * 0.74; m.box(x - 0.48, y0 - 5, 0, x + 0.48, up, 1.15, ashlar(s, x + key, 3), 'bkt'); m.quad([x - 0.55, up - 0.1, 1.25], [x + 0.55, up - 0.1, 1.25], [x + 0.55, up + 1.3, 0], [x - 0.55, up + 1.3, 0], trimmed(s, 0.4)); }
      });
      m.quad([0, top, 0], [long, top, 0], [long, top, -thick], [0, top, -thick], trimmed(s, 0.5));
    });
  }
  // Over a way through into something lower the wall goes on.
  for (const l of t.lintels) {
    // Nothing goes on over the way from one place under the sky into another.
    if (p.bare.has(l.room) || [l.room, l.to].every((id) => { const r = p.roomOf(id).roof; return r === 'water' || r === 'open'; })) continue; const long = Math.hypot(l.bx - l.ax, l.bz - l.az), right = ((l.bx - l.ax) * l.nz - (l.bz - l.az) * l.nx) > 0, top = lintelTop(l, p.roomOf(l.room)); if (long < 0.1 || top - l.from < 0.3) continue;
    if (p.timber?.has(l.room)) { m.at(right ? l.ax : l.bx, 0, right ? l.az : l.bz, Math.atan2(l.nx, l.nz), () => boardLintel(m, long, l.from, top, 0.5, Math.round(l.ax * 7) * 31 + Math.round(l.az * 7))); continue; }
    m.at(right ? l.ax : l.bx, 0, right ? l.az : l.bz, Math.atan2(l.nx, l.nz), () => { m.quad([0, l.from, 0], [long, l.from, 0], [long, top, 0], [0, top, 0], ashlar(s, l.ax, l.from), { plain: true }); m.quad([long, l.from, -0.9], [0, l.from, -0.9], [0, top, -0.9], [long, top, -0.9], ashlar(s, l.ax, l.top), { plain: true }); m.quad([0, l.from, -0.9], [long, l.from, -0.9], [long, l.from, 0], [0, l.from, 0], trimmed(s, 0.6)); dressed(m, { x: long / 2, half: long / 2 - 0.05, sill: l.from - 1, spring: l.from - 0.1, rise: 0.4 }, s, { rolls: 1, r: 0.14, n: 4 }); });
  }
}
/** The vault over a room, on the part of the plan it lies in: how high it hangs at a place. Null where it has none, or climbs. */
export interface Vault { readonly y: (x: number, z: number) => number; readonly like: Sheet; readonly mask: Uint8Array; readonly d: Sheet; readonly hi: number }
export function vaultOver(t: Tier, r: RoomDef): Vault | null {
  if (r.roof !== 'vault' && r.roof !== 'barrel') return null;
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity; for (const p of t.pieces) if (p.room === r.id) for (const [x, z] of p.shape) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); } if (bx1 < bx0) return null;
  const like = sheet(Math.floor(bx0) - 4, Math.floor(bz0) - 4, Math.ceil(bx1) + 4, Math.ceil(bz1) + 4, 1), mask = new Uint8Array(like.v.length); let lo = Infinity, hi = -Infinity, any = 0;
  for (let k = 0; k < mask.length; k++) { const a = t.at(like.x0 + (k % like.cols) * like.cell, like.z0 + Math.floor(k / like.cols) * like.cell); if (a?.room.id !== r.id) continue; mask[k] = 1; any++; lo = Math.min(lo, a.y); hi = Math.max(hi, a.y); }
  if (!any || hi - lo > 3.5) return null;
  const d = depthOf(like, mask); let wide = 0; for (const v of d.v) wide = Math.max(wide, v);
  const rise = Math.min((r.top - hi) * 0.5, wide * 1.05, 5), run = Math.max(0.6, Math.min(wide, rise * 1.5));
  return { like, mask, d, hi, y: (x, z) => { const q = clamp(on(d, x, z) / run); return r.top - rise + rise * Math.sqrt(1 - (1 - q) ** 2); } };
}
/**
 * What one sees when one looks up in a masonry room: a vault that rises from its walls whatever outline it has, with ribs across.
 * Where the way climbs through several storeys there is rock overhead instead.
 */
export function houseVaults(m: Mason, t: Tier, rooms: readonly RoomDef[], bare: ReadonlySet<string>, s: Stone, seed: number): void {
  for (const r of rooms) {
    const over = bare.has(r.id) ? null : vaultOver(t, r); if (!over) continue;
    const { like, mask, d, hi, y } = over, e = m.plain ? 2 : 1;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let k = 0; k < mask.length; k++) if (mask[k]) { const x = like.x0 + (k % like.cols) * like.cell, z = like.z0 + Math.floor(k / like.cols) * like.cell; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let x = x0 - 2; x < x1 + 2; x += e) for (let z = z0 - 2; z < z1 + 2; z += e) {
      if (Math.max(on(d, x, z), on(d, x + e, z), on(d, x, z + e), on(d, x + e, z + e)) < -0.4) continue;
      const A: V3 = [x, y(x, z), z], B: V3 = [x + e, y(x + e, z), z], C: V3 = [x + e, y(x + e, z + e), z + e], D: V3 = [x, y(x, z + e), z + e], l = ashlar(s, x, z, 0.92);
      if (Math.abs(A[1] - C[1]) < Math.abs(B[1] - D[1])) { m.facet(A, B, C, l); m.facet(A, C, D, l); } else { m.facet(A, B, D, l); m.facet(B, C, D, l); }
    }
    // Ribs run the short way across and die into the walls.
    const alongX = x1 - x0 > z1 - z0, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, b0 = alongX ? z0 : x0, b1 = alongX ? z1 : x1, n = Math.max(1, Math.round((a1 - a0) / 4.6)); if (r.top - hi < 3) continue;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.5) / n) * (a1 - a0), P = (b: number): V3 => (alongX ? [a, y(a, b) + 0.02, b] : [b, y(b, a) + 0.02, a]), D = (b: number): number => (alongX ? on(d, a, b) : on(d, b, a)); let line: V3[] = [];
      const lay = (): void => { if (line.length > 2) m.draw(line, alongX ? [1, 0, 0] : [0, 0, -1], [[-0.24, 0.05], [-0.2, -0.3], [0.2, -0.3], [0.24, 0.05]], trimmed(s, dice(i, 3, seed))); line = []; };
      for (let b = b0 - 1; b <= b1 + 1; b += m.plain ? 1.6 : 0.6) if (D(b) > -0.2) line.push(P(b)); else lay();
      lay();
    }
  }
}
/** Roofs. `deep`: metres to the walls, over the rooms this is about. */
export function houseRoofs(m: Mason, deep: Sheet, roomAt: (x: number, z: number) => RoomDef, seed: number, bare: ReadonlySet<string>, seen: (x: number, z: number) => boolean): void {
  const e = m.plain ? 2 : 1, eave = 1.3, steep = 1.15, y = (r: RoomDef, d: number): number => r.top + (d + eave) * steep * (d < 4 ? 1 : 1 - (d - 4) * 0.035) - eave * steep + 0.1;
  for (let j = 0; j * e < deep.rows - 1; j++) for (let i = 0; i * e < deep.cols - 1; i++) {
    const x = deep.x0 + i * e, z = deep.z0 + j * e, d = on(deep, x + e / 2, z + e / 2); if (d < -eave - 0.4 || !seen(x, z)) continue;
    const r = roomAt(x + e / 2, z + e / 2); if (bare.has(r.id) || (r.roof !== 'timber' && r.roof !== 'vault' && r.roof !== 'barrel') || dice(i >> 1, j >> 1, seed, 3) > 0.985) continue;
    /* Over a narrow way its eaves would hang down before its own mouth. */ const over = r.roof === 'barrel' ? 0.35 : eave; if (d < -over - 0.4) continue;
    const at = (dx: number, dz: number, down = 0): V3 => { const q = Math.max(-over, on(deep, x + dx, z + dz)); return [x + dx, y(r, q) - down, z + dz]; }, A = at(0, 0), B = at(e, 0), C = at(e, e), D = at(0, e), l = mixLay('#4c5458', '#343b40', dice(i, j, seed), 0.8 + 0.3 * dice(i, j, seed, 2), 'slate', L);
    // Cut so that hips and ridges run along the cut.
    if (Math.abs(A[1] - C[1]) < Math.abs(B[1] - D[1])) { m.facet(A, D, C, l); m.facet(A, C, B, l); } else { m.facet(A, D, B, l); m.facet(D, C, B, l); }
    m.quad(at(0, 0, 0.35), at(e, 0, 0.35), at(e, e, 0.35), at(0, e, 0.35), mixLay('#4b3a2b', '#2e241b', dice(i, 5, seed), 0.75, 'timber', L), { pane: 9, plain: true });
  }
}

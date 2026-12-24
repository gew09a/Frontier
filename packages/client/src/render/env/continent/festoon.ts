import { FOOTPRINTS, contHeight, contRoadDistance, realmHomes, type Home, type StructureKind } from '@frontier/shared';

/**
 * What people hang on their houses once a roof is on: tubs by the door, something green up a corner, flags from one front to
 * the one across the street, washing over the lane. None of it is in anybody's way, so nobody but the picture knows of it.
 * It follows from where the houses stand, and is the same for everybody.
 */
export interface Hanging { kind: Trim; look: number; x: number; y: number; z: number; yaw: number; s: number }
type Trim = 'planter' | 'ivy' | 'bunting' | 'washing';
const PROUD: ReadonlySet<StructureKind> = new Set(['townhouse', 'fine_house', 'inn', 'guildhall', 'store', 'cottage']);
/** Fronts high enough for a line of flags a cart can pass under. */
const TALL: ReadonlySet<StructureKind> = new Set(['townhouse', 'fine_house', 'inn', 'guildhall', 'store']);
/** As the models are made: from end to end at size one. */
const LINE = 12.4;

const at = (h: Home, u: number, v: number): [number, number] => { const { s } = h, c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = u * s.s; return [s.x + x * c + v * n, s.z - x * n + v * c]; };
const facingOut = (h: Home): [number, number] => [Math.sin(h.s.yaw), Math.cos(h.s.yaw)];
/** The front straight across the street, if there is one. Of the two, only one of them hangs the line. */
function across(h: Home): Home | null {
  const [fx, fz] = facingOut(h); let best: Home | null = null, near = 21;
  for (const o of realmHomes()) {
    const dx = o.s.x - h.s.x, dz = o.s.z - h.s.z, d = Math.hypot(dx, dz); if (o === h || d > near || d < 8) continue;
    const [ox, oz] = facingOut(o); if ((dx * fx + dz * fz) / d < 0.86 || ox * fx + oz * fz > -0.6 || !PROUD.has(o.s.kind)) continue;
    best = o; near = d;
  }
  return best;
}
function line(kind: Trim, look: number, a: readonly [number, number], b: readonly [number, number]): Hanging {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
  // It hangs from two walls, and between them the street may lie lower or higher than either.
  return { kind, look, x, z, y: Math.max(contHeight(x, z), (contHeight(a[0], a[1]) + contHeight(b[0], b[1])) / 2), yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), s: Math.hypot(b[0] - a[0], b[1] - a[1]) / LINE };
}

export function hangingsOf(h: Home): Hanging[] {
  const { s, front } = h, dice = (n: number): number => ((s.seed >> n) % 97) / 97, out: Hanging[] = [], f = FOOTPRINTS[s.kind], hx = f.k === 'box' ? f.hx : 3, [door, w] = h.room.door;
  if (!PROUD.has(s.kind)) return out;
  // A tub on the side of the door where there is no step in the way.
  if (h.drop < 0.3 && s.kind !== 'store' && dice(3) < 0.62) { const u = door + (door > 0 ? -1 : 1) * (w / 2 + 0.62), [x, z] = at(h, u, (s.kind === 'inn' ? 4.4 : front) + 0.42); out.push({ kind: 'planter', look: Math.floor(dice(5) * 3), x, y: contHeight(x, z), z, yaw: s.yaw, s: 0.92 }); }
  if (dice(4) < 0.34 && s.kind !== 'inn') { const u = (door > 0 ? -1 : 1) * (hx - 0.55), [x, z] = at(h, u, front + 0.04); out.push({ kind: 'ivy', look: Math.floor(dice(6) * 2), x, y: h.y, z, yaw: s.yaw, s: s.kind === 'cottage' ? 0.62 : 0.9 }); }
  const o = across(h);
  if (o && (s.x < o.s.x || across(o) !== h) && contRoadDistance((s.x + o.s.x) / 2, (s.z + o.s.z) / 2) < 5) {
    const both = TALL.has(s.kind) && TALL.has(o.s.kind); if (both || dice(7) < 0.4) { const l = line(both ? 'bunting' : 'washing', Math.floor(dice(8) * 2), at(h, 0.4, front), at(o, -0.4, o.front)); if (l.s > 0.45 && l.s < 1.3) out.push(l); }
  }
  return out;
}

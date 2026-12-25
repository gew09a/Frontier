import { cos, hypot, sin } from '../exact.ts';
import { contHeight } from '../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { corner, groundUnder, type Pt, type Rect } from './before/ground.ts';

export interface Placed extends Structure {
  /** Height of its floor; a house on a slope stands above some of the ground and in the rest. */
  y: number;
  /** Metres of footing from the floor down to the lowest ground under it. 0: it needs none. */
  foot: number;
  /** Metres of paving under it, if it only stands there. */
  up?: number;
  /** Rise per metre along its own x and z: walls, fences and fields lie on the ground as it is. */
  lean: number; tilt: number;
  /** One can go in (open.ts). */
  open?: true;
  /** Stays the same as long as this very thing stands there. */
  key: string;
}
export interface Door extends Pt { key: string }

/** Lot coordinates to the world: x to the right of the front, z towards the street. */
export const inLot = (l: Rect, x: number, z: number): Pt => { const s = sin(l.yaw), c = cos(l.yaw); return { x: l.x + x * c + z * s, z: l.z - x * s + z * c }; };
/** Half the width and half the depth of what stands somewhere. */
export function halfOf(kind: StructureKind): { hx: number; hz: number } {
  const f = FOOTPRINTS[kind];
  return f.k === 'box' ? { hx: f.hx, hz: f.hz } : f.k === 'circle' ? { hx: f.r, hz: f.r } : f.k === 'gate' ? { hx: f.hx, hz: f.hz } : { hx: 2, hz: 2 };
}

/** Puts things on the ground of one place, one after the other. */
export class Layer {
  readonly out: Placed[] = [];
  readonly doors: Door[] = [];
  private readonly id: string;
  /** Which houses stand open here. They need a floor no ground looks through; the others may sit a little into the hill. */
  private readonly opens: (kind: StructureKind) => boolean;
  constructor(id: string, opens: (kind: StructureKind) => boolean = () => false) { this.id = id; this.opens = opens; }
  /** On the ground as it is at that spot. The seed follows from the name, so a thing looks the same at every stage. */
  put(kind: StructureKind, key: string, x: number, z: number, yaw = 0, s = 1, more: Partial<Placed> = {}): void {
    this.out.push({ kind, x, z, yaw, s, seed: hashString(`${this.id}:${key}`) % 1_000_000_007, y: more.y ?? contHeight(x, z), foot: 0, lean: 0, tilt: 0, key: `${kind}:${key}`, ...more });
  }
  /** Lying along the ground, `hx` and `hz` to both sides. */
  lay(kind: StructureKind, key: string, x: number, z: number, yaw: number, hx: number, hz: number, s = 1, seed?: number): void {
    const dice = seed === undefined ? {} : { seed };
    const sn = sin(yaw), cs = cos(yaw), a = contHeight(x - cs * hx, z + sn * hx), b = contHeight(x + cs * hx, z - sn * hx), m = contHeight(x, z);
    if (hz === 0) return this.put(kind, key, x, z, yaw, s, { ...dice, y: ((a + b) / 2) * 0.7 + m * 0.3, lean: (b - a) / (2 * hx) });
    const c = contHeight(x - sn * hz, z - cs * hz), d = contHeight(x + sn * hz, z + cs * hz);
    this.put(kind, key, x, z, yaw, s, { ...dice, y: (a + b + c + d + 2 * m) / 6, lean: (b - a) / (2 * hx), tilt: (d - c) / (2 * hz) });
  }
  /** A house with a door: a level floor, a footing down to the lowest ground, steps where the door ends up above the street. */
  house(kind: StructureKind, key: string, x: number, z: number, yaw: number, door = true, more: Partial<Placed> & { /** Metres from the middle of its front to the door. */ side?: number } = {}): Pt {
    const { side = 0, ...rest } = more, box = { x, z, yaw, ...halfOf(kind) }, g = groundUnder(box), open = door && (rest.open ?? this.opens(kind)), floor = Math.max(g.door, open ? g.hi : g.hi - 0.85) + 0.04, front = corner(box, side / box.hx, 1), s = sin(yaw), c = cos(yaw), up = floor - contHeight(front.x + s * 0.9, front.z + c * 0.9);
    this.put(kind, key, x, z, yaw, 1, { ...rest, y: floor, foot: Math.max(0, floor - g.lo + 0.35), ...(open ? { open: true as const } : {}) });
    if (door) {
      this.doors.push({ x: front.x + s * 0.95, z: front.z + c * 0.95, key: `${kind}:${key}` });
      if (up > 0.3) this.put('steps', key, front.x, front.z, yaw, 1, { y: floor, foot: up });
    }
    return { x: front.x + s * 0.95, z: front.z + c * 0.95 };
  }
  /** Nothing solid within `r` of a spot. */
  clear(x: number, z: number, r: number): boolean {
    for (const o of this.out) {
      const f = FOOTPRINTS[o.kind];
      if (f.k === 'none') continue;
      if (f.k === 'circle') { if (hypot(o.x - x, o.z - z) < f.r * o.s + r) return false; continue; }
      const c = cos(o.yaw), s = sin(o.yaw), dx = x - o.x, dz = z - o.z;
      if (Math.abs(dx * c - dz * s) < f.hx * o.s + r && Math.abs(dx * s + dz * c) < f.hz + r) return false;
    }
    return true;
  }
}

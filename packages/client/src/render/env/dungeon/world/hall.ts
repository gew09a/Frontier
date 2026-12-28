import { chance, mixLay, stain, type Lay } from '../mesh.ts';
import { clamp, dice, rolls, swell } from './dice.ts';
import type { V3 } from './field.ts';
import { archHeight, arch, ashlar, course, dressed, PANES, pier, pierced, rose, rubble, trimmed, vault, vaultHeight, window, type Glass, type Opening, type Stone, type VaultBay } from './gothic.ts';
import type { Mason } from './mason.ts';

/**
 * A church, or whatever else is long and high and stands on two rows of piers. It begins at z = 0 and runs towards -z, its floor at y = 0. What one
 * walks round (the piers, the outer walls) follows from the plan alone, `standing` says where it is.
 */
export interface HallPlan {
  bays: number; bay: number;
  /** From the middle to the row of piers, and from there to the outer wall. */
  half: number; aisle: number;
  /** Heights: the course over the arcade, the one over the gallery, where the vault springs, its crown. */
  arcade: number; gallery: number; spring: number; top: number;
  stone: Stone; glass: Glass; low: Glass; seed: number;
  /** Where something has come through: place, how far round it, and up from which height the walls are gone as well. */
  fallen: readonly { x: number; z: number; r: number; walls?: number }[];
  /** Another width of the aisle in single bays: left, right. */ aisles?: readonly (readonly [number, number])[];
  /** On one side somebody walks along behind the outer wall, high up, and looks in: over this height it is open, up to that. */ loft?: { side: -1 | 1; sill: number; top: number };
  /** Ways through the outer wall, where a window would be: on which side, in which bay, how far from the middle of it (as one looks at it from inside). */ doors?: readonly { side: -1 | 1; bay: number; x: number; half: number; spring: number; rise: number }[];
  /** Bays (from, to) of which one sees the outside too, on the left and on the right. */
  bare?: { left: readonly [number, number]; right: readonly [number, number] };
}
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
const WOOD = ['#5b4630', '#3f3022'] as const, SLATE = ['#4c5458', '#363d42'] as const, LEAD = '#5a6468';
export const timber = (q: number, k = 1): Lay => mixLay(WOOD[0], WOOD[1], q, (0.8 + 0.3 * q) * k, 'timber', L);
const PIER = 1.15;
export const standing = (p: HallPlan): { x: number; z: number; r: number }[] => Array.from({ length: p.bays + 1 }, (_, i) => [-1, 1].map((s) => ({ x: s * p.half, z: -i * p.bay, r: PIER * 1.4 }))).flat();
/** Has the vault stayed over (x, z)? */
const goneAt = (p: HallPlan) => (x: number, z: number, more = 0): boolean => p.fallen.some((f) => Math.hypot(x - f.x, z - f.z) + (swell(x * 0.7, 3, z * 0.7, p.seed) - 0.5) * 3.4 + (dice(Math.round(x * 1.6), 1, Math.round(z * 1.6), p.seed) - 0.5) * 1.5 < f.r + more);

export function hall(m: Mason, p: HallPlan): void {
  const { half, bay, arcade, gallery, spring, top, stone: s } = p, gone = goneAt(p), low = arcade - 0.9, wide = (i: number, side: number): number => p.aisles?.[Math.min(p.bays - 1, Math.max(0, i))]?.[side < 0 ? 0 : 1] ?? p.aisle;
  for (let i = 0; i <= p.bays; i++) for (const side of [-1, 1]) {
    const z = -i * bay, x = side * half, end = i === 0 || i === p.bays;
    // Every fourth or so was made by somebody else: plain, eight-sided.
    m.loose = !end; pier(m, x, z, 0, arcade * 0.57, PIER, s, { shafts: 8, plain: !end && dice(i, side, p.seed, 1) > 0.78 }); m.loose = false;
    // The outer wall has half a pier for each of them.
    pier(m, side * (half + Math.min(wide(i, side), wide(i - 1, side))) - side * 0.1, z, 0, low * 0.6, 0.62, s, { shafts: 6 });
  }
  for (let i = 0; i < p.bays; i++) {
    const mz = -(i + 0.5) * bay, bayAt = (x0: number, x1: number, y: number, rise: number): VaultBay => ({ x0, x1, z0: -(i + 1) * bay, z1: -i * bay, spring: y, rise });
    const over: VaultBay = { ...bayAt(-half, half, spring, top - spring), gone };
    vault(m, over, s);
    for (const side of [-1, 1]) {
      const aisle = wide(i, side);
      // Its wall, seen from the middle.
      m.at(side * half, 0, mz, side > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
        const b = bay / 2, open: Opening = { x: 0, half: b - PIER * 0.78, sill: 0, spring: arcade * 0.57, rise: (b - PIER * 0.78) * 1.28 }, at = (lx: number): [number, number] => [side * half, mz + (side > 0 ? lx : -lx)], walls = Math.min(...p.fallen.filter((f) => f.walls !== undefined && Math.hypot(f.x - side * half, f.z - mz) < f.r + bay * 0.5).map((f) => f.walls!), Infinity);
        // Where the wall has come down with the vault its edge is a flight of broken courses.
        const broken = (lx: number): number => { const [wx, wz] = at(lx); return Math.min(...p.fallen.filter((f) => f.walls !== undefined).map((f) => f.walls! + Math.max(0, Math.hypot(wx - f.x, wz - f.z) - f.r * 0.7) * 2.2 + Math.floor(3 * dice(Math.round(wz * 1.1), side, p.seed, 3)) * 0.8), Infinity); };
        pierced(m, -b, b, arcade * 0.4, (x) => Math.min(arcade, broken(x)), [open], 1.5, s, { back: true, n: 9, torn: (x) => broken(x) < arcade });
        if (walls > arcade - 1) dressed(m, open, s, { rolls: 3, hood: true, r: 0.15, n: 9 });
        if (walls > arcade + 1) course(m, -b, b, arcade, s, 0.5, 0.34);
        // The gallery: three small arches before the dark.
        if (walls > gallery - 1 && gallery - arcade > 2.4) {
          const y0 = arcade + 0.5, tall = gallery - y0, w = (bay - 1.6) / 3, blind = dice(i, side, p.seed, 12) > 0.72;
          const small = [-1, 0, 1].map((k): Opening => ({ x: k * w, half: w * 0.4, sill: y0 + 0.25, spring: y0 + tall * 0.56, rise: w * 0.55 })).filter((_, k) => !blind || k === 1);
          pierced(m, -b, b, y0, (x) => Math.min(gallery, broken(x)), small, 0.55, s, { n: 4, torn: (x) => broken(x) < gallery });
          if (!m.plain) for (const o of small) { dressed(m, o, s, { rolls: 1, hood: true, r: 0.09, n: 4 }); for (const e of [-1, 1]) m.round(o.x + e * (o.half + 0.1), 0.05, [[0.2, o.sill], [0.12, o.sill + 0.2], [0.12, o.spring - 0.24], [0.22, o.spring]], 6, trimmed(s, 0.3)); }
          m.quad([-b, y0, -1.45], [b, y0, -1.45], [b, gallery, -1.45], [-b, gallery, -1.45], mixLay(s.dark, s.dark, 0, 0.34, 'brick', L), { plain: true });
          m.quad([-b, y0 + 0.02, 0], [b, y0 + 0.02, 0], [b, y0 + 0.02, -1.45], [-b, y0 + 0.02, -1.45], trimmed(s, 0.9, 0.5), { plain: true });
          course(m, -b, b, gallery, s, 0.44, 0.3);
        }
        // The windows above, and the wall round them up to where the vault meets it.
        const line = (lx: number): number => Math.min(vaultHeight({ x0: -b, x1: b, z0: -1, z1: 1, spring, rise: top - spring }, lx, 1) + 0.15, broken(lx)), high: Opening = { x: 0, half: bay * 0.24, sill: gallery + 1.3, spring: spring + (top - spring) * 0.36, rise: bay * 0.24 * 1.5 };
        if (broken(0) > gallery) {
          const holds = broken(0) > high.spring + high.rise; pierced(m, -b, b, gallery + 0.4, line, holds ? [high] : [], 1.3, s, { n: 6, splay: 0.35, torn: (x) => broken(x) < spring });
          if (holds) { dressed(m, high, s, { rolls: 2, r: 0.13, n: 7, foot: true }); window(m, high, -0.95, s, p.glass, p.seed * 31 + i * 7 + side, { lights: 2 }); }
        }
        // What the ribs come down to: three shafts in one, from the pier or from a stone head on the wall.
        for (const e of i === 0 ? [side > 0 ? 1 : -1, side > 0 ? -1 : 1] : [side > 0 ? -1 : 1]) {
          const lx = e * b, foot = dice(i, side * 2 + e, p.seed, 5) > 0.35 ? arcade * 0.57 : arcade + 0.2; if (broken(lx) < spring) continue;
          for (const [dx, r] of m.plain ? [[0, 0.36]] as const : [[-0.42, 0.17], [0, 0.26], [0.42, 0.17]] as const) m.round(lx + dx, 0.24, [[0.03, foot - 0.5], [r * 1.7, foot + 0.1], [r, foot + 0.3], [r, arcade + 0.1], [r * 1.5, arcade + 0.2], [r * 1.5, arcade + 0.45], [r, arcade + 0.55], [r, spring - 0.9], [r * 1.3, spring - 0.8], [r * 2.3, spring - 0.1], [r * 2.3, spring + 0.15]], 7, trimmed(s, chance(lx, dx)));
        }
      });
      // The aisle beside it.
      const x0 = side > 0 ? half : -half - aisle, x1 = side > 0 ? half + aisle : -half; vault(m, { ...bayAt(x0, x1, low * 0.6, low * 0.4), ribs: 0.24 }, s);
      m.at(side * (half + aisle), 0, mz, side > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
        const loft = p.loft?.side === side ? p.loft : null, o: Opening = loft ? { x: 0, half: bay * 0.38, sill: loft.sill, spring: loft.sill + (loft.top - loft.sill) * 0.5, rise: bay * 0.38 * 1.1 } : { x: 0, half: bay * 0.2, sill: 2.6, spring: low * 0.58, rise: bay * 0.2 * 1.5 }, bricked = dice(i, side, p.seed, 14) > 0.74, wall = (lx: number): number => vaultHeight({ x0: -bay / 2, x1: bay / 2, z0: -1, z1: 1, spring: low * 0.6, rise: low * 0.4 }, lx, 1) + 0.12;
        const way = p.doors?.find((d) => d.side === side && d.bay === i); if (way) { const q: Opening = { x: way.x, half: way.half, sill: 0, spring: way.spring, rise: way.rise }; pierced(m, -bay / 2, bay / 2, 0, wall, [q], 1.1, s, { n: 7, back: true }); dressed(m, q, s, { rolls: 2, hood: true, n: 7 }); for (const [a, b] of [[-bay / 2, way.x - way.half - 0.3], [way.x + way.half + 0.3, bay / 2]] as const) if (b - a > 0.2) m.box(a, 0, 0, b, 0.55, 0.5, trimmed(s, 0.6), 'kb'); return; }
        pierced(m, -bay / 2, bay / 2, 0, wall, bricked && !loft ? [] : [o], 1.1, s, { n: 6, splay: loft ? 0 : 0.3, back: loft !== null });
        if (loft) { dressed(m, o, s, { rolls: 2, hood: true, n: 7 }); for (const e of [-0.32, 0, 0.32]) niche(m, e * bay, 1.6, loft.sill - 3, bay * 0.11, s, p.seed * 3 + i * 5 + Math.round(e * 4), 0.45); course(m, -bay / 2, bay / 2, loft.sill - 0.5, s, 0.5, 0.4); } else if (!bricked) { dressed(m, o, s, { rolls: 1, hood: true, n: 6, foot: true }); window(m, o, -0.8, s, p.low, p.seed * 17 + i * 5 + side * 3, { lights: 2 }); }
        m.box(-bay / 2, 0, 0, bay / 2, 0.55, 0.5, trimmed(s, 0.6), 'kb');
      });
    }
  }
}

/** Where it ends: a wall with three tall windows over an altar on its steps, and whoever it is all for in the middle one. */
export function chancel(m: Mason, p: HallPlan): void {
  const z = -p.bays * p.bay, s = p.stone, w = p.half, open = [-1, 0, 1].map((k): Opening => ({ x: k * w * 0.62, half: w * (k ? 0.2 : 0.25), sill: p.arcade * 0.62, spring: p.spring + (k ? 0 : 1.6), rise: w * (k ? 0.36 : 0.48) }));
  m.at(0, 0, z, 0, () => {
    pierced(m, -w, w, 0, (x) => vaultHeight({ x0: -w, x1: w, z0: -1, z1: 1, spring: p.spring, rise: p.top - p.spring }, x, 1) + 0.2, open, 1.4, s, { n: 7, splay: 0.3 });
    for (const o of open) { dressed(m, o, s, { rolls: 2, hood: true, r: 0.14, n: 7, foot: true }); window(m, o, -1, s, p.glass, p.seed * 5 + Math.round(o.x), { lights: 2 }); }
    course(m, -w, w, p.arcade * 0.5, s, 0.5, 0.4); for (let i = 0; i < 7; i++) niche(m, -w + ((i + 0.5) / 7) * w * 2, 1.9, p.arcade * 0.5 - 2.4, w * 0.095, s, p.seed + i, 0.3);
    for (const e of [-1, 1]) m.at(e * (p.half + p.aisle / 2), 0, 0, 0, () => pierced(m, -p.aisle / 2, p.aisle / 2, 0, p.arcade - 0.5, [], 1, s));
    for (let i = 0; i < 4; i++) m.box(-w * 0.8 + i * 0.6, i * 0.3, 0, w * 0.8 - i * 0.6, (i + 1) * 0.3, 7 - i * 0.7, trimmed(s, chance(i, 3)), 'kb');
    m.box(-1.9, 1.2, 1.6, 1.9, 2.15, 2.9, ashlar(s, 1, 2)); m.box(-2.15, 2.15, 1.4, 2.15, 2.4, 3.1, trimmed(s, 0));
  });
}

/** What one sees of it from outside: buttresses, the lean roofs of the aisles, flying arches, the steep roof. Bays `from` to `to` on one side. */
export function flank(m: Mason, p: HallPlan, side: -1 | 1, from: number, to: number): void {
  const { half, bay, arcade, spring, top, stone: s } = p, wide = (i: number): number => p.aisles?.[Math.min(p.bays - 1, Math.max(0, i))]?.[side < 0 ? 0 : 1] ?? p.aisle, low = arcade - 0.4, eaves = top - 1.6;
  for (let i = from; i < to; i++) {
    const aisle = wide(i), x = side * (half + aisle + 1.1);
    m.at(x, 0, -(i + 0.5) * bay, side > 0 ? Math.PI / 2 : -Math.PI / 2, () => {
      const o: Opening = { x: 0, half: bay * 0.2, sill: 2.6, spring: (arcade - 0.9) * 0.58, rise: bay * 0.2 * 1.5 };
      const behind = p.loft?.side === side, way = p.doors?.find((d) => d.side === side && d.bay === i);
      if (way) { o.x = -way.x; o.half = way.half; o.sill = 0; o.spring = way.spring; o.rise = way.rise; }
      // Where somebody walks along behind it, it has an inside.
      pierced(m, -bay / 2, bay / 2, -6, low, [o], 0.6, s, { n: 6, back: behind }); if (behind) m.at(0, 0, -0.6, Math.PI, () => dressed(m, o, s, { rolls: 1, n: 6, foot: true })); dressed(m, o, s, { rolls: 1, hood: true, n: 6, foot: !way }); if (!way) window(m, o, -0.45, s, PANES.warm!, p.seed * 17 + i * 5 + side * 3, { lights: 2 });
      if (way) for (const [a, b, y] of [[-bay / 2, o.x - o.half - 0.3, 0.7], [o.x + o.half + 0.3, bay / 2, 0.7], [-bay / 2, bay / 2, -0.06]] as const) m.box(a, -6, 0, b, y, 0.35, trimmed(s, 0.7), 'kb'); else m.box(-bay / 2, -6, 0, bay / 2, 0.7, 0.35, trimmed(s, 0.7), 'kb'); course(m, -bay / 2, bay / 2, low - 0.4, s, 0.5, 0.35);
      // The lean roof, in courses, some slates gone.
      const deep = aisle + 0.4, rise = Math.max(2.9, aisle * 0.3), n = m.plain ? 1 : 5; for (let k = 0; k < n; k++) for (let e = 0; e < 5; e++) { if (dice(i * 9 + e, k, p.seed, side + 20) > 0.93) continue; const a = -bay / 2 + (bay * e) / 5, b = a + bay / 5, y0 = low + (rise * k) / n, y1 = low + (rise * (k + 1)) / n + 0.08, z0 = 0.25 - (deep * k) / n, z1 = 0.25 - (deep * (k + 1)) / n; m.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], mixLay(SLATE[0], SLATE[1], dice(i * 9 + e, k, 4), 0.9, 'slate', L)); }
    });
    // Above it the wall of the nave with its window.
    m.at(side * (half + 1.3), 0, -(i + 0.5) * bay, side > 0 ? Math.PI / 2 : -Math.PI / 2, () => {
      const high: Opening = { x: 0, half: bay * 0.24, sill: p.gallery + 1.3, spring: spring + (top - spring) * 0.36, rise: bay * 0.24 * 1.5 };
      pierced(m, -bay / 2, bay / 2, low + 2.4, eaves, [high], 0.4, s, { n: 6 }); dressed(m, high, s, { rolls: 1, hood: true, n: 6 }); window(m, high, -0.3, s, PANES.warm!, p.seed * 31 + i * 7 + side, { lights: 2 }); course(m, -bay / 2, bay / 2, eaves - 0.5, s, 0.6, 0.45);
    });
  }
  // Buttresses stand between the bays and pass the weight of the vault over the aisle.
  for (let i = from; i <= to; i++) {
    const x = side * (half + Math.max(wide(i), wide(i - 1)) + 1.1), z = -i * bay, tall = arcade + 5.2 + dice(i, side, p.seed, 9), d = side, lost = dice(i, side, p.seed, 10) > 0.8, lay = (k: number): Lay => ashlar(s, z + k, k * 3);
    const xs = (a: number, b: number): [number, number] => (d > 0 ? [x + a, x + b] : [x - b, x - a]);
    for (const [y0, y1, out] of [[-6, 3.4, 2.7], [3.4, arcade - 1.4, 2.1], [arcade - 1.4, lost ? arcade + 1 : tall, 1.6]] as const) { const [a, b] = xs(-0.3, out); m.box(a, y0, z - 0.75, b, y1, z + 0.75, lay(y0), 'b'); const [c, e] = xs(-0.3, out + 0.18); m.box(c, y1 - 0.34, z - 0.9, e, y1, z + 0.9, trimmed(s, 0.5), ''); }
    if (!lost) { pinnacle(m, x + d * 0.65, tall, z, 0.72, 3.4, s); // The arch over the aisle, rising towards the nave.
      const n = 8, A: V3 = [x - d * 0.2, tall - 2.2, z], B: V3 = [d * (half + 1.3), spring + 1.2, z]; for (let k = 0; k < n; k++) { const at = (t: number): [number, number, number] => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, z], sag = (t: number): number => 1.7 - 1.25 * Math.sin(t * Math.PI * 0.62), p0 = at(k / n), p1 = at((k + 1) / n), y0 = p0[1] - 1.1 - sag(k / n) * 0.9 + 0.8, y1 = p1[1] - 1.1 - sag((k + 1) / n) * 0.9 + 0.8, w = 0.42, l = ashlar(s, k, z), q = (P: V3, y: number, e: number): V3 => [P[0], y, z + e * w];
        const f = (a: V3, b: V3, c: V3, g: V3): void => { if (d > 0) m.quad(a, b, c, g, l, { plain: true }); else m.quad(d1(a), d1(g), d1(c), d1(b), l, { plain: true }); }, d1 = (v: V3): V3 => v;
        // Seen from +z for whoever stands on the right side it runs to the left.
        f(q(p1, y1, 1), q(p0, y0, 1), q(p0, p0[1], 1), q(p1, p1[1], 1)); f(q(p0, y0, -1), q(p1, y1, -1), q(p1, p1[1], -1), q(p0, p0[1], -1)); f(q(p1, p1[1], 1), q(p0, p0[1], 1), q(p0, p0[1], -1), q(p1, p1[1], -1)); f(q(p1, y1, -1), q(p0, y0, -1), q(p0, y0, 1), q(p1, y1, 1)); } }
  }
}
/** The steep roof over the nave from bay `from` to `to`; slates are gone in patches and one sees the rafters. */
export function steep(m: Mason, p: HallPlan, from: number, to: number, high = 9): void {
  const eaves = p.top - 1.2, w = p.half + 1.9, n = m.plain ? 3 : 9, across = Math.round(((to - from) * p.bay) / (m.plain ? 4 : 1.7)), z0 = -from * p.bay, z1 = -to * p.bay;
  for (const d of [-1, 1]) for (let k = 0; k < n; k++) for (let i = 0; i < across; i++) {
    const za = z0 + ((z1 - z0) * i) / across, zb = z0 + ((z1 - z0) * (i + 1)) / across; if (swell(i / 3, k / 2.5, d, p.seed + 40) > 0.76 || dice(i, k, d, p.seed) > 0.97) continue;
    const x0 = d * w * (1 - k / n), x1 = d * w * (1 - (k + 1) / n), y0 = eaves + (high * k) / n, y1 = eaves + (high * (k + 1)) / n + 0.08, l = mixLay(SLATE[0], SLATE[1], dice(i, k, d, 3), 0.85 + 0.2 * dice(i, k, d, 5), 'slate', L);
    if (d > 0) m.quad([x0, y0, za], [x0, y0, zb], [x1, y1, zb], [x1, y1, za], l); else m.quad([x0, y0, zb], [x0, y0, za], [x1, y1, za], [x1, y1, zb], l);
  }
  for (let i = 0; i <= across; i += 2) { const z = z0 + ((z1 - z0) * i) / across; for (const d of [-1, 1]) m.beam([d * w, eaves - 0.12, z], [0, eaves + high - 0.2, z], 0.26, 0.3, timber(dice(i, d, 3))); }
  m.beam([0, eaves + high, z0], [0, eaves + high, z1], 0.4, 0.3, mixLay(LEAD, LEAD, 0, 1, 'metal', L));
}
export function pinnacle(m: Mason, x: number, y: number, z: number, r: number, h: number, s: Stone): void {
  m.box(x - r * 0.7, y, z - r * 0.7, x + r * 0.7, y + h * 0.35, z + r * 0.7, ashlar(s, x, z), 'b');
  m.round(x, z, [[r * 1.05, y + h * 0.35], [r * 1.05, y + h * 0.4], [r * 0.72, y + h * 0.42], [0.1, y + h * 0.94], [0.2, y + h * 0.95], [0.02, y + h]], 4, trimmed(s, 0.3), { flat: true, from: 0.125, to: 1.125 });
}

/** Somebody in stone. No two hold the same thing, and time has not been kind to all of them. */
export function saint(m: Mason, x: number, y: number, z: number, h: number, seed: number, s: Stone): void {
  if (m.plain) { m.round(x, z, [[h * 0.17, y], [h * 0.13, y + h * 0.5], [h * 0.15, y + h * 0.7], [h * 0.05, y + h * 0.82], [h * 0.06, y + h * 0.92], [0.01, y + h]], 5, trimmed(s, 0.5)); return; }
  const q = rolls(seed * 13 + 5), lay = trimmed(s, 0.3 + 0.6 * q()), k = h / 2, lean = (q() - 0.5) * 0.1, wide = 0.9 + 0.25 * q(), phase = q() * 6, headless = q() > 0.72, hood = q() > 0.5;
  const rings: [number, number, number, number][] = [[0.36, 0.30, 0, 0.12], [0.33, 0.28, 0.25, 0.12], [0.27, 0.23, 0.8, 0.10], [0.24, 0.19, 1.05, 0.07], [0.28, 0.20, 1.35, 0.04], [0.27, 0.18, 1.52, 0.02], [0.10, 0.10, 1.62, 0]], n = 12;
  const at = (j: number, i: number): V3 => { const [rx, rz, ry, fold] = rings[j]!, a = (i / n) * Math.PI * 2, f = 1 + fold * Math.sin(a * 5 + phase); return [x + (Math.sin(a) * rx * f * wide + lean * ry) * k, y + ry * k, z + Math.cos(a) * rz * f * k]; };
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) m.quad(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), lay, { plain: true, pane: 99 });
  if (!headless) { m.round(x + lean * 1.8 * k, z + 0.02 * k, [[0.05 * k, y + 1.58 * k], [0.125 * k, y + 1.7 * k], [0.13 * k, y + 1.82 * k], [0.08 * k, y + 1.95 * k], [0.01, y + (hood ? 2.06 : 1.98) * k]], 8, lay); if (hood) m.round(x + lean * 1.8 * k, z - 0.03 * k, [[0.2 * k, y + 1.55 * k], [0.18 * k, y + 1.8 * k], [0.02, y + 2.1 * k]], 7, lay, { from: 0.2, to: 0.8 }); }
  const kind = Math.floor(q() * 5), hand = (e: number, to: V3): void => { m.beam([x + e * 0.24 * k, y + 1.4 * k, z + 0.02 * k], [x + e * 0.27 * k, y + 1.08 * k, z + 0.14 * k], 0.13 * k, 0.13 * k, lay); m.beam([x + e * 0.27 * k, y + 1.08 * k, z + 0.14 * k], to, 0.11 * k, 0.11 * k, lay); };
  if (kind === 0) { hand(-1, [x - 0.02 * k, y + 1.18 * k, z + 0.3 * k]); hand(1, [x + 0.02 * k, y + 1.18 * k, z + 0.3 * k]); m.box(x - 0.13 * k, y + 1.1 * k, z + 0.26 * k, x + 0.13 * k, y + 1.42 * k, z + 0.34 * k, trimmed(s, 0.1)); }
  else if (kind === 1) { hand(1, [x + 0.36 * k, y + 1.2 * k, z + 0.26 * k]); m.beam([x + 0.38 * k, y, z + 0.28 * k], [x + 0.36 * k, y + 2.1 * k, z + 0.26 * k], 0.07 * k, 0.07 * k, lay); }
  else if (kind === 2) { hand(-1, [x + 0.06 * k, y + 1.3 * k, z + 0.26 * k]); hand(1, [x - 0.06 * k, y + 1.26 * k, z + 0.26 * k]); }
  else if (kind === 3) { hand(-1, [x - 0.34 * k, y + 1.45 * k, z + 0.38 * k]); m.round(x + 0.24 * k, z + 0.24 * k, [[0.02, y + 1.02 * k], [0.14 * k, y + 1.1 * k], [0.16 * k, y + 1.2 * k], [0.03, y + 1.3 * k]], 7, lay); }
}
/** A place in a wall for one of them: a small vault over it, a foot under it, and sometimes nobody. */
export function niche(m: Mason, x: number, y: number, tall: number, half: number, s: Stone, seed: number, empty = 0.2): void {
  const n = 5, a = arch(half, half * 1.4, n), spring = tall - half * 1.4, dark = mixLay(s.dark, s.dark, 0, 0.42, 'stone', L);
  void a; m.quad([x - half, y, 0.02], [x + half, y, 0.02], [x + half, y + spring, 0.02], [x - half, y + spring, 0.02], dark, { plain: true, k: [0.7, 0.7, 1, 1] });
  for (let i = 0; i + 1 < a.length; i++) m.facet([x + a[i]![0], y + spring + a[i]![1], 0.02], [x + a[i + 1]![0], y + spring + a[i + 1]![1], 0.02], [x, y + spring, 0.02], dark);
  if (m.plain) { if (dice(seed, 5, 1) > empty) saint(m, x, y + 0.02, 0.24, tall * 0.8, seed, s); return; }
  dressed(m, { x, half, sill: y, spring: y + spring, rise: half * 1.4 }, s, { rolls: 1, hood: true, r: 0.09, n });
  for (const e of [-1, 1]) m.round(x + e * (half + 0.1), 0.1, [[0.18, y], [0.1, y + 0.16], [0.1, y + spring - 0.2], [0.19, y + spring]], 6, trimmed(s, 0.4));
  m.round(x, 0.1, [[0.06, y - 0.8], [half * 0.9, y - 0.12], [half * 0.9, y + 0.02], [0, y + 0.02]], 8, trimmed(s, 0.3), { from: -0.25, to: 0.25 });
  if (dice(seed, 5, 1) > empty) saint(m, x, y + 0.02, 0.24, tall * 0.8, seed, s);
}

/**
 * The west front, in the plane z = 0, looking towards +z: three doors in deep arches, a row of saints, the great window, two towers that have not
 * fared alike. `up`: how high each tower stands; one of them may go up into the rock and not come out again.
 */
export interface FrontPlan { wide: number; tower: number; up: readonly [number, number]; /** Where its middle ends, under the gable. */ body: number; stone: Stone; seed: number; broken: readonly [number, number] }
export function front(m: Mason, p: FrontPlan): void {
  const { stone: s, seed } = p, mid = p.wide / 2 - p.tower, D = 4.2, r = rolls(seed);
  // The middle. Its door is set back in five steps, each with its own shafts and its own arch.
  const door: Opening = { x: 0, half: mid * 0.62, sill: 0, spring: 5.4, rise: mid * 0.62 * 1.22 }, R = mid * 0.52, eye = p.body - R - 2.2, second = door.spring + door.rise + 2.2;
  pierced(m, -mid, mid, 0, second, [door], 0.3, s, { n: 10 });
  const steps = 5; for (let i = 0; i < steps; i++) {
    const fine = !m.plain;
    const h = door.half - i * 0.42, z0 = -0.3 - i * 0.55, z1 = z0 - 0.55, q: Opening = { x: 0, half: h, sill: 0, spring: door.spring, rise: door.rise * (h / door.half) }, line = arch(h, q.rise, fine ? 10 : 4), next = arch(h - 0.42, q.rise * ((h - 0.42) / h), fine ? 10 : 4);
    for (let k = 0; k + 1 < line.length; k++) { const [ax, ay] = line[k]!, [bx, by] = line[k + 1]!, [cx, cy] = next[k + 1]!, [dx, dy] = next[k]!; m.quad([ax, door.spring + ay, z0], [bx, door.spring + by, z0], [bx, door.spring + by, z1], [ax, door.spring + ay, z1], ashlar(s, k, i, 0.9), { plain: true }); m.quad([dx, door.spring + dy, z1], [ax, door.spring + ay, z1], [bx, door.spring + by, z1], [cx, door.spring + cy, z1], ashlar(s, k, i + 9, 0.85), { plain: true }); }
    if (fine) m.at(0, 0, z1 + 0.22, 0, () => m.draw(arch(h - 0.18, q.rise * ((h - 0.18) / h), 10).map(([x, y]): V3 => [x, door.spring + y, 0]), [0, 0, 1], [[0, 0.16], [0.16, 0.11], [0.2, 0], [0.13, -0.14], [0, -0.2]].map(([a, b]) => [a!, -b!] as const), trimmed(s, r()), { smooth: true }));
    for (const e of [-1, 1]) { const x = e * h, x2 = e * (h - 0.42); if (e > 0) { m.quad([x, 0, z0], [x, door.spring, z0], [x, door.spring, z1], [x, 0, z1], ashlar(s, i, 3, 0.9), { plain: true }); m.quad([x2, 0, z1], [x, 0, z1], [x, door.spring, z1], [x2, door.spring, z1], ashlar(s, i, 5, 0.85), { plain: true }); } else { m.quad([x, 0, z1], [x, door.spring, z1], [x, door.spring, z0], [x, 0, z0], ashlar(s, i, 3, 0.9), { plain: true }); m.quad([x, 0, z1], [x2, 0, z1], [x2, door.spring, z1], [x, door.spring, z1], ashlar(s, i, 5, 0.85), { plain: true }); }
      if (fine) m.round(e * (h - 0.16), z1 + 0.22, [[0.3, 0], [0.3, 0.5], [0.2, 0.62], [0.17, 0.72], [0.17, door.spring - 0.6], [0.2, door.spring - 0.55], [0.3, door.spring - 0.12], [0.32, door.spring]], 7, trimmed(s, r())); }
  }
  dressed(m, door, s, { rolls: 2, hood: true, r: 0.2, n: 11 });
  // A gable over the door, and who stands in it.
  const gh = door.half + 0.9, gy = door.spring + door.rise * 0.55, peak = door.spring + door.rise + 4.6; for (const e of [-1, 1]) { m.beam([e * gh, gy, 0.35], [0, peak, 0.35], 0.7, 0.55, trimmed(s, 0.2)); for (let i = 1; i < 6; i++) { const t = i / 6; m.round(e * gh * (1 - t), 0.4, [[0.08, gy + (peak - gy) * t + 0.2], [0.24, gy + (peak - gy) * t + 0.42], [0.03, gy + (peak - gy) * t + 0.75]], 5, trimmed(s, r())); } } pinnacle(m, 0, peak - 0.4, 0.35, 0.4, 2.2, s);
  niche(m, 0, second + 0.1 - 3.4, 2.9, 0.62, s, seed + 77, 0);
  // Saints, shoulder to shoulder.
  const y2 = second, y3 = Math.min(eye - R - 1.6, second + 5.2), across = 9; course(m, -mid, mid, y2 - 0.3, s, 0.5, 0.5);
  pierced(m, -mid, mid, y2, y3, [], 0.3, s); for (let i = 0; i < across; i++) { const x = -mid + ((i + 0.5) / across) * mid * 2, w = mid / across; niche(m, x, y2 + 0.7, (y3 - y2) - 1.2, w * 0.68, s, seed + i, 0.18); }
  course(m, -mid, mid, y3 - 0.3, s, 0.55, 0.6);
  // The great window.
  const N = 24, wallR = R * 1.06; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, c = (a: number): V3 => [Math.cos(a) * wallR, eye + Math.sin(a) * wallR, 0], e = (a: number): V3 => { const cx = Math.cos(a), sy = Math.sin(a), t = Math.min(mid / Math.max(1e-6, Math.abs(cx)), sy > 0 ? (p.body - eye) / sy : (eye - y3 - 0.2) / Math.max(1e-6, -sy)); return [cx * t, eye + sy * t, 0]; }; m.quad(c(a0), e(a0), e(a1), c(a1), ashlar(s, i, 7), { plain: true }); m.quad(c(a1), [c(a1)[0], c(a1)[1], -1.1], [c(a0)[0], c(a0)[1], -1.1], c(a0), ashlar(s, i, 2, 0.8), { plain: true, k: [1, 0.6, 0.6, 1] }); }
  // Corners the rays above have cut off.
  for (const [cx, cy] of [[mid, p.body], [-mid, p.body], [mid, y3 + 0.2], [-mid, y3 + 0.2]] as const) { let last: V3 | null = null; for (let i = 0; i <= N * 4; i++) { const a = (i / (N * 4)) * Math.PI * 2, co = Math.cos(a), si = Math.sin(a), t = Math.min(mid / Math.max(1e-6, Math.abs(co)), si > 0 ? (p.body - eye) / si : (eye - y3 - 0.2) / Math.max(1e-6, -si)), q: V3 = [co * t, eye + si * t, 0.0]; if (last && Math.hypot(q[0] - cx, q[1] - cy) < (Math.PI * 2 * Math.max(mid, p.body - eye)) / N * 1.4) { const l = ashlar(s, i, 9); m.facet(last, [cx, cy, -0.01], q, l); m.facet(q, [cx, cy, -0.01], last, l); } last = q; } }
  rose(m, 0, eye, -0.6, R, s, PANES.warm!, seed, p.broken); course(m, -mid, mid, p.body, s, 0.7, 0.6);
  // Its gable, stepped where stones are gone.
  const gt = p.body + 0.7, gp = gt + mid * 1.25, G = 14; for (let i = 0; i < G; i++) { const x0 = -mid + (i / G) * mid * 2, x1 = x0 + (mid * 2) / G, h = (x: number): number => gt + (gp - gt) * (1 - Math.abs(x) / mid) - (dice(i, 2, seed) > 0.78 ? 1.4 : 0); m.quad([x0, gt, -0.2], [x1, gt, -0.2], [x1, h(x1), -0.2], [x0, h(x0), -0.2], ashlar(s, x0, 8), { plain: true }); m.quad([x1, gt, -1.2], [x0, gt, -1.2], [x0, h(x0), -1.2], [x1, h(x1), -1.2], ashlar(s, x0, 8), { plain: true }); m.quad([x0, h(x0), -0.05], [x1, h(x1), -0.05], [x1, h(x1), -1.35], [x0, h(x0), -1.35], trimmed(s, r())); }
  for (const x of [-0.24, 0, 0.24]) niche(m, x * mid * 1.7, gt + 0.9, 2.6 + (x === 0 ? 1.2 : 0), 0.5, s, seed + 50 + x * 10, 0.4);
  // The towers.
  for (const e of [-1, 1] as const) tower(m, e * (mid + p.tower / 2), 0.9, p.tower, D + 5, p.up[e < 0 ? 0 : 1], s, seed + e * 3, [0, second + 0.2, y3 + 0.2, p.body + 0.6]);
}
/** A square tower with its front at `z`: buttresses at the corners, a floor at each of `floors`, and a head that is whole, or broken, or lost in what is above it. */
export interface TowerWays { /** Ways through it: in which side (0 looks at +z, 1 at +x, 2 at -x, 3 back), how far from its middle for whoever stands before it. */ doors: readonly (Opening & { side: number })[]; /** From this height on one storey of it is open to all four sides. */ airy?: number }
export function tower(m: Mason, x: number, z: number, w: number, deep: number, up: number, s: Stone, seed: number, floors: readonly number[], ways?: TowerWays): void {
  const r = rolls(seed + 400), h = w / 2, whole = up > 0, top = Math.abs(up), mid = z - deep / 2;
  const list = [...floors.filter((y) => y < top - 3)]; while (list.at(-1)! + 9 < top) list.push(list.at(-1)! + 8); list.push(top);
  const ragged = (lx: number, side: number): number => (whole ? top : top - 4.5 * swell(lx / 1.7 + side * 9, 1, 2, seed) - Math.floor(dice(Math.round(lx), side, seed) * 3) * 0.7);
  for (const [side, cx, cz, yaw, half] of [[0, x, z, 0, h], [1, x + h, mid, Math.PI / 2, deep / 2], [2, x - h, mid, -Math.PI / 2, deep / 2], [3, x, z - deep, Math.PI, h]] as const) m.at(cx, 0, cz, yaw, () => {
    for (let i = 0; i + 1 < list.length; i++) {
      const y0 = list[i]!, y1 = list[i + 1]!, last = i + 2 === list.length, tall = y1 - y0, open: Opening[] = [], b = half - 1.2;
      const through = ways?.doors.filter((o) => o.side === side && o.sill >= y0 && o.sill < y1) ?? [], airy = ways?.airy === y0, clear = (lx: number, by: number): boolean => !airy && through.every((o) => Math.abs(o.x - lx) > o.half + by);
      if (airy) open.push({ x: 0, half: half - 2.2, sill: y0 + 1.4, spring: y0 + 4.7, rise: 2.5 });
      else if (i === 0 && side === 0 && !ways) open.push({ x: 0, half: w * 0.2, sill: 0, spring: 3.6, rise: w * 0.28 }); else if (tall > 5) { const o = Math.min(0.62, b * 0.24); for (const lx of last ? [-b * 0.42, b * 0.42] : [0]) if (clear(lx, o + 0.5)) open.push({ x: lx, half: last ? b * 0.27 : o, sill: y0 + tall * 0.2, spring: y0 + tall * (last ? 0.5 : 0.62), rise: (last ? b * 0.27 : o) * 1.6 }); }
      open.push(...through); open.sort((p, q) => p.x - q.x);
      pierced(m, -half, half, y0, last ? (lx) => Math.max(y0 + 0.1, ragged(lx, side)) : y1, last && !whole ? open.filter((o) => ragged(o.x, side) > o.spring + o.rise + 0.8) : open, 0.9, s, { n: 5, back: last || airy });
      for (const o of open) { if (last && !whole && ragged(o.x, side) <= o.spring + o.rise + 0.8) continue; dressed(m, o, s, { rolls: i === 0 ? 2 : 1, hood: true, r: 0.14, n: 6, foot: i > 0 && !through.includes(o as never) }); if (airy || through.includes(o as never)) continue; if (i > 0 && !last) window(m, o, -0.6, s, r() > 0.45 ? PANES.warm! : PANES.dead!, seed + i * 3 + side, { lights: 1 }); else if (last) for (let k = 0; k < 7; k++) { const y = o.sill + 0.3 + k * ((o.spring - o.sill) / 7); if (r() > 0.15) m.beam([o.x - o.half, y, -0.4], [o.x + o.half, y - 0.12 + 0.24 * r(), -0.4], 0.5, 0.09, timber(r())); } }
      // Blind arches on the plain stretches.
      if (!last && i > 0 && tall > 5 && half > 3) for (const lx of [-b * 0.68, b * 0.68]) if (clear(lx, 1)) niche(m, lx, y0 + tall * 0.22, tall * 0.55, Math.min(0.7, b * 0.2), s, seed + i * 7 + Math.round(lx * 3), 0.35);
      if (!last) course(m, -half - 0.1, half + 0.1, y1 - 0.28, s, 0.55, 0.42);
    }
    // Two buttresses at each corner, thinner with every floor.
    for (const e of [-1, 1]) { let out = 1.7; for (let i = 0; i + 1 < list.length; i++) { const y0 = list[i]!, y1 = list[i + 1]! - (i + 2 === list.length ? 2.5 : 0), a = e * half - (e > 0 ? 1.5 : 0), t = !whole && i + 2 === list.length ? Math.min(y1, ragged(e * half, side) - 0.5) : y1; if (t <= y0) break; m.box(a, y0, 0, a + 1.5, t, out, ashlar(s, a, y0), 'kb'); m.quad([a - 0.1, t - 0.5, out + 0.14], [a + 1.6, t - 0.5, out + 0.14], [a + 1.6, t + 0.6, 0], [a - 0.1, t + 0.6, 0], trimmed(s, 0.4)); m.box(a - 0.1, t - 0.8, 0, a + 1.6, t - 0.5, out + 0.14, trimmed(s, 0.6), 'kt'); out *= 0.72; } }
    if (whole && top < 60) { course(m, -half - 0.2, half + 0.2, top - 0.3, s, 0.7, 0.55); for (let i = 0; i < 5; i++) { const a = -half + (i / 5) * half * 2; m.box(a, top + 0.4, -0.5, a + (half * 2) / 5 * 0.6, top + 1.6, 0.1, ashlar(s, a, top), 'b'); } }
  });
}
/** What lies at its foot where something has come down, and what somebody has done about it. */
export function fallenBay(m: Mason, p: HallPlan, f: HallPlan['fallen'][number], seed: number): void {
  rubble(m, f.x, f.z, () => 0, f.r * 0.85, f.r * 0.42, p.stone, seed);
  const r = rolls(seed); for (let i = 0; i < 3; i++) { const a = r() * 6.28, b = a + 2 + r(); m.beam([f.x + Math.cos(a) * f.r * 0.7, 0.2, f.z + Math.sin(a) * f.r * 0.7], [f.x + Math.cos(b) * f.r * 0.3, f.r * 0.5, f.z + Math.sin(b) * f.r * 0.3], 0.4, 0.4, timber(r())); }
}
void archHeight; void clamp; void stain;

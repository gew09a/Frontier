import * as THREE from 'three';
import { thrift } from '../../materials/index.ts';
import { LAND_HALF, NEAR_ON, type RoadLine, type Site } from '@frontier/shared';
import { noise2, smoothstep } from '../noise.ts';
import type { Steps } from '../../../steps.ts';
import { landUniforms } from './ground.ts';

/**
 * Where people walk, as two pictures for the ground shader: the roads of the whole land, five metres
 * to a pixel, and a sharp one of the surroundings that follows the player and also knows about yards.
 */
export interface Yard { x: number; z: number; r: number; /** 0.34 beaten earth, 0.7 cobbles, 1 paving. */ grade: number; /** Its edge runs where it runs and does not fray: a pavement. */ sharp?: true; /** Not a circle but a box; `r` reaches round it. */ box?: { hx: number; hz: number; yaw: number } }

/** Something that lights the ground around it. */
export interface Lamp { x: number; z: number; r: number }

/** How far from a road's edge the picture still knows about it, and where its shader draws the edge. As in frontier/groundTextures.ts. */
const REACH = 8, EDGE = 2.45;
const FAR_N = NEAR_ON ? 3072 : 2048, FAR_CELL = (2 * LAND_HALF) / FAR_N;
const NEAR_N = 512, NEAR_CELL = 1.25, NEAR_M = NEAR_N * NEAR_CELL;
/** The near picture is made again when the player is this far off its middle. */
const SHIFT = 110;
/** A path is two men wide and no road: from afar it is hardly more than a line in the grass. */
const PATH_FAR = 1.7;

function stamp(m: Uint8Array, n: number, cell: number, x0: number, z0: number, stride: number, a: { x: number; z: number }, b: { x: number; z: number }, half: number, paved: boolean, /** And at its other end. */ end = half): void {
  // A wider road is the same picture further out: its edge has to land where the shader looks for one.
  const wider = half - EDGE, more = end - half, reach = REACH + Math.max(half, end) - EDGE, dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1;
  const c0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) / cell)), c1 = Math.min(n - 1, Math.ceil((Math.max(a.x, b.x) + reach - x0) / cell)), r0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) / cell)), r1 = Math.min(n - 1, Math.ceil((Math.max(a.z, b.z) + reach - z0) / cell));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const x = x0 + (c + 0.5) * cell, z = z0 + (r + 0.5) * cell, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2)), ex = x - a.x - dx * k, ez = z - a.z - dz * k;
    const v = 255 * Math.min(1, Math.max(0, 1 - (Math.sqrt(ex * ex + ez * ez) - wider - more * k) / REACH)), i = (r * n + c) * stride;
    if (v > m[i]!) { m[i] = v; if (stride > 2 && paved) m[i + 2] = Math.max(m[i + 2]!, 178); }
  }
}

/** The rows of one yard. A function of its own: these are the million dots of the picture, and inside a generator every single number would be made anew for the garbage. */
function tread(back: Uint8Array, y: Yard, x0: number, z0: number, c0: number, c1: number, r0: number, r1: number): void {
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const x = x0 + (c + 0.5) * NEAR_CELL, z = z0 + (r + 0.5) * NEAR_CELL, dx = x - y.x, dz = z - y.z, d = Math.sqrt(dx * dx + dz * dz), i = (r * NEAR_N + c) * 4;
    if (y.sharp) {
      const b = y.box, q = b ? Math.max(Math.abs(dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw)) - b.hx, Math.abs(dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)) - b.hz) : d - y.r, k = smoothstep(0.7, -0.9, q);
      if (k * 255 > back[i + 1]!) back[i + 1] = k * 255; if (k > 0.02) back[i + 2] = Math.max(back[i + 2]!, 255 * y.grade);
      continue;
    }
    // Nobody walks in a circle: the larger a yard, the more its rim swings out and in.
    const wide = y.r > 2.6 && d > y.r * 0.6 && d < y.r * 1.5 ? ((a) => 1 + 0.15 * Math.sin(2 * a + y.x * 0.7 + y.z) + 0.11 * Math.sin(3 * a - y.x * 0.9 + y.z * 1.3) + 0.06 * Math.sin(5 * a + y.x))(Math.atan2(dx, dz)) : 1;
    // Only the frayed edge asks the noise; what lies well inside or outside of it is clear without.
    const off = d - y.r * wide; if (off > 7) continue;
    const rag = off < -7 ? 0 : ((noise2(x * 0.14, z * 0.14) - 0.5) * 7 + (noise2(x * 0.45, z * 0.45) - 0.5) * 2) * Math.min(1, y.r / 10), on = smoothstep(2.5, -2.5, off + rag);
    if (on * 255 > back[i + 1]!) back[i + 1] = on * 255;
    if (on > 0.02) back[i + 2] = Math.max(back[i + 2]!, 255 * y.grade);
  }
}
function shine(back: Uint8Array, l: Lamp, x0: number, z0: number): void {
  const c0 = Math.max(0, Math.floor((l.x - l.r - x0) / NEAR_CELL)), c1 = Math.min(NEAR_N - 1, Math.ceil((l.x + l.r - x0) / NEAR_CELL)), r0 = Math.max(0, Math.floor((l.z - l.r - z0) / NEAR_CELL)), r1 = Math.min(NEAR_N - 1, Math.ceil((l.z + l.r - z0) / NEAR_CELL));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const dx = x0 + (c + 0.5) * NEAR_CELL - l.x, dz = z0 + (r + 0.5) * NEAR_CELL - l.z, d = Math.sqrt(dx * dx + dz * dz) / l.r, i = (r * NEAR_N + c) * 4 + 3; if (d < 1) back[i] = Math.max(back[i]!, 255 * (1 - d) * (1 - d * 0.4)); }
}
/** Yards and lamps reach this much further than their radius. */
const YARD_RAG = 9, SWING = 0.3;
const touches = (o: { x: number; z: number; r: number }, more: number, x0: number, z0: number): boolean => { const k = more > 0 ? 1 + SWING : 1; return o.x + o.r * k + more >= x0 && o.x - o.r * k - more <= x0 + NEAR_M && o.z + o.r * k + more >= z0 && o.z - o.r * k - more <= z0 + NEAR_M; };
/**
 * What of it shows in a picture with this corner. Whenever a house is finished somewhere, all the yards of the land are handed over
 * again; as long as none of them is new HERE the picture stays as it is. Drawn anew every time, that went on for a minute after every arrival.
 */
export const showing = <T extends { x: number; z: number; r: number }>(all: readonly T[], more: number, x0: number, z0: number): T[] => all.filter((o) => touches(o, more, x0, z0));
export const alike = (a: readonly { x: number; z: number; r: number }[], b: readonly { x: number; z: number; r: number }[]): boolean => a.length === b.length && a.every((q, i) => q === b[i] || (q.x === b[i]!.x && q.z === b[i]!.z && q.r === b[i]!.r && (q as Partial<Yard>).grade === (b[i] as Partial<Yard>).grade));
/** New yards come one house at a time: wait until it has been quiet for so long, but never longer than that. */
const QUIET_MS = 600, PATIENCE_MS = 4000;

export interface Ways {
  /** Around the player. Cheap until he has gone far enough. */
  update(x: number, z: number): void;
  /** Work on the next near picture. True while there is something to do. */
  work(until: number, /** Somebody is waiting for it behind a loading screen. */ waiting?: boolean): boolean;
  /** Settled ground has changed: draw the near picture again. */
  setYards(...lists: (readonly Yard[])[]): void;
  setLamps(lamps: readonly Lamp[]): void;
  dispose(): void;
}

export function createWays(roads: readonly RoadLine[], sites: readonly Site[] = [], /** Its roads are as wide as their points say, and not all along as at their beginning. */ uneven = false): Ways {
  const far = new Uint8Array(FAR_N * FAR_N);
  for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) stamp(far, FAR_N, FAR_CELL, -LAND_HALF, -LAND_HALF, 1, r.points[i]!, r.points[i + 1]!, r.path ? PATH_FAR : Math.max(3.4, r.half), false);
  // Where ways meet, people have stood and carts have turned: trodden ground a little wider than the ways themselves.
  const meets: Yard[] = [];
  for (const r of roads) for (const e of [r.points[0], r.points[r.points.length - 1]]) if (e) for (const o of roads) {
    if (o === r || !o.points.some((p) => (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < 49)) continue;
    if (!meets.some((m) => (m.x - e.x) ** 2 + (m.z - e.z) ** 2 < 64)) meets.push({ x: e.x, z: e.z, r: Math.max(r.half, o.half) + 2.4, grade: r.paved && o.paved ? 0.7 : 0.34 });
    break;
  }
  // And where a road comes to a village or a camp, everybody has gone a little to the side of everybody else.
  for (const s of sites) if (s.kind === 'town' || s.kind === 'village' || s.kind === 'camp' || s.kind === 'waystone') for (const r of roads) {
    let k = -1, best = (s.r + 26) ** 2; r.points.forEach((p, i) => { const d = (p.x - s.x) ** 2 + (p.z - s.z) ** 2; if (d < best) { best = d; k = i; } });
    if (k < 0) continue;
    for (const [o, more] of s.kind === 'waystone' ? [[0, 2.2]] as const : [[-2, 0.9], [-1, 1.7], [0, 2.3], [1, 1.7], [2, 0.9]] as const) { const p = r.points[k + o]; if (p) meets.push({ x: p.x, z: p.z, r: r.half + more, grade: r.paved ? 0.7 : 0.34 }); }
  }
  const farT = new THREE.DataTexture(far, FAR_N, FAR_N, THREE.RedFormat, THREE.UnsignedByteType);
  farT.minFilter = THREE.LinearMipmapLinearFilter; farT.magFilter = THREE.LinearFilter; farT.generateMipmaps = true; farT.anisotropy = thrift.on ? 1 : 4; farT.needsUpdate = true;
  const near = new Uint8Array(NEAR_N * NEAR_N * 4), back = new Uint8Array(near.length), nearT = new THREE.DataTexture(near, NEAR_N, NEAR_N, THREE.RGBAFormat, THREE.UnsignedByteType);
  nearT.minFilter = nearT.magFilter = THREE.LinearFilter; nearT.needsUpdate = true;
  landUniforms.uFar.value = farT; landUniforms.uNear.value = nearT;
  const at = landUniforms.uNearAt.value;
  at.set(1e6, 1e6, NEAR_M, 1 / NEAR_M);
  let yards: readonly (readonly Yard[])[] = [meets], lamps: readonly Lamp[] = [], px = 1e6, pz = 1e6, job: Steps<{ x0: number; z0: number }> | null = null, stale = true;
  /** Since when it is out of date, and since when nothing more has come. What the picture was made with, and where its corner is. */
  let since = 0, last = 0, drawnYards: readonly Yard[] = [], drawnLamps: readonly Lamp[] = [];
  const corner = { x: 1e6, z: 1e6 };
  const outdated = (): void => { const now = performance.now(); if (!stale) since = now; stale = true; last = now; };

  const round = (x0: number, z0: number): Yard[] => yards.flatMap((l) => showing(l, YARD_RAG, x0, z0));
  function* draw(cx: number, cz: number): Steps<{ x0: number; z0: number }> {
    const x0 = Math.round((cx - NEAR_M / 2) / NEAR_CELL) * NEAR_CELL, z0 = Math.round((cz - NEAR_M / 2) / NEAR_CELL) * NEAR_CELL, x1 = x0 + NEAR_M, z1 = z0 + NEAR_M;
    corner.x = x0; corner.z = z0; drawnYards = round(x0, z0); drawnLamps = showing(lamps, 0, x0, z0);
    back.fill(0);
    yield 0;
    let n = 0;
    for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i]!, b = r.points[i + 1]!, q = REACH + r.half;
      if (Math.max(a.x, b.x) + q < x0 || Math.min(a.x, b.x) - q > x1 || Math.max(a.z, b.z) + q < z0 || Math.min(a.z, b.z) - q > z1) continue;
      stamp(back, NEAR_N, NEAR_CELL, x0, z0, 4, a, b, uneven || r.path ? a.half ?? r.half : r.half, r.paved, uneven || r.path ? b.half ?? r.half : r.half);
      if (++n % 6 === 0) yield 0.4;
    }
    for (const y of drawnYards) {
      const q = y.r * (1 + SWING) + YARD_RAG, c0 = Math.max(0, Math.floor((y.x - q - x0) / NEAR_CELL)), c1 = Math.min(NEAR_N - 1, Math.ceil((y.x + q - x0) / NEAR_CELL)), r0 = Math.max(0, Math.floor((y.z - q - z0) / NEAR_CELL)), r1 = Math.min(NEAR_N - 1, Math.ceil((y.z + q - z0) / NEAR_CELL));
      for (let r = r0; r <= r1; r += 24) { tread(back, y, x0, z0, c0, c1, r, Math.min(r1, r + 23)); yield 0.7; }
    }
    for (const l of drawnLamps) shine(back, l, x0, z0);
    return { x0, z0 };
  }

  const begin = (): void => { job = draw(px, pz); stale = false; };
  return {
    update(x, z) {
      px = x; pz = z;
      if (job) return;
      const now = performance.now();
      if (Math.abs(at.x + NEAR_M / 2 - x) > SHIFT || Math.abs(at.y + NEAR_M / 2 - z) > SHIFT || (stale && (now - last > QUIET_MS || now - since > PATIENCE_MS))) begin();
    },
    work(until, waiting = false) {
      if (waiting && stale && !job && px < 1e5) begin();
      while (job) {
        const s = job.next();
        if (s.done) { near.set(back); nearT.needsUpdate = true; at.set(s.value.x0, s.value.z0, NEAR_M, 1 / NEAR_M); job = null; this.update(px, pz); if (waiting && stale && !job) begin(); }
        if (performance.now() > until) return true;
      }
      return false;
    },
    setYards(...lists) { yards = [meets, ...lists]; if (!alike(drawnYards, round(corner.x, corner.z))) outdated(); },
    setLamps(l) { lamps = l; if (!alike(drawnLamps, showing(l, 0, corner.x, corner.z))) outdated(); },
    dispose() { farT.dispose(); nearT.dispose(); landUniforms.uFar.value = landUniforms.uNear.value = null; },
  };
}

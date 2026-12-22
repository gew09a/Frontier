import * as THREE from 'three';
import { FRONTIER_BOUNDS as B, HEIGHT_CELL, NODES, NODE_IDS, ROADS, ashAt, heightGrid, roadDistance, type NodeId, type WireNode, type ZoneId } from '@frontier/shared';
import { PAL, tone as hex } from '../../materials/index.ts';
import { fbm, noise2, smoothstep } from '../noise.ts';

/**
 * Everything the ground knows about itself, as small textures shared by the terrain shader and the
 * grass: height (exact shared grid), base colour + grass density, and a live mask with roads,
 * settled ground and corruption. Changing a node rewrites a patch of the mask, never the mesh.
 */
export const MASK_CELL = 1.25;
const MW = Math.round((B.maxX - B.minX) / MASK_CELL), MH = Math.round((B.maxZ - B.minZ) / MASK_CELL);
const ROAD_REACH = 8;

/** Surface grades stored in the mask's alpha: how finished the walking surface is. */
const GRADE = { dirt: 0, packed: 0.34, cobble: 0.67, paved: 1 } as const;

/** Ground colour before roads and nodes: orchard green, straw, then scorched earth. */
export function baseTone(x: number, z: number, slope: number, out: THREE.Color, tmp: THREE.Color): void {
  const n = fbm(x * 0.045 + 3, z * 0.045), n2 = noise2(x * 0.17 + 20, z * 0.17), ash = ashAt(x, z);
  out.copy(hex(PAL.grass)).lerp(hex(n > 0.5 ? PAL.grassLight : PAL.grassDark), Math.min(1, Math.abs(n - 0.5) * 3.6));
  // A few meadows and a dry belt in the middle give the south distances to read.
  out.lerp(hex('#c4b45e'), smoothstep(0.62, 0.78, noise2(x * 0.021 - 9, z * 0.021 + 4)) * 0.6);
  out.lerp(hex(PAL.dryGrass), smoothstep(0.0, 0.42, ash + (n2 - 0.5) * 0.3) * 0.85);
  tmp.copy(hex(PAL.ashGround)).lerp(hex(n2 > 0.55 ? PAL.ashGroundDark : '#7d696a'), Math.abs(n2 - 0.5) * 1.5);
  out.lerp(tmp, smoothstep(0.35, 0.78, ash + (n - 0.5) * 0.35));
  out.lerp(hex('#3e3440'), smoothstep(-190, -300, z) * 0.62);
  bare(ash, slope, out);
}
/** Bare rock shows where it is steep. */
export function bare(ash: number, slope: number, out: THREE.Color): void { out.lerp(hex(ash > 0.5 ? '#4a3c46' : PAL.stoneShade), smoothstep(0.03, 0.12, slope) * 0.7); }

export interface NodeGround { /** Settled radius. */ r: number; grade: number; corrupt: number; /** Radius the corruption reaches. */ reach: number; /** Siege damage 0-3: scorched patches inside and around the walls. */ burn?: number }

export function nodeGround(n: Pick<WireNode, 'owner' | 'tier' | 'stronghold' | 'ruined'>, throne: boolean): NodeGround {
  if (n.owner === 'ai') return { r: throne ? 40 : [0, 19, 26.5, 31.5][n.stronghold]!, grade: n.stronghold >= 2 ? GRADE.paved : GRADE.packed, corrupt: 1, reach: throne ? 105 : [0, 40, 54, 68][n.stronghold]! };
  if (n.ruined) return { r: 25, grade: GRADE.dirt, corrupt: 0.25, reach: 30 };
  return { r: [6, 23, 28.5, 31.5, 32.5][n.tier]!, grade: [GRADE.dirt, GRADE.packed, GRADE.cobble, GRADE.cobble, GRADE.paved][n.tier]!, corrupt: 0, reach: 0 };
}

export type GroundType = 'grass' | 'ash' | 'stone' | 'dirt';

const live = new Map<NodeId, NodeGround>();
/** What is underfoot in the frontier right now. Follows what the ground shader draws. */
export function groundTypeAt(x: number, z: number): GroundType {
  let grade = 0;
  for (const id of NODE_IDS) {
    const g = live.get(id);
    if (!g) continue;
    const d = Math.hypot(x - NODES[id].x, z - NODES[id].z);
    if (d < g.r) return g.grade >= GRADE.cobble ? 'stone' : g.grade >= GRADE.packed ? 'dirt' : ashAt(x, z) > 0.5 ? 'ash' : 'dirt';
    if (d < g.reach * 0.8 && g.corrupt > 0.5) return 'ash';
    grade = Math.max(grade, g.corrupt ? 0 : g.grade * (1 - smoothstep(g.r + 8, g.r + 34, d)));
  }
  if (roadDistance(x, z) < 2.4) return grade > 0.5 ? 'stone' : 'dirt';
  return ashAt(x, z) > 0.5 ? 'ash' : 'grass';
}

/** Same question for any zone; the sandbox has its own scorch line. */
export function groundTypeIn(zone: ZoneId | null, x: number, z: number): GroundType {
  if (zone === 'frontier') return groundTypeAt(x, z);
  if (zone === 'sandbox') return smoothstep(5, -9.5, z + (noise2(x * 0.22 + 4, z * 0.22) - 0.5) * 9) > 0.5 ? 'ash' : 'grass';
  return 'grass';
}

export interface GroundData {
  height: THREE.DataTexture;
  /** rgb base colour (sRGB), a grass density. */
  color: THREE.DataTexture;
  /** r road closeness, g settled, b corruption, a surface grade. */
  mask: THREE.DataTexture;
  uniforms: { uHeight: { value: THREE.DataTexture }; uGroundColor: { value: THREE.DataTexture }; uMask: { value: THREE.DataTexture }; uRect: { value: THREE.Vector4 } };
  /** Queue a node's new ground. `instant` skips the fade. */
  setNode(id: NodeId, g: NodeGround, instant: boolean): void;
  /** Does a slice of any pending work. */
  update(dt: number): void;
  dispose(): void;
}

export function createGround(): GroundData {
  const { data, cols, rows } = heightGrid();
  const height = new THREE.DataTexture(data, cols, rows, THREE.RedFormat, THREE.FloatType);
  height.minFilter = height.magFilter = THREE.NearestFilter;
  height.needsUpdate = true;

  const cbuf = new Uint8Array(cols * rows * 4), c = new THREE.Color(), t = new THREE.Color();
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const x = B.minX + q * HEIGHT_CELL, z = B.minZ + r * HEIGHT_CELL, i = (r * cols + q) * 4, ash = ashAt(x, z);
    baseTone(x, z, 0, c, t);
    c.convertLinearToSRGB();
    cbuf[i] = c.r * 255; cbuf[i + 1] = c.g * 255; cbuf[i + 2] = c.b * 255;
    // Grass grows in drifts, thins out over the dry belt and gives up in the ash.
    cbuf[i + 3] = 255 * Math.min(1, (0.3 + 0.9 * smoothstep(0.36, 0.62, fbm(x * 0.12 + 5, z * 0.12))) * (1 - smoothstep(0.35, 0.8, ash) * 0.9));
  }
  const color = new THREE.DataTexture(cbuf, cols, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
  color.colorSpace = THREE.SRGBColorSpace;
  color.minFilter = color.magFilter = THREE.LinearFilter;
  color.needsUpdate = true;

  const m = new Uint8Array(MW * MH * 4);
  // Roads: stamp each segment's neighbourhood instead of asking every texel about every road.
  for (const road of ROADS) for (let s = 0; s + 1 < road.points.length; s++) {
    const a = road.points[s]!, b = road.points[s + 1]!, dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz;
    const c0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - ROAD_REACH - B.minX) / MASK_CELL)), c1 = Math.min(MW - 1, Math.ceil((Math.max(a.x, b.x) + ROAD_REACH - B.minX) / MASK_CELL));
    const r0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - ROAD_REACH - B.minZ) / MASK_CELL)), r1 = Math.min(MH - 1, Math.ceil((Math.max(a.z, b.z) + ROAD_REACH - B.minZ) / MASK_CELL));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
      const x = B.minX + (q + 0.5) * MASK_CELL, z = B.minZ + (r + 0.5) * MASK_CELL, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
      const v = 255 * Math.max(0, 1 - Math.hypot(x - a.x - dx * k, z - a.z - dz * k) / ROAD_REACH), i = (r * MW + q) * 4;
      if (v > m[i]!) m[i] = v;
    }
  }
  const mask = new THREE.DataTexture(m, MW, MH, THREE.RGBAFormat, THREE.UnsignedByteType);
  mask.minFilter = mask.magFilter = THREE.LinearFilter;
  mask.needsUpdate = true;

  // One job per node, worked off a few rows at a time.
  interface Job { id: NodeId; g: NodeGround; row: number; end: number; instant: boolean }
  const jobs: Job[] = [];
  /** Radius around a node that can change; anything beyond keeps what it had. */
  const REACH = 110;
  const writeRow = (j: Job): void => {
    const n = NODES[j.id], z = B.minZ + (j.row + 0.5) * MASK_CELL, g = j.g;
    const c0 = Math.max(0, Math.floor((n.x - REACH - B.minX) / MASK_CELL)), c1 = Math.min(MW - 1, Math.ceil((n.x + REACH - B.minX) / MASK_CELL));
    for (let q = c0; q <= c1; q++) {
      const x = B.minX + (q + 0.5) * MASK_CELL, d = Math.hypot(x - n.x, z - n.z);
      if (d > REACH || (n.kind !== 'heartland' && nearerNode(j.id, x, z, d))) continue;
      const i = (j.row * MW + q) * 4, w = (noise2(x * 0.16, z * 0.16) - 0.5) * 5 + (noise2(x * 0.45, z * 0.45) - 0.5) * 2;
      m[i + 1] = 255 * smoothstep(g.r + 3.5, g.r - 2.5, d + w);
      // Corruption creeps out in tongues, further along the roads it marches down.
      const tongue = noise2(x * 0.06 + 30, z * 0.06) * 0.65 + noise2(x * 0.19, z * 0.19 + 8) * 0.35, road = m[i]! / 255;
      m[i + 2] = 255 * g.corrupt * smoothstep(1, 0.55, d / Math.max(1, g.reach) + (tongue - 0.5) * 0.7 - road * 0.18);
      if (g.burn) {
        // Blast marks: blotches that widen and join up as the siege goes on, reaching past the walls.
        const blot = noise2(x * 0.2 + 70, z * 0.2) * 0.6 + noise2(x * 0.47 - 20, z * 0.47) * 0.4, edge = 1 - smoothstep(g.r + 4, g.r + 9 + g.burn * 9, d);
        m[i + 2] = Math.max(m[i + 2]!, 255 * edge * smoothstep(0.7 - g.burn * 0.085, 0.8 - g.burn * 0.085, blot) * (0.52 + g.burn * 0.12));
      }
      m[i + 3] = 255 * Math.max(d < g.r + 3 ? g.grade : 0, g.corrupt ? 0 : g.grade * (1 - smoothstep(g.r + 6, g.r + 36, d)));
    }
  };

  return {
    height, color, mask,
    uniforms: { uHeight: { value: height }, uGroundColor: { value: color }, uMask: { value: mask }, uRect: { value: new THREE.Vector4(B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ) } },
    setNode(id, g, instant) {
      live.set(id, g);
      const n = NODES[id], row = Math.max(0, Math.floor((n.z - REACH - B.minZ) / MASK_CELL)), end = Math.min(MH, Math.ceil((n.z + REACH - B.minZ) / MASK_CELL));
      const at = jobs.findIndex((j) => j.id === id);
      if (at >= 0) jobs.splice(at, 1);
      jobs.push({ id, g, row, end, instant });
    },
    update(dt) {
      if (!jobs.length) return;
      // A share of the frame, not a fixed slice: at ten pictures a second a new road would otherwise take half a minute.
      const j = jobs[0]!, stop = performance.now() + Math.min(12, Math.max(1.5, dt * 90));
      do { writeRow(j); j.row++; } while (j.row < j.end && (j.instant || performance.now() < stop));
      if (j.row >= j.end) { jobs.shift(); mask.needsUpdate = true; }
    },
    dispose() { height.dispose(); color.dispose(); mask.dispose(); live.clear(); },
  };
}

/** Each patch of land belongs to its closest node, so two rebuilds never fight over a texel. */
function nearerNode(id: NodeId, x: number, z: number, d: number): boolean {
  for (const o of NODE_IDS) if (o !== id && Math.hypot(NODES[o].x - x, NODES[o].z - z) < d) return true;
  return false;
}

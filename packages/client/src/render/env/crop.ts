import * as THREE from 'three';

/**
 * What covers the ground stands all round the player, and three quarters of it lie behind his back. So the tile it lives on is cut
 * into squares of a few paces, and only the squares in sight are handed to the graphics card. Whoever turns round finds the same
 * blades where they were: which ones there are, and how many, is not decided here.
 */
export interface Crop {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>;
  /** What is drawn now: see `spotted`. */
  readonly places: THREE.InstancedBufferAttribute;
  /** Draw so many of the list, counted from its beginning, as far as they are in sight. */
  show(count: number, view: View): void;
  /** The shape itself belongs to whoever has brought it. */
  dispose(): void;
}
/** Side of a square, m, and the most of them along one side of a tile. What a tuft may be off its place: it moves up to a trunk, and it is broad itself. */
const SQUARE = 5, MOST = 13, OFF = 2.4;
/** So far beyond the edge of the picture squares are kept in any case, and so far when they are chosen anew: whoever looks to and fro does not have them written each time. Radians. */
const NEED = 0.08, TAKE = 0.24;
const sideOf = (tile: number): number => Math.min(MOST, Math.max(1, Math.round(tile / SQUARE)));

/** Which squares of a tile are in sight: 0 no, 1 nearly, 2 yes; how many are. */
interface Sight { seen: Uint8Array; count: number; frame: number }

/** The eye, and the wedge it looks into. One per frame serves for everything that is planted. (No Math.hypot in here: it leaves rubbish behind, and that was a quarter of all there was.) */
export class View {
  /** Middle of the tiles. */
  private x = 0; private z = 0; private frame = 0;
  /** From the eye outwards: left, right and lower edge of the picture, each once narrow and once wide. */
  private readonly planes = new Float64Array(24);
  private readonly right = new THREE.Vector3(); private readonly up = new THREE.Vector3(); private readonly ahead = new THREE.Vector3();
  private ex = 0; private ey = 0; private ez = 0; private open = true;
  private readonly sights = new Map<number, Sight>();

  /** `camera`: nothing when nobody knows it; then everything is in sight. */
  look(x: number, z: number, camera: THREE.Camera | null | undefined): this {
    this.x = x; this.z = z; this.frame++;
    const c = camera as THREE.PerspectiveCamera | null | undefined;
    if (!(this.open = !c?.isPerspectiveCamera)) {
      const { right, up, ahead, planes } = this, tall = Math.tan((c!.fov * Math.PI) / 360) / c!.zoom, half = Math.atan(tall * c!.aspect), low = Math.atan(tall);
      right.set(1, 0, 0).applyQuaternion(c!.quaternion); up.set(0, 1, 0).applyQuaternion(c!.quaternion); ahead.set(0, 0, -1).applyQuaternion(c!.quaternion);
      this.ex = c!.position.x; this.ey = c!.position.y; this.ez = c!.position.z;
      const put = (n: number, side: THREE.Vector3, s: number, w: number): void => { const a = s * Math.cos(w), b = Math.sin(w); planes[n] = side.x * a + ahead.x * b; planes[n + 1] = side.y * a + ahead.y * b; planes[n + 2] = side.z * a + ahead.z * b; planes[n + 3] = Math.hypot(planes[n]!, planes[n + 2]!); };
      for (let k = 0; k < 2; k++) { const more = k ? TAKE : NEED, a = Math.min(half + more, 1.5); put(k * 12, right, 1, a); put(k * 12 + 4, right, -1, a); put(k * 12 + 8, up, 1, Math.min(low + more, 1.5)); }
    }
    return this;
  }
  /** Is anything of a round patch of ground in sight? How high it lies nobody knows, so it may be half as far up or down as it is away. */
  private sees(x: number, z: number, r: number, wide: boolean): boolean {
    if (this.open) return true;
    const dx = x - this.ex, dz = z - this.ez, tall = 5 + Math.sqrt(dx * dx + dz * dz) * 0.5, p = this.planes;
    for (let n = wide ? 12 : 0, end = n + 12; n < end; n += 4) if (p[n]! * dx + p[n + 2]! * dz - p[n + 1]! * 2 + p[n + 3]! * r + Math.abs(p[n + 1]!) * tall < 0) return false;
    return true;
  }
  /** Worked out once a frame for all kinds that share a tile. */
  squares(tile: number, from: number, to: number): Sight {
    const key = tile * 1000 + from + Math.min(to, 900) / 1000, side = sideOf(tile); let s = this.sights.get(key);
    if (!s) this.sights.set(key, (s = { seen: new Uint8Array(side * side), count: 0, frame: -1 }));
    if (s.frame === this.frame) return s;
    s.frame = this.frame; s.count = 0;
    const wide = tile / side, r = wide * 0.7072 + OFF;
    for (let c = 0; c < s.seen.length; c++) {
      // A square lies where the tile has been carried to with the player; one that is just being cut in two lies on both sides of him.
      const x0 = (Math.floor(c / side) / side - 0.5) * tile, z0 = ((c % side) / side - 0.5) * tile, ax = Math.floor((this.x - x0) / tile + 0.5), bx = Math.floor((this.x - x0 - wide) / tile + 0.5), az = Math.floor((this.z - z0) / tile + 0.5), bz = Math.floor((this.z - z0 - wide) / tile + 0.5);
      let v = 0;
      for (let i = bx; i <= ax && v < 2; i++) for (let j = bz; j <= az && v < 2; j++) {
        const x = x0 + wide / 2 + i * tile, z = z0 + wide / 2 + j * tile, d = Math.sqrt((x - this.x) ** 2 + (z - this.z) ** 2);
        if (d - r - 1 >= to || d + r + 1 <= from || !this.sees(x, z, r, true)) continue;
        v = d - r < to && d + r > from && this.sees(x, z, r, false) ? 2 : Math.max(v, 1);
      }
      s.seen[c] = v; if (v === 2) s.count++;
    }
    return s;
  }
}

/**
 * Four numbers a tuft: where it stands on its tile (x, z), how early it comes in the list, 0..1, and its turn and size in one. A matrix would say the
 * same with sixteen, and all that is in sight has to be sent whenever somebody looks round.
 */
const TURNS = 100, LARGEST = 8;
const packed = (turn: number, size: number): number => Math.floor((((turn % 6.2832) + 6.2832) % 6.2832) * TURNS) + Math.min(size / LARGEST, 0.9995);
/** For the vertex shader of whatever is planted: out of the four numbers comes the matrix everybody else has. */
export const spotted = (vertexShader: string): string => vertexShader.replace('void main() {', `attribute vec4 aSpot;
#define USE_INSTANCING
void main() {
float spotS = fract( aSpot.w ) * ${LARGEST.toFixed(1)}, spotA = floor( aSpot.w ) / ${TURNS.toFixed(1)}, spotC = cos( spotA ) * spotS, spotN = sin( spotA ) * spotS;
mat4 instanceMatrix = mat4( spotC, 0.0, - spotN, 0.0, 0.0, spotS, 0.0, 0.0, spotN, 0.0, spotC, 0.0, aSpot.x, aSpot.z, aSpot.y, 1.0 );`);

/** `spots`: place within a tile of side `tile` round the middle, turn and size, four numbers each: x, z, radians, metres. `from`, `to`: nobody stands nearer or further off, m. The material has to be `spotted`. */
export function createCrop(shape: THREE.BufferGeometry, material: THREE.Material, spots: Float32Array, tile: number, from = 0, to = Infinity): Crop {
  const n = spots.length / 4, side = sideOf(tile), cells = side * side;
  const home = (v: number): number => Math.min(side - 1, Math.max(0, Math.floor((v / tile + 0.5) * side)));
  // Sorted by square and, within one, as in the list.
  const first = new Uint32Array(cells + 1), where = new Uint32Array(n), all = new Float32Array(spots.length), order = new Uint32Array(n);
  for (let i = 0; i < n; i++) { where[i] = home(spots[i * 4]!) * side + home(spots[i * 4 + 1]!); first[where[i]! + 1]!++; }
  for (let c = 0; c < cells; c++) first[c + 1]! += first[c]!;
  const next = first.slice();
  for (let i = 0; i < n; i++) { const k = next[where[i]!]!++, o = i * 4; order[k] = i; all[k * 4] = spots[o]!; all[k * 4 + 1] = spots[o + 1]!; all[k * 4 + 2] = (i + 0.5) / n; all[k * 4 + 3] = packed(spots[o + 2]!, spots[o + 3]!); }

  const geometry = new THREE.InstancedBufferGeometry(), list = new Float32Array(n * 4), places = new THREE.InstancedBufferAttribute(list, 4), mesh = new THREE.Mesh(geometry, material);
  geometry.setIndex(shape.index); for (const [k, a] of Object.entries(shape.attributes)) geometry.setAttribute(k, a); geometry.setAttribute('aSpot', places); geometry.instanceCount = 0;
  places.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  const have = new Uint8Array(cells); let had = -1, wrote = 0;
  const upTo = (c: number, count: number): number => { let a = first[c]!, b = first[c + 1]!; while (a < b) { const m = (a + b) >> 1; if (order[m]! < count) a = m + 1; else b = m; } return a - first[c]!; };

  return {
    mesh, places,
    show(count, view) {
      mesh.visible = count > 0; if (!count) return;
      // In steps: while a number glides nobody writes the list anew in every frame.
      const step = Math.max(1, n >> 6), many = Math.min(n, Math.ceil(count / step) * step), s = view.squares(tile, from, to);
      let same = many === had && s.count > wrote * 0.6; for (let c = 0; c < cells && same; c++) same = s.seen[c]! < 2 || have[c] === 1;
      if (same) return;
      had = many; wrote = s.count; let at = 0;
      for (let c = 0; c < cells; c++) { have[c] = s.seen[c] ? 1 : 0; if (!have[c]) continue; for (let i = first[c]! * 4, end = i + upTo(c, many) * 4; i < end; i++) list[at++] = all[i]!; }
      // One is always drawn, or its shader would be made at the moment somebody turns round.
      if (!at) { for (; at < 4; at++) list[at] = all[at]!; }
      geometry.instanceCount = at / 4; places.clearUpdateRanges(); places.addUpdateRange(0, at); places.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); },
  };
}

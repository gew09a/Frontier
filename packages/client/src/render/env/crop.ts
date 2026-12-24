import * as THREE from 'three';

/**
 * What covers the ground stands all round the player, and three quarters of it lie behind his back. So the tile it lives on is cut
 * into squares of a few paces, and only the squares in sight are handed to the graphics card. Whoever turns round finds the same
 * blades where they were: which ones there are, and how many, is not decided here.
 */
export interface Crop {
  readonly mesh: THREE.InstancedMesh;
  /** Draw so many of the list, counted from its beginning, as far as they are in sight. */
  show(count: number, view: View): void;
}
/** Side of a square, m. What a tuft may be off its place: it moves up to a trunk, and it is broad itself. */
const SQUARE = 5, OFF = 2.4;
/** So far beyond the edge of the picture squares are kept in any case, and so far when they are chosen anew: whoever looks to and fro does not have them written each time. Radians. */
const NEED = 0.12, TAKE = 0.32;

/** The eye, and the wedge it looks into. One per frame serves for everything that is planted. */
export class View {
  /** Middle of the tiles. */
  x = 0; z = 0;
  /** From the eye outwards: left, right and lower edge of the picture, each once narrow and once wide. */
  private readonly planes = new Float64Array(24);
  private readonly right = new THREE.Vector3(); private readonly up = new THREE.Vector3(); private readonly ahead = new THREE.Vector3();
  private ex = 0; private ey = 0; private ez = 0; private open = true;

  /** `camera`: nothing when nobody knows it; then everything is in sight. */
  look(x: number, z: number, camera: THREE.Camera | null | undefined): this {
    this.x = x; this.z = z;
    const c = camera as THREE.PerspectiveCamera | null | undefined;
    if (!(this.open = !c?.isPerspectiveCamera)) {
      const { right, up, ahead, planes } = this, tall = Math.tan((c!.fov * Math.PI) / 360) / c!.zoom, half = Math.atan(tall * c!.aspect), low = Math.atan(tall);
      right.set(1, 0, 0).applyQuaternion(c!.quaternion); up.set(0, 1, 0).applyQuaternion(c!.quaternion); ahead.set(0, 0, -1).applyQuaternion(c!.quaternion);
      this.ex = c!.position.x; this.ey = c!.position.y; this.ez = c!.position.z;
      for (let k = 0; k < 2; k++) {
        const more = k ? TAKE : NEED, a = Math.min(half + more, 1.5), b = Math.min(low + more, 1.5);
        const put = (at: number, side: THREE.Vector3, s: number, w: number): void => { const n = k * 12 + at * 4; planes[n] = side.x * s * Math.cos(w) + ahead.x * Math.sin(w); planes[n + 1] = side.y * s * Math.cos(w) + ahead.y * Math.sin(w); planes[n + 2] = side.z * s * Math.cos(w) + ahead.z * Math.sin(w); planes[n + 3] = Math.hypot(planes[n]!, planes[n + 2]!); };
        put(0, right, 1, a); put(1, right, -1, a); put(2, up, 1, b);
      }
    }
    return this;
  }
  /** Is anything of a round patch of ground in sight? How high it lies nobody knows, so it may be half as far up or down as it is away. */
  sees(x: number, z: number, r: number, wide: boolean): boolean {
    if (this.open) return true;
    const dx = x - this.ex, dz = z - this.ez, tall = 5 + Math.hypot(dx, dz) * 0.5, p = this.planes;
    for (let n = wide ? 12 : 0, end = n + 12; n < end; n += 4) if (p[n]! * dx + p[n + 2]! * dz - p[n + 1]! * 2 + p[n + 3]! * r + Math.abs(p[n + 1]!) * tall < 0) return false;
    return true;
  }
}

/**
 * `spots`: one matrix after the other, their places within a tile of side `tile` round the middle. How early each comes in the list,
 * 0..1, is written where its height would be: the ground knows that better. `from`, `to`: nobody stands nearer or further off, m.
 */
export function createCrop(geometry: THREE.BufferGeometry, material: THREE.Material, spots: Float32Array, tile: number, from = 0, to = Infinity): Crop {
  const n = spots.length / 16, side = Math.max(1, Math.round(tile / SQUARE)), wide = tile / side, cells = side * side, r = wide * 0.7072 + OFF;
  const home = (v: number): number => Math.min(side - 1, Math.max(0, Math.floor((v / tile + 0.5) * side)));
  // Sorted by square and, within one, as in the list.
  const first = new Uint32Array(cells + 1), where = new Uint32Array(n), all = new Float32Array(spots.length), order = new Uint32Array(n);
  for (let i = 0; i < n; i++) { where[i] = home(spots[i * 16 + 12]!) * side + home(spots[i * 16 + 14]!); first[where[i]! + 1]!++; }
  for (let c = 0; c < cells; c++) first[c + 1]! += first[c]!;
  const next = first.slice();
  for (let i = 0; i < n; i++) { const to = next[where[i]!]!++; order[to] = i; all.set(spots.subarray(i * 16, i * 16 + 16), to * 16); all[to * 16 + 13] = (i + 0.5) / n; }

  const mesh = new THREE.InstancedMesh(geometry, material, n), list = mesh.instanceMatrix.array as Float32Array;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  const have = new Uint8Array(cells); let had = -1;
  /** A square lies where the tile has been carried to with the player; one that is just being cut in two lies on both sides of him. */
  const inSight = (c: number, v: View, much: boolean): boolean => {
    const x0 = (Math.floor(c / side) / side - 0.5) * tile, z0 = ((c % side) / side - 0.5) * tile;
    const ax = Math.floor((v.x - x0) / tile + 0.5), bx = Math.floor((v.x - x0 - wide) / tile + 0.5), az = Math.floor((v.z - z0) / tile + 0.5), bz = Math.floor((v.z - z0 - wide) / tile + 0.5);
    for (let i = bx; i <= ax; i++) for (let j = bz; j <= az; j++) {
      const x = x0 + wide / 2 + i * tile, z = z0 + wide / 2 + j * tile, d = Math.hypot(x - v.x, z - v.z), more = much ? wide : 0;
      if (d - r - more < to && d + r + more > from && v.sees(x, z, r, much)) return true;
    }
    return false;
  };
  const upTo = (c: number, count: number): number => { let a = first[c]!, b = first[c + 1]!; while (a < b) { const m = (a + b) >> 1; if (order[m]! < count) a = m + 1; else b = m; } return a - first[c]!; };

  return {
    mesh,
    show(count, view) {
      mesh.visible = count > 0; if (!count) return;
      // In steps: while a number glides nobody writes the list anew in every frame.
      const step = Math.max(1, n >> 6), many = Math.min(n, Math.ceil(count / step) * step);
      let same = many === had, needed = 0, held = 0;
      for (let c = 0; c < cells; c++) { const need = first[c] !== first[c + 1] && inSight(c, view, false); if (need) { needed++; if (!have[c]) same = false; } held += have[c]!; }
      if (same && held <= needed * 1.8 + 6) return;
      had = many; let at = 0;
      for (let c = 0; c < cells; c++) { have[c] = first[c] !== first[c + 1] && inSight(c, view, true) ? 1 : 0; if (!have[c]) continue; const k = upTo(c, many), a = first[c]! * 16; list.set(all.subarray(a, a + k * 16), at * 16); at += k; }
      // One is always drawn, or its shader would be made at the moment somebody turns round.
      if (!at) { list.set(all.subarray(0, 16), 0); at = 1; }
      mesh.count = at; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, at * 16); mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

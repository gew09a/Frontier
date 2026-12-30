import type { Corners } from './format.ts';
import type { Flat } from './paint.ts';
import { art, lend } from './store.ts';

/**
 * What slaves have round the neck and the wrists: plain iron bands of ours, until a delivery has such a thing. Lent like our old weapons (oldArms.ts), only that
 * these hang on a body and not in a hand, so each build has its own.
 */
type V3 = readonly [number, number, number];
/** A band: the bone it hangs on, where its middle is, which way it runs round, half as wide to the side and to the front, half as high, how thick. */
interface Band { bone: string; at: V3; round: V3; side: number; front: number; high: number; thick: number }
/** Measured on the bodies: the neck, and how far down the forearm. Metres in the space of the body at rest. */
const NECK: Readonly<Record<string, Omit<Band, 'bone'>>> = {
  elf_f: { at: [0, 1.436, -0.03], round: [0, 0.96, 0.28], side: 0.056, front: 0.066, high: 0.019, thick: 0.011 },
  dwarf_m: { at: [0, 1.065, -0.028], round: [0, 0.94, 0.34], side: 0.098, front: 0.098, high: 0.024, thick: 0.014 },
  elf_m: { at: [0, 1.521, -0.037], round: [0, 0.96, 0.28], side: 0.086, front: 0.067, high: 0.021, thick: 0.012 },
  dwarf_f: { at: [0, 1.012, -0.01], round: [0, 0.94, 0.34], side: 0.068, front: 0.066, high: 0.022, thick: 0.013 },
};
const WRIST: Readonly<Record<string, { down: number; wide: number; high: number; thick: number }>> = { elf_f: { down: 0.84, wide: 0.034, high: 0.022, thick: 0.008 }, dwarf_m: { down: 0.8, wide: 0.052, high: 0.027, thick: 0.011 }, elf_m: { down: 0.84, wide: 0.044, high: 0.024, thick: 0.009 }, dwarf_f: { down: 0.8, wide: 0.048, high: 0.025, thick: 0.01 } };
/** Iron that is never oiled: three sorts of dark, and an edge worn bright. */
const IRON = [[52, 50, 51], [62, 57, 55], [70, 54, 44], [104, 100, 97]] as const, ACROSS = 4;

/** Id of the piece for this build, or null: nobody has measured it, or there are no models. */
export function irons(build: string): string | null {
  const index = art(), id = `irons/${build}`, s = index?.skeletons[build], neck = NECK[build], wrist = WRIST[build]; if (!index || !s || !neck || !wrist) return null;
  if (index.pieces[id]) return id;
  const place = (bone: string): V3 | undefined => s.bones[s.roles[bone] ?? -1]?.at, bands: Band[] = [{ bone: 'chest', ...neck }];
  for (const w of ['l', 'r']) {
    const a = place(`forearm_${w}`), b = place(`hand_${w}`); if (!a || !b) return null;
    bands.push({ bone: `forearm_${w}`, at: [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * wrist.down) as unknown as V3, round: unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), side: wrist.wide, front: wrist.wide, high: wrist.high, thick: wrist.thick });
  }
  const levels = [14, 8].map((n) => forge(bands, n, (bone) => s.roles[bone] ?? 0));
  const d = new Uint8Array(ACROSS * ACROSS * 4).fill(255); for (let i = 0; i < ACROSS * ACROSS; i++) d.set(IRON[i % 4]!, i * 4);
  lend(id, { kind: 'armor', skeleton: build, file: '', levels: levels.map((c) => ({ at: 0, verts: c.uv.length / 2, tris: c.index.length / 3, skin: id })), hides: [], fits: [build] }, levels, { w: ACROSS, h: ACROSS, d } satisfies Flat);
  return id;
}
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Across a band from its upper lip over the outside to its lower one: how far out (0 the skin, 1 all of its thickness) and how high (1 the edge), and which way it looks. */
const EDGE = [[[-0.6, 1], [0.7, 1], 1], [[0.7, 1], [1, 0.72], 3], [[1, 0.72], [1, -0.72], 0], [[1, -0.72], [0.7, -1], 3], [[0.7, -1], [-0.6, -1], 1]] as const;
function forge(bands: readonly Band[], n: number, boneOf: (role: string) => number): Corners {
  const position: number[] = [], normal: number[] = [], smooth: number[] = [], uv: number[] = [], bone: number[] = [], index: number[] = [], byte = (v: V3): number[] => [...v.map((x) => Math.round(x * 127)), 0];
  for (const [which, b] of bands.entries()) {
    const up = unit(b.round), right = unit(cross(up, Math.abs(up[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])), ahead = cross(right, up), hung = boneOf(b.bone);
    for (let i = 0; i < n; i++) for (const [from, to, sort] of EDGE) {
      const first = position.length / 3, tone = sort === 0 ? [0, 1, 0, 2, 1, 0, 2][(i + which * 3) % 7]! : sort;
      for (const [out, high] of [from, to]) for (const k of [i, i + 1]) {
        const a = (k / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), x = s * (b.side + out * b.thick), z = c * (b.front + out * b.thick), y = high * b.high, away = [0, 1, 2].map((q) => right[q]! * s + ahead[q]! * c) as unknown as V3, across = (from[1] - to[1]) * b.high, along = (to[0] - from[0]) * b.thick;
        position.push(...[0, 1, 2].map((q) => b.at[q]! + right[q]! * x + ahead[q]! * z + up[q]! * y));
        normal.push(...byte(unit([0, 1, 2].map((q) => away[q]! * across + up[q]! * along) as unknown as V3))); smooth.push(...byte(unit([0, 1, 2].map((q) => away[q]! + up[q]! * high * 0.6) as unknown as V3)));
        uv.push(((tone + 0.5) / ACROSS) * 65535, (0.5 / ACROSS) * 65535); bone.push(hung, 0, 0, 0);
      }
      index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
    }
  }
  const verts = uv.length / 2;
  return { position: Float32Array.from(position), normal: Int8Array.from(normal), tangent: new Int8Array(verts * 4), smooth: Int8Array.from(smooth), uv: Uint16Array.from(uv), bone: Uint8Array.from(bone), weight: Uint8Array.from({ length: verts * 4 }, (_, i) => (i % 4 ? 0 : 255)), index: Uint16Array.from(index) };
}

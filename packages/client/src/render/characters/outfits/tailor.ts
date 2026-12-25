import { type BoneName, type Rig } from '../rig.ts';
import { createMeshBuilder, finely, mirrorX, xf, type Facet, type Paint, type Poly, type V3, type WeightFn, type Weights } from '../../materials/geo/index.ts';
import { fitOf, type Frame } from './frames.ts';
import { pack, type Pack } from './pack.ts';
import type { Palette } from './palettes.ts';
import type { Company, Tailor } from './types.ts';

/** Parts are drawn, and painted, in the proportions of their home body; here they are taken in for another one. */
function refit(paint: Paint, k: V3): Paint {
  const back = (f: Facet): Facet => ({ g: f.g, x: f.x / k[0], y: f.y / k[1], z: f.z / k[2], nx: f.nx, ny: f.ny, nz: f.nz });
  const { c, glow, fade } = paint;
  return {
    ...paint, c: typeof c === 'function' ? (f) => c(back(f)) : c, ...(typeof glow === 'function' ? { glow: (f: Facet) => glow(back(f)) } : {}),
    ...(fade ? { fade: [fade[0] * k[1], fade[1] * k[1], fade[2]] as const } : {}),
  };
}

export interface Order { rig: Rig; home: Frame; frame: Frame; pal: Palette; with: Company; /** It is held, not worn: it hangs from the grips and not from the hands. */ held?: boolean }
/** Hand to grip, where the body has one. */
const GRIPS: Readonly<Record<string, string>> = { handR: 'gripR', handL: 'gripL' };

/**
 * One garment, a few parts at a time: the caller stops wherever his time is up. Shaping the parts is quick
 * and happens at once; painting them facet by facet is what takes long.
 */
export function* stitches(o: Order, build: (b: Tailor) => void): Generator<void, Pack> {
  const main = createMeshBuilder(), small = createMeshBuilder(), { rig } = o;
  let mb = main, fitted = true;
  const waiting: (() => void)[] = [];
  const bone = (n: string): number => {
    const i = (o.held && GRIPS[n] !== undefined ? rig.index[GRIPS[n]!] : undefined) ?? rig.index[n];
    if (i === undefined) throw new Error(`unknown bone ${n}`);
    return i;
  };
  const part = (name: BoneName | (string & {}), poly: Poly, paint: Paint, weights?: Weights | WeightFn): void => {
    const i = bone(name), k = fitted ? fitOf(o.home, o.frame, name) : ([1, 1, 1] as const);
    const same = k[0] === 1 && k[1] === 1 && k[2] === 1;
    const w: Weights | WeightFn = weights === undefined ? [[i, 1]] : same || typeof weights !== 'function' ? weights : (x, y, z) => weights(x / k[0], y / k[1], z / k[2]);
    const to = mb;
    waiting.push(() => to.add(same ? poly : xf(poly, { s: k }), same ? paint : refit(paint, k), [rig.rest[i * 3]!, rig.rest[i * 3 + 1]!, rig.rest[i * 3 + 2]!], w));
  };
  const b: Tailor = {
    rig, bone, part, frame: o.frame, home: o.home, pal: o.pal, with: o.with,
    get triangles() { return main.triangles + small.triangles; },
    sides(fn) { fn(-1, 'R'); fn(1, 'L'); },
    mir: (s, p) => (s < 0 ? mirrorX(p) : p),
    fine(fn) { const was = mb; mb = small; try { fn(); } finally { mb = was; } },
    own(fn) { const was = fitted; fitted = false; try { fn(); } finally { fitted = was; } },
    both(name, poly, paint) { part(`${name}L`, poly, paint); part(`${name}R`, mirrorX(poly), paint); },
  };
  finely('body', () => build(b));
  for (const sewOn of waiting) { yield; sewOn(); }
  yield;
  if (main.triangles === 0) return NOTHING;
  return pack(main.raw!, small.triangles > 0 ? small.raw! : null);
}
export function sew(o: Order, build: (b: Tailor) => void): Pack {
  const g = stitches(o, build);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** For slots that show nothing. */
export const NOTHING: Pack = { verts: 0, pos: new Float32Array(0), nor: new Int8Array(0), smo: new Int8Array(0), col: new Uint16Array(0), fx: new Uint8Array(0), si: new Uint8Array(0), sw: new Uint8Array(0), idx: new Uint16Array(0), fine: new Uint16Array(0), bones: [] };

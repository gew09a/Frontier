import { mulberry32 } from '@frontier/shared';
import { slab } from './rocks.ts';
import { join, part, polar, stone, type Paint, type Poly, type Prop } from './shapes.ts';
import { lavarock, lavaspire } from './strange.ts';
import { burnttree } from './wrong.ts';
import type { DressKind, Level, WarmKind, WildEntry } from './types.ts';

/** What lava leaves along its banks. All of it lies with its length along x and leans towards +z, away from the stream. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
const SCORCHED: Paint['c'] = (f) => (f.ny > 0.62 ? (f.g % 5 === 1 ? '#4a3f3e' : '#423d40') : f.g % 6 === 2 ? '#382725' : '#201e21');

/** Crust the stream has pushed up on its bank: plates on edge and across each other, every winter another layer. */
function crustplates(v: number, l: Level): Prop {
  const r = mulberry32(12_300 + v), out: Poly[] = [], n = l === 2 ? 1 : l ? 3 : 7, d = l ? -1 : 0;
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - 0.5 : 0, w = 0.46 + r() * 0.34, back = (i % 2) * 0.34; out.push(slab(r, [t * 2.5 + (r() - 0.5) * 0.3, 0.16 + r() * 0.16 + (i % 2 ? 0 : 0.1), back - 0.12 + (r() - 0.5) * 0.24], [w, 0.085 + r() * 0.07, 0.44 + r() * 0.26], [0.28 + r() * 0.62, (r() - 0.5) * 1.1, (r() - 0.5) * 0.5], d)); }
  if (!l) for (let i = 0; i < 6; i++) { const z = 0.1 + r() * 0.14; out.push(stone(r, [(r() - 0.5) * 2.9, z * 0.4, 0.45 + r() * 0.5], [z, z * 0.75, z], { detail: 0 })); }
  return [part(join(...out), { c: SCORCHED, v: 0.08, top: 0.1, fade: [0, 0.4, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
/** A piece of the levee as it broke: thick beds on top of each other, sharp where the stream has torn at them. */
function levee(v: number, l: Level): Prop {
  const r = mulberry32(12_310 + v), out: Poly[] = [], n = l === 2 ? 1 : l ? 2 : 4, d = l ? -1 : 0;
  for (let i = 0; i < n; i++) { const w = 0.86 - i * 0.13 + r() * 0.16; out.push(slab(r, [(r() - 0.5) * 0.5, 0.16 + i * 0.25, (r() - 0.5) * 0.36], [w, 0.17 + r() * 0.05, w * (0.62 + r() * 0.2)], [0.08 + r() * 0.22, r() * 1.4 - 0.7, (r() - 0.5) * 0.3], d)); }
  if (l !== 2) out.push(slab(r, [1.05, 0.2, 0.2], [0.4, 0.14, 0.34], [0.7, r() * 2, 0.3], d));
  if (!l) for (let i = 0; i < 6; i++) { const z = 0.1 + r() * 0.17; out.push(slab(r, polar(r() * 6.28, 1 + r() * 0.5, z * 0.4), [z, z * 0.55, z * 0.8], [r(), r() * 6, r()], -1)); }
  return [part(join(...out), { c: SCORCHED, v: 0.09, top: 0.08, fade: [0, 0.6, 0.5], surf: l === 2 ? 'none' : 'stone' })];
}
/** A tongue that ran over once and went cold: a flat cake of rock, its skin pushed together into folds, bow behind bow, the way it was going (+z). */
function ropes(v: number, l: Level): Prop {
  const r = mulberry32(12_320 + v), rings = l === 2 ? 2 : l ? 4 : 15, seg = l === 2 ? 7 : l ? 10 : 22, long = 1.5 + v * 0.25, wide = 1.05 - v * 0.08, p: number[] = [0, 0.2, -long * 0.2], f: number[] = [], g: number[] = [], out: number[] = Array.from({ length: seg }, () => 0.88 + r() * 0.24), bow = 5 + v;
  for (let k = 1; k <= rings; k++) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, q = (k / rings) * out[i]!, x = Math.sin(a) * wide * q, z = Math.cos(a) * long * q, from = Math.hypot(x * 1.25, z + long) / (2 * long);
    p.push(x, k === rings ? -0.12 : 0.24 * (1 - (k / rings) ** 3) + (l ? 0 : 0.055 * Math.sin(from * Math.PI * 2 * bow) * smooth(0.12, 0.4, from) * (1 - (k / rings) ** 4)), z);
  }
  const at = (k: number, i: number): number => (k === 0 ? 0 : 1 + (k - 1) * seg + (i % seg));
  for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { if (k) { f.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1)); g.push(k, k); } else { f.push(0, at(1, i), at(1, i + 1)); g.push(k); } }
  return [part({ p, f, g, crease: 60 }, { c: (q) => (q.ny > 0.94 ? '#474345' : q.ny > 0.8 ? '#322f32' : '#232023'), v: 0.05, top: 0.06, surf: l === 2 ? 'none' : 'stone' })];
}
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const BURNT = { crustplates: three(crustplates), levee: three(levee), ropes: three(ropes) } satisfies Partial<Record<DressKind, WildEntry>>;
/** The family of growth, not of what lies about: trees and boulders (kinds.ts). */
export const WARM: Readonly<Record<WarmKind, WildEntry>> = { hotrock: three((v, l) => lavarock(v, l, true)), hottree: three((v, l) => burnttree(v, l, true)), hotspire: three((v, l) => lavaspire(v, l, true)) };

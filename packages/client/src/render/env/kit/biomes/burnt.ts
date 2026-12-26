import { mulberry32 } from '@frontier/shared';
import { slab } from './rocks.ts';
import { join, part, polar, stone, tube, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/** What lava leaves along its banks. All of it lies with its length along x and leans towards +z, away from the stream. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
const SCORCHED: Paint['c'] = (f) => (f.ny > 0.62 ? (f.g % 5 === 1 ? '#5a4c48' : '#4d4748') : f.g % 6 === 2 ? '#46302b' : '#2b2729');

/** Crust the stream has pushed up on its bank: plates on edge and across each other, every winter another layer. */
function crustplates(v: number, l: Level): Prop {
  const r = mulberry32(12_300 + v), out: Poly[] = [], n = l === 2 ? 1 : l ? 3 : 7, d = l ? -1 : 0;
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) - 0.5 : 0, w = 0.46 + r() * 0.34, back = (i % 2) * 0.34; out.push(slab(r, [t * 2.5 + (r() - 0.5) * 0.3, 0.16 + r() * 0.16 + (i % 2 ? 0 : 0.1), back - 0.12 + (r() - 0.5) * 0.24], [w, 0.085 + r() * 0.07, 0.44 + r() * 0.26], [0.28 + r() * 0.62, (r() - 0.5) * 1.1, (r() - 0.5) * 0.5], d)); }
  if (!l) for (let i = 0; i < 6; i++) { const z = 0.1 + r() * 0.14; out.push(stone(r, [(r() - 0.5) * 2.9, z * 0.4, 0.45 + r() * 0.5], [z, z * 0.75, z], { detail: 0 })); }
  return [part(join(...out), { c: SCORCHED, v: 0.08, top: 0.1, fade: [0, 0.4, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
/** A block out of the levee, as it broke. */
function levee(v: number, l: Level): Prop {
  const r = mulberry32(12_310 + v), out: Poly[] = [stone(r, [0, 0.34, 0], [0.95 + 0.2 * v, 0.62, 0.7], { detail: l ? 0 : 1, cuts: 9 }), ...(l === 2 ? [] : [slab(r, [0.2, 0.86, 0.08], [0.72, 0.13, 0.5], [0.16, r() * 0.8, 0.1], l ? -1 : 0), stone(r, [-0.95, 0.18, 0.3], [0.42, 0.34, 0.4], { detail: 0 })])];
  if (!l) for (let i = 0; i < 5; i++) { const z = 0.14 + r() * 0.2; out.push(stone(r, polar(r() * 6.28, 1 + r() * 0.5, z * 0.4), [z, z * 0.8, z], { detail: 0 })); }
  return [part(join(...out), { c: SCORCHED, v: 0.09, top: 0.12, fade: [0, 0.7, 0.55], surf: l === 2 ? 'none' : 'stone' })];
}
/** A tongue that ran over once and went cold: folds like rope, bow behind bow, the way it was going (+z). */
function ropes(v: number, l: Level): Prop {
  const r = mulberry32(12_320 + v), out: Poly[] = [], n = l === 2 ? 1 : l ? 2 : 5, wide = 0.95 + v * 0.18, seg = l ? 4 : 8;
  for (let i = 0; i < n; i++) {
    const back = i * 0.36, w = wide * (1 - i * 0.07), p: V3[] = Array.from({ length: seg + 1 }, (_, k) => { const a = (k / seg - 0.5) * 2.5; return [Math.sin(a) * w, 0.05 + 0.05 * Math.cos(a) + (r() - 0.5) * 0.02, Math.cos(a) * w * 0.8 - back]; });
    out.push(tube(p, Array.from({ length: seg + 1 }, (_, k) => 0.05 + 0.15 * Math.sin((k / seg) * Math.PI)), l ? 4 : 7, 0.62));
  }
  return [part(join(...out), { c: (f) => (f.ny > 0.55 ? '#565052' : '#312d2f'), v: 0.06, top: 0.12, fade: [0, 0.16, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
export const BURNT = { crustplates: three(crustplates), levee: three(levee), ropes: three(ropes) } satisfies Partial<Record<DressKind, WildEntry>>;

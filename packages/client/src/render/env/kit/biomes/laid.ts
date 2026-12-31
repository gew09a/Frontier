import { mulberry32 } from '@frontier/shared';
import { slab } from './rocks.ts';
import { join, part, tube, type Poly, type Prop } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/** Stones of three kinds of country: grey, red, black. `seed % 3` says which. */
const TONES = [['#8b877d', '#6d6a63'], ['#9b7058', '#74483a'], ['#4d484b', '#2e2a2d']] as const;
/** A piece of dry wall under the edge of a road, where the hill falls away: laid without mortar, leaning into the slope, its top a hand over the ground, its face towards +z. */
function drystone(v: number, l: Level, /** From its foot to the ground at its top. */ deep = 1.24): Prop {
  const r = mulberry32(12_400 + v + Math.round(deep * 100)), [light, dark] = TONES[v % 3]!, out: Poly[] = [], rows = l === 2 ? 1 : Math.round((deep + 0.36) * (l ? 1.2 : 2.6)), long = 2.7;
  if (l === 2) out.push(slab(r, [0, (0.36 - deep) / 2, 0], [long / 2, (deep + 0.36) / 2, 0.26], [-0.12, 0, 0], -1)); else for (let j = 0; j < rows; j++) {
    const h = (deep + 0.36) / rows, y = -deep + j * h + h / 2; let x = -long / 2 - (j % 2 ? 0.2 : 0);
    while (x < long / 2 - 0.1) { const w = (l ? 0.7 : 0.34) + r() * (l ? 0.5 : 0.42), out_ = 0.2 + (deep - 1.24) * 0.13 - j * h * 0.13; out.push(slab(r, [x + w / 2, y + (r() - 0.5) * 0.05, out_ + (r() - 0.5) * 0.09], [w / 2 + 0.015, h * (0.5 + r() * 0.06), 0.24 + r() * 0.07], [(r() - 0.5) * 0.12, (r() - 0.5) * 0.14, (r() - 0.5) * 0.09], -1)); x += w; }
  }
  // The odd stone that has come loose lies at its foot or on top.
  if (!l) for (let i = 0; i < 2; i++) out.push(slab(r, [(r() - 0.5) * 2.2, 0.4, 0.1], [0.2, 0.09, 0.16], [r() * 0.3, r() * 3, 0.1], -1));
  return [part(join(...out), { c: (f) => (f.ny > 0.6 || f.g % 5 === 1 ? light : dark), v: 0.1, top: 0.12, fade: [-deep, 0.2, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
/** What has come down from a wall and did not break: three or four blocks as high as a hip, tilted into the ground, splinters round them. */
function fallen(v: number, l: Level): Prop {
  const r = mulberry32(12_450 + v), [light, dark] = TONES[v % 3]!, out: Poly[] = [], n = l === 2 ? 1 : l ? 2 : 4, d = l ? -1 : 0;
  for (let i = 0; i < n; i++) { const w = i ? 0.42 + r() * 0.3 : 0.95, a = i * 2.2 + r(); out.push(slab(r, [i ? Math.sin(a) * 1.15 : 0, w * 0.34, i ? Math.cos(a) * 0.95 : 0], [w, w * (0.5 + r() * 0.14), w * (0.6 + r() * 0.25)], [(r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.6], d)); }
  if (!l) for (let i = 0; i < 6; i++) { const z = 0.1 + r() * 0.16, a = r() * 6.28, m = 1.1 + r() * 0.9; out.push(slab(r, [Math.sin(a) * m, z * 0.35, Math.cos(a) * m], [z, z * 0.6, z * 0.8], [r(), r() * 6, r()], -1)); }
  return [part(join(...out), { c: (f) => (f.ny > 0.55 ? light : dark), v: 0.1, top: 0.14, fade: [0, 0.7, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
/** One step of a path up a slope; uphill is +z. 0 to 3: two or three flat stones with their front edge free; 4 to 7: a log across it behind two pegs, trodden earth behind. */
function trailstep(v: number, l: Level): Prop {
  const r = mulberry32(12_500 + v), out: Poly[] = [], [light, dark] = TONES[0];
  if (v > 3) {
    out.push(tube([[-1.18 - r() * 0.12, 0.05, (r() - 0.5) * 0.1], [0, 0.07, (r() - 0.5) * 0.08], [1.16 + r() * 0.14, 0.05, (r() - 0.5) * 0.1]], [0.115, 0.125, 0.105], l === 2 ? 3 : l ? 5 : 7));
    if (l < 2) for (const s of [-1, 1]) out.push(tube([[s * (0.82 + r() * 0.12), -0.2, -0.15], [s * 0.86, 0.17 + r() * 0.05, -0.17]], [0.045, 0.04], 4));
    return [part(join(...out), { c: (f) => (f.ny > 0.5 ? '#8a7860' : '#54463a'), v: 0.1, surf: l === 2 ? 'none' : 'bark' })];
  }
  const n = l === 2 ? 1 : 2 + (v % 2); let x = -1.12;
  for (let i = 0; i < n; i++) { const w = l === 2 ? 2.2 : (2.24 / n) * (0.86 + r() * 0.26); out.push(slab(r, [x + w / 2, -0.03 + (r() - 0.5) * 0.05, 0.2 + (r() - 0.5) * 0.12], [w / 2 - 0.02, 0.14, 0.31 + r() * 0.07], [(r() - 0.5) * 0.07, (r() - 0.5) * 0.16, (r() - 0.5) * 0.07], -1)); x += w; }
  return [part(join(...out), { c: (f) => (f.ny > 0.55 || f.g % 4 === 1 ? light : dark), v: 0.1, top: 0.1, surf: l === 2 ? 'none' : 'stone' })];
}
/** Knee-high and laid dry, for the outer side of a bend: its length goes along x, one end has begun to come down. */
function parapet(v: number, l: Level): Prop {
  const r = mulberry32(12_540 + v), out: Poly[] = [], [light, dark] = TONES[0], long = 1.62, rows = l === 2 ? 1 : l ? 2 : 4, high = 0.4 + 0.08 * (v % 3), foot = 0.35;
  if (l === 2) out.push(slab(r, [0, (high - foot) / 2, 0], [long / 2, (high + foot) / 2, 0.2], [0, 0, 0], -1)); else for (let j = 0; j < rows; j++) {
    const h = (high + foot) / rows, y = -foot + j * h + h / 2, end = long / 2 - (j === rows - 1 ? r() * 0.5 : 0); let x = -long / 2 - (j % 2 ? 0.14 : 0);
    while (x < end - 0.08) { const w = (l ? 0.55 : 0.26) + r() * 0.34; out.push(slab(r, [x + w / 2, y + (r() - 0.5) * 0.05, (r() - 0.5) * 0.09], [w / 2 + 0.012, h * (0.5 + r() * 0.07), 0.25 - j * 0.025 + r() * 0.05], [(r() - 0.5) * 0.14, (r() - 0.5) * 0.18, (r() - 0.5) * 0.12], -1)); x += w; }
  }
  return [part(join(...out), { c: (f) => (f.ny > 0.6 || f.g % 5 === 1 ? light : dark), v: 0.1, top: 0.12, fade: [-foot, 0.15, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
export const LAID = { trailstep: { variants: 8, build: trailstep }, parapet: { variants: 6, build: parapet },  fallen: { variants: 6, build: fallen }, drystone: { variants: 6, build: drystone }, highwall: { variants: 6, build: (v, l) => drystone(v, l, 3.9) } } satisfies Partial<Record<DressKind, WildEntry>>;

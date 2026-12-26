import { mulberry32 } from '@frontier/shared';
import { slab } from './rocks.ts';
import { join, part, type Poly, type Prop } from './shapes.ts';
import type { DressKind, Level, WildEntry } from './types.ts';

/** Stones of three kinds of country: grey, red, black. `seed % 3` says which. */
const TONES = [['#8b877d', '#6d6a63'], ['#b07452', '#8a5038'], ['#4d484b', '#2e2a2d']] as const;
/** A piece of dry wall under the edge of a road, where the hill falls away: laid without mortar, leaning into the slope, its top a hand over the ground, its face towards +z. */
function drystone(v: number, l: Level): Prop {
  const r = mulberry32(12_400 + v), [light, dark] = TONES[v % 3]!, out: Poly[] = [], rows = l === 2 ? 1 : l ? 2 : 5, long = 2.7;
  if (l === 2) out.push(slab(r, [0, -0.45, 0], [long / 2, 0.8, 0.26], [-0.12, 0, 0], -1)); else for (let j = 0; j < rows; j++) {
    const h = 1.6 / rows, y = -1.24 + j * h + h / 2; let x = -long / 2 - (j % 2 ? 0.2 : 0);
    while (x < long / 2 - 0.1) { const w = (l ? 0.7 : 0.34) + r() * (l ? 0.5 : 0.42), out_ = 0.2 - j * h * 0.13; out.push(slab(r, [x + w / 2, y + (r() - 0.5) * 0.05, out_ + (r() - 0.5) * 0.09], [w / 2 + 0.015, h * (0.5 + r() * 0.06), 0.24 + r() * 0.07], [(r() - 0.5) * 0.12, (r() - 0.5) * 0.14, (r() - 0.5) * 0.09], -1)); x += w; }
  }
  // The odd stone that has come loose lies at its foot or on top.
  if (!l) for (let i = 0; i < 2; i++) out.push(slab(r, [(r() - 0.5) * 2.2, 0.4, 0.1], [0.2, 0.09, 0.16], [r() * 0.3, r() * 3, 0.1], -1));
  return [part(join(...out), { c: (f) => (f.ny > 0.6 || f.g % 5 === 1 ? light : dark), v: 0.1, top: 0.12, fade: [-1.2, 0.2, 0.6], surf: l === 2 ? 'none' : 'stone' })];
}
export const LAID = { drystone: { variants: 6, build: drystone } } satisfies Partial<Record<DressKind, WildEntry>>;

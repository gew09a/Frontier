import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { HERO_RIG } from './warrior.ts';

/** Where the spell of many voices is spoken, and what it is spoken against (shared/src/frontline/gear/chorus.ts). */
const stone: Paint = { c: (f) => (f.ny > 0.75 ? '#b9b4c4' : f.g % 3 === 0 ? '#77728a' : '#918ca2'), v: 0.1, top: 0.2 }, chalk: Paint = { c: '#dfe6ff', glow: 0.75, line: 0, v: 0 };
const dark: Paint = { c: (f) => (f.g % 4 === 0 ? '#3b2626' : '#4d3230'), v: 0.16, top: 0.14 }, red: Paint = { c: '#ff5a3c', glow: 0.95, line: 0, v: 0 }, veil: Paint = { c: (f) => (f.g % 2 ? '#8f1f28' : '#6e1622'), glow: 0.45, line: 0, v: 0.1 };
const ring = (r: number, w: number, y: number, n = 40): Poly => join(...Array.from({ length: n }, (_, i): Poly => { const a = (i / n) * Math.PI * 2, b = ((i + 0.86) / n) * Math.PI * 2; return tube([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r]], [w, w], 4, 0.35); }));
const seat = (i: number): V3 => { const a = (i / 5) * Math.PI * 2; return [Math.sin(a) * 2.6, 0, Math.cos(a) * 2.6]; };

/** Five stones for five people, and a chalk line from each to each: one sees where one is missing. */
const speakingCircle: CharacterDefinition = {
  rig: HERO_RIG, anim: stillAnims(HERO_RIG, 400), rim: '#dfe6ff', rimStrength: 0.9, muzzle: { bone: 'root', at: [0, 0.4, 0] }, glows: [], height: 0.9, radius: 0.5,
  build(b) {
    for (let i = 0; i < 5; i++) { const [x, , z] = seat(i); b.part('root', xf(rock(mulberry32(140 + i), 0.24, { detail: 1, cuts: 1, rough: 0.07, squash: [0.8, 1.5, 0.8] }), { p: [x, 0.2, z], r: [0, i, 0.08] }), stone); b.part('root', xf(ring(0.42, 0.018, 0.045, 14), { p: [x, 0, z] }), chalk); }
    b.part('root', join(ring(2.6, 0.028, 0.045), ring(2.95, 0.016, 0.045), ...Array.from({ length: 5 }, (_, i) => { const a = seat(i), c = seat((i + 2) % 5); return tube([[a[0] * 0.84, 0.045, a[2] * 0.84], [c[0] * 0.84, 0.045, c[2] * 0.84]], [0.02, 0.02], 4, 0.35); })), chalk);
  },
};
/** Two leaning posts and what they have hung between them. One can see through it, and should not. */
const hungWard: CharacterDefinition = {
  rig: HERO_RIG, anim: stillAnims(HERO_RIG, 400), rim: '#ff9a7c', rimStrength: 1.2, muzzle: { bone: 'root', at: [0, 2, 0] }, glows: [], height: 4.4, radius: 1.6,
  build(b) {
    const post = (s: number): Poly => tube([[s * 2.5, 0, 0], [s * 2.35, 1.6, 0.1], [s * 2.5, 3.2, 0], [s * 2.1, 4.5, -0.1]], [0.26, 0.2, 0.16, 0.04], 6);
    b.part('root', join(post(1), post(-1)), dark);
    b.part('root', join(...[-1, 1].flatMap((s) => [0.7, 1.7, 2.7].map((y, i) => xf(loft([{ y: -0.08, r: 0.27 - i * 0.03 }, { y: 0.08, r: 0.27 - i * 0.03 }], { n: 8 }), { p: [s * 2.42, y, 0.04] })))), red);
    // Strips, not a sheet: the light goes through between them.
    b.part('root', join(...Array.from({ length: 9 }, (_, i): Poly => { const x = -1.9 + i * 0.475, sag = 0.5 * (1 - (x / 2) ** 2); return tube([[x, 0.25, 0], [x + 0.06, 1.5, 0.08], [x - 0.05, 2.8, 0], [x, 4 - sag, 0]], [0.05, 0.13, 0.12, 0.04], 4, 0.3); })), veil);
    b.part('root', join(tube([[-2.4, 4.1, 0], [0, 3.5, 0.05], [2.4, 4.1, 0]], [0.06, 0.05, 0.06], 5), xf(ring(0.62, 0.045, 0, 18), { p: [0, 2, 0.16], r: [Math.PI / 2, 0, 0] }), ...[0, 1, 2].map((i) => xf(tube([[-0.6, 2, 0.16], [0.6, 2, 0.16]], [0.03, 0.03], 4), { p: [0, 0, 0], r: [0, 0, 0] })).slice(0, 1)), red);
  },
};
export const FRONT_CHORUS = { speaking_circle: speakingCircle, hung_ward: hungWard };

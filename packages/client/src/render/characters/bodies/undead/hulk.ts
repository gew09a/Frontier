import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, clothRow, isBladeEdge, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type CharacterDefinition } from '../../body.ts';
import { shambleAnims } from '../../clips/shamble.ts';
import { horn, limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { bigHead } from '../beast-kit.ts';
import { bareFoot, clawHand, deadHead, rag, ragPaint, type Flesh } from './kit.ts';

/**
 * The charnel hulk: what a gravedigger makes who has run out of whole ones. Four men's worth of back,
 * a cleaver where one hand was, a third arm to hold the light, and a second head that does the thinking.
 */
const RIG: RigSpec = {
  hipY: 1.06, hipW: 0.27, thigh: 0.42, shin: 0.4, ankle: 0.18, toe: 0.24, heel: 0.12,
  spineY: 1.22, chestY: 1.52, neckY: 2.02, neckZ: 0.24, shoulderX: 0.66, shoulderY: 1.92, upperArm: 0.5, foreArm: 0.5,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 2.05, 0.3], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 1.14, 0.42], drive: { k: 'skirt', face: 'F', amount: 0.6 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.14, -0.32], drive: { k: 'skirt', face: 'B', amount: 0.6 } },
    // The third arm comes out behind the left shoulder and does what the left does, later.
    { name: 'arm3', parent: 'chest', pos: [0.34, 2.12, -0.3], drive: { k: 'echo', of: 'armL', lag: 0.35, mul: 0.35, add: [-2.5, 0.2, -0.35] } }, { name: 'fore3', parent: 'arm3', pos: [0.34, 1.74, -0.3], drive: { k: 'echo', of: 'foreL', lag: 0.4, mul: 0.7, add: [0.5, 0, 0] } },
    { name: 'lamp', parent: 'fore3', pos: [0.34, 1.34, -0.3], drive: { k: 'hang', stiff: 22, swing: 0.5 } },
    { name: 'head2', parent: 'chest', pos: [-0.42, 2.0, 0.1], drive: { k: 'twitch', amount: 0.5, rate: 1.1 } },
    { name: 'chain', parent: 'foreL', pos: [0.72, 1.1, 0], drive: { k: 'cloth', stiff: 24, lift: 0.06, back: 0, min: -0.8, max: 0.8, wag: 0.1 } },
    { name: 'flies', parent: 'chest', pos: [0, 2.3, 0], drive: { k: 'float', bob: 0.12, rate: 2.6, spin: 1.7, orbit: 0.12 } },
  ],
};
/** Four donors, and none of them the same colour. */
const PARTS: readonly Flesh[] = [
  { skin: '#8f9279', pale: '#aaa98a', dead: '#565248', sore: '#7d4a48' }, { skin: '#9c7f74', pale: '#b89a88', dead: '#5a464a', sore: '#74323a' }, { skin: '#7b8792', pale: '#99a5ab', dead: '#4a5560', sore: '#6a4a62' }, { skin: '#a59879', pale: '#c0b190', dead: '#665843', sore: '#8a5146' },
];
const tone = (i: number): Paint => { const f = PARTS[i]!; return { v: 0.1, top: 0.18, c: (q: Facet) => (q.g % 13 === 4 ? f.sore : q.ny > 0.6 ? f.pale : f.skin) }; };
const THREAD: Paint = { c: '#2b2326', v: 0.05, line: 0 };
/** A seam and the twine across it, lying on the surface along `path`; `d` points across. */
const seam = (path: readonly V3[], d: V3, n: number, w = 0.05): Poly => join(tube(path, path.map((_, i) => (i === 0 || i === path.length - 1 ? 0.004 : 0.013)), 4), ...Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n) * (path.length - 1), k = Math.min(path.length - 2, Math.floor(u)), t = u - k, a = path[k]!, c = path[k + 1]!, p: V3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t], s = i % 2 ? 1 : 0.8; return tube([[p[0] - d[0] * w * s, p[1] - d[1] * w * s, p[2] - d[2] * w * s], [p[0], p[1], p[2] + 0.012], [p[0] + d[0] * w * s, p[1] + d[1] * w * s, p[2] + d[2] * w * s]], [0.007, 0.012, 0.007], 4); }));

export const charnelHulk: CharacterDefinition = {
  rig: RIG, anim: shambleAnims(RIG, { sp: 0.24, ch: 0.16, hd: -0.3, loll: 0.1, heavy: 2, thick: 0.52, crouch: 0.08 }), height: 2.75, radius: 1.05, rim: '#dce6b8', rimStrength: 0.8, muzzle: { bone: 'head', at: [0, 0, 0.35] }, castMuzzle: { bone: 'lamp', at: [0, -0.3, 0] }, glows: [], castTint: '#c8ee6a',
  build(b) {
    const iron: Paint = { c: (f) => (f.g % 5 === 0 ? '#6e5548' : '#5c5a60'), v: 0.13, top: 0.28 };
    b.part('hips', loft([{ y: -0.24, rx: 0.3, rz: 0.27 }, { y: -0.02, rx: 0.44, rz: 0.4, z: 0.02 }, { y: 0.18, rx: 0.47, rz: 0.45, z: 0.04 }], { n: 11 }), tone(2));
    b.part('spine', loft([{ y: -0.1, rx: 0.48, rz: 0.45, z: 0.06 }, { y: 0.08, rx: 0.55, rz: 0.53, z: 0.1 }, { y: 0.24, rx: 0.55, rz: 0.5, z: 0.07 }, { y: 0.38, rx: 0.52, rz: 0.42, z: 0.02 }], { n: 12 }), tone(3));
    b.part('chest', loft([{ y: -0.06, rx: 0.54, rz: 0.42, z: 0.02 }, { y: 0.14, rx: 0.64, rz: 0.46, z: 0.02, sq: 0.15 }, { y: 0.36, rx: 0.64, rz: 0.45, z: -0.02, sq: 0.15 }, { y: 0.56, rx: 0.46, rz: 0.38, z: -0.02 }, { y: 0.68, rx: 0.24, rz: 0.24, z: 0.02 }], { n: 12 }), { v: 0.1, top: 0.18, c: (f) => { const d = PARTS[f.x > 0.02 ? 1 : 0]!; return f.g % 13 === 4 ? d.sore : f.ny > 0.6 ? d.pale : d.skin; } });
    // Where he was opened and shut again: down the middle, and a mouth in the belly that nobody planned.
    b.part('chest', seam([[0.0, 0.5, 0.35], [0.03, 0.34, 0.435], [0.01, 0.16, 0.485], [0.03, 0.0, 0.455]], [1, 0, 0], 7, 0.055), THREAD);
    b.part('chest', seam([[0.5, 0.46, 0.2], [0.56, 0.28, 0.27], [0.58, 0.1, 0.22]], [0.4, 0, -0.9], 4), THREAD); b.part('chest', seam([[-0.2, 0.56, -0.33], [-0.1, 0.34, -0.45], [0.06, 0.14, -0.46], [0.1, -0.02, -0.43]], [1, 0, 0], 6, 0.06), THREAD);
    b.part('spine', xf(loft([{ y: -0.055, rx: 0.1, rz: 0.03 }, { y: 0.0, rx: 0.27, rz: 0.05 }, { y: 0.045, rx: 0.13, rz: 0.03 }], { n: 9 }), { p: [0.02, 0.09, 0.605], r: [-0.05, 0, 0.12] }), { c: '#4a1f28', v: 0.08, line: 0.6 });
    b.part('spine', join(...[-0.19, -0.12, -0.05, 0.02, 0.09, 0.16, 0.22].map((x, i) => horn([[x + 0.02, 0.135 + x * 0.12 - Math.abs(x) * 0.1, 0.625 - x * x * 0.8], [x + 0.02, 0.09 + x * 0.12, 0.645 - x * x * 0.8], [x + 0.03, 0.06 + x * 0.12 + (i % 2) * 0.02, 0.63 - x * x * 0.8]], 0.024, 4))), { c: '#c4b48c', v: 0.1, line: 0.6 });
    // A hump with somebody's ribs in it; hooks that held it while it dried.
    b.part('chest', xf(rock(mulberry32(7), 0.36, { detail: 1, cuts: 0, rough: 0.12, squash: [1.2, 0.85, 0.8] }), { p: [-0.12, 0.5, -0.24] }), tone(2));
    b.part('chest', join(...[0, 1, 2, 3].map((i) => tube([[-0.42 + i * 0.03, 0.34 + i * 0.1, -0.36], [-0.3 + i * 0.05, 0.42 + i * 0.11, -0.53 + i * 0.03], [-0.06 + i * 0.03, 0.46 + i * 0.1, -0.55 + i * 0.05]], [0.012, 0.03, 0.01], 5))), { c: '#b7a988', v: 0.1, top: 0.2 });
    b.part('chest', join(...[[0.3, 0.6, -0.24], [-0.36, 0.72, -0.18]].map(([x, y, z]) => tube([[x!, y!, z!], [x!, y! + 0.1, z! - 0.03], [x! + 0.05, y! + 0.17, z! - 0.02], [x! + 0.1, y! + 0.12, z!], [x! + 0.08, y! + 0.06, z! + 0.01]], [0.026, 0.024, 0.022, 0.02, 0.004], 5))), iron);
    b.part('hips', loft([{ y: 0.08, rx: 0.5, rz: 0.48, z: 0.04, tz: -0.1 }, { y: 0.17, rx: 0.51, rz: 0.49, z: 0.045, tz: -0.1 }], { n: 12 }), { c: '#4a3428', v: 0.12, top: 0.16 }); b.part('hips', xf(block(0.18, 0.17, 0.05, { bev: 0.02, n: 8 }), { p: [0, 0.08, 0.53] }), iron);
    // Butcher's apron, by the look of it.
    b.part('skirtF', cloth({ w0: 0.62, w1: 0.56, len: 0.74, cols: 6, rows: 6, thick: 0.028, curl: 0.1, belly: 0.03, hem: (u) => 0.1 * Math.sin(u * 7) }), { v: 0.13, top: 0.12, c: (f) => { const r = clothRow(f.g, 6); return f.g % 7 === 2 && r > 1 ? '#5a2a2c' : r >= 5 ? '#4b3f36' : '#77654e'; } });
    b.part('skirtB', xf(rag(0.7, 0.56, 4, { cols: 6, tear: 0.16, curl: 0.1 }), { r: [0, Math.PI, 0] }), ragPaint('#5d5044', '#463c35', 6, 4));
    // One small grey head, sunk between the shoulders; one that was somebody important, sewn on beside it.
    const big = bigHead(b, 1.32); deadHead(big, 1, PARTS[2]!, '#e6f27a', { teeth: true, long: 1.05 }); b.part('chest', loft([{ y: 0.46, rx: 0.24, rz: 0.24, z: 0.12 }, { y: 0.58, rx: 0.17, rz: 0.18, z: 0.24, tz: -0.4 }, { y: 0.66, rx: 0.15, rz: 0.16, z: 0.27, tz: -0.4 }], { n: 9 }), tone(0));
    const b2 = { ...b, get triangles() { return b.triangles; }, part: ((bone: string, p: Poly, paint: Paint) => b.part('head2', xf(p, bone === 'jaw' ? { p: [0, 0.02, 0.05], r: [0.35, 0, 0] } : {}), paint)) as typeof b.part };
    deadHead(b2, 1.02, PARTS[1]!, '#e6f27a', {}); b.part('chest', seam([[-0.55, 0.42, 0.14], [-0.42, 0.44, 0.26], [-0.28, 0.46, 0.27]], [0, 1, 0.2], 5, 0.045), THREAD);
    b.part('head2', join(...[-0.1, -0.05, 0.02, 0.08].map((x, i) => tube([[x, 0.33, -0.04], [x * 1.6, 0.3, -0.17], [x * 1.8, 0.1 - (i % 2) * 0.08, -0.2]], [0.02, 0.026, 0.002], 4))), { c: '#6e4a34', v: 0.12, line: 0.7 });
    b.part('flies', join(...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9, r = 0.42 + 0.16 * Math.sin(i * 2.3); return xf(rock(mulberry32(i), 0.016, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * r, 0.1 * Math.sin(i * 1.7), Math.cos(a) * r] }); })), { c: '#17151a', v: 0, line: 0.4 });
    b.sides((s, n) => {
      const who = s < 0 ? 1 : 3;
      b.part(`pad${n}`, b.mir(s, loft([{ y: -0.22, rx: 0.21, rz: 0.24 }, { y: 0.0, rx: 0.26, rz: 0.29 }, { y: 0.17, rx: 0.17, rz: 0.2 }, { y: 0.24, rx: 0.06, rz: 0.08 }], { n: 9 })), tone(who));
      b.part(`arm${n}`, limb(0.5, 0.21, 0.16, { bulge: 0.14, n: 8 }), tone(who)); b.part(`fore${n}`, limb(0.5, 0.175, s < 0 ? 0.13 : 0.15, { bulge: 0.2, at: 0.3, n: 8 }), tone(s < 0 ? 0 : 2));
      b.part(`arm${n}`, xf(seam(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a) * 0.19, -0.42 + 0.02 * Math.sin(a * 2), Math.cos(a) * 0.2]; }), [0, 1, 0], 8, 0.045), {}), THREAD);
      b.part(`leg${n}`, limb(0.42, 0.25, 0.18, { bulge: 0.08, n: 8 }), tone(s < 0 ? 3 : 0)); b.part(`shin${n}`, limb(0.4, 0.18, 0.14, { bulge: 0.12, n: 8 }), tone(s < 0 ? 2 : 1));
      b.part(`shin${n}`, xf(seam(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * Math.PI * 2; return [Math.sin(a) * 0.195, -0.06, Math.cos(a) * 0.2]; }), [0, 1, 0], 7, 0.04), {}), THREAD);
      bareFoot(b, n, 0.18, 0.38, 0.13, tone(s < 0 ? 2 : 1), { c: '#3a3233', v: 0.06 });
    });
    // Left: a fist and a length of cemetery chain. Right: no hand at all, only what they fitted instead.
    clawHand(b, 1, 'L', 0.26, 0.7, tone(2), { c: '#3a3233', v: 0.06 });
    b.part('foreL', join(...[-0.3, -0.38].map((y, i) => loft([{ y: y - 0.03, r: 0.165 }, { y: y + 0.03, r: 0.165 }].map((q) => ({ ...q, tx: i ? -0.15 : 0.12 })), { n: 9 }))), iron);
    b.part('chain', join(...Array.from({ length: 6 }, (_, i) => xf(tube(Array.from({ length: 7 }, (_, q): V3 => { const w = (q / 6) * Math.PI * 2; return [Math.cos(w) * 0.04, Math.sin(w) * 0.068, 0]; }), [0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016], 4), { p: [0.14, -0.06 - i * 0.104, 0], r: [0, i % 2 ? Math.PI / 2 : 0, 0] }))), iron);
    b.part('foreR', loft([{ y: -0.54, r: 0.155 }, { y: -0.38, r: 0.165 }, { y: -0.34, r: 0.15 }], { n: 9 }), iron);
    b.part('handR', xf(rock(mulberry32(3), 0.14, { detail: 0, cuts: 3 }), {}), iron);
    b.part('handR', toGrip(blade([{ y: 0.05, l: 0.05, r: 0.07, t: 0.026 }, { y: 0.2, l: 0.24, r: 0.08, t: 0.026 }, { y: 0.44, l: 0.27, r: 0.08, t: 0.024 }, { y: 0.5, l: 0.23, r: 0.08, t: 0.024 }, { y: 0.56, l: 0.29, r: 0.08, t: 0.024 }, { y: 0.92, l: 0.31, r: 0.09, t: 0.022 }, { y: 1.02, l: 0.24, r: 0.09, t: 0.016 }, { y: 1.06, l: 0.1, r: 0.06, t: 0.006 }])), { c: (f) => (isBladeEdge(f.g) ? '#a39a90' : f.g % 6 === 1 && f.y > 0.3 ? '#6b4a42' : '#5f5b5e'), v: 0.13, top: 0.12 });
    b.part('handR', toGrip(xf(loft([{ y: -0.015, r: 0.035 }, { y: 0.015, r: 0.035 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [-0.19, 0.88, 0], s: [1, 1, 1.6] })), { c: '#17151a', v: 0, line: 0 });
    // The third, thinner than the others, a woman's perhaps, holding the lantern high for them.
    b.part('arm3', limb(0.38, 0.075, 0.055, { bulge: 0.1 }), tone(1)); b.part('fore3', limb(0.4, 0.056, 0.04, { bulge: 0.16 }), tone(1)); b.part('fore3', xf(block(0.07, 0.09, 0.08, { bev: 0.02 }), { p: [0, -0.42, 0] }), tone(1)); b.part('chest', seam([[0.24, 0.62, -0.32], [0.34, 0.68, -0.24], [0.42, 0.6, -0.28]], [0, 0.7, -0.7], 4, 0.04), THREAD);
    b.part('lamp', join(tube([[0, 0.02, 0], [0, -0.14, 0]], [0.012, 0.012], 4), loft([{ y: -0.28, r: 0.12 }, { y: -0.22, r: 0.05 }, { y: -0.14, r: 0.02 }], { n: 6 }), loft([{ y: -0.56, r: 0.11 }, { y: -0.52, r: 0.12 }], { n: 6 }), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return tube([[Math.sin(a) * 0.105, -0.52, Math.cos(a) * 0.105], [Math.sin(a) * 0.105, -0.28, Math.cos(a) * 0.105]], [0.012, 0.012], 4); })), iron);
    b.part('lamp', loft([{ y: -0.52, r: 0.07 }, { y: -0.42, r: 0.09 }, { y: -0.29, r: 0.035 }], { n: 6 }), { c: '#d6f27a', glow: 1, v: 0, top: 0, line: 0 });
  },
};

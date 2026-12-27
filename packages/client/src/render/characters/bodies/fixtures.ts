import { DUNGEON_IDS, mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { FRONTS_DRAWN } from '../../env/kit/fronts/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { HERO_RIG } from './warrior.ts';

/**
 * What one can use in a dungeon. Inked and a little brighter than the furniture around it, because it
 * is what a player looks for. Used up means "dead" to the view: the lever has been thrown, the lid is up.
 */
/** Doors of dungeons are called this and the dungeon's id. */
export const DOOR = 'door_';
const wood: Paint = { c: '#7a5435', v: 0.1, top: 0.14 }, dark: Paint = { c: PAL.woodDark, v: 0.08 }, iron: Paint = { c: PAL.steelDark, top: 0.22 }, brass: Paint = { c: PAL.brass, top: 0.24 }, stone: Paint = { c: (f) => (f.g % 3 ? '#8d8878' : '#777264'), v: 0.05, top: 0.16 }, light: Paint = { c: '#a8f0e4', glow: 0.9, line: 0 };
const still = (extras: ExtraBone[] = []): { rig: RigSpec; anim: ReturnType<typeof stillAnims>; rim: string; muzzle: { bone: string; at: V3 }; glows: string[] } => { const rig: RigSpec = { ...HERO_RIG, extras }; return { rig, anim: stillAnims(rig), rim: '#ffe6bd', muzzle: { bone: 'root', at: [0, 0.8, 0] }, glows: [] }; };
const TAU = Math.PI * 2;

const lever: CharacterDefinition = {
  ...still([{ name: 'arm', parent: 'root', pos: [0, 0.62, 0], drive: { k: 'topple', rx: 1.5, after: 0, secs: 0.35 } }]), height: 1.5, radius: 0.6,
  build(b) {
    b.part('root', join(block(0.72, 0.5, 0.5, { y0: 0, bev: 0.05 }), xf(block(0.5, 0.2, 0.36, { bev: 0.04 }), { p: [0, 0.58, 0] })), stone);
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.08, 0.36, 0.3), { p: [s * 0.13, 0.72, 0] }))), iron);
    b.part('arm', xf(loft([{ y: -0.05, r: 0.055 }, { y: 0.85, r: 0.04 }], { n: 7 }), { r: [-0.75, 0, 0] }), iron);
    b.part('arm', xf(loft([{ y: 0.72, r: 0.06 }, { y: 0.98, r: 0.075 }, { y: 1.02, r: 0.04 }], { n: 8 }), { r: [-0.75, 0, 0] }), brass);
  },
};
const wheel: CharacterDefinition = {
  ...still([{ name: 'rim', parent: 'root', pos: [0, 1.25, 0.2], drive: { k: 'topple', rz: 2.6, after: 0, secs: 1.1 } }]), height: 2, radius: 0.8,
  build(b) {
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.2, 1.7, 0.26, { y0: 0, bev: 0.03 }), { p: [s * 0.42, 0, -0.05] })), xf(block(1.2, 0.2, 0.5, { y0: 0, bev: 0.04 }), {}), xf(block(1.04, 0.18, 0.24), { p: [0, 1.7, -0.05] })), dark);
    b.part('root', xf(loft([{ y: 0, r: 0.09 }, { y: 0.4, r: 0.08 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [0, 1.25, -0.2] }), iron);
    b.part('rim', join(tube(Array.from({ length: 19 }, (_, i): V3 => [Math.sin((i / 18) * TAU) * 0.55, Math.cos((i / 18) * TAU) * 0.55, 0.05]), Array.from({ length: 19 }, () => 0.05), 6), ...[0, 1, 2].map((i) => xf(block(1.08, 0.07, 0.07), { p: [0, 0, 0.05], r: [0, 0, (i / 3) * Math.PI] }))), iron);
    b.part('rim', join(...Array.from({ length: 6 }, (_, i) => { const a = ((i + 0.5) / 6) * TAU; return xf(loft([{ y: 0.52, r: 0.04 }, { y: 0.74, r: 0.05 }], { n: 6 }), { r: [0, 0, -a], p: [0, 0, 0.05] }); }), xf(loft([{ y: 0, r: 0.13 }, { y: 0.12, r: 0.09 }], { n: 9 }), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.04] })), brass);
  },
};
const lidProfile = (w: number): Poly => { const n = 7, pts = Array.from({ length: n }, (_, i): [number, number] => { const a = (i / (n - 1)) * Math.PI; return [0.33 - Math.cos(a) * 0.33, Math.sin(a) * 0.26]; }), out: Poly = { p: [], f: [], g: [] }; for (const x of [-w / 2, w / 2]) for (const [z, y] of pts) out.p.push(x, y, z); for (let i = 0; i + 1 < n; i++) { out.f.push(i, i + 1, n + i + 1, i, n + i + 1, n + i); out.g.push(i, i); } for (let i = 1; i + 1 < n; i++) { out.f.push(0, i + 1, i, n, n + i, n + i + 1); out.g.push(n, n + 1); } out.f.push(0, n, 2 * n - 1, 0, 2 * n - 1, n - 1); out.g.push(n + 2, n + 2); return out; };
const chest: CharacterDefinition = {
  ...still([{ name: 'lid', parent: 'root', pos: [0, 0.5, -0.33], drive: { k: 'topple', rx: -1.75, after: 0.1, secs: 0.5 } }]), height: 1, radius: 0.7,
  build(b) {
    b.part('root', block(1.08, 0.5, 0.66, { y0: 0 }), wood);
    b.part('root', xf(block(0.96, 0.04, 0.54), { p: [0, 0.485, 0] }), { c: '#2a1c12' });
    // What shows once the lid is up.
    b.part('root', xf(rock(mulberry32(6), 0.34, { detail: 1, cuts: 0, rough: 0.12, squash: [1.2, 0.3, 0.7] }), { p: [0, 0.46, 0] }), { c: '#d6a93f', v: 0.16, top: 0.26, glow: 0.12 });
    b.part('root', join(...[-0.42, 0.42].map((x) => xf(block(0.1, 0.52, 0.7, { y0: 0 }), { p: [x, 0, 0] })), block(1.12, 0.08, 0.7, { y0: 0 })), iron);
    b.part('lid', lidProfile(1.08), wood);
    b.part('lid', join(...[-0.42, 0.42].map((x) => xf(lidProfile(0.1), { p: [x, 0, -0.015], s: [1, 1.08, 1.045] }))), iron);
    b.part('lid', xf(block(0.18, 0.24, 0.07, { bev: 0.02 }), { p: [0, -0.02, 0.68] }), brass);
  },
};
const book: CharacterDefinition = {
  ...still(), height: 1.35, radius: 0.55,
  build(b) {
    b.part('root', join(loft([{ y: 0, r: 0.34 }, { y: 0.1, r: 0.34 }, { y: 0.14, r: 0.12 }, { y: 0.86, r: 0.1 }, { y: 0.96, r: 0.2 }], { n: 8 }), xf(block(0.7, 0.05, 0.54), { p: [0, 1.06, 0.02], r: [0.5, 0, 0] })), dark);
    b.part('root', xf(block(0.62, 0.04, 0.46), { p: [0, 1.11, 0.045], r: [0.5, 0, 0] }), { c: '#7a2f34' });
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.27, 0.06, 0.4), { p: [s * 0.145, 1.145, 0.06], r: [0.5, 0, s * -0.1] }))), { c: '#e6d6ac', v: 0.04 });
    b.part('root', join(...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => xf(block(0.19 - (i % 3) * 0.03, 0.006, 0.018), { p: [s * 0.145, 1.255 - i * 0.034, -0.06 + i * 0.062], r: [0.5, 0, s * -0.1] })))), { c: '#3a2a20', line: 0 });
  },
};
/** What one does about a prop that says "tock": a wedge half out, and the hammer leaning where the last one left it. */
const propWedge: CharacterDefinition = {
  ...still([{ name: 'wedge', parent: 'root', pos: [0, 0.34, 0], drive: { k: 'topple', drop: 0.14, after: 0.05, secs: 0.12 } }]), height: 1.5, radius: 0.6,
  build(b) {
    b.part('root', join(block(0.9, 0.2, 0.62, { y0: 0, bev: 0.03 }), xf(block(0.12, 0.3, 0.5, { y0: 0 }), { p: [-0.36, 0.18, 0] })), dark);
    b.part('wedge', xf(block(0.44, 0.3, 0.42, { bev: 0.02, tx: 0.35 }), { r: [0, 0, 0.12] }), wood);
    b.part('root', xf(loft([{ y: 0, r: 0.03 }, { y: 1.15, r: 0.026 }], { n: 7 }), { p: [0.48, 0.02, 0.16], r: [-0.12, 0, 0.26] }), wood);
    b.part('root', xf(block(0.36, 0.2, 0.2, { bev: 0.03 }), { p: [0.2, 1.14, 0.02], r: [-0.12, 0, 0.26] }), iron);
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.3, 0.06, 0.02), { p: [s * 0.09, 0.94, 0.06], r: [0, 0, s * 0.7] })), xf(block(0.05, 0.34, 0.02), { p: [0, 1.06, 0.06] })), { c: '#efe9d6', glow: 0.5, line: 0 });
  },
};
/** The rope that hangs beside the bell, and what one can do with it. */
const bell: CharacterDefinition = {
  ...still([{ name: 'rope', parent: 'root', pos: [0, 0, 0], drive: { k: 'topple', drop: 0.3, after: 0, secs: 0.6 } }]), height: 2.1, radius: 0.7,
  build(b) {
    b.part('rope', tube([[0, 5.6, -0.3], [0.03, 3.2, -0.1], [0, 1.6, 0], [0.02, 0.9, 0.03]], [0.045, 0.045, 0.045, 0.05], 7), { c: '#b39a6b', v: 0.1 });
    b.part('rope', join(xf(loft([{ y: 0.55, r: 0.05 }, { y: 0.75, r: 0.12 }, { y: 0.95, r: 0.09 }, { y: 1.05, r: 0.05 }], { n: 9 }), {}), xf(tube([[-0.13, 1.35, 0], [0, 1.2, 0.05], [0.13, 1.35, 0]], [0.05, 0.05, 0.05], 6), {})), { c: '#8c3434', v: 0.06 });
    b.part('root', loft([{ y: 0.01, r: 0.6 }, { y: 0.03, r: 0.5 }], { n: 18 }), light);
  },
};
/** Saint Orla's shoes, on a stone, dry. */
const shrine: CharacterDefinition = {
  ...still(), height: 1.4, radius: 0.6, rim: '#cfeee0',
  build(b) {
    b.part('root', join(block(0.8, 0.72, 0.8, { y0: 0, bev: 0.05 }), xf(block(0.94, 0.12, 0.94, { bev: 0.03 }), { p: [0, 0.76, 0] })), stone);
    b.part('root', xf(block(0.6, 0.02, 0.6), { p: [0, 0.832, 0] }), { c: '#5c2b30' });
    b.part('root', join(...[-1, 1].map((s) => xf(loft([{ y: 0, rx: 0.075, rz: 0.17 }, { y: 0.06, rx: 0.08, rz: 0.17 }, { y: 0.12, rx: 0.065, rz: 0.1, z: -0.06 }, { y: 0.2, rx: 0.06, rz: 0.075, z: -0.08 }], { n: 9 }), { p: [s * 0.11, 0.845, 0.02], r: [0, s * -0.14, 0] }))), { c: '#8a5f3c', v: 0.06, top: 0.2 });
    b.part('root', join(...[[-0.32, 0.3], [0.33, 0.28], [0.3, -0.3]].map(([x, z]) => xf(loft([{ y: 0, r: 0.035 }, { y: 0.16, r: 0.03 }], { n: 7 }), { p: [x!, 0.84, z!] }))), { c: '#e8d9b0' });
    b.part('root', join(...[[-0.32, 0.3], [0.33, 0.28], [0.3, -0.3]].map(([x, z]) => xf(loft([{ y: 0, r: 0.012 }, { y: 0.03, r: 0.026 }, { y: 0.1, r: 0.002 }], { n: 5 }), { p: [x!, 1.01, z!] }))), { c: '#ffc46a', glow: 1, line: 0 });
  },
};
/** Daylight in a doorway. Every way out looks like this, whatever is behind it. */
const exit: CharacterDefinition = {
  ...still([{ name: 'veil', parent: 'root', pos: [0, 0, 0], drive: { k: 'float', bob: 0.02, rate: 0.7, spin: 0 } }]), height: 3, radius: 1.1, rim: '#cfe9f2',
  build(b) {
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.36, 2.5, 0.5, { y0: 0, bev: 0.05 }), { p: [s * 0.98, 0, 0] })), xf(tube([[-0.98, 2.4, 0], [-0.7, 2.86, 0], [0, 3.1, 0], [0.7, 2.86, 0], [0.98, 2.4, 0]], [0.24, 0.23, 0.25, 0.23, 0.24], 7), {}), xf(block(2.5, 0.14, 0.9, { y0: 0 }), {})), stone);
    b.part('veil', join(xf(block(1.6, 2.5, 0.05, { y0: 0.1 }), {}), xf(block(1.1, 0.34, 0.05, { y0: 2.58 }), {})), { c: '#c4dde4', glow: 0.75, line: 0 });
  },
};

/** Whom one asks to be let in. There is nobody: the building round him is drawn by env/kit/fronts/, and he is a pebble under the sill. */
const doorway: CharacterDefinition = { ...still(), height: 6, radius: 2.2, rim: '#cfe9f2', build(b) { b.part('root', block(0.05, 0.05, 0.05, { y0: -0.4 }), stone); } };

export const FIXTURE_BODIES: Readonly<Record<string, CharacterDefinition>> = { fixture_lever: lever, fixture_wheel: wheel, fixture_chest: chest, fixture_book: book, fixture_bell: bell, fixture_prop: propWedge, fixture_shrine: shrine, fixture_exit: exit, ...Object.fromEntries([...new Set([...DUNGEON_IDS, ...Object.keys(FRONTS_DRAWN)])].map((id) => [`${DOOR}${id}`, doorway])) };

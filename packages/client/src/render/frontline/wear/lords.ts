import { hashString, mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { AnimSet } from '../../characters/animator.ts';
import type { Body, CharacterDefinition } from '../../characters/body.ts';
import { fringe, personRig, strip } from '../../characters/bodies/peoples/kit.ts';
import { dualBladeAnims } from '../../characters/clips/dual.ts';
import { withPosture } from '../../characters/clips/folk.ts';
import { greatswordAnims } from '../../characters/clips/greatsword.ts';
import { slingAnims } from '../../characters/clips/monsters/reach.ts';
import { staffAnims } from '../../characters/clips/staff.ts';
import { castGlow, horn } from '../../characters/parts.ts';
import type { ExtraBone, RigSpec } from '../../characters/rig.ts';
import type { Hues } from './hues.ts';
import * as W from './pieces.ts';
import { bigDef, bigMan, FOE, robes, standard } from './vhar.ts';

/**
 * Whoever commands somewhere. Broader than his men, a cloak to the ground, fur to the ears; and on his head and on his back something of
 * his own, by which one tells the story afterwards. A lord nobody has written down here gets his things out of the same chests, by his name.
 */
type Head = 'bull' | 'antlers' | 'stakes' | 'skull' | 'wolf' | 'bare' | 'crown' | 'iron';
type Back = 'standard' | 'hides' | 'quills' | 'millstone' | 'candles' | 'tusks' | 'branches' | 'weir' | 'drum' | 'none';
interface Lord { /** How he fights: decides the clips. */ way: 'axe' | 'knives' | 'staff' | 'sling' | 'big'; head: Head; back: Back; belly?: number; top?: 'ox' | 'hoop' | 'lamp' | 'branch'; twin?: boolean; hump?: 'tusks' | 'stones'; club?: 'ox' | 'stone' | 'iron' }

export const LORDS: Readonly<Record<string, Lord>> = {
  orsk: { way: 'axe', head: 'bull', back: 'hides' },
  hekka: { way: 'knives', head: 'wolf', back: 'none' },
  varruk: { way: 'big', head: 'iron', back: 'none', hump: 'tusks', club: 'iron' },
  sedge: { way: 'staff', head: 'antlers', back: 'branches', top: 'branch' },
  ghent: { way: 'axe', head: 'stakes', back: 'standard' },
  urda: { way: 'sling', head: 'bull', back: 'quills' },
  lampwright: { way: 'staff', head: 'skull', back: 'candles', top: 'lamp' },
  yrsa: { way: 'knives', head: 'bare', back: 'weir' },
  murk: { way: 'big', head: 'bare', back: 'none', hump: 'stones', club: 'iron' },
  harrak: { way: 'axe', head: 'antlers', back: 'drum', belly: 0.04 },
  ilsk: { way: 'sling', head: 'stakes', back: 'hides', belly: 0.05 },
  hush: { way: 'knives', head: 'skull', back: 'quills' },
  maugrim: { way: 'axe', head: 'crown', back: 'standard', twin: true },
  brannoch: { way: 'big', head: 'skull', back: 'none', hump: 'stones', club: 'stone' },
  miller: { way: 'axe', head: 'bare', back: 'millstone', belly: 0.05 },
  tallow: { way: 'staff', head: 'skull', back: 'candles', top: 'hoop', belly: 0.06 },
  skell: { way: 'sling', head: 'iron', back: 'weir' },
  brede: { way: 'axe', head: 'crown', back: 'tusks', belly: 0.09, twin: true },
};
const HEADS: readonly Head[] = ['bull', 'antlers', 'stakes', 'skull', 'iron', 'crown'], BACKS: readonly Back[] = ['standard', 'hides', 'quills', 'tusks', 'standard'];
/** Out of the chest, by his name: the same for everybody, always. */
export function lordOf(name: string, way: Lord['way']): Lord {
  const h = hashString(name), pick = <T>(l: readonly T[], at: number): T => l[(h >>> at) % l.length]!;
  return Object.hasOwn(LORDS, name) ? LORDS[name]! : { way, head: way === 'staff' ? pick(['antlers', 'skull'], 3) : way === 'big' ? pick(['iron', 'skull', 'bare'], 3) : pick(HEADS, 3), back: way === 'staff' ? pick(['candles', 'branches', 'none'], 7) : pick(BACKS, 7), belly: ((h >>> 11) % 4) * 0.025, twin: (h >>> 13) % 2 === 0, top: pick(['ox', 'hoop', 'lamp'], 15), hump: pick(['tusks', 'stones'], 17), club: pick(['ox', 'stone', 'iron'], 19) };
}

const TALL: Partial<RigSpec> = { shoulderX: 0.33, thigh: 0.42, shin: 0.4, hipY: 0.94, spineY: 1.08, chestY: 1.29, neckY: 1.62, shoulderY: 1.55 };
/** The frame of the Host's overseers: long in the leg, and the skirts and the cloak hang as much higher. */
const tall = (more: readonly ExtraBone[]): RigSpec => { const r = personRig(more, TALL); return { ...r, extras: r.extras!.map((e) => (/^(skirt|cape)/.test(e.name) ? { ...e, pos: [e.pos[0], e.pos[1] + 0.08, e.pos[2]] as V3 } : e)) }; };
const RAGS = [strip('rag0', 'chest', [-0.2, 2.62, -0.24], { stiff: 9, back: 0.4, lift: 0.14, flutter: 2.4 }), strip('rag1', 'chest', [0.2, 2.62, -0.24], { stiff: 10, back: 0.4, lift: 0.14, flutter: 2.6 })];
const RIG = tall(RAGS), SLING = tall([{ name: 'stone', parent: 'handR', pos: [-0.33, 0.97, 0.7], drive: { k: 'prop' } }, ...RAGS]), STAFF = tall([{ name: 'glowS', parent: 'handR', pos: [-0.33, 0.97, 1.2], drive: { k: 'glow' } }, ...RAGS]);
const ANIMS: Readonly<Record<Exclude<Lord['way'], 'big'>, AnimSet>> = {
  axe: withPosture(RIG, greatswordAnims(RIG), { spRx: 0.02, hdRx: 0.03 }, { spRx: 0.12, hdRx: -0.1, hipY: -0.08 }, { stride: 0.95 }), knives: withPosture(RIG, dualBladeAnims(RIG, { sp: 0.24, ch: 0.14, hd: -0.32, crouch: 0.13 }), {}, {}),
  staff: withPosture(STAFF, staffAnims(STAFF), { spRx: 0.12, chRx: 0.06, hdRx: -0.12, rx: -0.44, rz: 0.3 }, { spRx: 0.15, hdRx: -0.16 }, { stride: 0.88, sway: 1.2 }), sling: withPosture(SLING, slingAnims(SLING), { prop: 1 }, { prop: 1, spRx: 0.1, hipY: -0.08 }),
};

const flameOf = (k: number, at: V3): Poly => xf(loft([{ y: 0, r: 0.012 }, { y: 0.02, r: 0.02 }, { y: 0.075, r: 0.002 }], { n: 5 }), { s: k, p: at });
/** Dips of tallow, stuck wherever one stands: on a skull, on a shoulder. */
const candles = (list: readonly V3[], r: number): { wax: Poly; fire: Poly } => ({ wax: join(...list.map(([x, y, z], i) => xf(loft([{ y: -0.05, r: r * 1.35 }, { y: 0.01, r }, { y: 0.09 + (i % 3) * 0.045, r: r * 0.92 }], { n: 6 }), { p: [x, y, z] }))), fire: join(...list.map(([x, y, z], i) => flameOf(1.5, [x, y + 0.09 + (i % 3) * 0.045, z]))) });
const WAX: Paint = { c: (f) => (f.g % 3 ? '#eadfbd' : '#d3c394'), v: 0.06, top: 0.1 }, FIRE: Paint = { c: '#ffb648', glow: 1, line: 0, v: 0, top: 0 };

function back(b: Body, H: Hues, o: Lord): void {
  const bone = W.boneOf(H), z = -0.3 - (o.belly ?? 0) * 0.5;
  if (o.back === 'standard') standard(b, H, { h: 1.3 });
  if (o.back === 'hides') { // Rolled and tied, and he knows how many.
    b.part('chest', join(...[0, 1, 2].map((i) => xf(loft([{ y: -0.42 + i * 0.03, r: 0.09 }, { y: -0.4 + i * 0.03, r: 0.115 }, { y: 0.4 - i * 0.03, r: 0.115 }, { y: 0.42 - i * 0.03, r: 0.09 }], { n: 9 }), { p: [0, 0.36 + (i === 2 ? 0.2 : 0), z - 0.02 - (i === 1 ? 0.21 : i === 2 ? 0.1 : 0)], r: [0, 0, Math.PI / 2 + (i - 1) * 0.06] }))), W.lightOf(H)); b.part('chest', join(...[-0.2, 0.2].map((x) => xf(loft([{ y: -0.025, r: 0.245 }, { y: 0.025, r: 0.245 }], { n: 10 }), { p: [x, 0.42, z - 0.12], r: [0, 0, Math.PI / 2] }))), W.darkOf(H));
  }
  if (o.back === 'quills') b.part('chest', join(...Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * 2 - 1, s = Math.sin(u * 0.95), c = Math.cos(u * 0.95), l = 0.92 - Math.abs(u) * 0.2; return tube([[s * 0.1, 0.1, z + 0.08], [s * l * 0.6, 0.2 + c * l * 0.55, z - 0.05], [s * l, 0.2 + c * l, z - 0.16]], [0.022, 0.03, 0.004], 5); })), { c: (f) => (f.g % 6 < 3 ? H.bone : H.dark), v: 0.08 });
  if (o.back === 'tusks') for (const s of [-1, 1]) b.part('chest', horn([[s * 0.2, 0.05, z + 0.08], [s * 0.42, 0.5, z - 0.14], [s * 0.5, 0.98, z - 0.02], [s * 0.36, 1.32, z + 0.16]], 0.085, 7), { ...bone, c: (f) => (Math.abs(f.y - 0.55) < 0.06 || Math.abs(f.y - 0.82) < 0.05 ? H.paint : H.bone) });
  if (o.back === 'millstone') { b.part('chest', xf(loft([{ y: -0.075, r: 0.45 }, { y: -0.05, r: 0.475 }, { y: 0.05, r: 0.475 }, { y: 0.075, r: 0.45 }], { n: 16 }), { p: [0, 0.12, z - 0.06], r: [Math.PI / 2 - 0.08, 0, 0] }), { c: (f) => (f.g % 5 === 0 ? '#8d877d' : '#a8a196'), v: 0.1, top: 0.14 }); b.part('chest', join(...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047; return xf(block(0.03, 0.3, 0.012), { p: [Math.sin(a) * 0.28, 0.12 + Math.cos(a) * 0.28, z - 0.145 - Math.cos(a) * 0.022], r: [0, 0, -a] }); })), W.flat('#6d675e')); b.part('chest', join(tube([[-0.28, 0.3, z + 0.06], [-0.16, 0.36, 0.02], [-0.14, 0.18, 0.24], [-0.2, -0.05, 0.2]], [0.035], 5, 0.5), tube([[0.28, 0.3, z + 0.06], [0.16, 0.36, 0.02], [0.14, 0.18, 0.24], [0.2, -0.05, 0.2]], [0.035], 5, 0.5)), W.darkOf(H)); }
  if (o.back === 'candles') { const c = candles([[-0.34, 0.26, -0.02], [-0.27, 0.3, -0.13], [-0.36, 0.22, 0.1], [0.34, 0.26, -0.02], [0.27, 0.3, -0.13], [0.36, 0.22, 0.1], [0, 0.32, -0.2], [-0.13, 0.32, -0.19], [0.13, 0.32, -0.19]], 0.032); b.part('chest', c.wax, WAX); b.part('chest', c.fire, FIRE); }
  if (o.back === 'branches') { const r = mulberry32(17), tips: V3[] = [[-0.5, 0.9, z - 0.1], [-0.2, 1.1, z - 0.2], [0.24, 1.05, z - 0.2], [0.52, 0.82, z - 0.08], [0, 0.8, z - 0.24]]; b.part('chest', join(...tips.map((t) => horn([[t[0] * 0.2, 0.0, z + 0.08], [t[0] * 0.5, t[1] * 0.55, z - 0.08], t], 0.045, 5))), W.WOOD); b.part('chest', join(...tips.flatMap((t) => [0, 1].map((i) => xf(rock(r, 0.13 - i * 0.03, { detail: 0, cuts: 0, rough: 0.2, squash: [1.2, 0.75, 1] }), { p: [t[0] * (1 - i * 0.35), t[1] * (1 - i * 0.25), t[2] + i * 0.04], r: [r() * 3, r() * 3, 0] })))), { c: (f) => (f.ny > 0.2 ? '#7d8448' : '#525b34'), v: 0.14 }); }
  if (o.back === 'drum') { const at = { p: [0, 0.16, z - 0.2] as V3, r: [Math.PI / 2 - 0.08, 0, 0] as V3 }; b.part('chest', xf(loft([{ y: -0.2, r: 0.36 }, { y: 0, r: 0.42 }, { y: 0.2, r: 0.36 }], { n: 14 }), at), { c: '#6b4a30', v: 0.08 }); b.part('chest', xf(loft([{ y: -0.215, r: 0.37 }, { y: -0.17, r: 0.385 }], { n: 14 }), at), { c: '#d8c6a0', v: 0.05 }); }
  if (o.back === 'weir') { b.part('chest', loft([{ y: -0.3, rx: 0.12, rz: 0.1, z: z - 0.04 }, { y: 0.1, rx: 0.2, rz: 0.15, z: z - 0.06 }, { y: 0.55, rx: 0.27, rz: 0.2, z: z - 0.06 }, { y: 0.57, rx: 0.22, rz: 0.15, z: z - 0.06 }, { y: 0.4, rx: 0.2, rz: 0.13, z: z - 0.06 }], { n: 11 }), { c: (f) => (f.g % 2 ? '#9a8455' : '#6d5a39'), v: 0.12 }); b.part('chest', join(...[[-0.1, 0.62, 0.2], [0.09, 0.66, -0.25], [0.0, 0.6, 0.05]].map(([x, y, r]) => xf(join(tube([[0, -0.22, 0], [0, 0, 0], [0, 0.14, 0]], [0.02, 0.055, 0.02], 6, 0.5), tube([[0, 0.12, 0], [0, 0.24, 0]], [0.012, 0.07], 4, 0.16)), { p: [x!, y!, z - 0.06], r: [0, 0, r!] }))), { c: (f) => (f.g % 5 === 0 ? '#54636a' : '#8f9ea2'), v: 0.08, top: 0.26 }); }
}
function head(b: Body, H: Hues, o: Lord): void {
  const bone = W.boneOf(H);
  if (o.head === 'bull') { W.helmet(b, H, { c: W.darkOf(H) }); b.part('head', W.horns(0.32, 0.27, 0.075, 0.1), W.hornPaint(H)); }
  if (o.head === 'iron') { W.helmet(b, H, { c: W.ironOf(H), face: true }); b.part('head', W.horns(0.2, 0.14, 0.055, 0.1), W.hornPaint(H)); }
  if (o.head === 'stakes') { W.helmet(b, H, { c: W.darkOf(H), face: true }); W.stakes(b, H, 9, 0.4); }
  if (o.head === 'antlers') { W.skullCap(b, H, 1.06); b.part('head', W.antlers(0.72, 0.36), bone); }
  if (o.head === 'skull') { W.skullCap(b, H, 1.1); b.part('head', W.horns(0.12, 0.3, 0.06, 0.12), W.hornPaint(H)); }
  if (o.head === 'wolf') W.wolfHood(b, H);
  if (o.head === 'bare') { b.part('head', loft([{ y: 0.215, rx: 0.17, rz: 0.18 }, { y: 0.255, rx: 0.168, rz: 0.178 }], { n: 10 }), { c: H.paint, v: 0.08 }); W.mane(b, H.light, 0.34); }
  // Eight tusks for eight lords, and whoever wears it has the other seven in the room.
  if (o.head === 'crown') { W.helmet(b, H, { c: W.ironOf(H) }); b.part('head', join(...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 + 0.39, s = Math.sin(a), c = Math.cos(a), l = c > 0.5 ? 0.34 : 0.27; return horn([[s * 0.17, 0.27, c * 0.18], [s * 0.27, 0.31 + l * 0.35, c * 0.27], [s * 0.25, 0.31 + l, c * 0.25]], 0.046, 5); })), bone); b.part('head', loft([{ y: 0.225, rx: 0.196, rz: 0.208 }, { y: 0.3, rx: 0.2, rz: 0.212 }], { n: 11 }), { c: H.paint, v: 0.08 }); }
}

export function lord(o: Lord, H: Hues): CharacterDefinition {
  if (o.way === 'big') return bigDef((b) => { bigMan(b, H, 2, { helm: o.head === 'skull' ? 'skull' : o.head === 'bare' ? 'bare' : 'iron', hump: o.hump, club: { head: o.club, s: 1.05 } }); W.oxOn(b, 'padR', H, [-0.16, 0.16, 0.12], 0.2, { yaw: -0.7, tilt: -0.3 }); });
  const rig = o.way === 'staff' ? STAFF : o.way === 'sling' ? SLING : RIG, fat = o.belly ?? 0;
  return {
    ...FOE, rig, height: 2.36, rimStrength: 0.85, muzzle: { bone: 'handR', at: [0, 0, o.way === 'staff' ? 1.15 : o.way === 'axe' ? 1.2 : 0.6] }, anim: ANIMS[o.way], ...(o.way === 'staff' ? { castMuzzle: { bone: 'handR', at: [0, 0, 1.15] as const }, glows: ['glowS', 'glowL'] } : { glows: ['glowL'] }),
    build(b) {
      if (o.way === 'staff') robes(b, H, 1, { head: false, belly: fat }); else {
        W.person(b, H, { tunic: H.dark, long: 0.44, belly: fat, paint: 2, beard: o.head === 'bare' || o.head === 'crown' ? H.hair : undefined, bald: o.head === 'wolf' }); W.jerkin(b, W.darkOf(H), 0.022 + fat); W.boneRows(b, H, { rows: 3, g: 0.03 + fat }); W.boneSkirt(b, H, { len: 0.06, a: o.way === 'sling' ? H.light : undefined }); W.greaves(b, W.boneOf(H)); W.strips(b, W.furOf(H), { n: 5, len: 0.5, w: 0.06, front: o.back !== 'millstone' });
        b.sides((_s, n) => { b.part(`arm${n}`, loft([{ y: -0.3, r: 0.09 }, { y: -0.12, r: 0.115 }, { y: 0.02, r: 0.105 }], { n: 8 }), { c: H.skin, v: 0.04 }); b.part(`fore${n}`, loft([{ y: -0.27, r: 0.072 }, { y: -0.1, r: 0.097 }, { y: 0.02, r: 0.088 }], { n: 8 }), { c: H.skin, v: 0.04 }); b.part(`arm${n}`, join(...[-0.13, -0.22].map((y) => loft([{ y: y - 0.03, r: 0.115 }, { y: y + 0.03, r: 0.12 }], { n: 8 }))), W.flat(H.paint)); b.part(`fore${n}`, loft([{ y: -0.26, r: 0.084 }, { y: -0.08, r: 0.105 }], { n: 8 }), W.boneOf(H)); });
        W.shoulder(b, H, o.back === 'candles' ? 'L' : 'both', { tusks: 3, s: 1.3 }); W.trophies(b, H, { skulls: 2, hat: true, braids: true });
      }
      // To the ground, with the sign of his country on it, and fur up to the ears.
      if (o.back !== 'millstone') W.pelt(b, H, { len: 1.16, w: 1.0, c: H.rag, stripe: o.way === 'staff' ? H.dark : H.rag, plain: true, sign: true }); W.mantle(b, W.furOf(H), { n: 17, len: 0.24, r: 1.24, w: 0.075, y: 0.27 }); b.part('chest', fringe(11, 0.38, [0.17, 0.16], 0.16, 0.06, { from: 1.3, to: 4.98, flare: 0.12, seed: 11 }), W.furOf(H));
      head(b, H, o); back(b, H, o);
      if (o.way === 'axe') W.greatAxe(b, H, { s: 1.16, twin: o.twin }); if (o.way === 'knives') { W.knife(b, H, 'handR', 0.74); W.knife(b, H, 'handL', 0.66); b.part('hips', xf(block(0.05, 0.4, 0.03), { p: [-0.02, 0.1, -0.22], r: [0, 0, 1.2] }), W.boneOf(H)); } if (o.way === 'sling') W.sling(b, H); if (o.way === 'staff') W.staff(b, H, { top: o.top });
      for (const n of o.way === 'staff' ? ['glowS', 'glowL'] : ['glowL']) castGlow(b, n, 0.1);
    },
  };
}

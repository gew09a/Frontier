import { mulberry32 } from '@frontier/shared';
import { join, loft, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type * as THREE from 'three';
import { joiner } from '../../../materials/kitPage.ts';
import { part, propGeometry, type Prop } from '../../kit/prop.ts';
import { PAL } from '../../kit/palette.ts';
import type { Cut } from '../../kit/modelled/piece.ts';
import type { Style } from '../styles.ts';

/** What a piece of furniture is told about where it stands. */
export interface Where {
  style: Style;
  /** Metres from the floor to where the vault begins. */
  tall: number;
  /** Its scale is applied afterwards: things that reach the vault divide by it. */
  s: number;
}
export interface Piece {
  variants?: number;
  /** Large, or alight: gets the light of its place on every corner, not one shade for the whole. */
  bake?: boolean;
  /** Not drawn from further away than this. */
  hide?: number;
  build(v: number, at: Where): Prop;
  /** The same thing in a plain dress, for whoever sees it from further off than `lod` metres (60 if nothing is said): its outline and its large planes, nothing thinner than 25 cm. */
  plain?(v: number, at: Where): Prop;
  lod?: number;
  /** How it is put together out of carved parts, where they are to be had (kit/modelled/piece.ts); false: never. Left out: as every block of it says. */
  cut?: Cut | false;
}

/** A piece as it goes into a batch: out of carved parts where there are any, else as its blocks say. */
export function shapeOf(p: Piece, v: number, at: Where, far: boolean): THREE.BufferGeometry {
  const make = (): Prop => (far && p.plain ? p.plain : p.build)(v, at); return (p.cut !== false && joiner.piece?.(make, v, far, p.cut)) || propGeometry(make());
}

/** Paint for what has grown there and nobody has laid: where rock is carved, it is the same rock as round it (world/crag.ts). */
export const living = (p: Paint): Paint => (joiner.piece ? { ...p, surf: 'redrock' } : p);
export const TAU = Math.PI * 2;
export const dice = (n: number): (() => number) => mulberry32(n * 7919 + 13);
/** What a chisel made a figure, a font or a tomb of, where there is a picture of hewn stone (world/stone.ts). */
export const HEWN = 'mud';
export const cutStone = (at: Where, dark = 0): Paint => ({ c: (f) => (f.g % 4 === 0 ? at.style.wall.c[1] : dark ? at.style.wall.c[1] : at.style.trim), v: 0.05, top: 0.12, surf: joiner.heap ? HEWN : at.style.wall.surf === 'plaster' ? 'stone' : at.style.wall.surf });
export const oak: Paint = { c: '#54402f', v: 0.09, top: 0.14, surf: 'timber' };
export const oakDark: Paint = { c: '#3a2b21', v: 0.08, top: 0.14, surf: 'timber' };
export const rust: Paint = { c: '#4a3d35', v: 0.08, top: 0.18, surf: 'metal' };
export const bronze: Paint = { c: '#6f6240', v: 0.06, top: 0.22, surf: 'metal' };
export const ivory: Paint = { c: PAL.bone, v: 0.1, top: 0.2, surf: 'bone' };
export const wax: Paint = { c: '#b7a988', v: 0.06, top: 0.1, glow: 0.14, surf: 'none' };
export const linen: Paint = { c: '#8d8369', v: 0.07, top: 0.1, surf: 'cloth' };

/** One flame, its foot at `p`. */
export const flame = (p: V3, k = 1): Prop[number] => part(xf(loft([{ y: 0, r: 0.013 }, { y: 0.035, r: 0.03 }, { y: 0.075, r: 0.024 }, { y: 0.15, r: 0.002 }], { n: 6 }), { s: k, p }), { c: '#ffbb5c', glow: 1, surf: 'none', sway: (_x, y) => 10 + Math.max(0, y - p[1]) * 0.12 });
/** Tongues of fire, for baskets and hearths. */
export function blaze(p: V3, r: number, h: number, seed: number): Prop {
  const q = dice(seed), tongue = (n: number, wide: number, tall: number, c: string): Prop[number] => part(join(...Array.from({ length: n }, (): Poly => { const a = q() * TAU, d = q() * wide, k = tall * (0.55 + q() * 0.6); return xf(loft([{ y: 0, r: k * 0.13 }, { y: k * 0.3, r: k * 0.2 }, { y: k * 0.62, r: k * 0.11, x: (q() - 0.5) * k * 0.12 }, { y: k, r: 0.004, x: (q() - 0.5) * k * 0.2 }], { n: 6 }), { p: [p[0] + Math.sin(a) * d, p[1], p[2] + Math.cos(a) * d] }); })), { c, glow: 1, surf: 'none', sway: (_x, y) => 10 + Math.max(0, y - p[1]) * 0.2 });
  return [tongue(7, r, h, '#e8641c'), tongue(5, r * 0.6, h * 0.66, '#ffb347')];
}
export const legs = (w: number, d: number, h: number, r: number): Poly => join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(loft([{ y: 0, r }, { y: h, r: r * 0.86 }], { n: 6 }), { p: [x * w, 0, z * d] }))));

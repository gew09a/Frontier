import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../../materials/geo/index.ts';

/** What finds are made of in each kind of country, in the order of DRESSES in shared/src/finds/pieces.ts. */
export interface Stuff { stone: string; shade: string; wood: string; cloth: string; mark: string; /** What lies on top of everything: moss, snow, ash. */ top: string }
const s = (stone: string, shade: string, wood: string, cloth: string, mark: string, top: string): Stuff => ({ stone, shade, wood, cloth, mark, top });
export const STUFF: readonly Stuff[] = [
  /* green  */ s('#8d8674', '#6a6456', '#5e4b36', '#8a3b34', '#d8cfae', '#6b7340'),
  /* wet    */ s('#6f7264', '#4e5248', '#4b4234', '#5f7d6c', '#c9d08e', '#59653a'),
  /* wood   */ s('#6d7164', '#4a5048', '#54412f', '#a57a35', '#e2c878', '#4f6636'),
  /* salt   */ s('#87898a', '#61656a', '#7d7466', '#3f6680', '#dfe6e6', '#8b907c'),
  /* gold   */ s('#a38d66', '#7b6848', '#6d5233', '#b0532c', '#f0d48a', '#a08a4e'),
  /* high   */ s('#7e8088', '#5a5d68', '#5b4a3c', '#39617f', '#d7dfe8', '#8a9080'),
  /* jungle */ s('#75765e', '#515440', '#5d4a30', '#2f8074', '#e8c64e', '#4d6b2e'),
  /* sand   */ s('#c09a68', '#94713f', '#7a5a3a', '#2f6f8f', '#f2e2b4', '#c8a878'),
  /* snow   */ s('#8a94a2', '#626c7c', '#5a4d45', '#8c3b3b', '#e9f3fb', '#dfe8ef'),
  /* gloom  */ s('#5c5668', '#3e3a4a', '#40363c', '#6a4f8c', '#b8a8f0', '#4c4a5a'),
  /* ash    */ s('#564c4c', '#38302f', '#3f3230', '#a8512a', '#ffb067', '#6a5f5c'),
];
export const stuffOf = (v: number): Stuff => STUFF[v % STUFF.length]!;
export const LOOKS = STUFF.length;
export const HOST_GREY = '#6d6a68', HOST_WHITE = '#e6e1d4';

export const rough = (u: Stuff, h = 2, capped = true): Paint => ({ c: (f) => (capped && f.ny > 0.72 ? u.top : f.g % 3 ? u.stone : u.shade), v: 0.07, top: 0.16, fade: [-0.2, h * 0.5, 0.66], surf: 'stone' });
export const logs = (c: string): Paint => ({ c, v: 0.08, top: 0.13, surf: 'timber' });
export const rag = (c: string, h = 99, k = 0.12): Paint => ({ c, v: 0.07, top: 0.08, surf: 'cloth', ...(h < 90 ? { sway: (_x: number, y: number) => Math.max(0, h - y) * k } : {}) });
export const TAU = Math.PI * 2;

/** A pile of flat stones, the largest at the bottom, each turned some other way. */
export function pile(r: () => number, n: number, w: number, h: number): Poly {
  const out: Poly[] = [];
  for (let i = 0, y = 0; i < n; i++) { const k = 1 - i / (n + 1.2), t = (h / n) * (0.8 + r() * 0.4); out.push(xf(rock(r, 1, { detail: 1, cuts: 6, rough: 0.05, depth: 0.7 }), { s: [w * k * (0.9 + r() * 0.25), t * 0.72, w * k * (0.8 + r() * 0.25)], r: [(r() - 0.5) * 0.16, r() * 6, (r() - 0.5) * 0.16], p: [(r() - 0.5) * 0.12, y + t * 0.4, (r() - 0.5) * 0.12] })); y += t; }
  return join(...out);
}
/** An open hand, as they press it on everything: 1 m high, lying in the plane that looks at +z. */
export function hand(size: number, at: V3, turn: V3 = [0, 0, 0]): Poly {
  const f = (x: number, y: number, h: number, a: number): Poly => xf(block(0.12, h, 0.03, { y0: 0, tx: 0.75 }), { p: [x, y, 0], r: [0, 0, a] });
  return xf(join(block(0.46, 0.44, 0.03, { y0: 0, tx: 1.12 }), f(-0.19, 0.42, 0.34, 0.14), f(-0.07, 0.45, 0.42, 0.04), f(0.06, 0.45, 0.4, -0.05), f(0.18, 0.42, 0.32, -0.16), f(0.25, 0.1, 0.32, -0.85)), { p: at, r: turn, s: size });
}
/** A pole that has been standing in the wind. */
export const pole = (h: number, r = 0.05, lean = 0.03): Poly => xf(loft([{ y: -0.4, r: r * 1.15 }, { y: h * 0.5, r }, { y: h, r: r * 0.7 }], { n: 6 }), { r: [lean, 0, -lean] });
/** A flag flying along +x from the pole, with a torn end. */
export const flag = (w: number, len: number, at: V3, yaw = 0): Poly => xf(xf(cloth({ w0: w, w1: w * 0.82, len, cols: 3, rows: 7, thick: 0.015, hem: (u) => 0.22 * Math.abs(Math.sin(u * 7)) }), { r: [0, 0, Math.PI / 2] }), { p: at, r: [0, yaw, 0] });
export const plankOf = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]): Poly => xf(block(w, h, d, { bev: 0.02 }), { p, r });
export const rope = (path: readonly V3[], r = 0.02): Poly => tube(path, path.map(() => r), 4);

import { KIT, type KitId } from '../../env/kit/structures.ts';
import { restyle, type Style } from '../../env/kit/city/culture.ts';
import { part, type Prop } from '../../env/kit/prop.ts';
import { wreck } from '../../env/kit/wreck.ts';
import { rnd, type Detail, type Paint, type Poly, type V3 } from '../../env/kit/wonders/tools.ts';
import { mixTone } from '../../materials/index.ts';
import { PANE } from '../../materials/way.ts';

/** The houses of the Southwest Cape: whitewash under red tiles once, and since then a hundred winters of salt wind and one of war. Walls stained from the foot up, roofs faded, mended with whatever there was, mossy where the sun does not get; some have burnt. */
const style = (wall: Style['wall'], roof: Style['roof'], timber: Style['timber'] = ['#5f4d3e', '#403329']): Style => ({ wall, wallSurf: 'plaster', thatch: [roof[0], roof[2]], thatchSurf: 'slate', roof, roofSurf: 'slate', stone: ['#b3a993', '#8f8571'], timber, cloth: ['#3f5f74', '#7d3a30'] });
export const WHITE = style(['#cfc6b2', '#c0b69f', '#aea38b'], ['#87432f', '#92503a', '#743a2b']);
const COATS: readonly Style[] = [WHITE, style(['#c6bba4', '#b5aa92', '#a3977f'], ['#7c4a38', '#855441', '#6b4032']), style(['#d3cbb9', '#c2b8a3', '#ada28b'], ['#8d4a36', '#7d4231', '#6c5443']), style(['#b9ae97', '#a89d86', '#978b74'], ['#6a5546', '#73604e', '#5b5a45'])];
const known = new Map<string, Prop>(), WINDOWS: ReadonlySet<string> = new Set(['#ffc766', '#ffd27a', '#ffcf74']), dice = (x: number): number => { const s = Math.sin(x * 91.7) * 43758.5; return s - Math.floor(s); };
/** 0 whole, 2 a roof burnt through, 3 half of it fallen in. */
export type Burnt = 0 | 2 | 3;
export const burntOf = (seed: number, high: boolean): Burnt => (seed % (high ? 17 : 7) === 3 ? 2 : seed % (high ? 29 : 9) === 5 ? 3 : 0);
/** Panes know the hour (way.ts): dark by day, and at night not everybody has a candle. */
const aged = (p: Paint): Paint => (typeof p.c === 'string' && WINDOWS.has(p.c) && p.glow ? { ...p, glow: (f) => PANE + 0.08 + 0.8 * dice(Math.round(f.x) + Math.round(f.y) * 3 + Math.round(f.z) * 7) } : p.surf === 'plaster' && !p.fade ? { ...p, fade: [-0.4, 4.2, 0.66] } : p.surf === 'slate' ? { ...p, v: 0.12 } : p);
/** It burnt last year: the rain has washed the soot off what stood in it, and it is gray now rather than black. */
const rained = (p: Paint): Paint => { const { c, glow } = p, lit = typeof glow === 'function' ? glow : () => glow ?? 0; return { ...p, glow: 0, c: (f) => (lit(f) > 0.3 ? '#1b1613' : mixTone(typeof c === 'string' ? c : c(f), '#857a6c', 0.3)) }; };
/** What somebody has nailed over the holes of a roof, and the holes nobody has got to. */
function mended(prop: Prop, seed: number, many: number): Prop {
  const r = rnd(seed + 9), flats: { a: V3; b: V3; c: V3; n: V3; area: number }[] = [];
  for (const { poly: { p, f }, paint } of prop) if (paint.surf === 'slate') for (let t = 0; t < f.length; t += 3) { const at = (k: number): V3 => [p[f[t + k]! * 3]!, p[f[t + k]! * 3 + 1]!, p[f[t + k]! * 3 + 2]!], a = at(0), b = at(1), c = at(2), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], l = Math.hypot(...n); if (l > 3 && n[1] / l > 0.3) flats.push({ a, b, c, n: [n[0] / l, n[1] / l, n[2] / l], area: l / 2 }); }
  if (flats.length === 0) return []; const by: Poly[] = [0, 1, 2].map(() => ({ p: [], f: [], g: [] }));
  for (let i = 0; i < many; i++) {
    const q = flats[Math.floor(r() * flats.length)]!, { a, b, c, n } = q, s = 0.25 + r() * 0.3, t = 0.25 + r() * 0.3, m: V3 = [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * s + (c[k]! - a[k]!) * t + n[k]! * 0.07) as unknown as V3, h = Math.hypot(n[0], n[2]) || 1, U: V3 = [n[2] / h, 0, -n[0] / h], V: V3 = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], room = Math.sqrt(q.area) * 0.3, w = Math.min(room, 0.45 + r() * 0.8), d = Math.min(room, 0.35 + r() * 0.55), turn = (r() - 0.5) * 0.14, to = by[i % 3]!, o = to.p.length / 3;
    for (const [x, y] of [[-w, -d], [w, -d * (0.8 + r() * 0.3)], [w * (0.85 + r() * 0.2), d], [-w * (0.8 + r() * 0.3), d]]) { const X = x! - y! * turn, Y = y! + x! * turn; to.p.push(m[0] + U[0] * X + V[0] * Y, m[1] + U[1] * X + V[1] * Y, m[2] + U[2] * X + V[2] * Y); } to.f.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); to.g.push(i * 2, i * 2, i * 2 + 1, i * 2 + 1);
  }
  const looks: readonly Paint[] = [{ c: '#857a69', surf: 'timber' }, { c: '#5c3a2e', surf: 'slate' }, { c: '#211b18', surf: 'none', v: 0.02, top: 0 }]; return by.flatMap((q, i) => (q.f.length ? [part(q, looks[i]!)] : []));
}
/** A house of the kit as it has become here. Made once: a village has several of each. */
export function house(kind: KitId, seed: number, d: Detail, burnt: Burnt = 0): Prop {
  const e = KIT[kind], v = seed % e.variants, coat = COATS[(seed >> 4) % 4]!, key = `${kind} ${v} ${d} ${(seed >> 4) % 4} ${burnt}`; let p = known.get(key); if (p) return p;
  p = restyle(e.build(v, d), coat).map((q) => ({ poly: q.poly, paint: aged(q.paint) })); if (burnt) p = wreck(p, kind, burnt, seed % 97, d).prop.filter((q) => !(q.paint.sway && q.paint.glow)).map((q) => ({ poly: q.poly, paint: rained(q.paint) })); else p = [...p, ...mended(p, v * 31 + (seed >> 4) % 4, d ? 3 : 6)];
  if (known.size > 140) known.clear(); known.set(key, p); return p;
}

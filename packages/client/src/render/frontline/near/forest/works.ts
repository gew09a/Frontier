import { contHeight } from '@frontier/shared';
import { ENDS, GALLERY, galleryHigh, galleryRails, held, NOTCH, NOTCH_AT, PIERS, SHORE_M, STACK, TERRACES } from '@frontier/shared/frontline';
import type { Marvel } from '../../../env/continent/marvels.ts';
import { dice } from '../../../env/giants/skin.ts';
import { redCloth } from '../../capes/southModels.ts';
import { hull, rig, WAR, WHOLE } from '../../capes/ships.ts';
import { bit, createStage, type Bit, type Level, type Piece } from '../../capes/stage.ts';
import { along, block, box, finely, join, leaf, many, part, pole, tone, tube, xf, type Poly, type Prop, type V3 } from '../../capes/tools.ts';
import { elfHouse, ROOF_COLOURS, stalkLamp } from './elfHouses.ts';

/** What people have put up in the Giant Forest, drawn: the two villages of the elves with the road round the eldest tree, and of the Vhar the port, piles of planks, the scaffold before the tree they are at, cloths on the trunks. Where all of it stands: shared near/sights/forestPlaces.ts. */
const RAD = Math.PI / 180, BOARDS = tone('timber', '#9a7a50', '#866743', '#ab8a5d'), BEAMS = tone('timber', '#66482f', '#573c27', '#765539'), ROUGH = tone('timber', '#8b6a47', '#76583a', '#9d7b54'), TARRED = tone('timber', '#3b2c24', '#2e231d', '#48372c'), FRESH = tone('timber', '#cfa871', '#bd945d', '#dcb985'), ROPE = { c: '#b39a68', surf: 'none', v: 0.05 } as const;
const line = (pts: readonly V3[], r: readonly number[], sides: number): Poly => finely('plain', () => tube([...pts], [...r], sides));

/** The boards of the road from one direction to another, and beams under it (what all that lies on: ledge.ts). All of it from her middle. */
function road(from: number, to: number, l: Level): Prop {
  const out: Prop = [], boards: Poly[] = [], beams: Poly[] = [], step = l === 0 ? 0.9 : l === 1 ? 3 : 8, n = Math.max(1, Math.round((to - from) / step)), w = GALLERY.half * 2;
  const at = (deg: number, r: number, y: number): V3 => [Math.sin(deg * RAD) * r, y, Math.cos(deg * RAD) * r];
  for (let i = 0; i < n; i++) { const a = from + ((i + 0.5) / n) * (to - from), y = galleryHigh(a), y2 = galleryHigh(a + 0.5), pitch = Math.atan2(y - y2, 0.5 * RAD * GALLERY.out), deep = ((to - from) / n) * RAD * (GALLERY.out + 4) * (l === 0 ? 0.93 : 1.02); boards.push(xf(block(w + (l ? 0 : 0.3 * (dice(i + from) - 0.5)), l === 2 ? 0.7 : 0.16, deep, l ? {} : { bev: 0.02 }), { p: at(a, GALLERY.out, y - (l === 2 ? 0.35 : 0.08)), r: [pitch, (a + 90) * RAD, 0] })); }
  out.push(part(join(...boards), BOARDS));
  if (l < 2) for (const s of [-1, 1]) beams.push(along((t) => { const a = from + t * (to - from); return at(a, GALLERY.out + s * 3.3, galleryHigh(a) - 0.45); }, 0.28, l ? 4 : 10, 5));
  if (beams.length) out.push(part(join(...beams), BEAMS)); return out;
}
function terrace(k: number, l: Level): Prop {
  const t = TERRACES[k]!, a = t.deg * RAD, out: Prop = [], n = l === 0 ? 30 : l === 1 ? 18 : 10, rim = (b: number, r: number, y: number): V3 => [Math.sin(b) * r, y, Math.cos(b) * r], planks: Poly[] = [], w = l === 0 ? 0.62 : l === 1 ? 1.9 : 5;
  for (let x = -t.r + w / 2; x < t.r; x += w) { const len = 2 * Math.sqrt(Math.max(0, t.r * t.r - x * x)); planks.push(xf(block(w * (l ? 1.02 : 0.95), 0.18, len), { p: [Math.cos(a) * x, -0.1, -Math.sin(a) * x], r: [0, a, 0] })); }
  const ring = line(many(n + 1, (i) => rim((i / n) * 6.2832, t.r, -0.35)), many(n + 1, () => 0.42), l ? 4 : 6), beams: Poly[] = [ring];
  out.push(part(join(...planks), BOARDS), part(join(...beams), BEAMS));
  // Long cloths over the edge, pale and in the colours of the roofs, and green that hangs from between the boards.
  for (let i = 0; i < 5; i++) { const b = a + (i - 2) * 0.47 + 0.1, p = rim(b, t.r + 0.25, 0.1), w = 0.85 + 0.35 * dice(i + k * 5), long = 9 + 9 * dice(i * 3 + k), q = many(l ? 4 : 9, (j): V3[] => { const u = j / (l ? 3 : 8), e = w * (1 - 0.25 * u), o = 0.25 * Math.sin(u * 5 + i); return [[p[0] - Math.cos(b) * e + Math.sin(b) * o, p[1] - long * u, p[2] + Math.sin(b) * e + Math.cos(b) * o], [p[0] + Math.cos(b) * e + Math.sin(b) * o, p[1] - long * u, p[2] - Math.sin(b) * e + Math.cos(b) * o]]; }); out.push(part(join(...many(q.length - 1, (j) => leaf(q[j]![0]!, q[j]![1]!, q[j + 1]![1]!, q[j + 1]![0]!))), { c: i % 2 ? ROOF_COLOURS[(k + i) % 3]![2] : '#e9dfc6', surf: 'cloth', sway: (_x, y) => Math.max(0, -y) * 0.035 })); }
  if (l < 2) { const vines: Poly[] = []; for (let i = 0, m = Math.round(t.r * (l ? 2.5 : 7)); i < m; i++) { const b = ((i + dice(i * 3)) / m) * 6.2832, p = rim(b, t.r + 0.1 + 0.4 * dice(i), -0.2), long = 0.7 + 6.5 * dice(i * 3 + k) ** 3, w = (l ? 0.09 : 0.035) + 0.05 * dice(i * 5), x = Math.sin(b) * 0.3, z = Math.cos(b) * 0.3; vines.push(line([p, [p[0] + x, p[1] - long * 0.4, p[2] + z], [p[0] + x * 0.6, p[1] - long, p[2] + z * 0.6]], [w * 1.6, w * 1.9, w * 0.5], 4)); } out.push(part(join(...vines), { c: (f) => (f.g % 3 === 0 ? '#6d9138' : f.g % 3 === 1 ? '#4f7530' : '#7f9f45'), surf: 'leaf' })); } return out;
}
function railing(near: (x: number, z: number) => boolean, ox: number, oy: number, oz: number, l: Level): Prop {
  const list = galleryRails(contHeight).filter((r) => near(r.x, r.z)), wood: Poly[] = []; for (const r of list) { const s = Math.sin(r.yaw) * r.half, c = Math.cos(r.yaw) * r.half, a: V3 = [r.x - ox - s, r.y - oy, r.z - oz - c], b: V3 = [r.x - ox + s, r.y - oy, r.z - oz + c]; wood.push(pole([a[0], a[1] - 0.2, a[2]], [a[0], a[1] + 1.15, a[2]], 0.09, 0.07, 4), pole([a[0], a[1] + 1.05, a[2]], [b[0], b[1] + 1.05, b[2]], 0.07, 0.07, l ? 3 : 5)); if (l === 0) wood.push(pole([a[0], a[1] + 0.55, a[2]], [b[0], b[1] + 0.55, b[2]], 0.045, 0.045, 3)); } return wood.length ? [part(join(...wood), BEAMS)] : [];
}
/** Planks laid crosswise, course on course, as high as a house. */
function planks(seed: number, l: Level): Prop { const { hx, hz, h } = STACK, out: Poly[] = [], rows = l === 0 ? 11 : l === 1 ? 5 : 1, dy = h / rows; for (let j = 0; j < rows; j++) { const y = j * dy, j2 = (dice(seed + j * 3) - 0.5) * 0.3, n = l === 0 ? 5 : 1; for (let i = 0; i < n; i++) out.push(box((hx * 2) / n * 0.93, dy * 0.66, hz * 2 * (0.94 + 0.08 * dice(seed + i * 7 + j)), [(i - (n - 1) / 2) * ((hx * 2) / n), y + dy * 0.3, j2 + 0.25 * (dice(seed * 3 + i + j * 5) - 0.5)])); if (l === 0) for (const z of [-hz * 0.7, 0, hz * 0.7]) out.push(box(hx * 2, dy * 0.3, 0.22, [0, y, z])); } return [part(join(...out), seed % 3 ? FRESH : ROUGH)]; }
function pier(k: number, l: Level): Prop {
  const p = PIERS[k]!, wood: Poly[] = [], posts: Poly[] = [], step = l === 0 ? 0.55 : l === 1 ? 2.4 : 8, g = contHeight(p.x - Math.sin(p.yaw) * SHORE_M, p.z - Math.cos(p.yaw) * SHORE_M); for (let v = 0; v < p.long; v += step) wood.push(xf(block(p.half * 2 * (l ? 1 : 0.95 + 0.08 * dice(v)), l === 2 ? 0.5 : 0.16, step * (l ? 1.02 : 0.88)), { p: [0, p.up - (l === 2 ? 0.25 : 0.08), v + step / 2], r: [0, l ? 0 : (dice(v * 3) - 0.5) * 0.05, 0] }));
  const long = Math.hypot(SHORE_M, p.up - g); wood.push(xf(block(p.half * 2, 0.2, long), { p: [0, (p.up + g) / 2 - 0.1, -SHORE_M / 2], r: [Math.atan2(g - p.up, SHORE_M) * -1 * -1, 0, 0] })); for (let v = 2; v <= p.long; v += l === 2 ? 14 : 6) for (const s of [-1, 1]) posts.push(pole([s * (p.half - 0.25) * 1.04, -6, v], [s * (p.half - 0.25), p.up + 1.2, v], 0.34, 0.27, l ? 4 : 7)); return [part(join(...wood), ROUGH), part(join(...posts), TARRED)];
}
/** The scaffold: posts, floors every seven metres, braces, ladders, and a hoist at the top. Looks at the trunk, -z. */
function scaffold(ground: number, l: Level): Prop {
  const { thick, wide, low } = NOTCH, posts: Poly[] = [], floors: Poly[] = [], top = low - 4, N = 5, t = l === 2 ? 1.5 : 1; for (const z of [0, thick]) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * wide; posts.push(pole([x, ground, z], [x * 0.97, top + (i % 2 ? 3 : 1.4), z], 0.34 * t, 0.24 * t, l ? 4 : 6)); }
  const F = Math.round((top + 4) / 7); for (let j = 1; j <= F; j++) { const y = top * (j / F); floors.push(box(wide + 1.6, 0.2 * t, thick * 0.62, [0, y, j === F ? 0 : j % 2 ? thick * 0.3 : thick * 0.72])); for (const z of [0, thick]) posts.push(pole([-wide / 2 - 0.8, y - 0.3, z], [wide / 2 + 0.8, y - 0.3, z], 0.17 * t, 0.17 * t, 4)); if (l < 2) for (let i = 0; i < N; i++) if ((i + j) % 2) { const a = (i / N - 0.5) * wide, b = ((i + 1) / N - 0.5) * wide, y0 = top * ((j - 1) / F); posts.push(pole([a, y0, thick], [b, y, thick], 0.12, 0.12, 4)); } if (l === 0) { const x = (j % 2 ? 1 : -1) * wide * 0.31, y0 = top * ((j - 1) / F); posts.push(pole([x, y0, thick * 0.9], [x + 1.6, y + 0.9, thick * 0.5], 0.07, 0.07, 4), pole([x + 0.6, y0, thick * 0.9], [x + 2.2, y + 0.9, thick * 0.5], 0.07, 0.07, 4)); for (let q = 0; q < 12; q++) { const u = q / 12; posts.push(pole([x + 1.6 * u, mixed(y0, y, u), thick * (0.9 - 0.4 * u)], [x + 0.6 + 1.6 * u, mixed(y0, y, u), thick * (0.9 - 0.4 * u)], 0.05, 0.05, 3)); } } }
  posts.push(pole([wide * 0.2, top, thick], [wide * 0.2, top + 10, thick + 1], 0.4, 0.3, 5), pole([wide * 0.2, top + 9, thick - 4], [wide * 0.2, top + 11, thick + 9], 0.34, 0.24, 5)); return [part(join(...posts), BEAMS), part(join(...floors), ROUGH), part(pole([wide * 0.2, top + 10.8, thick + 8.6], [wide * 0.2, 9, thick + 8.6], 0.09, 0.09, 4), ROPE), part(box(3.4, 1.1, 7, [wide * 0.2, 7.6, thick + 8.6]), FRESH)];
}
const mixed = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Two posts and a board on which every evening is a notch, in rows of ten; what is owed hangs beside it on cords, and a red rag says whose board it is. */
function tally(l: Level): Prop {
  const out: Prop = [part(join(pole([-1.15, -0.5, 0], [-1.1, 2.9, 0], 0.13, 0.1, l ? 4 : 6), pole([1.15, -0.5, 0], [1.12, 2.6, 0], 0.13, 0.1, l ? 4 : 6), box(2.6, 0.16, 0.2, [0, 2.5, 0.02])), TARRED), part(join(box(2.1, 0.52, 0.09, [0, 1.95, 0.05]), box(2.1, 0.5, 0.09, [0.03, 1.4, 0.05]), box(2.05, 0.46, 0.09, [-0.02, 0.88, 0.05])), ROUGH), part(leaf([-1.2, 2.85, 0.06], [-0.62, 2.8, 0.08], [-0.7, 1.75, 0.12], [-1.15, 1.6, 0.12]), { c: '#82150f', surf: 'cloth' })]; if (l) return out;
  const cuts: Poly[] = []; for (const y of [1.95, 1.4, 0.88]) for (let i = 0; i < (y < 1 ? 13 : 24); i++) cuts.push(xf(block(0.022, 0.3, 0.03), { p: [-0.9 + i * 0.066 + Math.floor(i / 10) * 0.1, y, 0.1], r: [0, 0, (dice(i + y * 9) - 0.5) * 0.25] })); out.push(part(join(...cuts), { c: '#1e1714', surf: 'none' }), part(join(...many(5, (i) => pole([0.35 + i * 0.16, 2.45, 0.1], [0.35 + i * 0.16, 2.15 - 0.35 * dice(i * 3), 0.12], 0.045, 0.06, 4))), ROPE)); return out;
}
function pieces(): Piece[] {
  const out: Piece[] = [], g = GALLERY, put = (id: string, x: number, y: number, z: number, reach: number, near: number, mid: number, bits: (l: Level) => readonly Bit[]): void => { out.push({ id, x, y, z, reach, near, mid, bits }); };
  // The road round the eldest, with what stands on it: three stretches, each with its terrace.
  const CUT = [ENDS.from, 62, 111, ENDS.to], on = (k: number, x: number, z: number): boolean => { let a = Math.atan2(x - g.x, z - g.z) / RAD; if (a < -100) a += 360; return a >= CUT[k]! && a < CUT[k + 1]!; }, hung = held.HOUSES.filter(([x, , z]) => TERRACES.some((t) => Math.hypot(t.x - x, t.z - z) < t.r)), lampsOn = held.LAMPS.filter(([x, y, z]) => y - contHeight(x, z) > 0.5 && Math.hypot(x - g.x, z - g.z) < 95);
  for (let k = 0; k < 3; k++) { const t = TERRACES[k]!; put(`elves ${k}`, g.x, 0, g.z, 92, 130, 420, (l) => [bit(() => road(CUT[k]!, CUT[k + 1]!, l)), bit(() => terrace(k, l), t.x - g.x, t.y, t.z - g.z), ...(l < 2 ? [bit(() => railing((x, z) => on(k, x, z), g.x, 0, g.z, l))] : []), ...hung.filter(([x, , z]) => on(k, x, z)).map(([x, y, z, yaw, kind, colour, s], i) => bit(() => elfHouse(kind, colour, i + k * 7, l), x - g.x, y, z - g.z, yaw * RAD, s)), ...lampsOn.filter(([x, , z]) => on(k, x, z)).map(([x, y, z, yaw]) => bit(() => stalkLamp(l), x - g.x, y, z - g.z, yaw * RAD))]); }
  // Houses and lamps on the ground, by the three or four that stand together.
  const groups = new Map<string, { x: number; z: number; h: number[]; l: number[] }>(), into = (x: number, z: number): { h: number[]; l: number[] } => { const key = `${Math.round(x / 55)} ${Math.round(z / 55)}`; let q = groups.get(key); if (!q) groups.set(key, q = { x: Math.round(x / 55) * 55, z: Math.round(z / 55) * 55, h: [], l: [] }); return q; };
  held.HOUSES.forEach((h, i) => { if (!hung.includes(h)) into(h[0], h[2]).h.push(i); }); held.LAMPS.forEach((h, i) => { if (!lampsOn.includes(h)) into(h[0], h[2]).l.push(i); });
  for (const [key, q] of groups) put(`elf yard ${key}`, q.x, 0, q.z, 38, 90, 330, (l) => [...q.h.map((i) => { const [x, y, z, yaw, kind, colour, s] = held.HOUSES[i]!; return bit(() => elfHouse(kind, colour, i, l), x - q.x, y, z - q.z, yaw * RAD, s); }), ...q.l.map((i) => { const [x, y, z, yaw] = held.LAMPS[i]!; return bit(() => stalkLamp(l), x - q.x, y, z - q.z, yaw * RAD); })]);
  held.TALLIES.forEach(([x, z, yaw], i) => put(`tally ${i}`, x, contHeight(x, z), z, 2, 45, 140, (l) => [bit(() => tally(l), 0, 0, 0, yaw * RAD)]));
  held.STACKS.forEach(([x, y, z, yaw, s], i) => put(`planks ${i}`, x, y - 0.3, z, 6, 60, 260, (l) => [bit(() => planks(i, l), 0, 0, 0, yaw * RAD, s)]));
  held.CLOTHS.forEach(([x, y, z, yaw, w, len], i) => put(`cloth ${i}`, x, y, z, w, 150, 520, (l) => [bit(() => redCloth(w, len, l), 0, 0, 0, yaw * RAD)]));
  PIERS.forEach((p, k) => { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); put(`pier ${k}`, p.x + s * p.long * 0.5, 0, p.z + c * p.long * 0.5, p.long * 0.5, 90, 380, (l) => [bit(() => pier(k, l), -s * p.long * 0.5, 0, -c * p.long * 0.5, p.yaw)]); });
  for (const [x, z, yaw, kind, n] of [[6226, 4538, -1.5, 'war', 3], [6150, 4598, 1.72, 'great', 5], [6010, 4700, 0.9, 'war', 8]] as const) put(`ship ${n}`, x, 0, z, 34, 110, 520, (l) => [bit(() => [...hull(kind, WHOLE, WAR, n, l), ...rig(kind, WHOLE, WAR, n, l)], 0, 0, 0, yaw)]);
  { const t = NOTCH_AT, a = NOTCH.deg * RAD, x = t.x + Math.sin(a) * NOTCH.from, z = t.z + Math.cos(a) * NOTCH.from, y = contHeight(t.x, t.z); let low = 0; for (let i = -2; i <= 2; i++) for (const v of [0, NOTCH.thick]) low = Math.min(low, contHeight(x + Math.cos(a) * i * NOTCH.wide / 4 + Math.sin(a) * v, z - Math.sin(a) * i * NOTCH.wide / 4 + Math.cos(a) * v) - y); put('scaffold', x, y, z, 24, 130, 520, (l) => [bit(() => scaffold(low - 1, l), 0, 0, 0, a)]); }
  return out;
}
export const createWorks = (): Marvel => createStage('forest', pieces);

import { stillAnims } from '../characters/clips/folk.ts';
import { HERO_RIG } from '../characters/bodies/warrior.ts';
import type { Body, CharacterDefinition } from '../characters/body.ts';
import type { ExtraBone, RigSpec } from '../characters/rig.ts';
import { warTent } from '../env/kit/horde.ts';
import { AFTER_KIT } from '../env/kit/host/after.ts';
import { IRON, ROPE, SAWN, TAU, block, chain, join, loft, part, polar, rnd, rock, sheet, standard, stones, trunk, trunkPaint, tube, xf, type Paint, type Poly, type Prop, type V3 } from '../env/kit/host/parts.ts';
import { well as villageWell } from '../env/kit/settlement.ts';
import { rowboat } from '../env/kit/vale/country.ts';
import { flames } from '../env/kit/wreck.ts';
import { rollingWheel } from './wagon.ts';

/**
 * What a job wants one to put one's hand to (shared/src/frontline/jobs/types.ts names them): cages, posts, whatever burns, what is lit, and tracks. They are bodies and not
 * buildings, because each of them is in one of two states and the server says which: `dead` is opened, burnt or lit, and the bones do the rest
 * (`topple`, `gone`, `left`, `fire`, `smoke` in characters/rig.ts). Whoever comes later sees the end of it.
 */
const bone = (name: string, pos: V3, drive: ExtraBone['drive'], parent = 'root'): ExtraBone => ({ name, parent, pos, drive });
type Def = Pick<CharacterDefinition, 'height' | 'radius'> & { extras?: readonly ExtraBone[]; build(b: Body): void; burns?: true };
/** World sway means something else on characters, so it is dropped. */
const put = (b: Body, name: string, prop: Prop): void => { for (const { poly, paint: { sway: _sway, ...paint } } of prop) b.part(name, poly, paint); };
function thing({ extras = [], ...d }: Def): CharacterDefinition { const rig: RigSpec = { ...HERO_RIG, extras: [...extras] }; return { rig, anim: stillAnims(rig, 1200), rim: '#ffe0b0', muzzle: { bone: 'root', at: [0, 0.6, 0] }, glows: [], ...d }; }

const CHAR: Paint = { c: (f) => (f.g % 4 === 1 ? '#3c3634' : f.g % 7 === 3 ? '#575150' : '#282322'), v: 0.12, top: 0.2, surf: 'bark' }, SOOT: Paint = { c: '#2b2725', v: 0.08, top: 0.05, surf: 'earth' }, SACK: Paint = { c: (f) => (f.g % 5 ? '#a08a5c' : '#86744c'), v: 0.08, surf: 'cloth' }, THATCH: Paint = { c: (f) => (f.g % 4 ? '#b39a5c' : '#9a8248'), v: 0.14, top: 0.1, surf: 'thatch' }, SMOKE: Paint = { c: '#57504c', v: 0.04, line: 0 }, DARK: Paint = { ...SAWN, c: '#5b4934' };
const scorch = (w: number, d: number): Prop => [part(xf(loft([{ y: -0.12, r: 1 }, { y: 0.04, r: 0.72 }], { n: 13 }), { s: [w, 1, d] }), SOOT)];

// ── Whatever burns ──────────────────────────────────────────────────────────────
/** Seconds: it burns for so long, and is seen from far off by its smoke until it is there again. */
const BURNS = 42, FALLS = 9;
/** `whole` as it stands, `after` what is left of it; `at`: where the flames come out, and how large they are. */
function burning(o: { height: number; radius: number; /** Made when the first of them is seen. */ whole(): Prop; after(): Prop; at: readonly (readonly [x: number, y: number, z: number, size: number])[]; rises: number }): CharacterDefinition {
  const smoke = [0, 1, 2, 3, 4, 5];
  return thing({ height: o.height, radius: o.radius, burns: true, extras: [bone('whole', [0, 0, 0], { k: 'gone', after: FALLS, secs: 14 }), bone('after', [0, 0, 0], { k: 'left', after: FALLS - 4, secs: 7 }), ...o.at.map(([x, y, z], i) => bone(`fire${i}`, [x, y, z], { k: 'fire', after: i * 0.7, lasts: BURNS - i * 3 })), ...smoke.map((i) => bone(`smoke${i}`, [0.15 - (i % 3) * 0.15, o.rises, 0.2 - (i % 2) * 0.4], { k: 'smoke', h: 6.5, phase: i / smoke.length }))],
    build(b) { put(b, 'whole', o.whole()); put(b, 'after', o.after()); o.at.forEach(([, , , size], i) => put(b, `fire${i}`, flames([0, 0, 0], size, 5 + i * 7, 0))); smoke.forEach((i) => b.part(`smoke${i}`, rock(rnd(30 + i), 0.62, { detail: 0, cuts: 0, rough: 0.12 }), SMOKE)); } });
}
const sack = (x: number, y: number, z: number, a: number, s = 1): Poly => xf(loft([{ y: -0.42, rx: 0.12, rz: 0.1 }, { y: -0.26, rx: 0.28, rz: 0.22 }, { y: 0.2, rx: 0.29, rz: 0.23 }, { y: 0.42, rx: 0.13, rz: 0.11 }], { n: 9 }), { p: [x, y, z], r: [Math.PI / 2 - 0.08, a, 0], s });
/** Sacks and baskets on boards, under a roof of straw: what a village has threshed. */
const grainStore = (): Prop => {
  const r = rnd(5101), posts = [-1, 1].flatMap((s) => [-1, 1].map((z) => trunk(r, [s * 1.25, 0, z * 1.0], 2.15, 0.09, { tip: 'flat', deep: 0.5, n: 6 }))), roof = [0, 1, 2].map((i) => loft([{ y: 2.0 + i * 0.42, rx: 1.95 - i * 0.62, rz: 1.65 - i * 0.55, sq: 0.8 }, { y: 2.5 + i * 0.42, rx: 1.3 - i * 0.55, rz: 1.05 - i * 0.47, sq: 0.7 }], { n: 16 }));
  return [part(join(...posts), trunkPaint()), part(join(xf(block(2.9, 0.12, 2.3), { p: [0, 0.3, 0] }), ...[-1, 0, 1].map((x) => xf(block(0.18, 0.26, 2.2, { y0: 0 }), { p: [x * 1.1, 0, 0] }))), SAWN), part(join(...roof), THATCH),
    part(join(sack(-0.8, 0.6, 0.5, 0.1), sack(-0.15, 0.6, 0.55, -0.12), sack(0.5, 0.6, 0.5, 0.2), sack(-0.85, 0.6, -0.45, 0), sack(-0.2, 0.6, -0.4, 0.3), sack(-0.5, 1.02, 0.45, 0.2), sack(0.15, 1.02, 0.5, -0.2), sack(-0.5, 1.02, -0.4, 0.1), sack(-0.15, 1.42, 0.4, 0.15)), SACK),
    part(join(xf(loft([{ y: 0, r: 0.3 }, { y: 0.45, r: 0.42 }, { y: 0.5, r: 0.4 }], { n: 12 }), { p: [0.75, 0.36, -0.4] }), xf(loft([{ y: 0, r: 0.24 }, { y: 0.36, r: 0.34 }, { y: 0.4, r: 0.32 }], { n: 12 }), { p: [1.55, 0, 1.25] })), { c: (f) => (f.g % 3 ? '#8a6a3e' : '#6f5431'), v: 0.1, surf: 'thatch' }), part(join(xf(loft([{ y: 0, r: 0.38 }, { y: 0.16, r: 0.06 }], { n: 10 }), { p: [0.75, 0.84, -0.4] }), xf(loft([{ y: 0, r: 0.31 }, { y: 0.14, r: 0.05 }], { n: 10 }), { p: [1.55, 0.38, 1.25] })), { c: '#d6b456', v: 0.14, surf: 'thatch' })];
};
const grainBurnt = (): Prop => { const r = rnd(5102); return [...scorch(2.1, 1.8), part(join(...([[-1.25, -1, 1.2], [1.25, -1, 0.6], [-1.25, 1, 0.45], [1.25, 1, 1.5]] as const).map(([x, z, h]) => trunk(r, [x, 0, z], h, 0.075, { deep: 0.5, n: 6, lean: [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3] })), tube([[-1.3, 0.12, 0.4], [0.9, 0.3, -0.5]], [0.08, 0.05], 5), tube([[-0.4, 0.1, -1.1], [0.7, 0.2, 0.9]], [0.07, 0.05], 5)), CHAR), part(join(...([[-0.5, 0.2, 0.62], [0.35, -0.3, 0.55], [0.1, 0.6, 0.4]] as const).map(([x, z, s]) => xf(rock(r, s, { detail: 1, cuts: 0, rough: 0.2, squash: [1.3, 0.42, 1] }), { p: [x, 0.06, z] }))), { c: (f) => (f.g % 5 ? '#332c28' : '#5a4632'), v: 0.16, surf: 'earth' })]; };
/** Three long ladders on trestles with hooks at the end, and two boards to carry over one's head. */
const ladder = (y: number, z: number, a: number): { wood: Poly; iron: Poly } => { const to = (p: Poly): Poly => xf(p, { p: [0, y, z], r: [0, a, 0] }); return { wood: to(join(...[-0.24, 0.24].map((s) => tube([[-2.4, 0, s], [2.4, 0, s]], [0.05, 0.045], 6)), ...Array.from({ length: 11 }, (_, i) => tube([[-2.15 + i * 0.43, 0, -0.26], [-2.15 + i * 0.43, 0, 0.26]], [0.028], 5)))), iron: to(join(...[-0.24, 0.24].map((s) => tube([[2.36, 0, s], [2.66, 0.02, s], [2.72, -0.22, s]], [0.03, 0.028, 0.012], 5)))) }; };
const ladderStack = (): Prop => {
  const l = [ladder(0.62, -0.15, 0.02), ladder(0.74, 0.02, -0.04), ladder(0.86, -0.1, 0.05)], shield = (x: number, lean: number): Poly => join(...[-0.36, -0.12, 0.12, 0.36].map((q) => xf(block(0.22, 1.7, 0.07, { y0: 0 }), { p: [x + q, 0.02, 0.98], r: [-lean, 0, 0] })));
  return [part(join(...l.map((q) => q.wood)), SAWN), part(join(...l.map((q) => q.iron)), IRON), part(join(...[-1.5, 1.5].flatMap((x) => [tube([[x, 0, -0.55], [x, 0.62, 0.35]], [0.06], 6), tube([[x, 0, 0.5], [x, 0.62, -0.42]], [0.06], 6)])), trunkPaint()), part(join(shield(-0.75, 0.3), shield(0.65, 0.3)), DARK), part(join(...[-0.75, 0.65].flatMap((x) => [0.45, 1.25].map((y) => xf(block(0.98, 0.09, 0.05), { p: [x, y, 1.03 - y * 0.3], r: [-0.3, 0, 0] })))), IRON)];
};
const ladderBurnt = (): Prop => { const r = rnd(5103); return [...scorch(2.5, 1.1), part(join(tube([[-2.2, 0.08, -0.2], [0.4, 0.14, 0.1]], [0.05, 0.03], 5), tube([[-0.6, 0.1, 0.35], [2.0, 0.08, 0.05]], [0.05, 0.03], 5), ...Array.from({ length: 6 }, (_, i) => tube([[-1.7 + i * 0.6, 0.06, -0.35 + r() * 0.2], [-1.6 + i * 0.6, 0.14, 0.3 + r() * 0.2]], [0.026], 4)), tube([[-1.5, 0, -0.5], [-1.45, 0.42, 0.1]], [0.055, 0.03], 5), xf(block(0.5, 0.06, 0.9), { p: [0.8, 0.1, 0.7], r: [0.1, 0.5, 0.1] })), CHAR)]; };
/** A thrower on wheels: two frames of whole trunks, an arm, a crate of stones for a weight. */
const thrower = (): Prop => {
  const piv: V3 = [0, 2.6, 0.1], tip: V3 = [0, 3.5, -3.3], butt: V3 = [0, 2.2, 1.5], wheel = (x: number, z: number): Prop => rollingWheel(0.56).map((p) => ({ ...p, poly: xf(p.poly, { p: [x, 0.56, z] }) }));
  return [part(join(...[-1, 1].flatMap((s) => [tube([[s * 0.95, 0.72, -2.1], [s * 0.95, 0.72, 2.1]], [0.15, 0.13], 7), tube([[s * 0.95, 0.72, -1.3], [s * 0.72, 2.75, 0.05]], [0.13, 0.1], 7), tube([[s * 0.95, 0.72, 1.4], [s * 0.72, 2.75, 0.15]], [0.13, 0.1], 7)]), ...[-1.8, 0, 1.8].map((z) => tube([[-1.05, 0.74, z], [1.05, 0.74, z]], [0.11], 6))), trunkPaint()), part(join(tube([butt, piv, tip], [0.17, 0.15, 0.06], 7), tube([[-0.95, 2.62, 0.1], [0.95, 2.62, 0.1]], [0.1], 7)), SAWN),
    ...[-1, 1].flatMap((s) => [-1.55, 1.55].flatMap((z) => wheel(s * 1.2, z))), part(join(xf(block(1.05, 0.95, 0.9), { p: [0, 1.62, 1.5] }), tube([[-0.45, 2.1, 1.5], [0, 2.3, 1.5], [0.45, 2.1, 1.5]], [0.05], 5)), DARK), part(xf(stones(rnd(5104), 9, 0.3, 0.2), { p: [0, 2.1, 1.5] }), { c: '#8a8478', v: 0.12, surf: 'stone' }), part(join(tube([tip, [0, 2.6, -3.5], [0, 1.5, -3.0]], [0.03], 4), tube([[0, 1.5, -3.0], [0, 1.0, -1.8]], [0.03], 4)), ROPE), part(sheet([[[-0.9, 1.9, -1.0], [0, 2.0, -1.02], [0.9, 1.9, -1.0]], [[-0.95, 1.0, -1.5], [0, 1.05, -1.55], [0.95, 0.95, -1.5]]]), { c: (f) => (f.g % 3 ? '#7a5236' : '#69452e'), v: 0.1, surf: 'cloth' })];
};
const throwerBurnt = (): Prop => AFTER_KIT.host_engine_burnt.build(0, 0).filter((_, i) => i < 2).map((p) => ({ ...p, poly: xf(p.poly, { s: 0.85 }) }));
const boat = (burnt: boolean): Prop => { const hull = rowboat(1, 0).map((p) => ({ ...p, poly: xf(p.poly, { s: burnt ? [1.3, 0.62, 1.42] : [1.4, 1.35, 1.5], p: [0, burnt ? 0 : 0.12, 0] }) })); return burnt ? [...scorch(1.5, 2.7), ...hull.map((p) => ({ ...p, paint: CHAR }))] : [part(join(...[-1.5, 0, 1.5].map((z) => tube([[-1.3, 0.1, z], [1.3, 0.1, z + 0.1]], [0.11], 6))), trunkPaint()), ...hull, part(join(sack(0.1, 0.72, -0.9, 0.4), sack(-0.25, 0.72, -0.2, 0)), SACK), part(xf(block(0.62, 0.5, 0.62, { y0: 0 }), { p: [0.1, 0.42, 0.75], r: [0, 0.3, 0] }), DARK), part(chain([0, 0.7, 2.6], [0.6, 0.03, 4.0], 0.2, 10), IRON)]; };

// ── Whoever is held ─────────────────────────────────────────────────────────────
const HALF = 1.05, HIGH = 2.15;
const bars = (from: number, to: number, n: number, z: number): Poly => join(...Array.from({ length: n }, (_, i) => { const x = from + ((to - from) * i) / (n - 1); return tube([[x, 0.28, z], [x, HIGH, z]], [0.046], 5); }));
const cage = thing({ height: 2.3, radius: 1.25, extras: [bone('door', [0, 0.26, HALF], { k: 'topple', rx: 1.42, after: 0.05, secs: 0.55 }), bone('lock', [0.52, 1.2, HALF + 0.1], { k: 'gone', after: 0, secs: 0.2 })],
  build(b) {
    b.part('root', join(...[1, 2, 3].map((i) => xf(bars(-HALF, HALF, 7, HALF), { r: [0, (i * Math.PI) / 2, 0] })), ...[-HALF, -0.72, 0.72, HALF].map((x) => tube([[x, 0.28, HALF], [x, HIGH, HALF]], [0.055], 5))), SAWN);
    b.part('root', join(xf(block(2.35, 0.18, 2.35), { p: [0, 0.2, 0] }), xf(block(2.35, 0.14, 2.35), { p: [0, HIGH + 0.05, 0] }), ...[-0.85, 0.85].map((x) => tube([[x, 0.07, -1.45], [x, 0.07, 1.45]], [0.1], 6))), trunkPaint());
    b.part('root', join(...[0.95, 1.65].flatMap((y) => [1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return xf(block(2.2, 0.08, 0.04), { p: polar(a, HALF + 0.05, y), r: [0, a, 0] }); }))), IRON);
    b.part('root', xf(rock(rnd(5201), 1, { detail: 1, cuts: 0, rough: 0.2 }), { p: [0.1, 0.32, -0.1], s: [0.8, 0.07, 0.75] }), THATCH);
    b.part('door', join(...[-0.55, -0.27, 0, 0.27, 0.55].map((x) => tube([[x, 0, 0], [x, HIGH - 0.34, 0]], [0.046], 5)), ...[0.1, 0.95, 1.72].map((y) => xf(block(1.3, 0.1, 0.08), { p: [0, y, 0] }))), SAWN); b.part('door', join(...[0.35, 1.45].map((y) => xf(block(1.32, 0.07, 0.1), { p: [0, y, 0] }))), IRON);
    b.part('lock', join(xf(block(0.24, 0.28, 0.1), {}), chain([-0.1, 0.1, 0.04], [0.32, 0.02, 0.0], 0.08, 5)), IRON);
  } });
const stake = thing({ height: 2.3, radius: 0.5, extras: [bone('rope', [0, 0, 0], { k: 'gone', after: 0, secs: 0.25 }), bone('cut', [0, 0, 0], { k: 'left', after: 0.1, secs: 0.3 })],
  build(b) {
    const ring = (y: number, w: number): Poly => xf(tube(Array.from({ length: 11 }, (_, i): V3 => [Math.sin((i / 10) * TAU) * w, Math.sin(i * 1.9) * 0.02, Math.cos((i / 10) * TAU) * w * 0.9]), Array.from({ length: 11 }, () => 0.026), 5), { p: [0, y, w * 0.62] });
    b.part('root', join(trunk(rnd(5202), [0, 0, 0], 2.35, 0.13, { tip: 'flat', deep: 0.7, n: 8 }), tube([[-0.42, 2.0, 0], [0.42, 2.02, 0]], [0.055], 6)), trunkPaint(2.3)); b.part('root', stones(rnd(5203), 7, 0.28, 0.14), { c: '#7c766a', v: 0.12, surf: 'stone' });
    b.part('rope', join(ring(1.28, 0.34), ring(1.2, 0.35), ring(1.1, 0.33), ring(0.52, 0.24), ring(0.45, 0.24)), ROPE); b.part('cut', join(tube([[-0.3, 0.03, 0.4], [0.05, 0.05, 0.52], [0.3, 0.03, 0.38], [0.5, 0.03, 0.6]], [0.026], 5), tube([[0.1, 0.03, 0.75], [-0.25, 0.04, 0.68], [-0.4, 0.03, 0.9]], [0.026], 5)), ROPE);
  } });

// ── What is lit, raised or watched over ─────────────────────────────────────────
const wood = (s: number): Poly => join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, d = 0.34 * s; return tube([[Math.sin(a) * d, 0, Math.cos(a) * d], [Math.sin(a) * 0.08, 0.95 * s, Math.cos(a) * 0.08]], [0.06 * s, 0.045 * s], 5); }));
const beacon = thing({ height: 3.2, radius: 0.9, burns: true, extras: [bone('fire', [0, 1.55, 0], { k: 'fire', after: 0.1 }), bone('fireB', [0.18, 1.5, 0.12], { k: 'fire', after: 0.5 }), ...[0, 1, 2, 3, 4, 5].map((i) => bone(`smoke${i}`, [0, 2.8, 0], { k: 'smoke', h: 9, phase: i / 6 }))],
  build(b) {
    b.part('root', join(loft([{ y: -0.4, r: 0.95 }, { y: 0.35, r: 0.86 }], { n: 12 }), loft([{ y: 0.35, r: 0.62 }, { y: 0.72, r: 0.56 }], { n: 12 })), { c: (f) => (f.g % 4 === 1 ? '#8b8578' : f.g % 5 === 2 ? '#6d675c' : '#7c7669'), v: 0.1, top: 0.12, surf: 'stone' });
    b.part('root', join(loft([{ y: 0.72, r: 0.1 }, { y: 1.12, r: 0.12 }], { n: 7 }), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return tube([polar(a, 0.12, 1.1), polar(a, 0.42, 1.24), polar(a, 0.56, 1.72)], [0.026], 4); }), ...[1.26, 1.7].map((y, i) => tube(Array.from({ length: 15 }, (_, k): V3 => polar((k / 14) * TAU, i ? 0.56 : 0.44, y)), Array.from({ length: 15 }, () => 0.026), 4))), IRON);
    b.part('root', xf(wood(1), { p: [0, 1.18, 0] }), trunkPaint()); put(b, 'fire', flames([0, 0, 0], 1.9, 21, 0)); put(b, 'fireB', flames([0, 0, 0], 1.2, 27, 0)); for (let i = 0; i < 6; i++) b.part(`smoke${i}`, rock(rnd(40 + i), 0.6, { detail: 0, cuts: 0, rough: 0.12 }), SMOKE);
  } });
const altar = thing({ height: 1.7, radius: 0.8, burns: true, extras: [bone('flame', [0, 1.28, 0], { k: 'fire', after: 0.05 })],
  build(b) {
    b.part('root', join(xf(block(1.25, 0.72, 0.8, { y0: -0.1, bev: 0.05 }), {}), xf(block(1.5, 0.16, 1.02, { bev: 0.04 }), { p: [0, 0.7, 0] }), xf(block(1.6, 0.18, 1.1, { y0: -0.12, bev: 0.04 }), {})), { c: (f) => (f.g % 4 === 1 ? '#a09a8c' : '#89836f'), v: 0.08, top: 0.12, surf: 'stone' });
    b.part('root', join(xf(loft([{ y: 0, r: 0.22 }, { y: 0.05, r: 0.24 }, { y: 0.09, r: 0.12 }], { n: 12 }), { p: [0, 0.78, 0] }), xf(loft([{ y: 0, r: 0.17 }, { y: 0.03, r: 0.18 }], { n: 10 }), { p: [0, 1.42, 0] }), xf(loft([{ y: 0, r: 0.16 }, { y: 0.16, r: 0.03 }], { n: 10 }), { p: [0, 1.45, 0] }), ...[0, 1, 2, 3].map((i) => tube([polar(i * 1.571 + 0.785, 0.16, 0.86), polar(i * 1.571 + 0.785, 0.16, 1.43)], [0.016], 4))), { c: '#a58543', v: 0.06, top: 0.24, surf: 'metal' });
    b.part('root', xf(loft([{ y: 0, r: 0.12 }, { y: 0.24, r: 0.11 }], { n: 10 }), { p: [0, 0.9, 0] }), { c: '#e4dcc4', v: 0.04 }); put(b, 'flame', flames([0, 0, 0], 0.55, 33, 0));
  } });
const well = thing({ height: 2.9, radius: 1.35, build(b) { put(b, 'root', villageWell(0, 0)); } });
const FLAG = '#3f5f86';
const banner = thing({ height: 4.4, radius: 0.6, extras: [bone('lies', [0, 0, 0], { k: 'gone', after: 0, secs: 0.35 }), bone('stands', [0, 0, 0], { k: 'left', after: 0.1, secs: 0.6 })],
  build(b) {
    b.part('root', stones(rnd(5301), 10, 0.42, 0.24), { c: '#837d70', v: 0.12, surf: 'stone' }); b.part('root', xf(block(0.95, 0.55, 0.6, { y0: 0, bev: 0.03 }), { p: [0.95, 0, -0.3], r: [0, 0.4, 0] }), SAWN);
    b.part('lies', tube([[-1.5, 0.1, 0.55], [1.7, 0.62, -0.1]], [0.055, 0.045], 6), SAWN); b.part('lies', xf(loft([{ y: -0.75, r: 0.05 }, { y: -0.6, r: 0.13 }, { y: 0.6, r: 0.15 }, { y: 0.75, r: 0.05 }], { n: 9 }), { r: [0, 0.2, Math.PI / 2 - 0.16], p: [0.75, 0.52, 0.12] }), { c: FLAG, v: 0.08, surf: 'cloth' });
    b.part('stands', join(tube([[0, -0.4, 0], [0, 4.3, 0]], [0.065, 0.045], 7), tube([[-0.72, 4.05, 0.06], [0.72, 4.05, 0.06]], [0.035], 5)), SAWN); put(b, 'stands', standard([0, 4.0, 0.08], 1.3, 2.1, 0, { seed: 71, torn: 0.05, stiff: 0.08, plain: true, colour: FLAG })); b.part('stands', xf(block(0.9, 0.16, 0.03), { p: [0, 3.2, 0.13] }), { c: '#e2dbc6', v: 0.04 });
  } });
/** Flat on his back on a cloth between two poles, under a blanket; the bandage is on when somebody has seen to him. */
const litter = thing({ height: 0.8, radius: 1, extras: [bone('band', [0, 0, 0], { k: 'left', after: 0.1, secs: 0.4 })],
  build(b) {
    b.part('root', join(...[-0.4, 0.4].map((x) => tube([[x, 0.17, -1.35], [x, 0.17, 1.35]], [0.04], 6)), ...[-0.95, 0.95].map((z) => tube([[-0.44, 0.15, z], [0.44, 0.15, z]], [0.035], 5))), SAWN); b.part('root', sheet([[[-0.4, 0.18, -1.05], [0, 0.12, -1.05], [0.4, 0.18, -1.05]], [[-0.4, 0.18, 0], [0, 0.08, 0], [0.4, 0.18, 0]], [[-0.4, 0.18, 1.1], [0, 0.12, 1.1], [0.4, 0.18, 1.1]]]), { c: '#9c8f72', v: 0.06, surf: 'cloth' });
    b.part('root', xf(loft([{ y: -0.95, rx: 0.16, rz: 0.13 }, { y: -0.5, rx: 0.22, rz: 0.15 }, { y: 0.1, rx: 0.27, rz: 0.17 }, { y: 0.5, rx: 0.3, rz: 0.17 }, { y: 0.62, rx: 0.12, rz: 0.1 }], { n: 11 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.27, 0] }), { c: (f) => (f.g % 6 === 1 ? '#4f6076' : '#5a6d86'), v: 0.08, surf: 'cloth' });
    b.part('root', join(...[-1, 1].map((s) => tube([[s * 0.29, 0.33, 0.45], [s * 0.36, 0.26, 0.1], [s * 0.2, 0.42, -0.12]], [0.07, 0.06, 0.05], 6))), { c: '#7c7f86', v: 0.08, surf: 'metal' }); b.part('root', join(...[-1, 1].map((s) => xf(rock(rnd(4), 0.055, { detail: 1, cuts: 0 }), { p: [s * 0.18, 0.44, -0.14] })), xf(rock(rnd(8), 0.13, { detail: 1, cuts: 0, rough: 0.03, squash: [0.92, 0.95, 1.12] }), { p: [0, 0.31, 0.82] })), { c: '#c99a78', v: 0.05 });
    b.part('root', xf(rock(rnd(9), 0.14, { detail: 1, cuts: 0, rough: 0.1, squash: [0.98, 0.8, 0.9] }), { p: [0, 0.3, 0.9] }), { c: '#4a3524', v: 0.1 }); b.part('root', xf(rock(rnd(3), 0.24, { detail: 1, cuts: 0, squash: [1.5, 0.5, 0.8] }), { p: [0, 0.16, 0.92] }), SACK);
    b.part('band', join(xf(tube(Array.from({ length: 11 }, (_, i): V3 => polar((i / 10) * TAU, 0.142)), Array.from({ length: 11 }, () => 0.026), 4), { p: [0, 0.32, 0.87], r: [1.25, 0, 0] }), xf(block(0.5, 0.05, 0.24, { bev: 0.02 }), { p: [0, 0.44, 0.24], r: [0, 0.2, 0] })), { c: '#ece6d8', v: 0.04, surf: 'cloth' }); b.part('root', xf(loft([{ y: 0, r: 0.13 }, { y: 0.16, r: 0.17 }], { n: 10, capTop: false }), { p: [0.75, 0, 0.6] }), { c: '#8a6a3e', v: 0.08 });
  } });

// ── What one follows ────────────────────────────────────────────────────────────
const EARTH: Paint = { c: (f) => (f.ny > 0.8 ? '#3a2c20' : '#5d4833'), v: 0.12, top: 0, surf: 'mud' };
/** A foot or a paw that has gone in: a low rim, and dark within, so that it is seen in the grass. */
const print = (x: number, z: number, s: number, toes: boolean): Poly[] => [xf(loft([{ y: -0.2, r: 0.24 }, { y: 0.045, r: 0.2 }, { y: 0.05, r: 0.13 }], { n: 9 }), { p: [x, 0, z], s: [s, 1, s * 1.15] }), ...(toes ? [-0.16, -0.05, 0.06, 0.17].map((q, i) => xf(loft([{ y: -0.2, r: 0.075 }, { y: 0.045, r: 0.06 }], { n: 6 }), { p: [x + q * s, 0, z + (0.32 - Math.abs(i - 1.5) * 0.04) * s] })) : [])];
const tracks = thing({ height: 0.5, radius: 1.2, build(b) { b.part('root', join(...[-1.5, -0.75, 0, 0.75, 1.5].flatMap((z, i) => print(i % 2 ? 0.3 : -0.28, z, 1.15, true))), EARTH); b.part('root', join(...[[0.75, -1.2], [-0.8, 0.5], [0.7, 1.4]].map(([x, z], i) => tube([[x!, -0.05, z!], [x! + 0.08, 0.22 + i * 0.05, z! + 0.05], [x! + 0.3, 0.3 + i * 0.04, z! + 0.2]], [0.02, 0.016, 0.008], 4))), { c: '#6b5a40', v: 0.1 }); } });
const ruts = thing({ height: 0.5, radius: 1.2, build(b) { b.part('root', join(...[-0.62, 0.62].map((x) => tube(Array.from({ length: 9 }, (_, i): V3 => [x + Math.sin(i * 0.9) * 0.05, -0.015, -2 + i * 0.5]), Array.from({ length: 9 }, (_, i) => (i === 0 || i === 8 ? 0.03 : 0.085)), 6))), EARTH); b.part('root', join(...[-1.3, -0.4, 0.5, 1.4].flatMap((z, i) => print(i % 2 ? 0.16 : -0.16, z, 0.62, false))), EARTH); b.part('root', join(xf(block(0.62, 0.05, 0.14), { p: [1.0, 0.05, 0.6], r: [0.1, 0.7, 0.05] }), xf(block(0.36, 0.05, 0.12), { p: [1.2, 0.04, 0.15], r: [0, -0.5, 0.08] })), SAWN); } });
const chest = thing({ height: 0.95, radius: 0.75, extras: [bone('lid', [0, 0.5, -0.27], { k: 'topple', rx: -1.75, after: 0, secs: 0.4 }), bone('full', [0, 0, 0], { k: 'gone', after: 0.8, secs: 0.4 })],
  build(b) {
    const oak: Paint = { c: (f) => (f.g % 5 === 1 ? '#6e4f33' : '#5c412a'), v: 0.08, top: 0.1, surf: 'timber' }; b.part('root', xf(loft([{ y: -0.1, r: 0.95 }, { y: 0.06, r: 0.75 }], { n: 12 }), {}), { c: '#5d4833', v: 0.14, surf: 'earth' });
    b.part('root', join(xf(block(0.98, 0.48, 0.06), { p: [0, 0.27, 0.25] }), xf(block(0.98, 0.48, 0.06), { p: [0, 0.27, -0.25] }), ...[-0.46, 0.46].map((x) => xf(block(0.06, 0.48, 0.5), { p: [x, 0.27, 0] })), xf(block(0.96, 0.06, 0.5), { p: [0, 0.06, 0] })), oak); b.part('root', join(...[-0.34, 0.34].map((x) => xf(block(0.08, 0.5, 0.58), { p: [x, 0.27, 0] }))), IRON); b.part('full', xf(rock(rnd(6), 0.4, { detail: 1, cuts: 0, rough: 0.12, squash: [1.05, 0.35, 0.52] }), { p: [0, 0.4, 0] }), { c: (f) => (f.g % 3 ? '#d8b04a' : '#b98f34'), v: 0.12, top: 0.3 });
    b.part('lid', xf(loft([{ y: -0.5, rx: 0.2, rz: 0.29 }, { y: 0.5, rx: 0.2, rz: 0.29 }], { n: 12 }), { r: [0, 0, Math.PI / 2], p: [0, 0.02, 0.27] }), oak); b.part('lid', join(...[-0.34, 0.34].map((x) => xf(loft([{ y: -0.04, rx: 0.215, rz: 0.305 }, { y: 0.04, rx: 0.215, rz: 0.305 }], { n: 12 }), { r: [0, 0, Math.PI / 2], p: [x, 0.02, 0.27] })), xf(block(0.16, 0.2, 0.05), { p: [0, -0.02, 0.57] })), IRON);
  } });

export const JOB_BODIES: Readonly<Record<string, CharacterDefinition>> = {
  job_cage: cage, job_stake: stake, job_beacon: beacon, job_altar: altar, job_well: well, job_standard: banner, job_litter: litter, job_tracks: tracks, job_ruts: ruts, job_chest: chest,
  job_tent: burning({ height: 3.2, radius: 2, whole: () => warTent(1, 0), after: () => AFTER_KIT.host_tent_burnt.build(0, 0).slice(0, 3), at: [[0, 1.7, 0.2, 2.6], [-1.1, 0.4, 0.9, 1.7], [1.0, 0.5, -0.6, 1.9], [0.2, 0.2, 1.7, 1.2]], rises: 3 }),
  job_grain: burning({ height: 3, radius: 1.7, whole: grainStore, after: grainBurnt, at: [[0, 2.3, 0, 2.4], [-0.9, 1.0, 0.6, 1.8], [0.9, 0.8, -0.5, 1.8], [0.2, 0.3, 1.1, 1.2]], rises: 3 }),
  job_ladders: burning({ height: 1.7, radius: 1.8, whole: ladderStack, after: ladderBurnt, at: [[0, 0.8, 0, 1.8], [-1.4, 0.5, 0.1, 1.4], [1.4, 0.5, 0, 1.4], [0.1, 0.2, 0.9, 1.1]], rises: 1.6 }),
  job_engine: burning({ height: 3.6, radius: 1.9, whole: thrower, after: throwerBurnt, at: [[0, 1.4, 0.2, 2.6], [-0.8, 0.8, -1.4, 1.7], [0.8, 0.8, 1.3, 1.9], [0, 2.6, 0, 1.3]], rises: 3 }),
  job_boat: burning({ height: 1.5, radius: 1.7, whole: () => boat(false), after: () => boat(true), at: [[0, 0.6, 0, 2.1], [0, 0.5, -1.5, 1.4], [0.1, 0.5, 1.5, 1.5]], rises: 1.6 }),
};

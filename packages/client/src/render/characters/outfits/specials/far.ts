import type { Family } from '../catalogue.ts';
import { bell, bodice, glyphs, inside, mitts, shoes, sleeves } from '../cloth/forms.ts';
import { magister, runeweave } from '../cloth/high.ts';
import { block, clothRow, collar, cuff, dome, hang, horn, jewel, join, leaf, loft, mulberry32, ringOf, skirt, stud, teeth, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../kit.ts';
import { gloves } from '../leather/forms.ts';
import { scaled, stalker } from '../leather/high.ts';
import { banneret, warforged } from '../mail/high.ts';
import { chestBand, hauberk, skull, slit, steel } from '../mail/forms.ts';
import { but, dyed, dyedAll, plus } from '../mend.ts';
import { cloth_, gem_, hide_, mix, plate_, rune_, trim_, type Palette } from '../palettes.ts';
import { belt } from '../../parts.ts';

/** Sets from the far country, first half: the Sunscar, the Gloam and the Pale Waste. */

// ── The Sunscar ─────────────────────────────────────────────────────────────────

const pleated = (f: Facet): number => (f.g % 2);
const linen = (p: Palette) => ({ main: mix(p.pale, '#efe2c0', 0.5), dark: mix(p.pale, '#a88d5e', 0.55), pale: '#f2e6c6', alt: mix(p.alt, '#2f6f78', 0.6), hide: '#8d6138', hideDark: '#5c3d24' }) satisfies Partial<Palette>;
const gold = (p: Palette): string => (p.lit ? p.trim : mix(p.trim, '#e0ad45', 0.55));
export const sandveil: Family = but(dyedAll(magister, linen), {
  head: {
    home: 'mage', hides: ['hair', 'crown', 'brows'],
    build(b) {
      const p = { ...b.pal, ...linen(b.pal) }, g = gold(b.pal);
      // Striped cloth drawn tight over the brow and falling square to the shoulders.
      b.part('head', warp(loft([{ y: -0.13, rx: 0.25, rz: 0.15, z: -0.05, open: 0.85 }, { y: 0.06, rx: 0.235, rz: 0.18, z: -0.03, open: 0.85 }, { y: 0.22, rx: 0.19, rz: 0.2, z: -0.006, open: 0.62 }, { y: 0.31, rx: 0.168, rz: 0.186, z: -0.008, open: 0.03 }, { y: 0.385, rx: 0.09, rz: 0.11, z: -0.016, open: 0.03 }, { y: 0.4, rx: 0.03, rz: 0.04, z: -0.018, open: 0.03 }], { n: 13, arc: [0.8, Math.PI * 2 - 0.8], thick: 0.022 }), (x, y, z) => [x, y, z]), cloth_((f) => (Math.floor(f.g / 26) % 2 === (f.g >> 1) % 2 ? p.main : p.alt), { v: 0.04 }));
      b.part('head', loft([{ y: 0.232, rx: 0.182, rz: 0.198, z: -0.006 }, { y: 0.278, rx: 0.18, rz: 0.196, z: -0.006 }], { n: 13 }), trim_(g));
      // Half a mask: brow, eyes, nose. The mouth is his own.
      b.part('head', warp(loft([{ y: 0.118, rx: 0.15, rz: 0.162, z: 0.018 }, { y: 0.18, rx: 0.162, rz: 0.17, z: 0.014 }, { y: 0.238, rx: 0.166, rz: 0.178, z: 0.008 }], { n: 7, arc: [-1.15, 1.15], thick: 0.02 }), (x, y, z) => [x, y - (y < 0.15 ? 0.045 * Math.max(0, 1 - Math.abs(x) / 0.05) : 0), z + (z > 0.1 ? 0.03 * Math.max(0, 1 - Math.abs(x) / 0.045) : 0)]), trim_(g)); for (const s of [-1, 1]) { b.part('head', xf(block(0.06, 0.024, 0.02), { p: [s * 0.066, 0.186, 0.172], r: [0, s * 0.38, s * 0.12] }), { c: '#1d1519', v: 0, line: 0 }); b.part('head', xf(block(0.03, 0.012, 0.01), { p: [s * 0.066, 0.186, 0.182], r: [0, s * 0.38, s * 0.12] }), { c: b.pal.lit ? b.pal.gem : '#f0dfae', glow: 0.8, v: 0, line: 0 }); }
      b.part('head', xf(dome(Array.from({ length: 10 }, (_, i): [number, number] => [Math.cos(i * 0.628) * 0.06, Math.sin(i * 0.628) * 0.06]), [{ s: 1, z: 0 }, { s: 0.75, z: 0.018 }], 0.012), { p: [0, 0.33, 0.176], r: [-0.25, 0, 0] }), trim_(g)); b.part('head', xf(jewel(0.024, 1), { p: [0, 0.332, 0.2] }), gem_(b.pal));
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'],
    build(b) {
      const g = gold(b.pal), p = { ...b.pal, ...linen(b.pal) }, sag = (q: Poly): Poly => warp(q, (x, y, z) => [x, y - (z < 0 ? z * z * 0.9 : -z * z * 0.5), z]);
      // Collar of leaves in four rows. It weighs more than he does.
      for (const [i, [y, rx, rz, c]] of ([[0.13, 0.312, 0.236, g], [0.185, 0.275, 0.212, p.alt], [0.24, 0.225, 0.182, g], [0.29, 0.165, 0.147, mix(g, '#8a5a2a', 0.45)]] as const).entries()) b.part('chest', sag(teeth(16 - i * 2, { y, h: 0.05, tip: 0.04, rx, rz, out: 0.045, turn: i % 2, sq: 0 })), { c, v: 0.07, top: 0.22 }); b.part('chest', sag(loft([{ y: 0.09, rx: 0.32, rz: 0.24 }, { y: 0.2, rx: 0.27, rz: 0.208 }, { y: 0.32, rx: 0.13, rz: 0.122 }], { n: 13 })), cloth_(p.dark)); b.part('chest', xf(leaf(0.1, 0.14, 0.02, 0.5), { p: [0, 0.15, 0.25], r: [-0.25, 0, 0] }), trim_(g)); b.part('chest', xf(jewel(0.028, 1.2), { p: [0, 0.09, 0.282] }), gem_(b.pal));
    },
  },
  chest: {
    home: 'mage', hides: ['torso', 'sleeves', 'forearms'],
    build(b) { const p = { ...b.pal, ...linen(b.pal) }, c = cloth_((f) => (pleated(f) ? p.main : p.dark), { v: 0.03 }); bodice(b, 0.014, c, c, { n: 18 }); sleeves(b, cloth_(p.main), cloth_(p.main), 0.01); b.part('spine', xf(loft([{ y: 0.03, rx: 0.186, rz: 0.158 }, { y: 0.09, rx: 0.19, rz: 0.162 }], { n: 13 }), {}), trim_(gold(b.pal))); b.both('arm', cuff([{ y: -0.16, r: 0.1 }, { y: -0.11, r: 0.104 }], { n: 8 }), trim_(gold(b.pal))); },
  },
  wrists: { home: 'mage', build(b) { const p = { ...b.pal, ...linen(b.pal) }, r = b.home.fore, g = gold(b.pal); b.both('fore', bell(0.05, 0.16), cloth_((f) => (f.y < -0.25 ? g : f.g % 2 ? p.main : p.dark), { v: 0.03 })); b.both('fore', cuff([{ y: -0.27, r: r * 0.95 + 0.008 }, { y: -0.2, r: r + 0.01 }], { n: 8 }), trim_(g)); } },
  hands: { home: 'mage', hides: ['hands'], build(b) { mitts(b, cloth_('#d8c9a2', { v: 0.1 }), trim_(gold(b.pal))); } },
  waist: {
    home: 'mage', asks: ['skirt'],
    build(b) { const g = gold(b.pal), p = { ...b.pal, ...linen(b.pal) }; belt(b, 'hips', 0.1, 0.208, 0.182, 0.085, trim_(g)); b.part('hips', xf(dome(Array.from({ length: 9 }, (_, i): [number, number] => [Math.cos(i * 0.698) * 0.07, Math.sin(i * 0.698) * 0.07]), [{ s: 1, z: 0 }, { s: 0.7, z: 0.03 }], 0.014), { p: [0, 0.095, 0.19] }), trim_(g)); b.part('hips', xf(jewel(0.03, 1), { p: [0, 0.095, 0.23] }), gem_(b.pal)); for (const s of ['F', 'B'] as const) { hang(b, s, { w0: 0.16, w1: 0.25, len: 0.62, cols: 6, rows: 6, curl: 0.01, pleat: 0.012, paint: cloth_((f) => (clothRow(f.g, 6) >= 5 ? g : Math.floor(f.g / 2) % 2 ? p.alt : mix(p.alt, '#1d3038', 0.35)), { v: 0.03 }), out: 0.02 }); hang(b, s, { w0: 0.06, w1: 0.075, len: 0.54, cols: 1, rows: 5, curl: 0, paint: trim_(g), out: 0.035 }); } },
  },
  legs: { home: 'mage', hides: ['thighs'], tells: ['skirt'], build(b) { const p = { ...b.pal, ...linen(b.pal) }, g = gold(b.pal); skirt(b, { len: 0.7, full: 0.84, n: 28, rows: 4, pleat: 0.028, pleats: 14, paint: cloth_((f) => (f.y < -0.645 ? g : f.g % 2 ? p.main : p.dark), { v: 0.03, fade: [-0.7, -0.1, 0.84] }) }); } },
  feet: { home: 'mage', hides: ['feet', 'shins'], build(b) { const r = b.home.shin; shoes(b, { upper: cloth_('#d8c9a2', { v: 0.1 }), sole: hide_('#6e4a2b'), shin: cloth_('#d8c9a2', { v: 0.1 }), curl: 0.02 }); b.both('shin', join(...[0, 1, 2, 3].map((i) => cuff([{ y: -0.31 + i * 0.055, r: r * (0.9 + i * 0.05) + 0.006, tx: i % 2 ? 0.25 : -0.25 }, { y: -0.27 + i * 0.055, r: r * (0.93 + i * 0.05) + 0.006, tx: i % 2 ? 0.25 : -0.25 }], { n: 7 }))), cloth_('#c6b48a', { v: 0.1 })); } },
});

const CHITIN = '#5a3424';
const chitin = (p: Palette): Paint => plate_((f) => (f.ny > 0.35 ? mix(p.metal, CHITIN, 0.45) : mix(p.metalDark, CHITIN, 0.55)), { v: 0.07, top: 0.3 });
const dune = (p: Palette): Partial<Palette> => ({ main: mix(p.main, '#c9ab78', 0.6), dark: mix(p.dark, '#8b6d46', 0.55), alt: '#d9c79c', altDark: '#9c8559', hide: '#8a5f3c', hideDark: '#54392a' });
export const dunestrider: Family = but(dyedAll(stalker, dune), {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'beard'], tells: ['hooded'],
    build(b) {
      const wrapc = '#d9c79c', w2 = '#b89c6a', wind = cloth_((f) => ((f.g >> 1) % 3 ? wrapc : w2), { v: 0.07 });
      // Cloth wound round everything but the eyes.
      b.part('head', join(...[[0.255, 0.18, 0.194, 0.12], [0.3, 0.18, 0.19, -0.16], [0.345, 0.155, 0.166, 0.14]].map(([y, rx, rz, t]) => loft([{ y: y! - 0.03, rx: rx!, rz: rz!, z: -0.008, tx: t }, { y: y!, rx: rx! + 0.012, rz: rz! + 0.012, z: -0.008, tx: t }, { y: y! + 0.032, rx: rx! - 0.004, rz: rz! - 0.004, z: -0.008, tx: t }], { n: 11 })), loft([{ y: 0.35, rx: 0.13, rz: 0.14, z: -0.012 }, { y: 0.4, rx: 0.05, rz: 0.06, z: -0.016 }], { n: 9 })), wind); b.part('head', loft([{ y: -0.04, rx: 0.13, rz: 0.125, z: 0.004 }, { y: 0.05, rx: 0.158, rz: 0.168, z: 0.008 }, { y: 0.15, rx: 0.168, rz: 0.182, z: 0.006, tz: 0.04 }], { n: 11 }), wind); b.part('head', loft([{ y: -0.03, rx: 0.16, rz: 0.15, z: -0.012 }, { y: 0.12, rx: 0.172, rz: 0.17, z: -0.03 }, { y: 0.26, rx: 0.176, rz: 0.17, z: -0.024 }], { n: 9, arc: [1.15, Math.PI * 2 - 1.15], thick: 0.016 }), wind);
      // The tail, segment by segment, over the top. The sting looks where he looks.
      const at = (t: number): V3 => { const a = -2.0 + t * 2.75; return [0, 0.21 + Math.cos(a) * (0.28 + t * 0.06), Math.sin(a) * (0.3 + t * 0.02) - 0.02]; }, seg = Array.from({ length: 7 }, (_, i) => { const p = at(i / 7), q = at((i + 0.86) / 7), d = [q[1] - p[1], q[2] - p[2]] as const, l = Math.hypot(...d), r = 0.05 - i * 0.0035; return xf(loft([{ y: 0, r: r * 0.7 }, { y: l * 0.4, rx: r, rz: r * 0.86 }, { y: l, r: r * 0.62 }], { n: 6 }), { r: [Math.atan2(d[1], d[0]), 0, 0], p }); }); b.part('head', join(...seg), chitin(b.pal)); const e = at(1); b.part('head', xf(horn([[0, -0.01, 0], [0, 0.03, 0.045], [0, 0.0, 0.1], [0, -0.075, 0.125]], 0.034, 6), { p: e }), { c: b.pal.lit ? b.pal.gem : '#2c1c18', glow: b.pal.lit ? 0.7 : 0, v: 0.05 });
    },
  },
  shoulders: {
    home: 'ranger', tells: ['bulk'],
    build(b) {
      const c = chitin(b.pal), at = { p: [0.05, 0.03, 0] as V3, r: [0, 0, -0.3] as V3 }, band = (y: number, k: number): Poly => loft([{ y: y - 0.045, rx: 0.155 * k, rz: 0.185 * k, sq: 0.3 }, { y: y - 0.02, rx: 0.162 * k, rz: 0.193 * k, sq: 0.3 }, { y: y + 0.03, rx: 0.13 * k, rz: 0.156 * k, sq: 0.25 }], { n: 9 }); b.both('pad', xf(join(band(-0.09, 0.92), band(-0.02, 1), band(0.05, 0.86), loft([{ y: 0.06, rx: 0.1, rz: 0.12 }, { y: 0.1, rx: 0.03, rz: 0.04 }], { n: 9 })), at), c);
      // A pincer on each, half open.
      b.both('pad', xf(join(loft([{ y: 0, r: 0.034 }, { y: 0.06, rx: 0.062, rz: 0.05 }, { y: 0.12, r: 0.04 }], { n: 6 }), horn([[0.018, 0.1, 0], [0.066, 0.17, 0], [0.05, 0.26, 0], [0.0, 0.31, 0]], 0.036, 5), horn([[-0.018, 0.1, 0], [-0.056, 0.16, 0], [-0.052, 0.22, 0], [-0.02, 0.27, 0]], 0.028, 5)), { r: [0.1, 0.5, -0.55], p: [0.09, 0.075, -0.02] }), c); b.part('chest', loft([{ y: 0.2, rx: 0.2, rz: 0.18, z: -0.01 }, { y: 0.27, rx: 0.2, rz: 0.19, z: -0.006 }, { y: 0.34, rx: 0.14, rz: 0.135 }], { n: 10 }), cloth_('#d9c79c', { v: 0.08 }));
    },
  },
  wrists: plus(dyed(stalker.wrists!, dune), (b) => { b.both('fore', xf(horn([[0, 0, 0], [0.05, -0.05, 0], [0.04, -0.12, 0]], 0.024, 5), { p: [b.home.fore * 1.15 + 0.02, -0.05, -0.01] }), chitin(b.pal)); }),
  feet: plus(dyed(stalker.feet!, dune), (b) => { b.both('shin', xf(leaf(0.1, 0.16, 0.03, 0.5), { p: [0, 0.0, b.home.shin * 1.22], r: [-0.1, 0, 0] }), chitin(b.pal)); }),
});

const bronze = (p: Palette): Partial<Palette> => ({ hide: '#7d5232', hideDark: '#4e3423', alt: '#a8432f', altDark: '#6d2a22', main: mix(p.main, '#a8432f', p.lit ? 0.3 : 0.45) });
/** Small upright plates laced side by side. */
const lamellar = (p: Palette, n: number): Paint => plate_((f) => { const r = Math.floor(f.g / n); return r % 2 ? p.metalDark : (f.g % n) % 2 ? p.metal : mix(p.metal, p.metalDark, 0.3); }, { v: 0.05 });
export const sunforged: Family = but(dyedAll(banneret, bronze), {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'brows'],
    build(b) {
      const { trim, main } = { ...b.pal, ...bronze(b.pal) }, h = b.bone('head'), t = b.bone('hat1');
      b.part('head', skull({ y: 0.21, h: 0.2, rx: 0.178, rz: 0.195, low: 0.02 }), steel(b.pal)); b.part('head', loft([{ y: 0.19, rx: 0.187, rz: 0.204, z: -0.006 }, { y: 0.24, rx: 0.186, rz: 0.203, z: -0.006 }], { n: 12 }), trim_(trim));
      for (const s of [-1, 1]) b.part('head', xf(warp(dome([[-0.05, 0.0], [0.05, 0.0], [0.055, -0.1], [0.03, -0.2], [-0.02, -0.22], [-0.04, -0.12]], [{ s: 1, z: 0 }, { s: 0.75, z: 0.016 }], 0.012), (x, y, z) => [x, y, z + (x > 0 ? x * -0.3 : 0)]), { p: [s * 0.166, 0.205, 0.06], r: [0, s * 1.2, 0], s: [s, 1, 1] }), steel(b.pal)); b.part('head', xf(block(0.034, 0.12, 0.024, { bev: 0.007, tx: 1.3 }), { p: [0, 0.165, 0.204], r: [0.05, 0, 0] }), trim_(trim));
      // Half a sun stands up from it, ear to ear.
      b.part('head', join(...Array.from({ length: 9 }, (_, i) => { const a = -1.36 + i * 0.34; return xf(block(0.042, i % 2 ? 0.13 : 0.2, 0.02, { y0: 0, tx: 0.2, bev: 0.004 }), { r: [0, 0, -a], p: [Math.sin(a) * 0.17, 0.235 + Math.cos(a) * 0.175, 0.0] }); }), tube(Array.from({ length: 9 }, (_, i): V3 => { const a = -1.4 + i * 0.35; return [Math.sin(a) * 0.185, 0.235 + Math.cos(a) * 0.19, 0]; }), [0.022], 5)), trim_(trim)); b.part('head', xf(jewel(0.028, 1.2), { p: [0, 0.3, 0.19] }), gem_(b.pal));
      b.part('head', loft([{ y: -0.2, rx: 0.2, rz: 0.13, z: -0.095 }, { y: 0.0, rx: 0.185, rz: 0.17, z: -0.045 }, { y: 0.2, rx: 0.18, rz: 0.196, z: -0.008 }], { n: 10, arc: [1.35, Math.PI * 2 - 1.35], thick: 0.014 }), cloth_((f) => (f.y < -0.1 ? trim : main)), (_x, y) => (y > 0.1 ? [[h, 1]] : [[t, 1]]));
    },
  },
  chest: {
    home: 'warrior', hides: ['torso', 'sleeves', 'forearms'],
    build(b) {
      const { trim, main, metal } = { ...b.pal, ...bronze(b.pal) }, f = b.home, [wx, wz] = f.waist, [x, z] = f.chest, N = 18, H = f.rig.neckY - f.rig.chestY; hauberk(b, { low: 0, g: 0.012, sleeve: 0.95, paint: cloth_(main) }); sleeves(b, cloth_(main), cloth_(main), 0.004);
      const rows = (ys: readonly (readonly [number, number, number])[], bone: 'spine' | 'chest'): void => { for (const [i, [y, rx, rz]] of ys.entries()) b.part(bone, loft([{ y: y - 0.055, rx: rx + 0.052, rz: rz + 0.05, z: bone === 'chest' ? 0.012 : 0, sq: 0.28 }, { y: y - 0.008, rx: rx + 0.046, rz: rz + 0.045, z: bone === 'chest' ? 0.012 : 0, sq: 0.28 }, { y, rx: rx + 0.036, rz: rz + 0.036, z: bone === 'chest' ? 0.012 : 0, sq: 0.28 }], { n: N }), { ...lamellar(b.pal, N), c: (q) => (Math.floor(q.g / N) === 1 ? main : ((q.g % N) + i) % 2 ? metal : mix(metal, b.pal.metalDark, 0.35)) }); };
      rows([[0.01, wx, wz], [0.075, wx + 0.012, wz + 0.01], [0.14, (wx + x) / 2, (wz + z) / 2]], 'spine'); rows([[H * 0.06, x * 0.88, z * 0.95], [H * 0.24, x * 0.98, z * 1.02], [H * 0.42, x, z * 1.04], [H * 0.6, x * 0.97, z * 0.99], [H * 0.78, x * 0.86, z * 0.88]], 'chest');
      // The disc, front and back. Whoever is behind him has a sun to follow.
      for (const s of [1, -1]) b.part('chest', xf(join(dome(Array.from({ length: 12 }, (_, i): [number, number] => [Math.cos(i * 0.5236) * 0.085, Math.sin(i * 0.5236) * 0.085]), [{ s: 1, z: 0 }, { s: 0.85, z: 0.022 }, { s: 0.5, z: 0.03 }], 0.03), ...Array.from({ length: 12 }, (_, i) => xf(block(0.034, i % 2 ? 0.05 : 0.08, 0.016, { y0: 0.08, tx: 0.2 }), { r: [0, 0, i * 0.5236] }))), { r: [s > 0 ? -0.06 : 0.03, s > 0 ? 0 : Math.PI, 0], p: [0, 0.17, s * (s > 0 ? 0.282 : 0.262)] }), trim_(trim)); b.part('chest', xf(jewel(0.034, 1), { p: [0, 0.17, 0.318] }), gem_(b.pal)); b.part('chest', collar(f, [{ y: -0.05, g: 0.09 }, { y: 0.04, g: 0.07, tz: -0.2 }], { n: 11 }), trim_(trim));
    },
  },
  waist: { home: 'warrior', asks: ['skirt'], build(b) { const { trim, main, dark, hide } = { ...b.pal, ...bronze(b.pal) }; belt(b, 'hips', 0.095, 0.264, 0.218, 0.08, hide_(hide), trim_(trim)); const strip = cloth_((f) => (clothRow(f.g, 2) >= 3 ? trim : f.g % 4 < 2 ? main : dark)); for (const [s, xs, l] of [['F', [-0.13, -0.045, 0.045, 0.13], 0.34], ['B', [-0.13, -0.045, 0.045, 0.13], 0.36], ['R', [-0.09, 0, 0.09], 0.33], ['L', [-0.09, 0, 0.09], 0.33]] as const) for (const x of xs) hang(b, s, { w0: 0.08, w1: 0.092, len: l, cols: 2, rows: 4, x, curl: 0, thick: 0.02, hem: (u) => 0.02 * (1 - Math.abs(u)), paint: strip, out: 0.03 }); b.part('hips', join(...ringOf(14, 0.272, 0.227, 0.095).map((p) => xf(stud(0.018), { p, r: [0, Math.atan2(p[0], p[2]), 0] }))), trim_(trim)); } },
});

// ── The Gloam ───────────────────────────────────────────────────────────────────

const fray = (n: number, d: number, seed: number) => (a: number): number => { const k = Math.sin(a * n + seed) * 0.5 + 0.5, j = Math.sin(a * (n * 2 + 1) + seed * 2) * 0.5 + 0.5; return d * (k * k * 0.7 + j * 0.3); };
const VOID = '#0e0a14';
export const gloamshroud: Family = but(runeweave, {
  head: {
    home: 'mage', hides: ['hair', 'crown', 'beard', 'face', 'brows', 'neck'], tells: ['hooded'],
    build(b) {
      const { main, dark, gem } = b.pal; b.part('head', warp(loft([
        { y: -0.12, rx: 0.24, rz: 0.21, z: -0.02, open: 0.45 }, { y: 0.04, rx: 0.22, rz: 0.25, z: 0.03, open: 0.6 }, { y: 0.2, rx: 0.215, rz: 0.29, z: 0.05, open: 0.5 }, { y: 0.32, rx: 0.17, rz: 0.29, z: 0.04, open: 0.2, tz: 0.12 }, { y: 0.42, rx: 0.1, rz: 0.2, z: -0.03, open: 0.03, tz: 0.12 }, { y: 0.47, rx: 0.045, rz: 0.1, z: -0.17, open: 0.03 }, { y: 0.44, rx: 0.02, rz: 0.04, z: -0.33, open: 0.03 }, { y: 0.34, rx: 0.004, rz: 0.01, z: -0.45, open: 0.03 }], { n: 12, arc: [0.6, Math.PI * 2 - 0.6], thick: 0.03 }), (x, y, z) => [x, y < -0.05 ? y - fray(4, 0.1, 1)(Math.atan2(x, z)) : y, z]), cloth_((f) => (inside(f) ? VOID : f.y < -0.03 ? dark : main), { v: 0.07 }));
      // Nobody in there. One light, a little left of where an eye would be.
      b.part('head', loft([{ y: -0.05, rx: 0.12, rz: 0.12, z: 0.02 }, { y: 0.1, rx: 0.17, rz: 0.18, z: 0.03 }, { y: 0.26, rx: 0.16, rz: 0.17, z: 0.03 }, { y: 0.33, rx: 0.08, rz: 0.09, z: 0.02 }], { n: 9 }), { c: VOID, v: 0, line: 0, top: 0 }); b.part('head', xf(jewel(0.03, 1.1), { p: [0.03, 0.18, 0.225] }), { c: gem, glow: 1, line: 0 }); b.part('head', xf(jewel(0.012, 1.4), { p: [-0.07, 0.15, 0.2] }), { c: gem, glow: 0.6, line: 0 });
    },
  },
  shoulders: {
    home: 'mage', tells: ['bulk'],
    build(b) { const { main, dark } = b.pal, lay = (low: number, x: number, z: number, n: number, d: number, c: string, s: number): void => b.part('chest', warp(loft([{ y: low, rx: x, rz: z, z: -0.012 }, { y: low + 0.08, rx: x * 0.98, rz: z * 0.98, z: -0.012 }, { y: 0.22, rx: 0.28, rz: 0.21 }, { y: 0.33, rx: 0.12, rz: 0.115 }], { n: 20 }), (q, y, w) => [q, y < low + 0.04 ? y - fray(n, d, s)(Math.atan2(q, w)) : y, w]), cloth_(c, { v: 0.08, fade: [low - 0.1, low + 0.2, 0.55] })); lay(-0.03, 0.37, 0.28, 5, 0.17, dark, 2); lay(0.07, 0.345, 0.262, 6, 0.12, main, 4); for (const s of [-1, 1]) b.part('chest', xf(horn([[0.2, 0.26, -0.02], [0.33, 0.33, -0.05], [0.41, 0.42, -0.12], [0.42, 0.54, -0.2]], 0.045, 5), { s: [s, 1, 1] }), cloth_(dark)); },
  },
  chest: { home: 'mage', hides: ['torso', 'sleeves', 'forearms'], build(b) { const { main, dark } = b.pal, z = b.home.chest[1]; bodice(b, 0.018, cloth_(dark), cloth_((f) => (f.nz > 0.5 && Math.abs(f.x) < 0.07 ? VOID : main))); sleeves(b, cloth_(main), cloth_(dark), 0.014); b.part('chest', join(...[0.02, 0.1, 0.18].map((y, i) => xf(tube([[-0.1 + i * 0.01, y + 0.02, 0], [0, y - 0.02, 0.02], [0.1 - i * 0.01, y + 0.03, 0]], [0.013], 4), { p: [0, 0, z + 0.022] }))), cloth_(mix(dark, '#8a7a9a', 0.35))); } },
  wrists: { home: 'mage', build(b) { const { main, dark } = b.pal; b.both('fore', warp(bell(0.07, 0.3, { n: 14 }), (x, y, z) => [x, y < -0.22 ? y - fray(5, 0.13, 3)(Math.atan2(x, z + 0.03)) : y, z]), cloth_((f) => (f.ny < -0.6 ? VOID : f.y < -0.26 ? dark : main), { v: 0.07, fade: [-0.6, -0.15, 0.5] })); } },
  hands: { home: 'mage', hides: ['hands'], build(b) { const k = b.home.fist; mitts(b, { c: VOID, v: 0.1, top: 0.3 }, undefined, 0.9); for (const z of [-0.34, -0.1, 0.14, 0.36]) b.both('hand', xf(horn([[0, 0, 0], [0.012, -0.05, 0.01], [0.004, -0.12, 0.05]], 0.016, 4), { p: [0, -k * 0.34, z * k] }), { c: VOID, v: 0.1, top: 0.3 }); } },
  legs: {
    home: 'mage', hides: ['thighs', 'shins', 'feet'], tells: ['skirt'],
    build(b) { const { main, dark } = b.pal; skirt(b, { len: 0.64, full: 0.95, n: 22, rows: 4, pleat: 0.05, pleats: 7, hem: fray(5, 0.15, 1), paint: cloth_(mix(dark, VOID, 0.5), { fade: [-0.75, -0.2, 0.3] }) }); skirt(b, { len: 0.52, full: 1.05, g: 0.014, n: 22, rows: 4, pleat: 0.05, pleats: 7, hem: fray(6, 0.24, 3), paint: cloth_((f) => (f.y < -0.42 ? dark : main), { fade: [-0.7, -0.1, 0.38] }), bands: [{ y: -0.16, h: 0.01, paint: rune_(b.pal, 0.8), g: 0.008 }] }); },
  },
});

const BARK = '#3b332c';
const bark_ = (p: Palette): Paint => ({ c: (f) => ((f.g * 7) % 5 < 2 ? mix(BARK, '#1c1816', 0.4) : mix(BARK, p.dark, 0.25)), v: 0.13, top: 0.24 });
/** Leaves that never fell, and what is left of the green in them. */
const foliage = (n: number, at: (i: number) => { p: V3; r: V3 }, k: number): Poly => join(...Array.from({ length: n }, (_, i) => xf(leaf(0.05 * k, 0.1 * k, 0.008, 0.55), at(i))));
const dead = (p: Palette): Paint => ({ c: (f) => ((f.g >> 3) % 3 ? mix(p.main, '#3f4a34', 0.5) : mix(p.gem, '#3f4a34', p.lit ? 0.35 : 0.8)), v: 0.12, line: 0.7, glow: p.lit ? (f) => ((f.g >> 3) % 3 ? 0 : 0.35) : 0 });
const grown = (p: Palette): Partial<Palette> => ({ metal: '#4a4038', metalDark: '#2b2521', pale: '#8c7f68', main: mix(p.main, '#2c2a26', 0.4) });
export const gloamstalker: Family = but(dyedAll(scaled, grown), {
  head: {
    home: 'ranger', hides: ['hair', 'crown', 'beard', 'brows'], tells: ['hooded'],
    build(b) {
      const { main, dark } = b.pal; b.part('head', loft([{ y: -0.06, rx: 0.18, rz: 0.172, z: -0.026, open: 0.7 }, { y: 0.07, rx: 0.186, rz: 0.2, z: 0, open: 0.8 }, { y: 0.2, rx: 0.19, rz: 0.222, z: 0.01, open: 0.66 }, { y: 0.3, rx: 0.168, rz: 0.226, z: 0.01, open: 0.34, tz: 0.18 }, { y: 0.375, rx: 0.1, rz: 0.16, z: -0.03, open: 0.03, tz: 0.1 }, { y: 0.4, rx: 0.03, rz: 0.06, z: -0.1, open: 0.03 }], { n: 12, arc: [0.6, Math.PI * 2 - 0.6], thick: 0.026 }), hide_((f) => (inside(f) ? VOID : (f.g >> 1) % 4 ? main : dark), { v: 0.1 }));
      // A mask of bark with two knot-holes, and antlers somebody sawed off.
      b.part('head', warp(dome([[0, -0.13], [0.07, -0.08], [0.1, 0.02], [0.085, 0.1], [0, 0.13], [-0.085, 0.1], [-0.1, 0.02], [-0.07, -0.08]], [{ s: 1, z: 0 }, { s: 0.8, z: 0.026 }, { s: 0.3, z: 0.04 }], 0.02), (x, y, z) => [x + 0, y + 0.165, z + 0.168 - x * x * 3.2]), bark_(b.pal)); for (const s of [-1, 1]) { b.part('head', xf(block(0.04, 0.026, 0.02), { p: [s * 0.045, 0.195, 0.19], r: [0, s * 0.35, s * 0.25] }), { c: b.pal.lit ? b.pal.gem : '#cfe0a0', glow: b.pal.lit ? 1 : 0.5, line: 0, v: 0 }); b.part('head', xf(join(tube([[0.08, 0.33, 0.04], [0.17, 0.44, 0.02], [0.22, 0.56, -0.03], [0.2, 0.67, -0.05]], [0.034, 0.03, 0.026, 0.022], 6), tube([[0.17, 0.44, 0.02], [0.25, 0.47, 0.09], [0.28, 0.54, 0.12]], [0.022, 0.018, 0.015], 5), tube([[0.22, 0.56, -0.03], [0.29, 0.6, -0.09]], [0.018, 0.014], 5)), { s: [s, 1, 1] }), bark_(b.pal)); b.part('head', xf(join(xf(loft([{ y: 0, r: 0.021 }, { y: 0.004, r: 0.021 }], { n: 6 }), { p: [0.2, 0.67, -0.05] })), { s: [s, 1, 1] }), { c: '#b39a72', line: 0.4 }); } b.part('head', foliage(8, (i) => { const a = 1.6 + i * 0.44; return { p: [Math.sin(a) * 0.19, -0.02 - (i % 2) * 0.035, Math.cos(a) * 0.19 - 0.02], r: [0.35, a, (i % 3) * 0.4 - 0.4] }; }, 1.35), dead(b.pal));
    },
  },
  shoulders: { home: 'ranger', tells: ['bulk'], build(b) { const at = { p: [0.05, 0.03, 0] as V3, r: [0, 0, -0.32] as V3 }, slab = (a: number, h: number, w: number, y: number, r: number): Poly => xf(warp(block(w, h, 0.034, { bev: 0.01, tx: 0.72 }), (x, q, z) => [x, q + (q > 0 ? x * 0.35 : 0), z]), { r: [-0.45, Math.PI / 2 - a, 0], p: [Math.cos(a) * r, y, Math.sin(a) * r * 1.15] }); b.both('pad', xf(loft([{ y: -0.08, rx: 0.12, rz: 0.15 }, { y: 0.03, rx: 0.12, rz: 0.145 }, { y: 0.09, rx: 0.05, rz: 0.06 }], { n: 8 }), at), hide_(b.pal.dark)); b.both('pad', xf(join(slab(-1.1, 0.2, 0.13, 0.0, 0.13), slab(-0.4, 0.27, 0.14, 0.02, 0.135), slab(0.35, 0.24, 0.14, 0.01, 0.135), slab(1.05, 0.18, 0.13, 0.0, 0.13)), at), bark_(b.pal)); b.both('pad', join(tube([[0.05, 0.08, -0.06], [0.12, 0.2, -0.12], [0.1, 0.31, -0.15]], [0.018, 0.014, 0.004], 4), tube([[0.12, 0.2, -0.12], [0.2, 0.25, -0.14]], [0.011, 0.003], 4), tube([[0.06, 0.08, 0.05], [0.14, 0.17, 0.07], [0.19, 0.25, 0.05]], [0.015, 0.012, 0.003], 4)), bark_(b.pal)); b.both('pad', xf(foliage(7, (i) => { const a = -1.2 + i * 0.4; return { p: [Math.cos(a) * 0.17, -0.1 + (i % 2) * 0.05, Math.sin(a) * 0.19], r: [0.35, Math.PI / 2 - a, (i % 3) * 0.3 - 0.3] }; }, 1.25), at), dead(b.pal)); } },
  chest: plus(dyed(scaled.chest!, grown), (b) => { const z = b.home.chest[1]; b.part('chest', join(...[[-0.085, 0.13, 0.2, 0.15], [0.08, 0.15, 0.17, -0.1], [0.0, 0.02, 0.14, 0.05]].map(([x, y, h, r]) => xf(warp(block(0.12, h!, 0.03, { bev: 0.01, tx: 0.8 }), (q, y2, w) => [q, y2 + q * 0.3, w - q * q * 2]), { p: [x!, y!, z + 0.052 - x! * x! * 2], r: [0, x! * 2, r!] }))), bark_(b.pal)); b.part('chest', join(...[[-0.09, 0.15, 0.24, -0.1], [0.09, 0.12, 0.22, 0.14], [0.0, 0.2, 0.18, 0]].map(([x, y, h, r]) => xf(warp(block(0.13, h!, 0.03, { bev: 0.01, tx: 0.8 }), (q, y2, w) => [q, y2 + q * 0.3, w - q * q * 2]), { p: [x!, y!, -(z + 0.034 - x! * x! * 2)], r: [0, Math.PI + x! * 2, r!] }))), bark_(b.pal)); }),
  waist: plus(dyed(scaled.waist!, grown), (b) => { b.part('hips', foliage(11, (i) => { const a = (i / 11) * 6.283; return { p: [Math.sin(a) * 0.212, 0.04, Math.cos(a) * 0.182], r: [-0.25, a, (i % 3) * 0.35 - 0.35] }; }, 1.5), dead(b.pal)); }),
  hands: { home: 'ranger', hides: ['hands'], build(b) { const k = b.home.fist; gloves(b, hide_(b.pal.dark), bark_(b.pal), 1.05); for (const z of [-0.32, 0, 0.32]) b.both('hand', xf(tube([[0, 0, 0], [0.014, -0.05, 0.01], [0.0, -0.095, 0.045]], [0.018, 0.014, 0.003], 4), { p: [0, -k * 0.42, z * k] }), bark_(b.pal)); } },
});

// ── The Pale Waste ──────────────────────────────────────────────────────────────

const ICE = '#cfeaf2', ice: Paint = { c: (f) => (f.g % 3 ? ICE : '#9ccfe0'), glow: 0.35, v: 0.05, line: 0.5, top: 0.2 };
const icicles = (pts: readonly V3[], l: number, r: number, seed: number): Poly => { const rng = mulberry32(seed); return join(...pts.map((p) => { const k = l * (0.5 + rng() * 0.8); return xf(loft([{ y: -k, r: 0.002 }, { y: -k * 0.35, r: r * 0.7 }, { y: 0.012, r }], { n: 5 }), { p }); })); };
const pall = (p: Palette): Partial<Palette> => ({ metal: mix(p.metal, '#7f8a94', 0.35), metalDark: mix(p.metalDark, '#3a434d', 0.35), main: mix(p.main, '#2a3140', 0.3) });
export const gloamguard: Family = but(dyedAll(warforged, pall), {
  head: {
    home: 'warrior', hides: ['hair', 'crown', 'beard', 'face', 'brows'],
    build(b) {
      const q = { ...b.pal, ...pall(b.pal) }, c = plate_(q.metal), d = plate_(q.metalDark);
      // Narrow and tall, like the door of a crypt.
      b.part('head', loft([{ y: -0.05, rx: 0.15, rz: 0.16, z: 0.01, sq: 0.4 }, { y: 0.06, rx: 0.18, rz: 0.2, z: 0.012, sq: 0.45 }, { y: 0.32, rx: 0.176, rz: 0.19, z: 0, sq: 0.45 }, { y: 0.47, rx: 0.12, rz: 0.13, z: -0.01, sq: 0.35 }, { y: 0.55, rx: 0.03, rz: 0.035, z: -0.012 }], { n: 8 }), d); b.part('head', warp(dome([[-0.115, -0.13], [0.115, -0.13], [0.125, 0.17], [0.07, 0.29], [0, 0.33], [-0.07, 0.29], [-0.125, 0.17]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.026 }], 0.02), (x, y, z) => [x, y + 0.1, z + 0.2 - x * x * 1.8]), c); slit(b, { y: 0.2, z: 0.212, w: 0.2, h: 0.034, glow: 1, eyes: b.pal.gem }); b.part('head', join(...[0.13, 0.08, 0.03].map((y) => xf(block(0.12, 0.012, 0.02), { p: [0, y, 0.226] }))), { c: '#1d1519', line: 0, v: 0 }); b.part('head', xf(glyphs(1, () => ({ p: [0, 0, 0], r: [0, 0, 0] }), 1.5, 2), { p: [0, 0.335, 0.226] }), rune_(b.pal, 1)); b.part('head', icicles([[-0.1, -0.03, 0.19], [-0.055, -0.035, 0.212], [0, -0.035, 0.22], [0.055, -0.035, 0.212], [0.1, -0.03, 0.19], [0.15, -0.045, 0.06], [-0.15, -0.045, 0.06], [0.12, -0.045, -0.12], [-0.12, -0.045, -0.12]], 0.13, 0.017, 4), ice);
    },
  },
  shoulders: {
    home: 'warrior', tells: ['bulk'],
    build(b) {
      const q = { ...b.pal, ...pall(b.pal) }, stone = { c: mix(q.metal, '#77808a', 0.45), v: 0.09, top: 0.24 }; b.both('pad', xf(loft([{ y: -0.13, rx: 0.19, rz: 0.215, sq: 0.7 }, { y: 0.0, rx: 0.2, rz: 0.225, sq: 0.7 }, { y: 0.08, rx: 0.14, rz: 0.16, sq: 0.6 }], { n: 8 }), { p: [0.05, 0.03, 0], r: [0, 0, -0.16] }), plate_(q.metalDark));
      // Two stones on each side, one behind the other. The near one leans; there is writing on both.
      const slab = (h: number, w: number): Poly => warp(dome([[-w, 0], [w, 0], [w, h * 0.66], [w * 0.7, h * 0.9], [0, h], [-w * 0.7, h * 0.9], [-w, h * 0.66]], [{ s: 1, z: -0.03 }, { s: 1, z: 0.02 }, { s: 0.88, z: 0.036 }], 0), (x, y, z) => [x, y, z]); for (const [z, h, lean, turn] of [[0.09, 0.3, -0.12, 0.35], [-0.095, 0.37, -0.02, -0.25]] as const) { const t = { r: [0, Math.PI / 2 + turn, lean] as V3, p: [0.13, 0.05, z] as V3 }; b.both('pad', xf(slab(h, 0.105), t), stone); b.both('pad', xf(join(xf(glyphs(1, () => ({ p: [0, 0, 0], r: [0, 0, 0] }), 1.8, h > 0.33 ? 1 : 3), { p: [0, h * 0.6, 0.042] }), xf(block(0.1, 0.012, 0.01), { p: [0, h * 0.34, 0.038] })), t), rune_(b.pal, 1)); } b.both('pad', icicles([[0.24, -0.08, 0.12], [0.265, -0.08, 0.04], [0.265, -0.08, -0.05], [0.23, -0.08, -0.14]], 0.16, 0.02, 9), ice);
    },
  },
  chest: plus(dyed(warforged.chest!, pall), (b) => { b.part('chest', icicles(ringOf(11, 0.33, 0.25, -0.01, -2.2, 2.2, 0.01), 0.1, 0.014, 6), ice); b.part('chest', chestBand(b, 0.92, 0.02, 0.05, { wide: -0.05 }), ice); }),
  waist: plus(dyed(warforged.waist!, pall), (b) => { b.part('hips', icicles(ringOf(10, 0.276, 0.23, 0.05), 0.12, 0.014, 8), ice); }),
  wrists: plus(dyed(warforged.wrists!, pall), (b) => { const r = b.home.fore + 0.05; b.both('fore', icicles([[r, -0.03, 0], [r * 0.7, -0.03, -r * 0.7], [0, -0.03, -r]], 0.12, 0.014, 5), ice); }),
  feet: plus(dyed(warforged.feet!, pall), (b) => { const r = b.home.shin + 0.045; b.both('shin', icicles(ringOf(7, r, r, -0.09), 0.09, 0.012, 7), ice); }),
});

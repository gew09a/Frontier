import { hashString } from '@frontier/shared';
import { OUTLINES } from '../parts.ts';
import { capeLink } from './frames.ts';
import { block, buckle, cape, clothRow, dome, jewel, join, loft, mulberry32, plaque, ringOf, stud, tube, warp, xf, type Poly } from './kit.ts';
import { pelt } from './leather/forms.ts';
import { cloth_, fur_, gem_, mix, plate_, trim_ } from './palettes.ts';
import type { Piece, Tailor } from './types.ts';

/** What the player looks at all day: the back. */
export const CLOAKS: Readonly<Record<string, Piece>> = {
  // The warrior's short campaign cape with the sun on it.
  classic_short: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { main, trimDark, pale } = b.pal;
      cape(b, { w0: 0.46, w1: 0.72, len: 2.2, rows: 6, thick: 0.024, flare: 0.05, pleat: 0.014, hem: (u) => 0.07 * Math.cos(u * 9) - 0.05 * u, paint: cloth_((f) => (clothRow(f.g, 6) >= 5 ? trimDark : main), { fade: [-0.8, 0, 0.8] }) });
      const sun = join(xf(dome(OUTLINES.round(0.085, 8), [{ s: 1, z: 0 }, { s: 0.6, z: 0.018 }], 0.01), {}), ...Array.from({ length: 6 }, (_, i) => { const a = -0.35 + (i / 5) * (Math.PI + 0.7); return xf(block(0.03, 0.075, 0.014, { tx: 0.35 }), { p: [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0], r: [0, 0, a - Math.PI / 2] }); }));
      b.part('cape0', xf(sun, { r: [0, Math.PI, 0], p: [0, -0.27, -0.055] }), { c: pale, v: 0.02, line: 0 });
    },
  },
  // The ranger's: long, ragged on the right.
  classic_long: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { main, dark } = b.pal;
      cape(b, { w0: 0.34, w1: 0.7, len: 2.75, curl: 0.13, pleat: 0.018, hem: (u) => -0.18 * u + 0.05 * Math.sin(u * 11), paint: cloth_((f) => (clothRow(f.g, 6) >= 6 ? dark : main), { v: 0.08, fade: [-1, 0, 0.78] }) });
    },
  },
  // A blanket with a string through it. It has been a tent, and a sail.
  tatter: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { main, dark, alt } = b.pal, cols = 7;
      cape(b, { w0: 0.32, w1: 0.56, len: 1.72, cols, rows: 6, curl: 0.1, pleat: 0.022, hem: (u) => 0.1 * Math.sin(u * 7.3 + 1) + 0.055 * Math.sin(u * 17) - 0.09 * u, paint: cloth_((f) => { const r = clothRow(f.g, cols), c = Math.floor(f.g / 2) % cols; return (r === 2 || r === 3) && c > 3 && c < 6 ? alt : r === 4 && c === 1 ? dark : r >= 5 ? mix(main, dark, 0.5) : main; }, { v: 0.12, fade: [-0.7, 0, 0.82] }) });
      b.part('chest', cord(b, 0.012), cloth_(alt, { v: 0.12 }));
    },
  },
  traveller: {
    home: 'ranger', asks: ['skirt', 'hooded', 'bulk'],
    build(b) {
      const { main, dark, metal } = b.pal;
      cape(b, { w0: 0.4, w1: 0.68, len: 2.3, curl: 0.14, pleat: 0.022, hem: (u) => 0.03 * Math.sin(u * 8), paint: cloth_((f) => (clothRow(f.g, 6) >= 6 ? dark : main), { v: 0.07, fade: [-1, 0, 0.8] }) });
      // Its hood, thrown back.
      if (!b.with.hooded) {
        const y = b.with.bulk ? 0.03 : 0;
        b.part('chest', loft([{ y: 0.16 + y, rx: 0.05, rz: 0.035, z: -0.25 }, { y: 0.21 + y, rx: 0.13, rz: 0.075, z: -0.21, tz: -0.2 }, { y: 0.28 + y, rx: 0.165, rz: 0.12, z: -0.13, tz: -0.4 }, { y: 0.31 + y, rx: 0.14, rz: 0.115, z: -0.085, tz: -0.45 }], { n: 10 }), cloth_((f) => (f.ny > 0.75 ? dark : main), { v: 0.07 }));
      }
      b.part('chest', cord(b, 0.017), cloth_(main)); b.part('chest', xf(stud(0.032), { p: [0.04, 0.225, b.home.chest[1] + 0.045], r: [-0.4, 0, 0] }), plate_(metal));
    },
  },
  // To the calf, with a shoulder cape on top and a woven border.
  mantled: {
    home: 'ranger', asks: ['skirt', 'bulk'],
    build(b) {
      const { main, dark, trim } = b.pal, cols = 8, wide = b.with.bulk ? 1.12 : 1;
      cape(b, { w0: 0.44, w1: 0.82, len: 2.95, cols, rows: 9, curl: 0.15, pleat: 0.02, paint: cloth_((f) => { const r = clothRow(f.g, cols), c = Math.floor(f.g / 2) % cols; return r === 7 ? trim : r >= 8 ? dark : (c === 0 || c === cols - 1) && r > 0 ? mix(main, dark, 0.6) : main; }, { fade: [-1, 0, 0.8] }) });
      b.part('chest', warp(loft([{ y: 0.0, rx: 0.35 * wide, rz: 0.262, z: -0.03 }, { y: 0.045, rx: 0.342 * wide, rz: 0.256, z: -0.03 }, { y: 0.19, rx: 0.285 * wide, rz: 0.215, z: -0.02 }, { y: 0.3, rx: 0.15, rz: 0.14, z: -0.006 }], { n: 12, arc: [0.42, Math.PI * 2 - 0.42], thick: 0.02 }), (x, y, z) => [x, y - Math.max(0, -z) * 0.42 * (y < 0.2 ? 1 : 0.4) + (b.with.bulk ? Math.max(0, Math.abs(x) - 0.1) * 0.35 : 0), z]), cloth_((f) => (f.y < 0.02 - Math.max(0, -f.z) * 0.4 + (b.with.bulk ? Math.max(0, Math.abs(f.x) - 0.1) * 0.35 : 0) ? trim : main)));
      b.part('chest', cord(b, 0.013), trim_(trim)); for (const s of [-1, 1]) b.part('chest', xf(stud(0.03), { p: [s * 0.1, 0.235, b.home.chest[1] + 0.025], r: [-0.4, s * 0.5, 0] }), trim_(trim));
    },
  },
  // Half a bear across the shoulders.
  furred: {
    home: 'ranger', asks: ['skirt', 'bulk'],
    build(b) {
      const { main, dark, fur, trim } = b.pal, cols = 7, up = b.with.bulk ? 0.05 : 0, wide = b.with.bulk ? 1.12 : 1;
      cape(b, { w0: 0.46, w1: 0.84, len: 2.95, cols, rows: 7, curl: 0.17, pleat: 0.03, thick: 0.034, out: 0.02, paint: cloth_((f) => (clothRow(f.g, cols) >= 6 ? dark : main), { v: 0.07, fade: [-1, 0, 0.78] }) });
      const lay = (n: number, rx: number, rz: number, y: number, len: number, r: number, lie: number, seed: number, c: string): void => b.part('chest', pelt(ringOf(n, rx * wide, rz, (a) => y + up - 0.09 * Math.sin(a) ** 2 * (1 - (b.with.bulk ? 0.75 : 0)) + 0.012 * Math.cos(a), 0.5, Math.PI * 2 - 0.5, -0.02), len, r, { lie, seed }), fur_(c));
      lay(17, 0.315, 0.235, 0.2, 0.2, 0.062, 0.55, 3, mix(fur, dark, 0.35)); lay(15, 0.26, 0.205, 0.275, 0.18, 0.062, 0.8, 5, fur); lay(12, 0.18, 0.165, 0.33, 0.15, 0.058, 1.05, 9, mix(fur, '#e8dcc2', 0.2));
      b.part('chest', cord(b, 0.014), trim_(trim)); b.part('chest', xf(buckle(0.034, 0.04), { p: [0, 0.2, b.home.chest[1] + 0.055], r: [-0.35, 0, 0] }), trim_(trim));
    },
  },
  // To the heel, a device on the back, iron in the corners so that it hangs even in a gale.
  bannered: {
    home: 'warrior', asks: ['skirt'],
    build(b) {
      const { main, dark, trim, trimDark, pale, metal } = b.pal, cols = 8, rows = 10, link = capeLink(b.home.rig);
      cape(b, { w0: 0.52, w1: 0.88, len: 3.35, cols, rows, thick: 0.026, curl: 0.13, pleat: 0.012, flare: 0.05, paint: cloth_((f) => { const r = clothRow(f.g, cols), c = Math.floor(f.g / 2) % cols, edge = c === 0 || c === cols - 1; return r >= rows - 1 || (edge && r > 0) ? (b.pal.lit ? trimDark : trim) : r === rows - 2 || c === 1 || c === cols - 2 ? dark : main; }, { fade: [-1.05, 0, 0.84] }) });
      b.part('cape0', xf(device(b.pal.name), { r: [0.04, Math.PI, 0], p: [0, -0.29, -0.062] }), { ...(b.pal.lit ? gem_(b.pal, 0.8) : cloth_(pale)), line: 0.35, v: 0.03 });
      for (const s of [-1, 1]) { b.part('chest', xf(plaque(0.045, 0.055, 0.026), { p: [s * 0.16, 0.265, 0.17], r: [-0.75, s * 0.3, 0] }), trim_(trim)); b.part('cape2', xf(dome([[0, 0], [0.13, 0.02], [0.02, 0.15]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.018 }], 0.03), { r: [0, Math.PI, 0], s: [s, 1, 1], p: [s * 0.43, -link * 1.33, b.with.skirt ? -0.29 : 0.035] }), plate_(metal)); }
      b.part('chest', tube([[-0.16, 0.262, 0.185], [-0.07, 0.2, 0.262], [0.07, 0.2, 0.262], [0.16, 0.262, 0.185]], [0.013], 4), trim_(trim));
    },
  },
  // Two long tails that move like smoke, burning without heat along the edge.
  starfall: {
    home: 'mage', asks: ['skirt'],
    build(b) {
      const { main, dark, trim } = b.pal, cols = 5, rows = 10, k = capeLink(b.home.rig);
      for (const s of [-1, 1]) {
        const edge = (f: { g: number }): number => { const r = clothRow(f.g, cols); return r >= rows - 1 ? 0.95 : r === rows - 2 && f.g % 4 < 2 ? 0.6 : 0; };
        cape(b, { w0: 0.24, w1: 0.46, len: 3.4, cols, rows, curl: 0.05, pleat: 0.022, flare: 0.05, thick: 0.016, x: s * 0.115, splay: s * 0.09, hem: (u) => 0.12 * u * -s + 0.05 * Math.sin(u * 9), paint: { v: 0.07, c: (f) => { const r = clothRow(f.g, cols); return edge(f) > 0 ? b.pal.gem : r >= rows - 4 ? dark : r === 0 ? trim : main; }, glow: b.pal.lit ? edge : 0, fade: [-1.1, 0, 1] } });
      }
      // Stars that did not finish falling.
      const rng = mulberry32(17);
      for (let i = 0; i < 13; i++) { const y = -0.1 - rng() * k * 2.5, l = Math.min(2, Math.floor(-y / k)); b.part(`cape${l as 0 | 1 | 2}`, xf(dome([[0, -0.02], [0.006, 0], [0, 0.02], [-0.006, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.006 }], 0), { r: [0, Math.PI, 0], s: 0.7 + rng() * 0.9, p: [(rng() - 0.5) * 0.42 * (1 - y * 0.4), y + l * k, -0.05 - (b.with.skirt ? Math.max(0, -y - 0.5) * 0.3 : 0)] }), { ...gem_(b.pal, 1), line: 0 }); }
      b.part('chest', loft([{ y: 0.2, rx: 0.2, rz: 0.178, z: -0.02, open: 0.5 }, { y: 0.275, rx: 0.16, rz: 0.15, z: -0.012, open: 0.6 }, { y: 0.4, rx: 0.185, rz: 0.19, z: -0.02, open: 0.95, tz: -0.4 }], { n: 9, arc: [0.5, Math.PI * 2 - 0.5], thick: 0.018 }), cloth_((f) => (f.y > 0.36 ? trim : dark)));
      b.part('chest', cord(b, 0.012), trim_(trim)); b.part('chest', xf(jewel(0.026, 1.4), { p: [0, 0.205, b.home.chest[1] + 0.062], r: [-0.35, 0, 0] }), gem_(b.pal, 1));
    },
  },
};

/** What holds it in front: a cord from shoulder to shoulder. */
function cord(b: Tailor, r: number): Poly { const z = b.home.chest[1]; return tube([[-0.165, 0.27, z - 0.06], [-0.1, 0.225, z + 0.018], [0, 0.198, z + 0.052], [0.1, 0.225, z + 0.018], [0.165, 0.27, z - 0.06]], [r], 5); }

const flat = (pts: [number, number][]): Poly => dome(pts, [{ s: 1, z: 0 }, { s: 0.7, z: 0.014 }], 0.01);
/** Five devices, one for every palette: a tower, a tree, a flame, a stag's head, a star. */
function device(name: string): Poly {
  switch (hashString(name) % 5) {
    case 0: return join(flat([[-0.07, -0.13], [0.07, -0.13], [0.055, 0.05], [-0.055, 0.05]]), ...[-0.06, 0, 0.06].map((x) => xf(flat([[-0.021, 0], [0.021, 0], [0.021, 0.055], [-0.021, 0.055]]), { p: [x, 0.055, 0] })), xf(flat([[-0.1, 0], [0.1, 0], [0.1, 0.022], [-0.1, 0.022]]), { p: [0, -0.165, 0] }));
    case 1: return join(flat([[-0.016, -0.16], [0.016, -0.16], [0.012, 0.02], [-0.012, 0.02]]), ...[[-0.066, 0.03, 0.05], [0.066, 0.03, 0.05], [0, 0.1, 0.064], [-0.045, 0.11, 0.04], [0.045, 0.11, 0.04]].map(([x, y, r]) => xf(flat(OUTLINES.round(r!, 7)), { p: [x!, y!, 0] })), flat([[-0.07, -0.17], [0.07, -0.17], [0.0, -0.13]]));
    case 2: return join(flat([[0, -0.16], [0.08, -0.1], [0.1, -0.01], [0.055, 0.05], [0.05, 0.13], [0, 0.06], [-0.02, 0.18], [-0.07, 0.06], [-0.1, -0.03], [-0.07, -0.12]]));
    case 3: return join(flat([[0, -0.16], [0.032, -0.12], [0.05, -0.01], [0.03, 0.03], [-0.03, 0.03], [-0.05, -0.01], [-0.032, -0.12]]), ...[-1, 1].flatMap((s) => [xf(block(0.018, 0.12, 0.014), { p: [s * 0.062, 0.075, 0], r: [0, 0, -s * 0.6] }), xf(block(0.016, 0.1, 0.014), { p: [s * 0.1, 0.15, 0], r: [0, 0, s * 0.15] }), xf(block(0.015, 0.07, 0.014), { p: [s * 0.122, 0.09, 0], r: [0, 0, -s * 1.1] }), xf(block(0.05, 0.022, 0.014), { p: [s * 0.062, -0.002, 0], r: [0, 0, s * 0.35] })]));
    default: return join(...Array.from({ length: 8 }, (_, i) => xf(block(0.04, i % 2 ? 0.085 : 0.15, 0.014, { y0: 0.01, tx: 0.08 }), { r: [0, 0, (i / 8) * Math.PI * 2] })), flat(OUTLINES.round(0.04, 8)));
  }
}

import { block, cape, clothRow, dome, join, xf } from './kit.ts';
import { cloth_, mix } from './palettes.ts';
import type { Piece } from './types.ts';
import { OUTLINES } from '../parts.ts';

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
  traveller: {
    home: 'ranger', asks: ['skirt'],
    build(b) {
      const { main, alt } = b.pal;
      cape(b, { w0: 0.36, w1: 0.64, len: 2.4, curl: 0.13, pleat: 0.02, hem: (u) => 0.03 * Math.sin(u * 8), paint: cloth_((f) => (clothRow(f.g, 6) >= 6 ? mix(main, alt, 0.6) : main), { v: 0.08, fade: [-1, 0, 0.78] }) });
    },
  },
};

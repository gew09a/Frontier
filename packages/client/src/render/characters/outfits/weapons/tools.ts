import { block, join, loft, xf, type Poly } from '../kit.ts';
import type { Piece } from '../types.ts';
import { heldHaft } from './hafted.ts';
import { grip, iron_, right, ring, shaft, steel_, strip, wood_, wrap_ } from './forms.ts';

/** What one takes in hand to work: no weapons, and nobody finds them. They come out for the work and go away with it. */
/** A bent bar, thick at the eye and drawn out to a point on both sides. */
const pickHead = (y: number): Poly => join(...[-1, 1].map((s) => xf(loft([{ y: 0, rx: 0.034, rz: 0.026 }, { y: 0.14, rx: 0.026, rz: 0.02 }, { y: 0.27, rx: s < 0 ? 0.006 : 0.03, rz: s < 0 ? 0.006 : 0.004 }], { n: 6 }), { r: [0, 0, s * (Math.PI / 2 + 0.2)], p: [0, y, 0] })), xf(block(0.085, 0.075, 0.07, { bev: 0.012 }), { p: [0, y, 0] }));
export const TOOLS: Readonly<Record<'tool_pick' | 'tool_hatchet' | 'tool_hook' | 'tool_knife' | 'tool_hammer' | 'tool_awl' | 'tool_torch', Piece>> = {
  tool_pick: heldHaft(0.78, (b) => { right(b, shaft(-0.24, 0.72, 0.021), wood_(b.pal)); right(b, pickHead(0.66), iron_(b.pal)); grip(b, right, -0.2, 0.02, 0.026, wrap_(b.pal)); }),
  tool_hatchet: heldHaft(0.66, (b) => { right(b, shaft(-0.2, 0.6, 0.02, { bow: 0.02 }), wood_(b.pal)); right(b, strip([[0.03, 0.47], [0.03, 0.52], [0.03, 0.57]], [[-0.15, 0.43], [-0.165, 0.52], [-0.145, 0.6]], 0.03, 0.004), steel_(b.pal)); right(b, xf(block(0.07, 0.11, 0.055, { bev: 0.012 }), { p: [0.035, 0.52, 0] }), iron_(b.pal)); }),
  // A blade like a new moon on a short handle.
  tool_hook: heldHaft(0.4, (b) => { right(b, shaft(-0.12, 0.1, 0.019), wood_(b.pal)); right(b, strip([[0.0, 0.1], [0.03, 0.2], [0.0, 0.3], [-0.09, 0.36], [-0.19, 0.35]], [[-0.035, 0.12], [-0.02, 0.2], [-0.04, 0.27], [-0.1, 0.315], [-0.2, 0.345]], 0.012, 0.002), steel_(b.pal)); }),
  tool_knife: heldHaft(0.3, (b) => { right(b, shaft(-0.09, 0.05, 0.018), wood_(b.pal)); right(b, ring(0.055, 0.021, 0.006), iron_(b.pal)); right(b, strip([[0.014, 0.06], [0.016, 0.16], [0.01, 0.24], [-0.002, 0.29]], [[-0.024, 0.06], [-0.034, 0.15], [-0.026, 0.23], [-0.004, 0.292]], 0.01, 0.002), steel_(b.pal)); }),
  tool_hammer: heldHaft(0.46, (b) => { right(b, shaft(-0.18, 0.44, 0.019), wood_(b.pal)); right(b, xf(block(0.2, 0.075, 0.08, { bev: 0.014 }), { p: [-0.01, 0.4, 0] }), iron_(b.pal)); right(b, xf(block(0.05, 0.05, 0.075, { bev: 0.01 }), { p: [0.12, 0.4, 0] }), steel_(b.pal)); grip(b, right, -0.15, 0.0, 0.023, wrap_(b.pal)); }),
  // Pitch and rag on a stick, alight: for whatever is to burn (frontline/jobs).
  tool_torch: heldHaft(0.72, (b) => { right(b, shaft(-0.2, 0.5, 0.022), wood_(b.pal)); right(b, loft([{ y: 0.42, r: 0.03 }, { y: 0.48, r: 0.058 }, { y: 0.6, r: 0.062 }, { y: 0.66, r: 0.035 }], { n: 8 }), { c: '#3a2c22', v: 0.12 }); for (const [x, z, k] of [[0, 0, 1], [0.03, 0.02, 0.66], [-0.03, 0.01, 0.6]] as const) right(b, xf(loft([{ y: -0.05, r: 0.05 }, { y: 0.07, r: 0.062 }, { y: 0.17, r: 0.035 }, { y: 0.32, r: 0.002 }], { n: 6 }), { p: [x, 0.6, z], s: k }), { c: (f) => (f.y > 0.76 ? '#f0561f' : f.y > 0.67 ? '#ff8a2a' : '#ffc04a'), glow: 1, v: 0.04, line: 0 }); }),
  tool_awl: heldHaft(0.2, (b) => { right(b, loft([{ y: -0.07, r: 0.012 }, { y: -0.03, r: 0.026 }, { y: 0.03, r: 0.018 }], { n: 7 }), wood_(b.pal)); right(b, loft([{ y: 0.03, r: 0.007 }, { y: 0.17, r: 0.001 }], { n: 5 }), steel_(b.pal)); }),
};

import { block, join, spike, tube, xf } from '../kit.ts';
import { mix } from '../palettes.ts';
import type { Piece } from '../types.ts';
import { bow } from './bows.ts';
import { cord_, gold_, iron_, oak, ring, steel_, wood_ } from './forms.ts';

// Held like a bow, lying on its side: a stock along the way the bolt goes, limbs across it, a stirrup to put one's boot in.
const crude = bow((b) => {
  b.part('handL', join(xf(block(0.07, 0.86, 0.075, { bev: 0.012 }), { p: [0, 0.08, 0] }), xf(block(0.06, 0.2, 0.13, { bev: 0.02 }), { p: [0, 0.5, -0.03], r: [0.12, 0, 0] })), { ...wood_(b.pal), v: 0.16 });
  for (const s of [-1, 1]) b.part('handL', tube([[s * 0.03, -0.27, 0.02], [s * 0.24, -0.26, 0.02], [s * 0.42, -0.17, 0.02], [s * 0.5, -0.07, 0.02]], [0.03, 0.03, 0.022, 0.01], 5, 0.6), iron_(b.pal));
  b.part('handL', join(tube([[-0.5, -0.07, 0.02], [0, 0.1, 0.05], [0.5, -0.07, 0.02]], [0.007, 0.007, 0.007], 4), xf(ring(0, 0.05, 0.05), { p: [0, -0.25, 0.01] }), xf(ring(0, 0.048, 0.04), { p: [0, 0.02, 0] })), cord_(b.pal));
  b.part('handL', tube([[0, -0.44, 0.052], [0, 0.1, 0.052]], [0.013, 0.013], 5), iron_(b.pal));
});
const fine = bow((b) => {
  b.part('handL', join(xf(block(0.066, 0.92, 0.08, { bev: 0.018 }), { p: [0, 0.08, 0] }), xf(block(0.056, 0.24, 0.16, { bev: 0.03 }), { p: [0, 0.54, -0.04], r: [0.16, 0, 0] })), wood_(b.pal));
  for (const s of [-1, 1]) b.part('handL', tube([[s * 0.03, -0.31, 0.02], [s * 0.2, -0.34, 0.02], [s * 0.42, -0.25, 0.02], [s * 0.57, -0.08, 0.02], [s * 0.58, -0.02, 0.02]], [0.036, 0.038, 0.032, 0.022, 0.01], 6, 0.6), steel_(b.pal));
  b.part('handL', join(tube([[-0.57, -0.06, 0.02], [0, 0.13, 0.055], [0.57, -0.06, 0.02]], [0.007, 0.007, 0.007], 4)), cord_(b.pal));
  b.part('handL', join(xf(block(0.082, 0.16, 0.1, { bev: 0.016 }), { p: [0, -0.28, 0.005] }), xf(block(0.08, 0.08, 0.094, { bev: 0.012 }), { p: [0, 0.14, 0.003] }), tube([[-0.05, -0.36, 0.01], [-0.06, -0.48, 0.01], [0, -0.52, 0.01], [0.06, -0.48, 0.01], [0.05, -0.36, 0.01]], [0.012, 0.012, 0.012, 0.012, 0.012], 5), tube([[0.045, 0.2, 0], [0.12, 0.2, 0], [0.12, 0.32, 0.02]], [0.013, 0.013, 0.016], 5)), iron_(b.pal));
  b.part('handL', join(tube([[0, -0.5, 0.058], [0, 0.12, 0.058]], [0.014, 0.014], 5), xf(spike(0.09, 0.024, 0, 4), { p: [0, -0.5, 0.058], r: [0, 0, Math.PI] })), steel_(b.pal));
});
const ornate = bow((b) => {
  b.part('handL', join(xf(block(0.07, 0.96, 0.085, { bev: 0.02 }), { p: [0, 0.08, 0] }), xf(block(0.06, 0.28, 0.18, { bev: 0.034 }), { p: [0, 0.56, -0.05], r: [0.18, 0, 0] })), { ...wood_(b.pal), c: mix(oak(b.pal), b.pal.dark, 0.45) });
  for (const s of [-1, 1]) { b.part('handL', tube([[s * 0.03, -0.32, 0.02], [s * 0.22, -0.4, 0.02], [s * 0.45, -0.31, 0.02], [s * 0.62, -0.1, 0.02], [s * 0.64, 0.0, 0.02], [s * 0.58, 0.05, 0.02]], [0.042, 0.045, 0.036, 0.026, 0.018, 0.006], 6, 0.6), steel_(b.pal)); b.part('handL', xf(spike(0.16, 0.022, 0, 4), { p: [s * 0.45, -0.33, 0.02], r: [0, 0, Math.PI + s * 0.5] }), gold_(b.pal)); }
  b.part('handL', tube([[-0.62, -0.05, 0.02], [0, 0.14, 0.06], [0.62, -0.05, 0.02]], [0.008, 0.008, 0.008], 4), cord_(b.pal));
  b.part('handL', join(xf(block(0.09, 0.2, 0.108, { bev: 0.018 }), { p: [0, -0.28, 0.005] }), xf(block(0.088, 0.06, 0.1, { bev: 0.012 }), { p: [0, 0.06, 0.003] }), xf(block(0.088, 0.06, 0.1, { bev: 0.012 }), { p: [0, 0.3, 0.003] }), tube([[-0.05, -0.38, 0.01], [-0.07, -0.51, 0.01], [0, -0.57, 0.01], [0.07, -0.51, 0.01], [0.05, -0.38, 0.01]], [0.014, 0.014, 0.014, 0.014, 0.014], 5)), gold_(b.pal));
  b.part('handL', join(tube([[0, -0.54, 0.062], [0, 0.13, 0.062]], [0.015, 0.015], 5), xf(spike(0.1, 0.028, 0, 4), { p: [0, -0.54, 0.062], r: [0, 0, Math.PI] })), steel_(b.pal));
});

/** Three are built; the makes between them wear the next lower one in their own colours. */
export const CROSSBOWS: Readonly<Record<string, Piece>> = { crossbow_crude: crude, crossbow_plain: crude, crossbow_fine: fine, crossbow_ornate: ornate, crossbow_runed: ornate, crossbow_exalted: ornate };

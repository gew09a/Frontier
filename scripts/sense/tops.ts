import { topShare } from '../../packages/shared/src/tops.ts';
import { FOOTPRINTS, GROWTH, type StructureKind } from '../../packages/shared/src/index.ts';
import { SOLID } from '../../packages/shared/src/dungeons/fixtures.ts';
import { PIECES } from '../../packages/client/src/render/env/dungeon/pieces/index.ts';
import { styleOf } from '../../packages/client/src/render/env/dungeon/styles.ts';
import { propGeometry, type Prop } from '../../packages/client/src/render/env/kit/prop.ts';
import { KIT } from '../../packages/client/src/render/env/kit/structures.ts';

/**
 * How high things really are, against what shared/src/tops.ts says about them:
 *   npx tsx scripts/sense/tops.ts          what does not agree
 *   npx tsx scripts/sense/tops.ts all      everything low enough to matter
 * A model is looked at from above: the height it has over its own footprint, cell by cell.
 */
interface Low { kind: string; h: number; area: (x: number, z: number) => boolean; hx: number; hz: number; looks: Prop[] }
/** As high as one jumps, with a hand's breadth to spare (JUMP_SPEED, JUMP_GRAVITY). */
const DOWNABLE_M = 1.9;
const CELL = 0.08, every = process.argv.includes('all');

function lows(): Low[] {
  const out: Low[] = [], round = (r: number) => (x: number, z: number) => Math.hypot(x, z) < r, box = (hx: number, hz: number) => (x: number, z: number) => Math.abs(x) < hx && Math.abs(z) < hz;
  const add = (kind: string, f: { r?: number; hx?: number; hz?: number; h: number }, looks: () => Prop[]): void => {
    if (f.h > 3.4) return;
    out.push({ kind, h: f.h, area: f.r !== undefined ? round(f.r) : box(f.hx!, f.hz!), hx: f.r ?? f.hx!, hz: f.r ?? f.hz!, looks: looks() });
  };
  const looksOf = (k: keyof typeof KIT) => (): Prop[] => Array.from({ length: KIT[k].variants }, (_, v) => KIT[k].build(v, 0));
  for (const k of Object.keys(FOOTPRINTS) as StructureKind[]) { const f = FOOTPRINTS[k]; if (f.k === 'circle' || f.k === 'box') add(k, f, looksOf(k)); }
  for (const [k, f] of Object.entries(GROWTH)) add(k, f, looksOf(k as keyof typeof KIT));
  add('boulder', { r: 1.2, h: 2.2 }, looksOf('boulder')); add('obsidian', { r: 0.9, h: 3 }, looksOf('obsidian'));
  for (const [k, f] of Object.entries(SOLID)) if (f) { const p = (PIECES as unknown as Record<string, { variants?: number; build(v: number, at: object): Prop } | undefined>)[k]; if (p) add(k, f, () => Array.from({ length: p.variants ?? 1 }, (_, v) => p.build(v, { style: styleOf('abbey'), tall: 5, s: 1 }))); else console.log(`no model: ${k}`); }
  return out;
}

/** Heights over the footprint, lowest first; cells with nothing in them count as 0. */
function heights(q: Low, prop: Prop): number[] {
  const g = propGeometry(prop), p = g.getAttribute('position'), idx = g.index!.array, w = Math.ceil((q.hx * 2) / CELL), d = Math.ceil((q.hz * 2) / CELL), map = new Float64Array(w * d);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!], ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c), det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-9) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) + q.hx) / CELL)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) + q.hx) / CELL)), k0 = Math.max(0, Math.floor((Math.min(az, bz, cz) + q.hz) / CELL)), k1 = Math.min(d - 1, Math.floor((Math.max(az, bz, cz) + q.hz) / CELL));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = -q.hx + (i + 0.5) * CELL, z = -q.hz + (k + 0.5) * CELL, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
      if (u < -0.01 || v < -0.01 || u + v > 1.01) continue;
      const y = u * p.getY(a) + v * p.getY(b) + (1 - u - v) * p.getY(c);
      if (y > map[k * w + i]!) map[k * w + i] = y;
    }
  }
  const out: number[] = [];
  for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) if (q.area((-q.hx + (i + 0.5) * CELL) * 1.12, (-q.hz + (k + 0.5) * CELL) * 1.12)) out.push(map[k * w + i]!);
  return out.sort((a, b) => a - b);
}

const f2 = (v: number): string => v.toFixed(2).padStart(6);
let bad = 0;
console.log(`${'kind'.padEnd(22)}     h   half   most    max   says`);
for (const q of lows()) {
  const all = q.looks.map((p) => heights(q, p)), at = (s: number): number => Math.max(...all.map((l) => l[Math.min(l.length - 1, Math.floor(l.length * s))] ?? 0)), half = at(0.5), most = at(0.85), max = at(1);
  const share = topShare(q.kind), says = share === undefined ? undefined : share * q.h;
  // What is said has to lie between where most of it ends and its highest tip; what is left closed has to be too high to jump on, or say why.
  const wrong = says === undefined ? most < DOWNABLE_M && max < DOWNABLE_M + 0.6 : says < half - 0.15 || says > max + 0.15;
  if (wrong) bad++;
  if (every || wrong) console.log(`${q.kind.padEnd(22)}${f2(q.h)} ${f2(half)} ${f2(most)} ${f2(max)} ${says === undefined ? '  shut' : f2(says)}${wrong ? '  <-' : ''}`);
}
console.log(`${bad} do not agree`);

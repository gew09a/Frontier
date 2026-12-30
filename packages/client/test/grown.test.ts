import * as THREE from 'three';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { growthDef } from '@frontier/shared';
import { readManifest } from '../../../scripts/art/manifest.ts';
import { packLand, type Sheets } from '../../../scripts/art/world.ts';
import { createFoundry, shape } from '../src/render/env/continent/foundry.ts';
import { bake } from '../src/render/env/kit/grown/bake.ts';
import { readLand, writeLand, type LandCorners, type LandModel } from '../src/render/env/kit/grown/format.ts';
import { grown, grownName } from '../src/render/env/kit/grown/on.ts';
import { formOf, GROWN, grownLook, measure, rowOf } from '../src/render/env/kit/grown/table.ts';
import { bc1cut, cutAt, halfCut, kept, type Page } from '../src/render/env/kit/modelled/blocks.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';
import { LAND, LAND_LAYER } from '../src/render/materials/landPage.ts';
import { toonBatchMaterial } from '../src/render/materials/index.ts';
import { finish } from '../src/steps.ts';

/** Trees and rocks made by hand in our land (env/kit/grown, ?land=new), without any of them being here. */
afterEach(() => { grown.on = false; });
/** A post with a flag of leaves: `r` thick, `h` high. */
function post(r: number, h: number): LandCorners {
  const g = new THREE.CylinderGeometry(r, r, h, 12, 8), n = g.getAttribute('position').count, at = Array.from(g.getAttribute('position').array, (v, i) => (i % 3 === 1 ? v + h / 2 : v)), flag = [0, h * 0.5, 0, 2, h * 0.5, 0, 2, h, 0];
  return { position: Float32Array.from([...at, ...flag]), normal: new Int8Array((n + 3) * 4).map((_, i) => (i % 4 === 0 ? 127 : 0)), grow: new Uint8Array((n + 3) * 4).map((_, i) => [128, 60, 255, 0][i % 4]!), uv: Float32Array.from({ length: (n + 3) * 2 }, (_, i) => (i % 2 ? i * 0.1 - 3 : 0.5)), leaf: new Uint8Array(n + 3).fill(1, n), index: Uint16Array.from([...g.index!.array, n, n + 1, n + 2]) };
}
const model = (over: Partial<LandModel> = {}): LandModel => ({ file: '', levels: [], sheets: [0, 1], colours: ['#5a6d33', '#5d6b30', '#6b5847'], neutral: '#b1b1b1', ...over });

describe('who is played by a model of the land', () => {
  it('nobody, unless one asks for it', () => {
    expect(LAND).toBe(false); expect(grown.on).toBe(false); expect(grownName()).toBe('');
    for (const k of Object.keys(GROWN)) for (let seed = 0; seed < 50; seed++) { expect(grownLook(k, 0.8, seed)).toBe(-1); expect(formOf(k, 0.8, seed)).toBe(seed); }
    // And no shader has a letter more, and no batch another material.
    expect(toonBatchMaterial(true)).toBe(toonBatchMaterial());
  });
  it('only kinds there are, with looks to choose from', () => {
    for (const [k, g] of Object.entries(GROWN)) { expect(KIT[k as KitId], k).toBeDefined(); expect(g.looks.length, k).toBeGreaterThan(1); expect(g.size[0], k).toBeLessThan(g.size[1]); for (const l of g.looks) for (const c of l) if (c) expect(c, k).toMatch(/^#[0-9a-f]{6}$/); }
  });
  it('no tree is stretched by more than a fifth: what is higher stays one of ours, and no wood gets lower', () => {
    grown.on = true;
    for (const k of ['oak', 'mossoak'] as const) { const g = rowOf(k)!, h = growthDef(k).h; for (let s = 0.3; s < 1.4; s += 0.01) { const theirs = grownLook(k, s, 1) >= 0, high = measure(k, g) * g.high * s; if (theirs) { expect(high / g.high).toBeLessThanOrEqual(1.2); expect(high / g.high).toBeGreaterThanOrEqual(0.8); expect(high).toBeCloseTo(h * s, 5); } else expect(high / g.high > 1.2 || high / g.high < 0.8).toBe(true); } }
    expect(grownLook('oak', 1, 5)).toBe(-1); expect(grownLook('beech', 0.7, 5)).toBe(-1); expect(grownLook('mossoak', 0.7, 5)).toBeGreaterThanOrEqual(0); expect(formOf('mossoak', 0.7, 5)).toBeLessThan(0);
    const looks = new Set(Array.from({ length: 200 }, (_, i) => grownLook('mossoak', 0.7, i * 7919))); expect(looks.size).toBe(rowOf('mossoak')!.looks.length);
  });
});

describe('a model made to fit', () => {
  const sizes = (g: THREE.BufferGeometry, low: number, high: number): { r: number; top: number } => { const p = g.getAttribute('position'), t = g.getAttribute('aTex'); let r = 0, top = 0; for (let i = 0; i < p.count; i++) { if (t.getZ(i) > 0.5) continue; top = Math.max(top, p.getY(i)); if (p.getY(i) >= low && p.getY(i) <= high) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); } return { r, top }; };
  it('has a trunk exactly as broad as what one bumps into, and is as high as ours', () => {
    for (const k of ['oak', 'mossoak'] as const) { const g = rowOf(k)!, d = growthDef(k), b = bake(k, model(), post(g.girth!, g.high), { row: g, look: 0 }), { r, top } = sizes(b, -0.1, 2.5); expect(r, k).toBeCloseTo(d.r, 1); expect(top, k).toBeCloseTo(d.h, 3); }
    const s = rowOf('stump')!, d = growthDef('stump'), t = sizes(bake('stump', model({ sheets: [0, -1] }), post(s.girth!, s.high), { row: s, look: 0 }), -0.1, 9); expect(t.r).toBeCloseTo(d.r, 1); expect(t.top).toBeCloseTo(d.h, 3);
    const b = rowOf('boulder')!, e = growthDef('boulder'); expect(sizes(bake('boulder', model({ sheets: [0, -1] }), post(b.girth!, b.high), { row: b, look: 0 }), -0.1, 9).r).toBeCloseTo(e.r, 1);
  });
  it('goes into the same batch as ours, bark and leaves in one draw', () => {
    const mine = finish(shape('mossoak', 0, 0)), g = bake('mossoak', model(), post(0.62, 16.7), { row: rowOf('mossoak')!, look: 1 });
    expect(Object.keys(g.attributes).sort()).toEqual(Object.keys(mine.attributes).sort()); for (const k of Object.keys(g.attributes)) { const a = g.getAttribute(k) as THREE.BufferAttribute, b = mine.getAttribute(k) as THREE.BufferAttribute; expect([k, a.itemSize, a.normalized, a.array.constructor.name]).toEqual([k, b.itemSize, b.normalized, b.array.constructor.name]); }
    const layers = new Set<number>(); for (let i = 0; i < g.getAttribute('aTexN').count; i++) layers.add(g.getAttribute('aTexN').getW(i)); expect([...layers].sort()).toEqual([LAND_LAYER, LAND_LAYER + 1]); expect(LAND_LAYER + 40).toBeLessThan(128);
    // The foot goes along with a slope, the crown stands upright; leaves move in the wind.
    const fx = g.getAttribute('aFx'), p = g.getAttribute('position'); for (let i = 0; i < fx.count; i++) { if (p.getY(i) <= 0) expect(fx.getZ(i)).toBe(1); if (p.getY(i) > 6) expect(fx.getZ(i)).toBe(0); expect(fx.getY(i)).toBeGreaterThan(0); expect(fx.getY(i)).toBeLessThan(0.5); }
  });
  it('a stump is a stump all the way up: what is made higher takes more bark, not longer bark', () => {
    const s = rowOf('stump')!, low = post(s.girth!, s.high), g = bake('stump', model({ sheets: [0, -1] }), low, { row: s, look: 0 }), k = measure('stump', s); let top = -1; for (let i = 0; i < low.leaf.length - 3; i++) if (top < 0 || low.position[i * 3 + 1]! > low.position[top * 3 + 1]!) top = i;
    expect(g.getAttribute('aTex').getY(top) - low.uv[top * 2 + 1]!).toBeCloseTo((growthDef('stump').h / k - s.high) * 0.2, 3);
  });
  it('comes out of its file as it went in', () => {
    const c = post(0.6, 16), b = writeLand(c), r = readLand(new Uint8Array([...new Uint8Array(8), ...b]).buffer, { at: 8, verts: c.leaf.length, tris: c.index.length / 3 });
    c.position.forEach((v, i) => { expect(r.position[i]).toBeCloseTo(v, 3); }); c.uv.forEach((v, i) => { expect(r.uv[i]).toBeCloseTo(v, 3); }); expect(r.normal).toEqual(c.normal); expect(r.grow).toEqual(c.grow); expect(r.leaf).toEqual(c.leaf); expect(r.index).toEqual(c.index);
  });
});

describe('leaves with holes between them', () => {
  /** Leaves as wide as a few points, half of the sheet. */
  const page = (n: number): Page => { const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = i % n, y = Math.floor(i / n), on = Math.sin(x * 0.7) + Math.cos(y * 0.9 + x * 0.2) > 0.2; if (on) d.set([90, 140, 60, 255], i * 4); } return { w: n, h: n, d }; };
  const open = (b: Uint8Array, n: number): { there: boolean; c: number[] }[] => { const v = new DataView(b.buffer), out: { there: boolean; c: number[] }[] = []; const rgb = (c: number): number[] => [(c >> 11) * 8.226, ((c >> 5) & 63) * 4.048, (c & 31) * 8.226]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = ((y >> 2) * (n >> 2) + (x >> 2)) * 8, c0 = v.getUint16(at, true), c1 = v.getUint16(at + 2, true), k = (v.getUint32(at + 4, true) >>> (((y & 3) * 4 + (x & 3)) * 2)) & 3, A = rgb(c0), B = rgb(c1), four = c0 > c1; out.push({ there: four || k !== 3, c: k === 0 ? A : k === 1 ? B : A.map((a, i) => (four ? (k === 2 ? (2 * a + B[i]!) / 3 : (a + 2 * B[i]!) / 3) : k === 2 ? (a + B[i]!) / 2 : 0)) }); } return out; };
  it('are packed with their holes, and keep their colour at the edge', () => {
    const p = page(64), got = open(bc1cut(p, 128), 64); got.forEach((q, i) => { expect(q.there).toBe(p.d[i * 4 + 3]! >= 128); if (q.there) [90, 140, 60].forEach((v, k) => { expect(Math.abs(q.c[k]! - v)).toBeLessThan(9); }); });
  });
  it('do not get thinner or darker with every step away from the tree', () => {
    let p = page(256); const share = kept(p); for (let n = 128; n >= 8; n /= 2) { p = halfCut(p); const from = cutAt(p, share); expect(Math.abs(kept(p, from) - share), `${n}`).toBeLessThan(n > 16 ? 0.05 : 0.2); for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]! > 0) expect(Math.abs(p.d[i + 1]! - 140)).toBeLessThan(4); }
  });
});

describe('packing what stands in the land', () => {
  const glb = (leaves: boolean): Uint8Array => {
    const c = post(0.4, 6), n = c.leaf.length, chunks: Uint8Array[] = [], views: object[] = [], acc: object[] = []; let at = 0;
    const add = (a: Float32Array | Uint16Array, type: string, wide: number): number => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = new Uint8Array((b.length + 3) & ~3); pad.set(b); views.push({ byteOffset: at, byteLength: b.length }); chunks.push(pad); at += pad.length; return acc.push({ bufferView: views.length - 1, componentType: a instanceof Uint16Array ? 5123 : 5126, count: a.length / wide, type }) - 1; };
    const attributes = { POSITION: add(c.position, 'VEC3', 3), NORMAL: add(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 ? 0 : 1)), 'VEC3', 3), TEXCOORD_0: add(c.uv, 'VEC2', 2), COLOR_0: add(Float32Array.from({ length: n * 4 }, () => 0.5), 'VEC4', 4) }, k = c.index.length - 3;
    const doc = { nodes: [{ name: 'a', mesh: 0 }], materials: [{ name: 'solid' }, { name: 'leaves', alphaMode: 'MASK' }], meshes: [{ primitives: [{ attributes, indices: add(c.index.slice(0, k), 'SCALAR', 1), material: 0 }, ...(leaves ? [{ attributes, indices: add(c.index.slice(k), 'SCALAR', 1), material: 1 }] : [])] }], accessors: acc, bufferViews: views, buffers: [{ byteLength: at }] };
    const text = new TextEncoder().encode(JSON.stringify(doc)), long = (text.length + 3) & ~3, out = new Uint8Array(28 + long + at), v = new DataView(out.buffer); out.fill(32, 20, 20 + long); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, out.length, true); v.setUint32(12, long, true); v.setUint32(16, 0x4e4f534a, true); out.set(text, 20); v.setUint32(20 + long, at, true); let o = 28 + long; for (const b of chunks) { out.set(b, o); o += b.length; } return out;
  };
  const entry = (id: string, more: object = {}) => ({ id, type: 'prop', category: 'tree', files: [`world/trees/${id}_lod0.glb`, `world/trees/${id}_lod1.glb`], maps: { bark: `world/textures/${id}/bark_basecolor.png`, bark_mask: `world/textures/${id}/bark_mask.png`, leaves: 'world/textures/wood/leaves_basecolor.png' }, mask: 'world/textures/wood/leaves_mask.png', info: { colors: { neutral: '#b1b1b1', R: { default: '#5a6d33' }, A: { default: '#6b5847' } } }, status: 'wip', origin: 'made by somebody', license: 'ours to use', ...more });
  it('takes them while they are still being made, and says so', () => {
    const { props, ready, refused, waiting } = readManifest([entry('oak'), entry('beech', { status: 'ready' }), entry('elm', { status: 'idea' }), entry('ash', { license: '' }), entry('yew', { files: ['../yew.glb'] }), entry('fir', { maps: { bark: '/etc/bark.png' } })]);
    expect(props.map((p) => [p.id, p.ready])).toEqual([['oak', false], ['beech', true]]); expect(ready).toEqual([]); expect(waiting).toBe(1); expect(refused).toHaveLength(3); expect(JSON.stringify(props)).not.toMatch(/somebody|ours to use/);
  });
  it('lets two kinds of tree lie on one sheet of leaves', () => {
    const art = mkdtempSync(join(tmpdir(), 'land-')), put = (f: string, b: Uint8Array): void => { mkdirSync(dirname(join(art, f)), { recursive: true }); writeFileSync(join(art, f), b); }, png = new Uint8Array(33); new DataView(png.buffer).setUint32(16, 1024);
    try {
      const { props } = readManifest([entry('oak'), entry('beech')]); for (const p of props) { for (const f of p.files) put(f, glb(true)); for (const f of [...Object.values(p.maps), p.mask!]) put(f, png); }
      const kept_ = new Map<string, Uint8Array>(), jobs: string[] = [], sheets: Sheets = { job(id, j) { jobs.push(id); expect(j.cut).toBe(id.endsWith('leaves')); expect(j.mask).toMatch(j.cut ? /leaves_mask/ : /bark_mask/); return { base: `${id}.webp`, maps: null }; } }, bad: string[] = [];
      const land = packLand(art, props, sheets, (name, end, b) => { kept_.set(`${name}.${end}`, b); return `${name}.${end}`; }, (w) => { bad.push(w); });
      expect(bad).toEqual([]); expect(land.sheets.map((s) => s.id)).toEqual(['oak.bark', 'wood.leaves', 'beech.bark']); expect(jobs).toHaveLength(3); expect(land.models.oak!.sheets).toEqual([0, 1]); expect(land.models.beech!.sheets).toEqual([2, 1]);
      const m = land.models.oak!, raw = gunzipSync(kept_.get(m.file)!), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer; for (const l of m.levels) { const c = readLand(b, l); expect(Math.max(...c.index)).toBeLessThan(c.leaf.length); expect(new Set(c.leaf)).toEqual(new Set([0, 1])); }
    } finally { rmSync(art, { recursive: true, force: true }); }
  });
});

describe('when a model is asked for and is not there', () => {
  it('ours stands in its place', async () => {
    grown.on = true; const f = createFoundry(null, false), got: THREE.BufferGeometry[] = []; f.cast('mossoak', -2, 2, (g) => got.push(g)); f.cast('cover:tallgrass', -1, 0, (g) => got.push(g));
    for (let i = 0; i < 50 && got.length < 2; i++) { f.work(Infinity, true); await new Promise((r) => setTimeout(r, 5)); }
    expect(got).toHaveLength(2); expect(got.map((g) => g.index!.count).sort((a, b) => a - b)).toEqual([finish(shape('cover:tallgrass', 0, 0)).index!.count, finish(shape('mossoak', 1, 1)).index!.count].sort((a, b) => a - b)); f.dispose();
  });
});

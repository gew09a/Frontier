import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { growthDef, type ScatterKind } from '@frontier/shared';
import { readManifest } from '../../../scripts/art/manifest.ts';
import { packLand, type Sheets } from '../../../scripts/art/world.ts';
import { createFoundry, shape } from '../src/render/env/continent/foundry.ts';
import { bake, FULLER, third, TRUNK } from '../src/render/env/kit/grown/bake.ts';
import { readLand, writeLand, type LandCorners, type LandModel } from '../src/render/env/kit/grown/format.ts';
import { grown, grownName } from '../src/render/env/kit/grown/on.ts';
import { formOf, GROWN, GROWN_COVER, grownLook, measure, rowOf } from '../src/render/env/kit/grown/table.ts';
import { bc1cut, cutAt, halfCut, kept, type Page } from '../src/render/env/kit/modelled/blocks.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';
import { LAND, LAND_LAYER } from '../src/render/materials/landPage.ts';
import { toonBatchMaterial } from '../src/render/materials/index.ts';
import { CARD_LAYER } from '../src/render/materials/surfaces.ts';
import { finish } from '../src/steps.ts';

/** Trees and rocks made by hand in our land (env/kit/grown, ?land=new), without any of them being here. */
afterEach(() => { grown.on = false; });
/** A post with a flag of leaves: `r` thick, `h` high. */
function post(r: number, h: number): LandCorners {
  const g = new THREE.CylinderGeometry(r, r, h, 12, 8), n = g.getAttribute('position').count, at = Array.from(g.getAttribute('position').array, (v, i) => (i % 3 === 1 ? v + h / 2 : v)), flag = [0, h * 0.5, 0, 2, h * 0.5, 0, 2, h, 0];
  return { position: Float32Array.from([...at, ...flag]), normal: new Int8Array((n + 3) * 4).map((_, i) => (i % 4 === 0 ? 127 : 0)), grow: new Uint8Array((n + 3) * 4).map((_, i) => [128, 60, 255, 0][i % 4]!), uv: Float32Array.from({ length: (n + 3) * 2 }, (_, i) => (i % 2 ? i * 0.1 - 3 : 0.5)), leaf: new Uint8Array(n + 3).fill(1, n), index: Uint16Array.from([...g.index!.array, n, n + 1, n + 2]) };
}
const model = (over: Partial<LandModel> = {}): LandModel => ({ file: '', levels: [], sheets: [0, 1], colours: ['#5a6d33', null, '#5d6b30', '#6b5847'], neutral: '#b1b1b1', high: 16.7, girth: 0.62, ...over });

describe('who is played by a model of the land', () => {
  it('nobody, unless one asks for it', () => {
    expect(LAND).toBe(false); expect(grown.on).toBe(false); expect(grownName()).toBe('');
    for (const k of Object.keys(GROWN)) for (let seed = 0; seed < 50; seed++) { expect(grownLook(k, 0.8, seed)).toBe(-1); expect(formOf(k, 0.8, seed)).toBe(seed); }
    // And no shader has a letter more, and no batch another material.
    expect(toonBatchMaterial(true)).toBe(toonBatchMaterial());
  });
  it('only kinds there are, with looks to choose from', () => {
    for (const [k, g] of Object.entries(GROWN)) { expect(KIT[k as KitId], k).toBeDefined(); expect(g.looks.length, k).toBeGreaterThan(1); expect(g.size[0], k).toBeLessThan(g.size[1]); for (const l of g.looks) { expect(l.is, k).toBeGreaterThan(0); for (const c of [l.main, l.berries, l.moss, l.bark]) if (c) expect(c, k).toMatch(/^#[0-9a-f]{6}$/); } }
    for (const k of Object.keys(GROWN_COVER)) expect(finish(shape(`cover:${k as keyof typeof GROWN_COVER}`, 0, 0)).index!.count, k).toBeGreaterThan(0);
  });
  it('no tree is stretched by more than a fifth: what is higher stays one of ours, and no wood gets lower', () => {
    grown.on = true;
    for (const [k, g] of Object.entries(GROWN)) if (g.fit === 'tree') for (let s = 0.3; s < 1.6; s += 0.01) {
      const h = growthDef(k as ScatterKind).h * s, able = g.looks.map((l) => h / l.is).filter((x) => x >= g.size[0] && x <= g.size[1]), i = grownLook(k, s, Math.round(s * 9973));
      expect(g.size[1], k).toBeLessThanOrEqual(1.2); expect(i >= 0, `${k} ${s}`).toBe(able.length > 0); if (i >= 0) { const by = measure(k, g, g.looks[i]!) * s; expect(by).toBeLessThanOrEqual(1.2); expect(by * g.looks[i]!.is).toBeCloseTo(h, 5); }
    }
    expect(grownLook('oak', 1.2, 5)).toBe(-1); expect(grownLook('redwood', 0.7, 5)).toBe(-1); expect(formOf('mossoak', 0.7, 5)).toBeLessThan(0);
  });
  it('every look of a kind is seen somewhere, and one place always shows the same one', () => {
    grown.on = true; const sizes: Readonly<Record<string, readonly number[]>> = { mossoak: [0.6, 0.7, 0.8, 0.95], oak: [0.62, 0.7, 0.85, 1], beech: [0.72, 0.85, 1], boulder: [0.6, 0.8, 1.1, 1.3], stump: [0.6], hazel: [1] };
    for (const [k, l] of Object.entries(sizes)) { const seen = new Set<number>(); for (const s of l) for (let i = 0; i < 400; i++) { const a = grownLook(k, s, i * 7919); expect(grownLook(k, s, i * 7919)).toBe(a); seen.add(a); } seen.delete(-1); expect(seen.size, k).toBe(rowOf(k)!.looks.length); }
  });
});

describe('a model made to fit', () => {
  const sizes = (g: THREE.BufferGeometry, low: number, high: number): { r: number; top: number } => { const p = g.getAttribute('position'), t = g.getAttribute('aTex'); let r = 0, top = 0; for (let i = 0; i < p.count; i++) { if (t.getZ(i) > 0.5) continue; top = Math.max(top, p.getY(i)); if (p.getY(i) >= low && p.getY(i) <= high) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); } return { r, top }; };
  it('has a trunk exactly as broad as what one bumps into, and is as high as ours', () => {
    // Whatever the table says of its height: what counts is the model as it is.
    for (const k of ['oak', 'mossoak', 'beech', 'spruce'] as const) for (const high of [15, 24]) { const g = rowOf(k)!, d = growthDef(k), b = bake(k, model({ high, girth: 0.5 }), post(0.5, high), { row: g, look: 0 }), { r, top } = sizes(b, -0.1, 1.9); expect(r, k).toBeCloseTo(d.r * TRUNK, 1); expect(top, k).toBeCloseTo(d.h, 2); }
    const s = rowOf('stump')!, d = growthDef('stump'), t = sizes(bake('stump', model({ sheets: [0, -1], high: 0.35 }), post(s.looks[0]!.is, 0.35), { row: s, look: 0 }), -0.1, 9); expect(t.r).toBeCloseTo(d.r, 1); expect(t.top).toBeCloseTo(s.tall!, 3); expect(s.tall!).toBeLessThan(d.h);
    const b = rowOf('boulder')!, e = growthDef('boulder'); for (const [i, l] of b.looks.entries()) expect(sizes(bake('boulder', model({ sheets: [0, -1], high: 1.3 }), post(l.is, 1.3), { row: b, look: i }), -0.1, 9).r).toBeCloseTo(e.r, 1);
  });
  it('gets slimmer all the way up, without a step, and a bough stays where it was', () => {
    const g = rowOf('beech')!, tall = post(0.54, 24), b = bake('beech', model({ high: 24, girth: 0.54 }), tall, { row: g, look: 0 }), p = b.getAttribute('position'), k = growthDef('beech').h / 24, rings = new Map<number, number>();
    for (let i = 0; i < tall.leaf.length - 3; i++) { const y = Math.round(p.getY(i) * 10); rings.set(y, Math.max(rings.get(y) ?? 0, Math.hypot(p.getX(i), p.getZ(i)))); }
    const r = [...rings].sort((x, y) => x[0] - y[0]).map(([, v]) => v); for (let i = 1; i < r.length; i++) { expect(r[i]!).toBeLessThanOrEqual(r[i - 1]! + 1e-6); expect(r[i - 1]! - r[i]!).toBeLessThan(0.16); } expect(r[0]).toBeCloseTo(growthDef('beech').r * TRUNK, 2); expect(r.at(-1)).toBeCloseTo(0.54 * k, 2);
    // Six metres out at five metres' height: moved by a hand's breadth or two, never by a metre.
    const c = post(0.54, 24); c.position.set([6, 5, 0], 0); expect(bake('beech', model({ high: 24, girth: 0.54 }), c, { row: g, look: 0 }).getAttribute('position').getX(0) / k).toBeLessThan(6.35);
  });
  it('a crown has no more leaves than ours, loses those that lie deepest, and brings no corner nobody needs', () => {
    // Three hundred sprays of two triangles, a metre and a half square: on three shells about the middle of the crown.
    const wood = post(0.62, 16.7), n = wood.leaf.length, many = 300, at: number[] = [], index: number[] = [...wood.index].slice(0, -3), solid = index.length;
    for (let i = 0; i < many; i++) { const r = 1 + (i % 3) * 2.5, a = i * 2.4, e = Math.asin(((i + 0.5) / many) * 2 - 1), x = Math.cos(a) * Math.cos(e) * r, y = 10 + Math.sin(e) * r, z = Math.sin(a) * Math.cos(e) * r, v = n + i * 4; at.push(x, y, z, x + 1.5, y, z, x + 1.5, y + 1.5, z, x, y + 1.5, z); index.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    const all = n + many * 4, c: LandCorners = { position: Float32Array.from([...wood.position, ...at]), normal: new Int8Array(all * 4).fill(60), grow: new Uint8Array(all * 4).fill(200), uv: new Float32Array(all * 2), leaf: new Uint8Array(all).fill(1, n), index: Uint16Array.from(index) }, m = model();
    const of = (k: 'oak' | 'spruce', d: 0 | 1, leaves: readonly [number, number]): { area: number; tris: number; far: number; g: THREE.BufferGeometry } => {
      const g = bake(k, m, c, { row: { ...rowOf(k)!, leaves }, look: 0, d }), by = measure(k, rowOf(k)!, rowOf(k)!.looks[0]!, m.high), p = g.getAttribute('position'), t = g.getAttribute('aTex'), I = g.index!; let tris = 0, far = 0;
      for (let i = 0; i < I.count; i += 3) { const v = I.getX(i); if (t.getZ(v) !== 1) continue; tris++; far += Math.hypot(p.getX(v), p.getY(v) - 10 * by, p.getZ(v)) / by; } return { area: tris * 1.125 * by * by, tris, far: far / tris, g };
    };
    const whole = of('oak', 0, [1e6, 1e6]), near = of('oak', 0, [whole.area / 3 / FULLER, 1]), far = of('oak', 1, [1, whole.area / 6 / FULLER]);
    expect(whole.tris).toBe(many * 2); expect(near.area).toBeCloseTo(whole.area / 3, -1.5); expect(far.area).toBeCloseTo(whole.area / 6, -1.5);
    // What is left is the outer shell, and the wood is all there and comes first.
    expect(whole.far).toBeLessThan(4.2); expect(near.far).toBeGreaterThan(5.4);
    for (const { g, tris } of [whole, near, far]) { expect(g.index!.count).toBe(solid + tris * 3); const used = new Set(g.index!.array as Uint16Array); expect(used.size).toBe(g.getAttribute('position').count); expect(Math.max(...used)).toBe(used.size - 1); for (let i = 0; i < solid; i++) expect(g.getAttribute('aTex').getZ(g.index!.getX(i))).not.toBe(1); for (const b of Object.values(g.attributes)) expect(b.count).toBe(used.size); }
    // Every tree in the table says how many ours has, and from afar never more than close by.
    for (const [k, g] of Object.entries(GROWN)) if (g.fit === 'tree') { expect(g.leaves, k).toBeDefined(); expect(g.leaves![1], k).toBeLessThanOrEqual(g.leaves![0]); }
  });
  it('those numbers are what our own trees have', () => {
    // A dead tree of theirs has ivy on it, and ours has nothing worth counting.
    for (const [k, g] of Object.entries(GROWN)) if (g.fit === 'tree' && k !== 'snag') for (const d of [0, 1] as const) {
      let area = 0; for (let v = 0; v < 3; v++) { const o = finish(shape(k as KitId, v, d)), p = o.getAttribute('position'), t = o.getAttribute('aTexN'), I = o.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(); for (let i = 0; i < I.count; i += 3) if (t.getW(I.getX(i)) >= CARD_LAYER - 0.5) { a.fromBufferAttribute(p, I.getX(i)); b.fromBufferAttribute(p, I.getX(i + 1)).sub(a); e.fromBufferAttribute(p, I.getX(i + 2)).sub(a); area += b.cross(e).length() / 2; } }
      // Every leaf of ours is there twice, once for each side.
      expect(Math.abs(area / 6 - g.leaves![d]), `${k} ${d}: ${Math.round(area / 6)}`).toBeLessThanOrEqual(Math.max(10, g.leaves![d] * 0.03));
    }
  });
  it('the light ring around a tree one can fell lies outside their bark', async () => {
    // Its nine corners lie at 0.97 of the collider, so the middles of its sides at 0.91 (render/crafts/models.ts).
    const { treeProp } = await import('../src/render/crafts/models.ts'), { propGeometry } = await import('../src/render/env/kit/prop.ts'), { FRONT_MATERIALS } = await import('@frontier/shared/frontline');
    const ring = propGeometry(treeProp(FRONT_MATERIALS.find((m) => m.family === 'timber')!, false)).getAttribute('position'); let out = 0; for (let i = 0; i < ring.count; i++) out = Math.max(out, Math.hypot(ring.getX(i), ring.getZ(i)));
    expect(out * Math.cos(Math.PI / 9)).toBeGreaterThan(TRUNK + 0.03);
  });
  it('no conifer has branches where one looks and fights', () => {
    for (const k of ['spruce', 'fir', 'larch'] as const) { const c = post(0.5, 27), n = c.leaf.length, at = (y: number): number[] => [0, y, 0, 4, y, 0, 4, y + 1.5, 0]; c.position.set(at(1), (n - 3) * 3); const low = bake(k, model({ high: 27, girth: 0.5 }), c, { row: rowOf(k)!, look: 0 }), wood = c.index.length - 3; c.position.set(at(12), (n - 3) * 3); const high = bake(k, model({ high: 27, girth: 0.5 }), c, { row: rowOf(k)!, look: 0 }); expect(low.index!.count, k).toBe(wood); expect(high.index!.count, k).toBe(wood + 3); }
  });
  it('goes into the same batch as ours, bark and leaves in one draw', () => {
    const mine = finish(shape('mossoak', 0, 0)), g = bake('mossoak', model(), post(0.62, 16.7), { row: rowOf('mossoak')!, look: 1 });
    expect(Object.keys(g.attributes).sort()).toEqual(Object.keys(mine.attributes).sort()); for (const k of Object.keys(g.attributes)) { const a = g.getAttribute(k) as THREE.BufferAttribute, b = mine.getAttribute(k) as THREE.BufferAttribute; expect([k, a.itemSize, a.normalized, a.array.constructor.name]).toEqual([k, b.itemSize, b.normalized, b.array.constructor.name]); }
    const layers = new Set<number>(); for (let i = 0; i < g.getAttribute('aTexN').count; i++) layers.add(g.getAttribute('aTexN').getW(i)); expect([...layers].sort()).toEqual([LAND_LAYER, LAND_LAYER + 1]); expect(LAND_LAYER + 40).toBeLessThan(128);
    // The foot goes along with a slope, the crown stands upright; leaves move in the wind.
    const fx = g.getAttribute('aFx'), p = g.getAttribute('position'); for (let i = 0; i < fx.count; i++) { if (p.getY(i) <= 0) expect(fx.getZ(i)).toBe(1); if (p.getY(i) > 6) expect(fx.getZ(i)).toBe(0); expect(fx.getY(i)).toBeGreaterThan(0); expect(fx.getY(i)).toBeLessThan(0.5); }
  });
  it('a stump is a stump all the way up: what is made higher takes more bark, not longer bark', () => {
    const s = rowOf('stump')!, low = post(0.78, 0.35), g = bake('stump', model({ sheets: [0, -1], high: 0.35 }), low, { row: s, look: 0 }), k = measure('stump', s, s.looks[0]!); let top = -1; for (let i = 0; i < low.leaf.length - 3; i++) if (top < 0 || low.position[i * 3 + 1]! > low.position[top * 3 + 1]!) top = i;
    expect(g.getAttribute('aTex').getY(top) - low.uv[top * 2 + 1]!).toBeCloseTo((s.tall! / k - 0.35) * 0.2, 3);
  });
  it('knows cut wood from berries: the same green in the mask, on another sheet', () => {
    const z = (m: LandModel, leaf: boolean): number => { const t = bake('stump', m, post(0.78, 0.35), { row: rowOf('stump')!, look: 0 }).getAttribute('aTex'); return t.getZ(leaf ? t.count - 1 : 0); }, wood = model({ sheets: [0, -1], colours: [null, '#c4a06f', '#71813b', '#7d6b5c'] });
    expect(z(model(), true)).toBe(1); expect(z(model(), false)).toBe(0); expect(z(wood, false)).toBeGreaterThanOrEqual(2); expect(z({ ...wood, colours: [null, '#908e89', '#a4a580', '#908e89'] }, false)).toBe(0);
    // Read back as the shader reads it.
    const c = [0.5, 0.25, 0.1] as const, q = Math.floor(third(c) - 1.5), back = [Math.floor(q / 2048) / 31, Math.floor((q % 2048) / 32) / 63, (q % 32) / 31].map((v) => v * v); back.forEach((v, i) => { expect(v).toBeCloseTo(c[i]!, 1); });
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
  const entry = (id: string, more: object = {}) => ({ id, type: 'prop', category: 'tree', files: [`world/trees/${id}_lod0.glb`, `world/trees/${id}_lod1.glb`], maps: { bark: `world/textures/${id}/bark_basecolor.png`, bark_mask: `world/textures/${id}/bark_mask.png`, leaves: 'world/textures/wood/leaves_basecolor.png' }, mask: 'world/textures/wood/leaves_mask.png', info: { trunk: 0.62, crown: [7, 4.5, 16.7], colors: { neutral: '#b1b1b1', R: { default: '#5a6d33' }, A: { default: '#6b5847' } } }, status: 'wip', origin: 'made by somebody', license: 'ours to use', ...more });
  it('takes them while they are still being made, and says so', () => {
    const { props, ready, refused, waiting } = readManifest([entry('oak'), entry('beech', { status: 'ready' }), entry('elm', { status: 'idea' }), entry('ash', { license: '' }), entry('yew', { files: ['../yew.glb'] }), entry('fir', { maps: { bark: '/etc/bark.png' } })]);
    expect(props.map((p) => [p.id, p.ready])).toEqual([['oak', false], ['beech', true]]); expect(props[0]).toMatchObject({ girth: 0.62 }); expect(ready).toEqual([]); expect(waiting).toBe(1); expect(refused).toHaveLength(3); expect(JSON.stringify(props)).not.toMatch(/somebody|ours to use/);
  });
  it('lets two kinds of tree lie on one sheet of leaves', () => {
    const art = new Map<string, Uint8Array>(), png = new Uint8Array(33); new DataView(png.buffer).setUint32(16, 1024); new DataView(png.buffer).setUint32(12, 0x49484452);
      const { props } = readManifest([entry('oak'), entry('beech')]); for (const p of props) { for (const f of p.files) art.set(f, glb(true)); for (const f of [...Object.values(p.maps), p.mask!]) art.set(f, png); }
      const kept_ = new Map<string, Uint8Array>(), jobs: string[] = [], sheets: Sheets = { job(id, j) { jobs.push(id); expect(j.cut).toBe(id.endsWith('leaves')); expect(j.mask).toMatch(j.cut ? /leaves_mask/ : /bark_mask/); return { base: `${id}.webp`, maps: null }; } }, bad: string[] = [];
      const land = packLand((f) => art.get(f)!, props, sheets, (name, b) => { kept_.set(name, b); return name; }, (w) => { bad.push(w); });
      expect(bad).toEqual([]); expect(land.sheets.map((s) => s.id)).toEqual(['oak.bark', 'wood.leaves', 'beech.bark']); expect(jobs).toHaveLength(3); expect(land.models.oak!.sheets).toEqual([0, 1]); expect(land.models.beech!.sheets).toEqual([2, 1]);
      expect(land.models.oak).toMatchObject({ high: 6, girth: 0.62 });
      const m = land.models.oak!, b = kept_.get(m.file)!.buffer as ArrayBuffer; for (const l of m.levels) { const c = readLand(b, l); expect(Math.max(...c.index)).toBeLessThan(c.leaf.length); expect(new Set(c.leaf)).toEqual(new Set([0, 1])); }
  });
  it('leaves out a model whose picture has not been fetched, and packs the rest', () => {
    const { props } = readManifest([entry('oak'), entry('beech')]), png = new Uint8Array(33), v = new DataView(png.buffer); v.setUint32(12, 0x49484452); v.setUint32(16, 1024); const pointer = new TextEncoder().encode('version https://git-lfs.github.com/spec/v1 and so on'), bad: string[] = [];
    const land = packLand((f) => (f.endsWith('.glb') ? glb(true) : f.includes('beech/bark_base') ? pointer : png), props, { job: (id) => ({ base: id, maps: null }) }, (n) => n, (w) => { bad.push(w); });
    expect(Object.keys(land.models)).toEqual(['oak']); expect(bad).toHaveLength(1); expect(bad[0]).toMatch(/^beech: .*not a \.png/);
  });
});

describe('when a model is asked for and is not there', () => {
  it('ours stands in its place', async () => {
    grown.on = true; const f = createFoundry(null, false), got: THREE.BufferGeometry[] = []; f.cast('mossoak', -2, 2, (g) => got.push(g)); f.cast('cover:tallgrass', -1, 0, (g) => got.push(g));
    for (let i = 0; i < 50 && got.length < 2; i++) { f.work(Infinity, true); await new Promise((r) => setTimeout(r, 5)); }
    expect(got).toHaveLength(2); expect(got.map((g) => g.index!.count).sort((a, b) => a - b)).toEqual([finish(shape('cover:tallgrass', 0, 0)).index!.count, finish(shape('mossoak', 1, 1)).index!.count].sort((a, b) => a - b)); f.dispose();
  });
});

import { writeLand, type LandCorners, type LandIndex, type LandModel } from '../../packages/client/src/render/env/kit/grown/format.ts';
import { readGlb, type Glb } from './glb.ts';
import type { Prop } from './manifest.ts';

/**
 * What stands in the land: trees, bushes, rocks, tufts (WORLD.md of the delivery). One file for each model with all of its levels; its pictures belong to a family, and
 * whoever names the same ones shares them, whatever kind he is: two trees may lie on one sheet of leaves. Bark and leaves of a model become one mesh here.
 */
export interface Sheets { /** A picture job, as scripts/art/pictures.py takes it. */ job(id: string, job: { base: string; normal?: string; mask?: string; size: number; cut: boolean }): { base: string; maps: string | null } }
const KINDS = ['solid', 'leaves'] as const;

/** One corner list out of all that lies in a file. `leaves`: names of the materials that have holes. */
export function cornersOf(glb: Glb): LandCorners {
  const parts: { p: Float64Array; n: Float64Array; g: Float64Array; u: Float64Array; i: ArrayLike<number>; leaf: boolean }[] = [];
  if (glb.doc.nodes.some((x) => x.mesh !== undefined && (x.translation || x.rotation || x.scale || x.matrix))) throw new Error('it is moved or turned within its file');
  for (const mesh of glb.doc.meshes ?? []) for (const q of mesh.primitives) {
    const at = q.attributes, m = glb.doc.materials?.[q.material ?? 0], p = glb.read(at.POSITION!), n = p.length / 3;
    parts.push({ p, n: glb.read(at.NORMAL!), g: at.COLOR_0 === undefined ? new Float64Array(n * 4).map((_, k) => (k % 4 === 2 ? 1 : 0)) : glb.read(at.COLOR_0), u: glb.read(at.TEXCOORD_0!), i: q.indices === undefined ? Uint32Array.from({ length: n }, (_, k) => k) : glb.read(q.indices), leaf: m?.alphaMode === 'MASK' || m?.name === 'leaves' });
  }
  const verts = parts.reduce((a, q) => a + q.p.length / 3, 0); if (verts > 65535) throw new Error(`${verts} corners, and there may be 65535`);
  const c: LandCorners = { position: new Float32Array(verts * 3), normal: new Int8Array(verts * 4), grow: new Uint8Array(verts * 4), uv: new Float32Array(verts * 2), leaf: new Uint8Array(verts), index: new Uint16Array(parts.reduce((a, q) => a + q.i.length, 0)) };
  let v = 0, t = 0;
  for (const q of parts) {
    const n = q.p.length / 3, by = q.g.length / n;
    c.position.set(q.p, v * 3); c.uv.set(q.u, v * 2); c.leaf.fill(q.leaf ? 1 : 0, v, v + n);
    for (let k = 0; k < n; k++) { for (let a = 0; a < 3; a++) c.normal[(v + k) * 4 + a] = Math.round(q.n[k * 3 + a]! * 127); for (let a = 0; a < by; a++) c.grow[(v + k) * 4 + a] = Math.round(Math.min(1, Math.max(0, q.g[k * by + a]!)) * 255); }
    for (let k = 0; k < q.i.length; k++) c.index[t + k] = q.i[k]! + v; v += n; t += q.i.length;
  }
  return c;
}

/** `read`: a file of the delivery. `keep`: writes one of ours and says what it is called. */
export function packLand(read: (file: string) => Uint8Array, props: readonly Prop[], sheets: Sheets, keep: (name: string, b: Uint8Array) => string, no: (why: string) => void): LandIndex {
  const out: LandIndex = { models: {}, sheets: [] }, wide = (png: string): number => { const b = read(png), v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.length < 26 || v.getUint32(12) !== 0x49484452) throw new Error(`${png}: not a .png`); return Math.max(v.getUint32(16), v.getUint32(20)); };
  /** The place of a picture in the list. Found by what it is, not by who wears it. */
  const sheetOf = (base: string, normal: string | undefined, mask: string | undefined, cut: boolean): number => {
    const id = base.replace(/^.*textures\//, '').replace(/_?basecolor/, '').replace(/\.png$/, '').replace(/[/_]+$/, '').replace(/[/]/g, '.'), had = out.sheets.findIndex((s) => s.id === id); if (had >= 0) return had;
    const size = 2 ** Math.min(10, Math.round(Math.log2(wide(base)))), f = sheets.job(id, { base, ...(normal ? { normal } : {}), ...(mask ? { mask } : {}), size, cut });
    return out.sheets.push({ id, size, base: f.base, maps: f.maps, cut }) - 1;
  };
  for (const p of props) try {
    const levels = p.files.map((f) => cornersOf(readGlb(read(f), f))), parts: Uint8Array[] = [], has = KINDS.map((_, k) => levels.some((l) => l.leaf.includes(k))); let at = 0;
    // The bark of a bush is called bark, the stone of a rock stone: whatever is not leaves is the solid one.
    const solid = Object.keys(p.maps).find((k) => k !== 'leaves' && !/_(normal|mask)$/.test(k)), maskOf = (name: string): string | undefined => p.maps[`${name}_mask`] ?? ((name === 'leaves') === has[1] ? p.mask : undefined);
    if (has[0] && !solid) throw new Error('no picture for what is not leaves'); if (has[1] && !p.maps.leaves) throw new Error('no picture for its leaves');
    const place = (name: string | undefined, there: boolean, cut: boolean): number => (there && name ? sheetOf(p.maps[name]!, p.maps[`${name}_normal`], maskOf(name), cut) : -1);
    const m: LandModel = { file: '', levels: [], sheets: [place(solid, has[0]!, false), place('leaves', has[1]!, true)], colours: [p.colours.R ?? null, p.colours.G ?? null, p.colours.B ?? null, p.colours.A ?? null], neutral: p.neutral ?? '#b1b1b1', high: Number(levels[0]!.position.reduce((a, v, i) => (i % 3 === 1 ? Math.max(a, v) : a), 0).toFixed(3)), girth: p.girth ?? null, boughs: p.boughs ?? null };
    for (const l of levels) { const b = writeLand(l); m.levels.push({ at, verts: l.leaf.length, tris: l.index.length / 3 }); parts.push(b); at += b.length; }
    const all = new Uint8Array(at); let o = 0; for (const b of parts) { all.set(b, o); o += b.length; }
    m.file = keep(`land_${p.id}`, all); out.models[p.id] = m;
  } catch (e) { no(`${p.id}: ${(e as Error).message}`); }
  return out;
}

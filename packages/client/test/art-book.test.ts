import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ART_VERSION, writeCorners, type ArtIndex, type Corners } from '../src/render/models/format.ts';
import type { Order } from '../src/render/models/paint.ts';

/** Ten kinds of creature, each with a skin as large as a page, and a book that has room for four. */
const KINDS = Array.from({ length: 10 }, (_, i) => `beast_${i}`);
const corners: Corners = { position: Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0]), normal: new Int8Array(12), tangent: new Int8Array(12), smooth: new Int8Array(12), uv: Uint16Array.from([0, 0, 65535, 0, 0, 65535]), bone: new Uint8Array(12), weight: Uint8Array.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), index: Uint16Array.from([0, 1, 2]) };
const index: ArtIndex = {
  v: ART_VERSION, skeletons: { beast: { family: 'beast', bones: [{ name: 'root', parent: -1, at: [0, 0, 0] }], roles: { root: 0 } } }, moves: { none: { tall: 1, clips: {} } },
  skins: Object.fromEntries(KINDS.map((k) => [k, { size: 1024, base: `${k}.webp`, maps: null, glow: false, neutral: 1, colours: {} }])),
  pieces: Object.fromEntries(KINDS.map((k) => [k, { kind: 'enemy' as const, skeleton: 'beast', file: `${k}.pack`, levels: [{ at: 0, verts: 3, tris: 1, skin: k }], hides: [], moves: 'none' }])),
};
const zipped = async (b: Uint8Array): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

async function store(): Promise<{ dress: typeof import('../src/render/models/dress.ts'); pages: typeof import('../src/render/models/store.ts')['pages']; asked: string[] }> {
  vi.resetModules(); const asked: string[] = [], bytes = await zipped(writeCorners(corners));
  vi.stubGlobal('__ART__', '/assets/art/index.json'); vi.stubGlobal('location', { search: '?pages=4&page=256' });
  vi.stubGlobal('fetch', async (url: string) => { asked.push(url.split('/').pop()!); return url.endsWith('.json') ? Response.json(index) : url.endsWith('.pack') ? new Response(bytes as Uint8Array<ArrayBuffer>) : new Response(new Uint8Array(4)); });
  vi.doMock('../src/render/env/kit/modelled/packed.ts', () => ({ reads: () => true }));
  vi.doMock('../src/render/models/paint.ts', async (real) => ({ ...(await real<object>()), paint: async (o: Order) => ({ base: [new Uint8Array(o.wide)], dye: [new Uint8Array(1)], bump: [new Uint8Array(1)] }) }));
  const s = await import('../src/render/models/store.ts'), dress = await import('../src/render/models/dress.ts'); await s.loadArt();
  return { dress, pages: s.pages, asked };
}
const settled = async (isComing: (w: readonly string[]) => boolean): Promise<void> => { for (let i = 0; i < 400 && KINDS.some((k) => isComing([k])); i++) await new Promise((r) => { setTimeout(r, 2); }); };

describe('models are fetched when they are wanted, and give way to others', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock('../src/render/env/kit/modelled/packed.ts'); vi.doUnmock('../src/render/models/paint.ts'); });
  it('nothing is fetched until somebody is asked for, and whoever is nearest comes first', async () => {
    const { dress, asked } = await store(); expect(asked).toEqual(['index.json']);
    // The first two are on their way at once; of those that wait, the nearest is next.
    for (const [i, far] of [[0, 50], [1, 60], [2, 70], [3, 5]] as const) expect(dress.ask([KINDS[i]!], far)).toBe(false);
    expect(dress.waiting()).toBe(true); await settled(dress.isComing); expect(dress.waiting()).toBe(false);
    expect(asked.filter((f) => f.endsWith('.pack'))).toEqual(['beast_0.pack', 'beast_1.pack', 'beast_3.pack', 'beast_2.pack']);
    expect(dress.ask([KINDS[3]!], 5)).toBe(true); expect(asked).toHaveLength(1 + 4 * 2);
  });
  it('when the book is full whoever has not been seen for longest goes, but never somebody who is there', async () => {
    const { dress, pages } = await store(); for (const k of KINDS.slice(0, 4)) await dress.dress([k]);
    expect(pages().stats).toMatchObject({ layers: 4, most: 4, full: 1 });
    let freed = 0; dress.dressed([KINDS[1]!])!.levels[0]!.addEventListener('dispose', () => { freed++; }); const gone: string[] = []; dress.onGone((d) => gone.push(d.key));
    const back = dress.hold(dress.dressed([KINDS[0]!])!);
    expect(await dress.dress([KINDS[4]!])).not.toBeNull(); expect(gone).toEqual([KINDS[1]]); expect(freed).toBe(1); expect(dress.dressed([KINDS[1]!])).toBeNull(); expect(pages().has(KINDS[1]!)).toBe(false);
    const held = [2, 3, 4].map((i) => dress.hold(dress.dressed([KINDS[i]!])!));
    // Everybody is in sight: then the new one has to look as ever, and nobody loses his body.
    expect(await dress.dress([KINDS[5]!])).toBeNull(); expect(gone).toHaveLength(1); expect(dress.ask([KINDS[5]!], 5)).toBe(false); expect(dress.isComing([KINDS[5]!])).toBe(false);
    back(); back(); held[0]!();
    expect(await dress.dress([KINDS[5]!])).not.toBeNull(); expect(gone).toEqual([KINDS[1], KINDS[0]]); expect(pages().stats.layers).toBe(4);
  });
  it('whoever is only expected does not push out anybody who came with the same country', async () => {
    const { dress, pages } = await store(); dress.expect(KINDS.slice(0, 6).map((k) => [k])); await settled(dress.isComing);
    expect(KINDS.filter((k) => dress.dressed([k]))).toEqual(KINDS.slice(0, 4)); expect(pages().stats.full).toBe(1);
    // In the next one there are others, and the old ones make room.
    await new Promise((r) => { setTimeout(r, 5); }); dress.expect(KINDS.slice(6, 10).map((k) => [k])); await settled(dress.isComing);
    expect(KINDS.filter((k) => dress.dressed([k]))).toEqual(KINDS.slice(6, 10));
  });
});

describe('the book on a card', () => {
  /** Only what the book asks of a renderer. */
  function card(): { gl: THREE.WebGLRenderer; sent: { layer: number; x: number; y: number; wide: number; size: number }[]; forget(): void } {
    let props = new WeakMap<object, Record<string, unknown>>(); const sent: { layer: number; x: number; y: number; wide: number; size: number }[] = [], get = (o: object): Record<string, unknown> => { let p = props.get(o); if (!p) props.set(o, (p = {})); return p; };
    const context = { TEXTURE_2D_ARRAY: 1, TEXTURE0: 0, compressedTexSubImage3D: (_t: number, size: number, x: number, y: number, layer: number, wide: number) => { sent.push({ size, x, y, layer, wide }); } };
    return { sent, forget: () => { props = new WeakMap(); }, gl: { properties: { get }, state: { bindTexture() {}, pixelStorei() {} }, getContext: () => context, initTexture: (t: object) => { get(t).__webglTexture = {}; } } as unknown as THREE.WebGLRenderer };
  }
  it('sends each skin once, one a picture, and again if the card has forgotten it; a small card has only what it shows', async () => {
    vi.resetModules(); vi.doMock('../src/render/models/paint.ts', async (real) => ({ ...(await real<object>()), paint: async (o: Order) => ({ base: [new Uint8Array(o.wide)], dye: [new Uint8Array(1)], bump: [new Uint8Array(1)] }) }));
    const { createBook } = await import('../src/render/models/book.ts'), b = createBook({ page: 1024, layers: 20, packed: true, sharp: 1 }), world = card(), doll = card(), none = new Blob();
    b.pump(world.gl); for (let i = 0; i < 20; i++) b.add(`s${i}`, 1024, none, null, false); await b.ready(['s0', 's1', 's2']);
    b.pump(world.gl); expect(world.sent).toHaveLength(3); expect(b.uniforms.uPlace.value[0]).toBe(0); expect(b.uniforms.uPlace.value[1]).toBe(-1);
    // Whoever is drawn before his turn has it at once.
    b.deliver(world.gl, ['s2']); expect(world.sent).toHaveLength(6); expect(world.sent.at(-1)).toMatchObject({ layer: 2, wide: 512 }); b.pump(world.gl); b.pump(world.gl); b.deliver(world.gl, ['s0', 's1', 's2']); expect(world.sent).toHaveLength(9);
    // Twenty pages through fourteen places: whoever is asked for is there, and nobody looks into a page that is another's by now.
    for (let i = 0; i < 20; i++) { b.deliver(doll.gl, [`s${i}`]); await new Promise((r) => { setTimeout(r, 0); }); b.deliver(doll.gl, [`s${i}`]); const at = b.uniforms.uPlace.value; expect(at[i]).toBeGreaterThanOrEqual(0); expect(new Set([...at].filter((v) => v >= 0)).size).toBe([...at].filter((v) => v >= 0).length); }
    expect(Math.max(...doll.sent.map((s) => s.layer))).toBe(13);
    b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[2]).toBe(2);
    world.forget(); b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[0]).toBe(-1); await new Promise((r) => { setTimeout(r, 0); }); b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[0]).toBe(0);
    vi.doUnmock('../src/render/models/paint.ts');
  });
});

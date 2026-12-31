import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ART_VERSION, writeCorners, type ArtIndex, type Corners } from '../src/render/models/format.ts';
import type { Order } from '../src/render/models/paint.ts';

/** Ten kinds of creature, each with a skin as large as a page, and a book that has room for four and a corner for what is small. */
const KINDS = Array.from({ length: 10 }, (_, i) => `beast_${i}`);
const corners: Corners = { position: Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0]), normal: new Int8Array(12), tangent: new Int8Array(12), smooth: new Int8Array(12), uv: Uint16Array.from([0, 0, 65535, 0, 0, 65535]), bone: new Uint8Array(12), weight: Uint8Array.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), index: Uint16Array.from([0, 1, 2]) };
const index: ArtIndex = {
  v: ART_VERSION, skeletons: { beast: { family: 'beast', bones: [{ name: 'root', parent: -1, at: [0, 0, 0] }], roles: { root: 0 } } }, moves: { none: { tall: 1, clips: {} } },
  skins: Object.fromEntries(KINDS.map((k) => [k, { size: 1024, base: `${k}.webp`, maps: null, glow: false, neutral: 1, colours: {} }])),
  pieces: Object.fromEntries(KINDS.map((k) => [k, { kind: 'enemy' as const, skeleton: 'beast', file: `${k}.pack`, levels: [{ at: 0, verts: 3, tris: 1, skin: k }], hides: [], moves: 'none' }])),
};
const zipped = async (b: Uint8Array): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

async function store(search = '?pages=5&page=256'): Promise<{ dress: typeof import('../src/render/models/dress.ts'); pages: typeof import('../src/render/models/store.ts')['pages']; asked: string[] }> {
  vi.resetModules(); const asked: string[] = [], bytes = await zipped(writeCorners(corners));
  vi.stubGlobal('__ART__', '/assets/art/index.json'); vi.stubGlobal('location', { search });
  vi.stubGlobal('fetch', async (url: string) => { asked.push(url.split('/').pop()!); return url.endsWith('.json') ? Response.json(index) : url.endsWith('.pack') ? new Response(bytes as Uint8Array<ArrayBuffer>) : new Response(new Uint8Array(4)); });
  vi.doMock('../src/render/env/kit/modelled/packed.ts', () => ({ reads: () => true }));
  vi.doMock('../src/render/models/paint.ts', async (real) => ({ ...(await real<object>()), paint: async (o: Order) => ({ base: [new Uint8Array(o.wide)], dye: [new Uint8Array(1)], bump: [new Uint8Array(1)] }) }));
  const s = await import('../src/render/models/store.ts'), dress = await import('../src/render/models/dress.ts'); await s.loadArt();
  return { dress, pages: s.pages, asked };
}
const settled = async (isComing: (w: readonly string[]) => boolean): Promise<void> => { for (let i = 0; i < 400 && KINDS.some((k) => isComing([k])); i++) await new Promise((r) => { setTimeout(r, 2); }); };

describe('models are fetched when they are wanted, and give way to others', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.doUnmock('../src/render/env/kit/modelled/packed.ts'); vi.doUnmock('../src/render/models/paint.ts'); });
  it('nothing is fetched until somebody is asked for, and whoever is nearest comes first', async () => {
    const { dress, asked } = await store(); expect(asked).toEqual(['index.json']);
    // The first three are on their way at once; of those that wait, the nearest is next.
    for (const [i, far] of [[0, 50], [1, 60], [2, 70], [3, 80], [4, 5]] as const) expect(dress.ask([KINDS[i]!], far)).toBe(false);
    expect(dress.waiting()).toBe(true); await settled(dress.isComing); expect(dress.waiting()).toBe(false);
    expect(asked.filter((f) => f.endsWith('.pack'))).toEqual(['beast_0.pack', 'beast_1.pack', 'beast_2.pack', 'beast_4.pack', 'beast_3.pack']);
    expect(dress.ask([KINDS[4]!], 5)).toBe(true);
  });
  it('when the book is full whoever has not been seen for longest goes, but never somebody who is there', async () => {
    // A page that is hardly older than its first picture: nobody has been looked at then, and nobody counts as looked at. The clock goes on by one with every question, so the order is that of the calls.
    let t = 0; vi.spyOn(performance, 'now').mockImplementation(() => t++ * 0.01);
    const { dress, pages } = await store(); for (const k of KINDS.slice(0, 4)) await dress.dress([k]);
    expect(pages().stats).toMatchObject({ layers: 4, most: 5, full: 0.8 });
    let freed = 0; dress.dressed([KINDS[1]!])!.levels[0]!.addEventListener('dispose', () => { freed++; }); const gone: string[] = []; dress.onGone((d) => gone.push(d.key));
    const back = dress.hold(dress.dressed([KINDS[0]!])!);
    expect(await dress.dress([KINDS[4]!])).not.toBeNull(); expect(gone).toEqual([KINDS[1]]); expect(freed).toBe(1); expect(dress.dressed([KINDS[1]!])).toBeNull(); expect(pages().has(KINDS[1]!)).toBe(false);
    const held = [2, 3, 4].map((i) => dress.hold(dress.dressed([KINDS[i]!])!));
    // Everybody is in sight, and there is not a corner left: then the new one has to look as ever, and nobody loses his body.
    pages().add('corner', 1024, new Blob(), null, false);
    expect(await dress.dress([KINDS[5]!])).toBeNull(); expect(gone).toHaveLength(1); expect(dress.ask([KINDS[5]!], 5)).toBe(false); expect(dress.isComing([KINDS[5]!])).toBe(false);
    pages().drop('corner'); back(); back(); held[0]!();
    expect(await dress.dress([KINDS[5]!])).not.toBeNull(); expect(gone).toEqual([KINDS[1], KINDS[0]]); expect(pages().stats.layers).toBe(5);
  });
  it('slow pictures do not hold anybody up: then more are on their way at once, and work on the page is counted by the clock', async () => {
    vi.resetModules(); const { pace } = await import('../src/render/models/pace.ts'); expect(pace.atOnce(3)).toBe(3);
    for (let i = 1; i < 60; i++) pace.turn(i * 16); expect(pace.atOnce(3)).toBe(3); for (let i = 1; i < 60; i++) pace.turn(960 + i * 150); expect(pace.picture).toBeGreaterThan(140); expect(pace.atOnce(3)).toBe(24);
    // Thirty milliseconds of a picture that takes a hundred and fifty: then the next one is waited for.
    const busy = (ms: number) => () => { const from = performance.now(); while (performance.now() - from < ms); return ms; }; let done = 0; pace.turn(10_000);
    const all = Promise.all([20, 20, 20].map((ms) => pace.work(busy(ms)).then(() => { done++; }))); await Promise.resolve(); await new Promise((r) => { setTimeout(r, 0); }); expect(done).toBe(2); pace.turn(10_150); await all; expect(done).toBe(3);
  });
  it('a book of 48 pages has a corner for 120 skins as large as a page, though they come and go', async () => {
    const { pages } = await store('?pages=48&page=256'), S = await import('../src/render/models/store.ts'), art = S.art()!; for (let i = 0; i < 150; i++) art.skins[`s${i}`] = { ...art.skins[KINDS[0]!]! };
    const worn: string[] = [], come = async (i: number): Promise<void> => { await S.skinReady(`s${i}`, () => false, true); worn.push(`s${i}`); }; for (let i = 0; i < 120; i++) await come(i);
    for (let i = 0; i < 300; i++) { pages().drop(worn.splice((i * 37) % worn.length, 1)[0]!); await come(Array.from({ length: 150 }, (_, k) => (k * 7 + i) % 150).find((k) => !pages().has(`s${k}`))!); }
    expect(worn).toHaveLength(120);
  });
  it('when the book is as good as full whoever comes has a coarser coat, and nobody is left in his old body', async () => {
    const { dress, pages } = await store('?pages=20&page=256'), held = KINDS.map((k) => k); for (const k of held) dress.hold((await dress.dress([k]))!);
    // Fifteen whole ones have a place, then halves; ten kinds are not enough for that, so the rest is taken here.
    for (let i = 0; i < 5; i++) expect(pages().add(`more_${i}`, 1024, new Blob(), null, false)).not.toBeNull();
    expect(pages().stats.full).toBeCloseTo(15 / 20); const { skinReady } = await import('../src/render/models/store.ts'), art = (await import('../src/render/models/store.ts')).art()!; for (const i of [0, 1, 2]) art.skins[`late_${i}`] = { ...art.skins[KINDS[0]!]! };
    await expect(skinReady('late_0', () => false)).rejects.toThrow(); await skinReady('late_0', () => false, true); expect(pages().at('late_0').size).toBe(0.5);
  });
  it('whoever is only expected does not push out anybody who came with the same country', async () => {
    const { dress, pages } = await store(); dress.expect(KINDS.slice(0, 6).map((k) => [k])); await settled(dress.isComing);
    expect(KINDS.filter((k) => dress.dressed([k]))).toEqual(KINDS.slice(0, 4)); expect(pages().stats.full).toBe(0.8);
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
    return { sent, forget: () => { props = new WeakMap(); }, gl: { properties: { get }, state: { activeTexture() {}, bindTexture() {}, pixelStorei() {} }, getContext: () => context, initTexture: (t: object) => { get(t).__webglTexture = {}; } } as unknown as THREE.WebGLRenderer };
  }
  it('sends each skin once, one a picture, and again if the card has forgotten it; a small card has only what it shows', async () => {
    vi.resetModules(); vi.doMock('../src/render/models/paint.ts', async (real) => ({ ...(await real<object>()), paint: async (o: Order) => ({ base: [new Uint8Array(o.wide)], dye: [new Uint8Array(1)], bump: [new Uint8Array(1)] }) }));
    const { createBook } = await import('../src/render/models/book.ts'), b = createBook({ page: 1024, layers: 20, packed: true, sharp: 1 }), world = card(), doll = card(), none = new Blob();
    b.pump(world.gl); for (let i = 0; i < 20; i++) b.add(`s${i}`, 1024, none, null, false); await b.ready(['s0', 's1', 's2']);
    b.pump(world.gl); expect(world.sent).toHaveLength(3); expect(b.uniforms.uPlace.value[0]).toBe(0); expect(b.uniforms.uPlace.value[1]).toBe(-1);
    // Whoever is drawn before his turn has it at once.
    b.deliver(world.gl, ['s2']); expect(world.sent).toHaveLength(6); expect(world.sent.at(-1)).toMatchObject({ layer: 2, wide: 512 }); b.pump(world.gl); b.pump(world.gl); b.deliver(world.gl, ['s0', 's1', 's2']); expect(world.sent).toHaveLength(9);
    // Twenty pages through eighteen places: whoever is asked for is there, and nobody looks into a page that is another's by now.
    for (let i = 0; i < 20; i++) { b.deliver(doll.gl, [`s${i}`]); await new Promise((r) => { setTimeout(r, 0); }); b.deliver(doll.gl, [`s${i}`]); const at = b.uniforms.uPlace.value; expect(at[i]).toBeGreaterThanOrEqual(0); expect(new Set([...at].filter((v) => v >= 0)).size).toBe([...at].filter((v) => v >= 0).length); }
    expect(Math.max(...doll.sent.map((s) => s.layer))).toBe(17);
    b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[2]).toBe(2);
    world.forget(); b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[0]).toBe(-1); await new Promise((r) => { setTimeout(r, 0); }); b.deliver(world.gl, ['s0']); expect(b.uniforms.uPlace.value[0]).toBe(0);
    vi.doUnmock('../src/render/models/paint.ts');
  });
  it('a small card shows all that somebody has on, however many pages of the book it is strewn over, and what is dear without waiting', async () => {
    vi.resetModules(); const painted: number[] = []; vi.doMock('../src/render/models/paint.ts', async (real) => ({ ...(await real<object>()), paint: async (o: Order) => { painted.push(o.wide); return { base: [new Uint8Array(o.wide)], dye: [new Uint8Array(1)], bump: [new Uint8Array(1)] }; } }));
    const { createBook } = await import('../src/render/models/book.ts'), b = createBook({ page: 1024, layers: 40, packed: true, sharp: 1 }), world = card(), doll = card(), none = new Blob(), tick = () => new Promise((r) => { setTimeout(r, 0); });
    // Thirty pages of the book, and on each of them one quarter that is his: the other three belong to somebody else.
    const his = Array.from({ length: 30 }, (_, i) => { for (let k = 0; k < 4; k++) b.add(`p${i}.${k}`, 512, none, null, false); return `p${i}.${i % 4}`; }); await b.ready(his); for (let i = 0; i < 30; i++) b.pump(world.gl);
    b.deliver(doll.gl, his); expect(b.shows(doll.gl, his)).toBe(false); await tick(); expect(b.shows(doll.gl, his)).toBe(true); const n = doll.sent.length; for (let i = 0; i < 20; i++) { b.deliver(doll.gl, his); await tick(); } expect(doll.sent).toHaveLength(n); expect(Math.max(...doll.sent.map((s) => s.layer))).toBeLessThan(9);
    // Nobody lies on anybody else.
    const at = b.uniforms.uPlace.value, taken = new Set<string>(); for (const id of his) { const t = b.at(id), key = `${at[t.layer]} ${t.x} ${t.y}`; expect(taken.has(key)).toBe(false); taken.add(key); }
    const mine = ['p0.1', 'p1.2', 'p2.3']; b.dear(mine); await b.ready(mine); await tick(); painted.length = 0; const other = card(); b.deliver(other.gl, mine); expect(b.shows(other.gl, mine)).toBe(true); await tick(); expect(painted).toHaveLength(0);
    vi.doUnmock('../src/render/models/paint.ts');
  });
});

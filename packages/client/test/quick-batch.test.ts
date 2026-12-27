import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuickBatch } from '../src/render/env/quickBatch.ts';
import { COMES_S, giveWay, goAway, sight, TURN_S } from '../src/render/env/sight.ts';
import { NUMBER } from '../src/render/materials/share.ts';
import { drawTogether, together } from '../src/render/together.ts';
import { viewFocus } from '../src/render/materials/toon.ts';

/** What the renderer would send: which piece of the geometry, how much of it, and whose matrix. */
interface Seen { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _indirectTexture: THREE.DataTexture }
const list = (m: THREE.BatchedMesh): number[][] => { const s = m as unknown as Seen, ids = s._indirectTexture.image.data as unknown as Uint32Array; return Array.from({ length: s._multiDrawCount }, (_, i) => [s._multiDrawStarts[i]!, s._multiDrawCounts[i]!, ids[i]!]); };
/** A card that keeps what it is sent, row by row: in the end it must have the same list as the batch. */
const card = (() => {
  const has = new Map<THREE.DataTexture, { __webglTexture?: object; copy?: Uint32Array }>(); let bound: THREE.DataTexture | null = null, rows = 0;
  const gl = { TEXTURE_2D: 1, RGBA: 2, FLOAT: 3, NONE: 0, RED_INTEGER: 5, UNSIGNED_INT: 6, TEXTURE0: 100, texSubImage2D: (_t: number, _l: number, _x: number, y: number, w: number, h: number, f: number, k: number, data: Uint32Array, from: number) => { expect([f, k]).toEqual([5, 6]); has.get(bound!)!.copy!.set(data.subarray(from, from + w * h), y * w); rows += h; } };
  return {
    properties: { get: (t: THREE.DataTexture) => { let p = has.get(t); if (!p) has.set(t, p = {}); return p; } }, getContext: () => gl,
    state: { bindTexture: (_k: number, tex: object) => { bound = [...has].find(([, p]) => p.__webglTexture === tex)![0]; }, pixelStorei() {} },
    /** What three.js does when it comes to a texture it does not know yet. */
    draw(t: THREE.DataTexture) { const p = this.properties.get(t); if (!p.__webglTexture) { expect(t.version).toBeGreaterThan(0); p.__webglTexture = {}; p.copy = new Uint32Array(t.image.data as unknown as Uint32Array); rows += t.image.height; } return p.copy!; },
    get rows() { return rows; }, forget() { has.clear(); },
  };
})();
/** The list as the card has it, once it is drawn. */
const sent = (m: THREE.BatchedMesh): number[] => { const s = m as unknown as Seen; return [...card.draw(s._indirectTexture).subarray(0, s._multiDrawCount)]; };
let seed = 7; const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const SHAPES = [new THREE.BoxGeometry(1, 3, 1), new THREE.SphereGeometry(0.7, 8, 6), new THREE.ConeGeometry(1.4, 5, 7)];
const pair = (n: number): [THREE.BatchedMesh, QuickBatch] => {
  const v = SHAPES.reduce((s, g) => s + g.getAttribute('position').count, 0), i = SHAPES.reduce((s, g) => s + g.index!.count, 0), mat = new THREE.MeshBasicMaterial(), a = new THREE.BatchedMesh(n, v, i, mat), b = new QuickBatch(n, v, i, mat);
  a.sortObjects = false; for (const m of [a, b]) for (const g of SHAPES) m.addGeometry(g);
  return [a, b];
};
const place = (): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(rnd() * 200 - 100, rnd() * 6, rnd() * 200 - 100), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd() * 6, 0)), new THREE.Vector3(0.5 + rnd(), 0.5 + rnd() * 2, 0.5 + rnd()));
const eye = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 160), sun = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 200);
const turn = (c: THREE.Camera): void => { c.position.set(rnd() * 120 - 60, 4 + rnd() * 30, rnd() * 120 - 60); c.lookAt(rnd() * 80 - 40, 0, rnd() * 80 - 40); c.updateMatrixWorld(true); };
const planes = { eye: new THREE.Frustum(), sun: new THREE.Frustum() };
type Hooks = { onBeforeRender(...a: unknown[]): void; onBeforeShadow(...a: unknown[]): void };
const see = (c: THREE.Camera, f: THREE.Frustum): THREE.Frustum => f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem);
/** One frame as WebGLRenderer goes about it: who is in the picture, then the shadow, then the picture. Null: not drawn at all. */
function frame(m: THREE.BatchedMesh): { shadow: number[][] | null; picture: number[][] | null } {
  const f = m as unknown as Hooks, inside = m.intersectsFrustum(see(eye, planes.eye)); let shadow: number[][] | null = null, picture: number[][] | null = null;
  if (m.intersectsFrustum(see(sun, planes.sun))) { f.onBeforeShadow(card, m, eye, sun, m.geometry, m.material, null); shadow = list(m); expect(sent(m)).toEqual(shadow.map((q) => q[2])); }
  if (inside) { f.onBeforeRender(card, null, eye, m.geometry, m.material, null); picture = list(m); expect(sent(m)).toEqual(picture.map((q) => q[2])); }
  return { shadow, picture };
}
/** three.js itself, without the test of the whole mesh. */
function plain(m: THREE.BatchedMesh): { shadow: number[][]; picture: number[][] } { const f = m as unknown as Hooks; f.onBeforeShadow({}, m, eye, sun, m.geometry, m.material, null); const shadow = list(m); f.onBeforeRender({}, null, eye, m.geometry, m.material, null); return { shadow, picture: list(m) }; }
/** What is nearer comes first (render/order.ts); who is in it does not change by that. */
const byWhom = (l: number[][]): number[][] => [...l].sort((p, q) => p[2]! - q[2]!);
const alike = (a: THREE.BatchedMesh, b: THREE.BatchedMesh): number => { const want = plain(a), got = frame(b); expect(byWhom(got.shadow ?? [])).toEqual(byWhom(want.shadow)); expect(byWhom(got.picture ?? [])).toEqual(byWhom(want.picture)); return want.picture.length; };

describe('a batch that knows where its things are', () => {
  it('leaves the textures of a material in their slots when its list changes between two batches', () => {
    // three.js sets the matrices and the list for every batch, but the material only for the first one that wears it.
    const slots = new Map<number, unknown>(), known = new Map<object, { __webglTexture?: object }>(), of = (t: object): { __webglTexture?: object } => { let p = known.get(t); if (!p) known.set(t, p = {}); return p; }; let active = 100, straight = 0;
    const bind = (t: unknown, slot = active): void => { if (slots.get(slot) !== t) { active = slot; slots.set(slot, t); } }, gl = { TEXTURE_2D: 1, RGBA: 2, FLOAT: 3, NONE: 0, RED_INTEGER: 5, UNSIGNED_INT: 6, TEXTURE0: 100, texSubImage2D() { straight++; } };
    const renderer = { properties: { get: of }, getContext: () => gl, state: { bindTexture: (_k: number, t: object, slot?: number) => bind(t, slot), pixelStorei() {} } }, paint = {}, other = {};
    const draw = (m: THREE.BatchedMesh, first: boolean): void => {
      m.intersectsFrustum(see(eye, planes.eye)); (m as unknown as Hooks).onBeforeRender(renderer, null, eye, m.geometry, m.material, null);
      const q = m as unknown as Seen & { _matricesTexture: THREE.DataTexture }; for (const [i, t] of [q._matricesTexture, q._indirectTexture].entries()) { of(t).__webglTexture ??= {}; bind(of(t).__webglTexture, 100 + i); }
      if (first) bind(paint, 102); expect(slots.get(102)).toBe(paint);
    };
    const all = Array.from({ length: 4 }, () => { const b = pair(40)[1]; for (let i = 0; i < 40; i++) b.setMatrixAt(b.addInstance(i % 3), place()); return b; });
    for (let round = 0; round < 12; round++) { turn(eye); bind(other, 102); all.forEach((b, i) => draw(b, i === 0)); }
    expect(straight).toBeGreaterThan(20);
  });
  it('draws what three.js would draw, whatever happens to the things', () => {
    const [a, b] = pair(300), ids: number[] = []; let drawn = 0;
    const all = (f: (m: THREE.BatchedMesh) => number | void): number => { const x = f(a), y = f(b); expect(y).toEqual(x); return x as number; };
    for (let step = 0; step < 400; step++) {
      const at = ids[Math.floor(rnd() * ids.length)], m = place(), g = Math.floor(rnd() * 3), what = rnd();
      if (ids.length < 200 || (what < 0.2 && ids.length < 300)) { const id = all((q) => q.addInstance(g)); all((q) => void q.setMatrixAt(id, m)); ids.push(id); }
      else if (what < 0.35) { all((q) => void q.deleteInstance(at!)); ids.splice(ids.indexOf(at!), 1); }
      else if (what < 0.5) { const on = rnd() < 0.5; all((q) => void q.setVisibleAt(at!, on)); }
      else if (what < 0.65) all((q) => void q.setGeometryIdAt(at!, g));
      else if (what < 0.8) all((q) => void q.setMatrixAt(at!, m));
      if (step % 7 === 0) turn(eye); if (step % 11 === 0) turn(sun);
      // First the shadow, then the picture, as in every frame.
      drawn += alike(a, b);
    }
    expect(drawn).toBeGreaterThan(400 * 10);
  });
  it('paints near things first, and says how near the nearest one is', () => {
    const [, b] = pair(300), at: THREE.Vector3[] = []; for (let i = 0; i < 300; i++) { const m = place(); b.setMatrixAt(b.addInstance(i % 3), m); at.push(new THREE.Vector3().setFromMatrixPosition(m)); }
    for (let round = 0; round < 20; round++) {
      turn(eye); b.intersectsFrustum(see(eye, planes.eye)); const nearest = b.nearest;
      (b as unknown as Hooks).onBeforeRender(card, null, eye, b.geometry, b.material, null);
      const far = list(b).map((q) => -at[q[2]!]!.clone().applyMatrix4(eye.matrixWorldInverse).z);
      // A step is as deep as a quarter of the way there, and the middle of a thing is up to six metres behind its front.
      let deepest = 0; for (const d of far) { expect(d).toBeGreaterThan(deepest * 0.8 - 9); deepest = Math.max(deepest, d); expect(d).toBeGreaterThan(nearest - 6); }
    }
  });
  it('grows without losing anybody', () => {
    const [a, b] = pair(20); for (let i = 0; i < 20; i++) { const m = place(); for (const q of [a, b]) q.setMatrixAt(q.addInstance(i % 3), m); }
    for (const q of [a, b]) q.setInstanceCount(60); for (let i = 0; i < 40; i++) { const m = place(); for (const q of [a, b]) q.setMatrixAt(q.addInstance(i % 3), m); }
    for (let i = 0; i < 20; i++) { turn(eye); alike(a, b); }
  });
  it('is not drawn at all when nothing of it is seen, neither in the picture nor in the shadow, and comes back when it is', () => {
    const [a, b] = pair(4); for (const q of [a, b]) q.setMatrixAt(q.addInstance(0), new THREE.Matrix4().makeTranslation(0, 1, 0));
    const at = (c: THREE.Camera, x: number, tx: number): void => { c.position.set(x, 5, 0.01); c.lookAt(tx, 1, 0); c.updateMatrixWorld(true); };
    // Only the sun sees it, only I do, nobody, both: in every order, also as the very first frame.
    for (const first of [[1, 0], [0, 1], [0, 0], [1, 1]]) {
      const [c, d] = pair(4); for (const q of [c, d]) q.setMatrixAt(q.addInstance(0), new THREE.Matrix4().makeTranslation(0, 1, 0));
      for (const [i, u] of [first, [1, 0], [0, 1], [0, 1], [0, 0], [1, 1], [1, 0], [1, 0], [0, 0], [1, 1]] as [number, number][]) { at(eye, i ? 20 : 300, i ? 0 : 600); at(sun, u ? 20 : 300, u ? 0 : 600); alike(c, d); expect(alike(c, d)).toBe(i); }
    }
    at(eye, 300, 600); at(sun, 300, 600); frame(b); expect(frame(b)).toEqual({ shadow: null, picture: null });
  });
  it('knows where it lies itself', () => {
    const [a, b] = pair(200); for (let i = 0; i < 200; i++) { const m = place(); for (const q of [a, b]) q.setMatrixAt(q.addInstance(i % 3), m); }
    for (const q of [a, b]) { q.position.set(30, 2, -20); q.rotation.y = 0.7; q.updateMatrixWorld(true); } let n = 0;
    for (let i = 0; i < 30; i++) { turn(eye); turn(sun); n += alike(a, b); } expect(n).toBeGreaterThan(100);
  });
  it('sends nothing to the card while nothing moves, and asks nothing of every single thing when it does', () => {
    const [a, b] = pair(3000); for (let i = 0; i < 3000; i++) { const m = place(); for (const q of [a, b]) q.setMatrixAt(q.addInstance(i % 3), m); }
    // By the second picture it knows which look is the sun's.
    turn(eye); turn(sun); frame(b); frame(b); let was = card.rows; for (let i = 0; i < 5; i++) frame(b); expect(card.rows).toBe(was);
    // One tree further along: only from there on. And a card that has lost its memory gets everything.
    b.setVisibleAt(list(b).at(-1)![2]!, false); was = card.rows; frame(b); expect(card.rows - was).toBeLessThan(4);
    b.setVisibleAt(5, false); card.forget(); frame(b); frame(b);
    // For every look three.js takes the matrix of every thing in hand and moves its ball there. Here that has been done when the thing was put down. Counted and not timed: a clock on a busy machine says anything.
    const f = a as unknown as Hooks, g = b as unknown as Hooks, hands = [vi.spyOn(THREE.Matrix4.prototype, 'fromArray'), vi.spyOn(THREE.Sphere.prototype, 'applyMatrix4')], count = (go: () => unknown): number => { for (const h of hands) h.mockClear(); go(); return hands.reduce((n, h) => n + h.mock.calls.length, 0); };
    turn(eye); turn(sun);
    const old = count(() => { f.onBeforeShadow({}, a, eye, sun, a.geometry, a.material, null); f.onBeforeRender({}, null, eye, a.geometry, a.material, null); });
    const quick = count(() => { b.intersectsFrustum(see(eye, planes.eye)); b.intersectsFrustum(see(sun, planes.sun)); g.onBeforeShadow(card, b, eye, sun, b.geometry, b.material, null); g.onBeforeRender(card, null, eye, b.geometry, b.material, null); });
    for (const h of hands) h.mockRestore();
    expect(old).toBeGreaterThan(6000); expect(quick).toBeLessThan(10);
  });

  it('throws the shadow of what stands further off with the plainer model, and draws the picture as before', () => {
    const [, b] = pair(60); for (let i = 0; i < 60; i++) { b.addInstance(1); b.setMatrixAt(i, new THREE.Matrix4().makeTranslation((i % 10) * 7 - 32, 0, Math.floor(i / 10) * 7 - 18)); } b.rougher.set(1, 0);
    eye.position.set(0, 30, 60); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(true); sun.position.set(0, 60, 1); sun.lookAt(0, 0, 0); sun.updateMatrixWorld(true);
    Object.assign(viewFocus, { on: true, x: 0, z: 0 }); frame(b); b.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-32, 0, -18)); const { shadow, picture } = frame(b); Object.assign(viewFocus, { on: false });
    const near = SHAPES[1]!.index!.count, plain = SHAPES[0]!.index!.count, far = (id: number): boolean => Math.hypot((id % 10) * 7 - 32, Math.floor(id / 10) * 7 - 18) > 14 + 0.7;
    expect(picture!.every((q) => q[1] === near)).toBe(true); expect(shadow!.length).toBeGreaterThan(30); for (const [, n, id] of shadow!) expect(n, `thing ${id}`).toBe(far(id!) ? plain : near);
  });
  it('does not take a very broad thing for a near one', () => {
    const [, b] = pair(2); for (const [i, x] of [-17, 24].entries()) { b.addInstance(1); b.setMatrixAt(i, new THREE.Matrix4().makeScale(20, 20, 20).setPosition(x, 0, 0)); } b.rougher.set(1, 0);
    sun.position.set(0, 60, 1); sun.lookAt(0, 0, 0); sun.updateMatrixWorld(true); Object.assign(viewFocus, { on: true, x: 0, z: 0 }); frame(b); /* Nothing has stirred since. */ const { shadow } = frame(b); Object.assign(viewFocus, { on: false });
    const count = (id: number): number | undefined => shadow!.find((q) => q[2] === id)?.[1]; expect(count(0)).toBe(SHAPES[1]!.index!.count); expect(count(1)).toBe(SHAPES[0]!.index!.count);
  });

  describe('drawing equal things together', () => {
    type Call = [starts: Int32Array, counts: Int32Array, many: Int32Array | null, n: number];
    /** The browser's side: what it is asked to draw, thing by thing, found the way the shader finds it. */
    const teach = (): { calls: Call[]; corners: number; ask(m: THREE.BatchedMesh): number[][] } => {
      const out = { calls: [] as Call[], corners: 0, ask(m: THREE.BatchedMesh): number[][] {
        const s = m as unknown as Seen, { data, width, height } = s._indirectTexture.image as unknown as { data: Uint32Array; width: number; height: number }; out.calls.length = 0;
        multi.multiDrawElementsWEBGL(4, s._multiDrawCounts, 0, 5125, s._multiDrawStarts, 0, s._multiDrawCount);
        const [starts, counts, many, n] = out.calls[0]!, things: number[][] = [];
        for (let call = 0; call < n; call++) for (let i = 0; i < (many ? many[call]! : 1); i++) things.push([starts[call]!, counts[call]!, data[data[(width * height) / 2 + call]! + i]!]);
        return things;
      } };
      const multi = {
        multiDrawElementsWEBGL: (_m: number, counts: Int32Array, _a: number, _t: number, starts: Int32Array, _b: number, n: number) => { out.calls.push([starts, counts, null, n]); },
        multiDrawElementsInstancedWEBGL: (_m: number, counts: Int32Array, _a: number, _t: number, starts: Int32Array, _b: number, many: Int32Array, _c: number, n: number) => { out.calls.push([starts, counts, many, n]); },
      };
      drawTogether(multi, (n) => { out.corners += n; }); return out;
    };
    afterEach(() => { together.on = false; });
    const show = (m: THREE.BatchedMesh): void => { m.intersectsFrustum(see(eye, planes.eye)); (m as unknown as Hooks).onBeforeRender(card, null, eye, m.geometry, m.material, null); };

    it('draws every thing once with its own shape, in far fewer calls, and tells how many corners that were', () => {
      const [a, b] = pair(300), browser = teach(); for (let i = 0; i < 300; i++) { const m = place(); for (const q of [a, b]) q.setMatrixAt(q.addInstance(i % 3), m); }
      let most = 0;
      for (let round = 0; round < 40; round++) {
        turn(eye); const want = plain(a).picture; show(b); browser.corners = 0; const got = browser.ask(b);
        expect(byWhom(got)).toEqual(byWhom(want)); most = Math.max(most, want.length);
        // Three shapes, three stretches.
        expect(browser.calls[0]![3]).toBeLessThanOrEqual(9);
        const drawn = want.reduce((n, q) => n + q[1]!, 0), known = Array.from({ length: browser.calls[0]![3] }, (_, i) => browser.calls[0]![1][i]!).reduce((n, c) => n + c, 0); expect(known + browser.corners).toBe(drawn);
      }
      expect(most).toBeGreaterThan(60);
    });
    it('still paints what is near before what is far', () => {
      const [, b] = pair(300), browser = teach(), at: THREE.Vector3[] = []; for (let i = 0; i < 300; i++) { const m = place(); b.setMatrixAt(b.addInstance(i % 3), m); at.push(new THREE.Vector3().setFromMatrixPosition(m)); }
      for (let round = 0; round < 20; round++) {
        turn(eye); show(b); const far = browser.ask(b).map((q) => -at[q[2]!]!.clone().applyMatrix4(eye.matrixWorldInverse).z);
        // Whoever stands beyond the second stretch never comes before anybody in the first: a thing is up to six metres deep.
        const first = far.findIndex((d) => d > 45 + 14), last = far.findLastIndex((d) => d < 14 - 2); if (first >= 0 && last >= 0) expect(last).toBeLessThan(first);
      }
    });
    it('goes on thing by thing in a browser that cannot do it, and lets lists alone that are not a batch\'s', () => {
      const old = vi.fn(); drawTogether({ multiDrawElementsWEBGL: old }, () => {}); expect(together.on).toBe(false); drawTogether(null, () => {}); expect(together.on).toBe(false);
      const [, b] = pair(30); for (let i = 0; i < 30; i++) b.setMatrixAt(b.addInstance(0), new THREE.Matrix4().makeTranslation(i - 15, 0, 0)); eye.position.set(0, 4, 40); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(true); show(b); expect(list(b).length).toBeGreaterThan(20);
      const plainly = vi.fn(), multi = { multiDrawElementsWEBGL: plainly, multiDrawElementsInstancedWEBGL: vi.fn() }; drawTogether(multi, () => {}); multi.multiDrawElementsWEBGL(4, new Int32Array(1), 0, 5125, new Int32Array(1), 0, 1); expect(plainly).toHaveBeenCalledOnce();
    });
  });

  describe('with a plain shape for further off', () => {
    const FULL = SHAPES[1]!.index!.count, PLAIN = SHAPES[2]!.index!.count, LOD = 40, HIDE = 100;
    /** How much of its pixels each shape of the one thing has, as the shader reads it: 0 to 1 from below, or the rest from above. */
    const parts = (b: QuickBatch): { full: [number, number] | null; plain: [number, number] | null } => {
      const { picture } = frame(b), of = (n: number): [number, number] | null => { const q = picture?.find((x) => x[1] === n); if (!q) return null; const c = q[2]! >>> 24, s = (c & 127) / 127; expect(q[2]! & NUMBER).toBe(0); return c === 0 ? [0, 1] : c > 127 ? [s, 1] : [0, s]; };
      expect((picture ?? []).length).toBeLessThan(3); return { full: of(FULL), plain: of(PLAIN) };
    };
    const one = (late = false): QuickBatch => { const [, b] = pair(4); b.setMatrixAt(b.addInstance(2), new THREE.Matrix4()); b.setRange(0, 1, 2, LOD, HIDE, late); return b; };
    /** The camera stays, only the eye goes by which it is chosen: so nothing but the choice can change. */
    const from = (d: number): void => { Object.assign(sight, { x: d, y: 0, z: 0 }); };
    eye.position.set(0, 4, 20); eye.lookAt(0, 1, 0); eye.updateMatrixWorld(true);

    it('is in full close by, plain further off and gone in the end, and while it turns one of the two is always whole', () => {
      eye.position.set(0, 4, 20); eye.lookAt(0, 1, 0); eye.updateMatrixWorld(true); sight.covered = false; const b = one(); let mixed = 0, going = 0;
      // At a horse's pace out and back again.
      for (const out of [true, false]) for (let m = 0; m < 120; m += 0.18) {
        const d = out ? m : 120 - m; from(d); sight.now += 0.18 / 10.6; const { full, plain } = parts(b), slack = TURN_S * 10.6 + 0.4;
        if (out ? d < LOD : d < LOD - giveWay(LOD) - slack) { expect(full).toEqual([0, 1]); expect(plain).toBeNull(); }
        else if (full && plain) { mixed++; expect(Math.max(full[1], plain[1])).toBe(1); expect(full[1] + plain[1]).toBeGreaterThan(1); expect(out ? d - LOD : LOD - giveWay(LOD) - d).toBeLessThan(slack); }
        else if (d > (out ? LOD + slack : LOD - giveWay(LOD)) && d <= HIDE - goAway(HIDE)) { expect(full).toBeNull(); expect(plain).toEqual([0, 1]); }
        else if (d > HIDE - goAway(HIDE) && d < HIDE && plain) { going++; expect(full).toBeNull(); expect(plain[1]).toBeCloseTo((HIDE - d) / goAway(HIDE), 1); }
        else if (d >= HIDE) { expect(full).toBeNull(); expect(plain).toBeNull(); }
      }
      expect(mixed).toBeGreaterThan(100); expect(going).toBeGreaterThan(150);
    });
    it('is whole wherever somebody stops, and right at once for whoever turns round to it', () => {
      sight.covered = false;
      for (let d = 1; d <= HIDE - goAway(HIDE); d += 1.3) { const b = one(); from(d - 5); parts(b); from(d); parts(b); sight.now += TURN_S + 0.01; const { full, plain } = parts(b); expect([full, plain].filter((p) => p?.[1] === 1), `${d} m`).toHaveLength(1); expect(full && plain).toBeNull(); }
      // Seen from far off, then from close by, and in between it was behind him.
      const b = one(); from(80); parts(b); eye.lookAt(0, 4, 400); eye.updateMatrixWorld(true); from(60); sight.now += 1; frame(b); from(10); sight.now += 1; frame(b); eye.lookAt(0, 1, 0); eye.updateMatrixWorld(true); expect(parts(b)).toEqual({ full: [0, 1], plain: null });
    });
    it('never changes much in one step of a horse, whichever way it goes, not even if he turns back halfway', () => {
      sight.covered = false; const b = one(), share = (p: [number, number] | null): number => (p ? p[1] - p[0] : 0); let was: number[] | null = null; const step = (d: number): void => { from(d); sight.now += 0.18 / 10.6; const p = parts(b), now = [share(p.full), share(p.plain)]; if (was) for (const k of [0, 1]) expect(Math.abs(now[k]! - was[k]!), `${d} m`).toBeLessThan(0.08); was = now; };
      for (let d = 0; d < 46; d += 0.18) step(d); for (let d = 46; d > 24; d -= 0.18) step(d); for (let d = 24; d < 120; d += 0.18) step(d);
    });
    it('comes up if it comes late, and is there at once if nobody was looking', () => {
      from(10); expect(parts(one()).full).toEqual([0, 1]);
      const b = one(true); expect(parts(b).full).toBeNull(); sight.now += COMES_S / 2; expect(parts(b).full![1]).toBeCloseTo(0.5, 1); sight.now += COMES_S; expect(parts(b).full).toEqual([0, 1]);
      // And it does not come up again because somebody asks for other distances.
      b.setRange(0, 1, 2, LOD, HIDE * 2, true); expect(parts(b).full).toEqual([0, 1]);
    });
    it('is gone at once where it is told not to be seen at all, and shares nothing if it has one shape', () => {
      from(10); const b = one(); b.setRange(0, 1, 2, LOD, -1); expect(parts(b)).toEqual({ full: null, plain: null });
      const [, c] = pair(4); c.setMatrixAt(c.addInstance(1), new THREE.Matrix4()); from(500); expect(parts(c).full).toEqual([0, 1]); from(0);
    });
  });
});

import * as THREE from 'three';
import { sendRows, type Card } from '../../straight.ts';
import { FAR_LAYER } from '../../materials/sunShade.ts';
import { seenBy } from '../quickBatch.ts';

/**
 * All the cards of a wood in one call. Two hundred squares used to be two hundred meshes, and sixty of them a picture had to be asked for one after
 * the other. Now their numbers lie in textures, in pieces of so many cards wherever there is room, and for every picture a short list says which
 * pieces are in sight, the nearest first: so what stands behind a tree is still not painted for nothing. Who is planted sends his own few rows and no more.
 */
const PIECE = 64, ACROSS = 16, WIDTH = PIECE * ACROSS, LIST = 64;
/** Instead of `attribute`: put FETCH in front of whatever reads aAt, aWhat and aFoot. */
export const POOL_PARS = /* glsl */`
uniform highp sampler2D uCardAt, uCardWhat, uCardFoot;
uniform highp usampler2D uCardList;
`;
export const POOL_FETCH = /* glsl */`
int piece_ = int( texelFetch( uCardList, ivec2( ( gl_InstanceID >> 6 ) & ${LIST - 1}, gl_InstanceID >> 12 ), 0 ).r ), one_ = gl_InstanceID & ${PIECE - 1};
ivec2 card_ = ivec2( ( ( piece_ & ${ACROSS - 1} ) << 6 ) | one_, piece_ >> 4 );
vec4 aAt = texelFetch( uCardAt, card_, 0 ), aWhat = floor( texelFetch( uCardWhat, card_, 0 ) * 255.0 + 0.5 );
#ifdef GROVES
vec2 aFoot = texelFetch( uCardFoot, card_, 0 ).rg;
#endif
`;
/** What belongs together and is seen or not seen together. */
export interface Patch { readonly pieces: number[]; count: number; readonly ball: THREE.Sphere; shown: boolean }
export const newPatch = (): Patch => ({ pieces: [], count: 0, ball: new THREE.Sphere(), shown: false });

export interface CardPool {
  readonly mesh: THREE.Mesh;
  readonly uniforms: Record<'uCardAt' | 'uCardWhat' | 'uCardFoot' | 'uCardList', { value: THREE.DataTexture | null }>;
  /** The same for its shadow, with a list of its own: what the sun sees is not what we see. */
  readonly shadowUniforms: CardPool['uniforms'];
  /** Everything about it anew; the first `count` of each. */
  put(p: Patch, count: number, at: Float32Array, what: Uint8Array, foot: Float32Array | null): void;
  /** Only what the cards show. */
  paint(p: Patch, what: Uint8Array): void;
  drop(p: Patch): void;
  /** For tests: how many pieces the list has now, and how many rows went to the card so far. */
  readonly stats: { listed: number; rows: number };
  dispose(): void;
}
interface Sheet { data: Float32Array | Uint8Array; tex: THREE.DataTexture; each: number; dirty: Uint8Array }

/** `room`: for so many cards to begin with; it grows by itself. `feet`: whether they have heights for further off. */
export function createCardPool(material: THREE.Material, quad: THREE.BufferGeometry, room: number, feet: boolean): CardPool {
  let rows = Math.max(1, Math.ceil(room / WIDTH));
  const uniforms: CardPool['uniforms'] = { uCardAt: { value: null }, uCardWhat: { value: null }, uCardFoot: { value: null }, uCardList: { value: null } }, stats = { listed: 0, rows: 0 };
  const sheet = (each: number, bytes: boolean, had?: Sheet): Sheet => {
    const data = bytes ? new Uint8Array(rows * WIDTH * each) : new Float32Array(rows * WIDTH * each); if (had) data.set(had.data as never);
    const tex = new THREE.DataTexture(data as never, WIDTH, rows, each === 2 ? THREE.RGFormat : THREE.RGBAFormat, bytes ? THREE.UnsignedByteType : THREE.FloatType); tex.needsUpdate = true; had?.tex.dispose();
    return { data, tex, each, dirty: new Uint8Array(rows) };
  };
  let at = sheet(4, false), what = sheet(4, true), foot = feet ? sheet(2, false) : null;
  const listing = (): { list: Uint32Array; tex: THREE.DataTexture } => { const list = new Uint32Array(LIST * LIST), tex = new THREE.DataTexture(list, LIST, LIST, THREE.RedIntegerFormat, THREE.UnsignedIntType); tex.needsUpdate = true; return { list, tex }; }, lists = listing(), darks = listing();
  const wear = (): void => { uniforms.uCardAt.value = at.tex; uniforms.uCardWhat.value = what.tex; uniforms.uCardFoot.value = foot?.tex ?? null; }; uniforms.uCardList.value = lists.tex; const shadowUniforms: CardPool['uniforms'] = { ...uniforms, uCardList: { value: darks.tex } }; wear();
  /** Free pieces, the lowest at the end: so what is planted at the same time lies in the same rows. */
  const free: number[] = []; const add = (from: number, to: number): void => { for (let i = to - 1; i >= from; i--) free.push(i); }; add(0, rows * ACROSS);
  const grow = (): void => { const was = rows; rows *= 2; at = sheet(4, false, at); what = sheet(4, true, what); if (foot) foot = sheet(2, false, foot); add(was * ACROSS, rows * ACROSS); wear(); };

  const patches = new Set<Patch>(), near: Patch[] = [], far = new Float64Array(4096), geo = new THREE.InstancedBufferGeometry(), mesh = new THREE.Mesh(geo, material);
  geo.setIndex(quad.index); for (const [k, a] of Object.entries(quad.attributes)) geo.setAttribute(k, a); geo.instanceCount = 0;
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = false; mesh.visible = false;

  const copy = (to: Sheet, p: Patch, from: ArrayLike<number>, count: number): void => {
    for (const [k, piece] of p.pieces.entries()) { const o = piece * PIECE * to.each, a = k * PIECE * to.each, n = Math.min(PIECE, count - k * PIECE) * to.each; for (let i = 0; i < n; i++) to.data[o + i] = from[a + i]!; to.dirty[Math.floor(piece / ACROSS)] = 1; }
  };
  const paint = (p: Patch, w: Uint8Array): void => {
    copy(what, p, w, p.count);
    // The rest of the last piece shows nothing (255: there is no such picture).
    if (p.pieces.length) { const o = p.pieces.at(-1)! * PIECE * 4; for (let i = p.count - (p.pieces.length - 1) * PIECE; i < PIECE; i++) what.data[o + i * 4] = 255; }
  };
  const drop = (p: Patch): void => { for (let i = p.pieces.length - 1; i >= 0; i--) free.push(p.pieces[i]!); p.pieces.length = p.count = 0; p.shown = false; patches.delete(p); mesh.visible = patches.size > 0; };

  /** The rows that are new, run by run; a sheet the card does not have yet goes there as a whole. */
  const send = (card: Card, s: Sheet): void => {
    for (let r = 0; r < s.dirty.length; r++) { if (!s.dirty[r]) continue; let n = 1; while (s.dirty[r + n]) n++; if (!sendRows(card, s.tex, r, n)) { s.tex.needsUpdate = true; s.dirty.fill(0); return; } s.dirty.fill(0, r, r + n); stats.rows += n; r += n; }
  };
  /** What this camera sees goes into this list, the nearest first. */
  const show = (card: Card, camera: THREE.Camera, { list, tex }: ReturnType<typeof listing>): void => {
    send(card, at); send(card, what); if (foot) send(card, foot);
    const sees = seenBy(camera), e = camera.matrixWorld.elements; near.length = 0;
    for (const p of patches) {
      if (!p.shown || !sees.intersectsSphere(p.ball)) continue;
      const c = p.ball.center, d = (c.x - e[12]!) ** 2 + (c.z - e[14]!) ** 2; let i = near.length; near.push(p);
      while (i > 0 && far[i - 1]! > d) { near[i] = near[i - 1]!; far[i] = far[i - 1]!; i--; } near[i] = p; far[i] = d;
    }
    let n = 0, other = false; for (const p of near) for (const piece of p.pieces) { if (n >= list.length) break; if (list[n] !== piece) { list[n] = piece; other = true; } n++; }
    if (other && !sendRows(card, tex, 0, Math.ceil(n / LIST))) tex.needsUpdate = true;
    geo.instanceCount = n * PIECE; stats.listed = n;
  };
  mesh.onBeforeRender = (card, _s, camera) => { show(card as unknown as Card, camera, lists); };
  // Round the player there are whole trees, and no card throws a shadow there.
  mesh.onBeforeShadow = (card, _o, _c, sun) => { if (sun.layers.isEnabled(FAR_LAYER)) show(card as unknown as Card, sun, darks); else geo.instanceCount = 0; };
  return {
    mesh, uniforms, shadowUniforms, stats, drop, paint,
    put(p, count, a, w, f) {
      const need = Math.ceil(count / PIECE);
      while (p.pieces.length > need) free.push(p.pieces.pop()!);
      while (p.pieces.length < need) { if (!free.length) grow(); p.pieces.push(free.pop()!); }
      p.count = count; copy(at, p, a, count); if (foot && f) copy(foot, p, f, count); paint(p, w);
      if (count) patches.add(p); else patches.delete(p); mesh.visible = patches.size > 0;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); at.tex.dispose(); what.tex.dispose(); foot?.tex.dispose(); lists.tex.dispose(); darks.tex.dispose(); patches.clear(); },
  };
}

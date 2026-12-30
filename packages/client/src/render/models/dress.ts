import * as THREE from 'three';
import { modelRig, type ModelRig } from './bones.ts';
import { shownOf, type ArtIndex, type MaskChannel } from './format.ts';
import { PALETTE_ROWS, sew } from './sew.ts';
import { art, bundle, forgetBundle, NoRoom, pages, skinReady } from './store.ts';

/**
 * Who is dressed, who is to be, and who has to give up his place. A body with all it has on is fetched when somebody is about to be seen (`ask`), or
 * ahead of time when one comes into the country it lives in, and stays as long as there is room: the book of pictures (book.ts) has so many pages and
 * no more. Of those nobody wears at the moment, the one that has not been seen for longest goes first.
 */
export interface Dressed {
  readonly key: string; readonly rig: ModelRig;
  /** Whose joints they are, and which set of moves moves them. */
  readonly skeleton: string; readonly moves: string;
  /** From near to far. */
  readonly levels: readonly THREE.BufferGeometry[];
  readonly skins: readonly string[];
  readonly triangles: number; readonly tall: number;
}
/** What lies in the store for him. */
interface Needs { readonly skins: readonly string[]; readonly files: readonly string[] }
interface Kept extends Dressed, Needs { users: number; last: number }
/** Colours somebody picked: skin, hair, cloth … (the words of the delivery) → #rrggbb. */
export type Picked = Readonly<Record<string, string>>;

/** Two at a time: whoever is nearest is not to wait for ten others. Bodies nobody wears, at most, however much room there is in the book. */
const AT_ONCE = 2, SPARE = 40;
/** `far` of whoever is only expected: behind everybody one can see. */
export const EXPECTED = 1e4;
/** Not asked for again so soon, ms: there was no room; it could not be read. */
const FULL_MS = 4000, BROKEN_MS = 60_000;
const rigs = new Map<string, ModelRig>(), made = new Map<string, Kept>(), coming = new Map<string, Needs & { far: number; done: Promise<Dressed | null> }>(), later = new Map<string, { until: number; seen: boolean }>();
const asks = new Map<string, { worn: readonly string[]; far: number }>(), gone: ((d: Dressed) => void)[] = [];
const now = (): number => performance.now(), keyOf = (worn: readonly string[]): string => worn.join('+');
const rigFor = (index: ArtIndex, name: string): ModelRig => { let r = rigs.get(name); if (!r) rigs.set(name, (r = modelRig(index.skeletons[name]!))); return r; };
/** Whoever has been there since then came with the country one is in, and does not give way to somebody who is only expected. */
let arrived = 0, busy = 0;

/** What is ready, or null; then `dress` or `ask` fetches it. */
export const dressed = (worn: readonly string[]): Dressed | null => made.get(keyOf(worn)) ?? null;
/** Somebody wears it now. The answer gives it back. */
export function hold(d: Dressed): () => void {
  const k = d as Kept; let held = true; k.users++;
  return () => { if (held) { held = false; k.users--; k.last = now(); } };
}
/** Called with whoever is gone for good. */
export const onGone = (f: (d: Dressed) => void): void => { gone.push(f); };
export const wears = (is: (d: Dressed) => boolean): boolean => { for (const d of made.values()) if (is(d)) return true; return false; };

/** Whoever has not been seen for longest, and not after `before`, goes. False: there is nobody. */
function giveUp(before: number): boolean {
  let d: Kept | null = null; for (const k of made.values()) if (k.users === 0 && k.last < before && (!d || k.last < d.last)) d = k;
  if (!d) return false;
  made.delete(d.key); for (const g of d.levels) g.dispose();
  const still = new Set([...made.values(), ...coming.values()].flatMap((k) => [...k.skins, ...k.files]));
  for (const s of d.skins) if (!still.has(s)) pages().drop(s);
  for (const f of d.files) if (!still.has(f)) forgetBundle(f);
  for (const f of gone) f(d);
  return true;
}

/** Fetches what is needed and puts it together. Null: there are no models, or one of these is not among them, or there is no room. `far`: as in `ask`. */
export function dress(worn: readonly string[], far = 0): Promise<Dressed | null> {
  const key = keyOf(worn), index = art(), there = made.get(key); if (there) return Promise.resolve(there);
  if (!index || worn.length === 0 || !worn.every((id) => index.pieces[id])) return Promise.resolve(null);
  const on = coming.get(key), before = far >= EXPECTED ? arrived : Infinity; if (on) { on.far = Math.min(on.far, far); return on.done; }
  const shown = shownOf(index, worn), pieces = shown.map(({ id }) => index.pieces[id]!), body = pieces.filter((p) => p.kind !== 'weapon'), skeleton = (body[0] ?? pieces[0]!).skeleton, moves = pieces.find((p) => p.moves)?.moves ?? 'human';
  const skins = [...new Set(pieces.flatMap((p) => p.levels.map((l) => l.skin)))], files = [...new Set([...pieces.map((p) => p.file), ...Object.values(index.moves[moves]?.clips ?? {}).map((c) => c.file)])];
  const done = (async (): Promise<Dressed | null> => {
    if (body.some((p) => p.skeleton !== skeleton)) throw new Error('its pieces were made for different bodies');
    await Promise.all([...files.map(bundle), ...skins.map((id) => skinReady(id, () => giveUp(before)))]); await pages().ready(skins);
    const rig = rigFor(index, skeleton), levels: THREE.BufferGeometry[] = [];
    // One at a time, and a picture in between: nobody is to feel it.
    for (let l = 0; l < Math.max(...pieces.map((p) => p.levels.length)); l++) { levels.push(sew(key, index, shown, skins, rig, l, (id) => pages().at(id))); await new Promise((r) => { setTimeout(r, 0); }); }
    const d: Kept = { key, rig, skeleton, moves, levels, skins, files, triangles: levels[0]!.index!.count / 3, tall: levels[0]!.boundingBox!.max.y, users: 0, last: now() };
    made.set(key, d); if (made.size > SPARE) { let idle = 0; for (const k of made.values()) if (k.users === 0) idle++; if (idle > SPARE) giveUp(now() - 1000); }
    return d;
  })().catch((e: unknown) => {
    later.set(key, { until: now() + (e instanceof NoRoom ? FULL_MS : BROKEN_MS), seen: before === Infinity }); if (!(e instanceof NoRoom)) console.warn('[art]', key, e);
    return null;
  }).finally(() => { coming.delete(key); if (!made.has(key)) { const still = new Set([...made.values(), ...coming.values()].flatMap((k) => k.skins)); for (const s of skins) if (!still.has(s)) pages().drop(s); } });
  coming.set(key, { skins, files, far, done });
  return done;
}

/** True: he is here. Else he is fetched, those nearest first. `far`: metres, or EXPECTED and more. Cheap: may be asked again and again. */
export function ask(worn: readonly string[], far: number): boolean {
  const key = keyOf(worn), d = made.get(key); if (d) { d.last = now(); return true; }
  const c = coming.get(key); if (c) { c.far = Math.min(c.far, far); return false; }
  const l = later.get(key); if (l && l.until > now() && (l.seen || far >= EXPECTED)) return false;
  const a = asks.get(key); if (a) a.far = Math.min(a.far, far); else asks.set(key, { worn, far });
  work();
  return false;
}
function work(): void {
  while (busy < AT_ONCE && asks.size > 0) {
    let key = '', best: { worn: readonly string[]; far: number } | null = null; for (const [k, a] of asks) if (!best || a.far < best.far) { key = k; best = a; }
    asks.delete(key); busy++;
    void dress(best!.worn, best!.far).finally(() => { busy--; work(); });
  }
}
/** Everybody who lives in the country one has come to, those near by first. Whoever is still expected from the last one is not any more. */
export function expect(all: readonly (readonly string[])[]): void {
  arrived = now(); for (const [k, a] of asks) if (a.far >= EXPECTED) asks.delete(k);
  all.forEach((worn, i) => ask(worn, EXPECTED + i));
}
/** Is he on his way? */
export const isComing = (worn: readonly string[]): boolean => asks.has(keyOf(worn)) || coming.has(keyOf(worn));
/** Somebody one can see is waited for. */
export const waiting = (): boolean => { for (const a of asks.values()) if (a.far < EXPECTED) return true; for (const c of coming.values()) if (c.far < EXPECTED) return true; return false; };
/** For whoever looks after it: bodies here, on their way, and what their corners take, bytes. */
export function dressStats(): { here: number; worn: number; coming: number; bytes: number } {
  let worn = 0, bytes = 0; for (const d of made.values()) { if (d.users > 0) worn++; for (const g of d.levels) { bytes += g.index!.array.byteLength; for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; } }
  return { here: made.size, worn, coming: asks.size + coming.size, bytes };
}

/** `keeps`: whatever is lighter than that (0..1, linear light) keeps its own colour under a tint: horns, teeth, claws. `shade`: how light the rest is, 1 as painted. */
export interface Coat { readonly keeps?: number; readonly shade?: number }
const CHANNELS: readonly MaskChannel[] = ['R', 'G', 'B', 'A'], colour = new THREE.Color();
/**
 * Columns of a skin's sixteen numbers: what its first, second, third and fourth colour is multiplied with; behind the first, 1 if it glows instead, behind the second, 1 if the first is laid over grey.
 * The first sixteen are for all of it: a tint and how much of it, and a hue for whatever glows on it, 1 behind it if there is one.
 */
export function paletteOf(d: Dressed, picked: Picked = {}, tint?: readonly [hex: string, k: number], light?: string, coat: Coat = {}): Float32Array {
  const index = art()!, out = new Float32Array((PALETTE_ROWS + d.skins.length) * 16);
  // A tint of more than all of it bleaches, one below nothing darkens: the same as `shade`, said shorter.
  if (tint) { const k = tint[1]; colour.set(tint[0]); out.set([colour.r, colour.g, colour.b, k < 0 ? 1 : Math.min(1, k)]); out.set([coat.keeps ?? 0, coat.shade ?? (k > 1 ? k : k < 0 ? -k : 1)], 8); }
  if (light) { colour.set(light); const most = Math.max(colour.r, colour.g, colour.b, 0.01); out.set([colour.r / most, colour.g / most, colour.b / most, 1], 4); }
  d.skins.forEach((id, i) => {
    const s = index.skins[id]!, o = (PALETTE_ROWS + i) * 16, plain = colour.setRGB(s.neutral, s.neutral, s.neutral, THREE.SRGBColorSpace).r;
    CHANNELS.forEach((c, k) => { const w = s.colours[c]; if (!w) { out.set([1, 1, 1], o + k * 4); return; } colour.set(picked[w.what] ?? w.usual); out.set([colour.r / plain, colour.g / plain, colour.b / plain], o + k * 4); });
    out[o + 3] = s.glow ? 1 : 0;
    // Cloth may have come in a colour of its own; whoever picks another one wants that one, and not the two on top of each other.
    if (s.colours.R?.what === 'cloth' && picked.cloth) out[o + 7] = 1;
  });
  return out;
}

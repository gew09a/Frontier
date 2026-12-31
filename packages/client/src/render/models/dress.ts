import * as THREE from 'three';
import { modelRig, type ModelRig } from './bones.ts';
import { diary } from './diary.ts';
import { shownOf, type ArtIndex, type MaskChannel } from './format.ts';
import { gripOf, type Grip } from './hands.ts';
import { oldArm } from './oldArms.ts';
import { pace } from './pace.ts';
import { PALETTE_ROWS, sew, type Row } from './sew.ts';
import { art, bundle, cornersOf, forgetBundle, NoRoom, pages, skinReady } from './store.ts';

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
  /** Whose colours stand behind the bones, one after the other. */
  readonly rows: readonly Row[];
  /** How he holds what he has in his hands. */
  readonly grip: Grip;
  /** Of the bow in his hand (Piece.pull). */
  readonly pull?: readonly number[] | undefined;
  readonly triangles: number; readonly tall: number;
}
/** What lies in the store for him. */
interface Needs { readonly skins: readonly string[]; readonly files: readonly string[] }
interface Kept extends Dressed, Needs { users: number; last: number; /** When somebody one can see last looked whether it is here. */ wanted: number }
/** Colours somebody picked: skin, hair, cloth … (the words of the delivery) → #rrggbb. */
export type Picked = Readonly<Record<string, string>>;

/** Three at a time where pictures are quick (pace.ts): whoever is nearest is not to wait for ten others. Behind the loading screen nobody is waiting for the nearest, but for all of them. Bodies nobody wears, at most, however much room there is in the book. */
const AT_ONCE = 3, HURRIED = 8, SPARE = 40;
/** Somebody who has asked for a body looks for it that often, ms: until then nobody takes it from him, or two of them would take turns. */
const WANTED_MS = 1500;
/** `far` of whoever is only expected: behind everybody one can see. */
export const EXPECTED = 1e4;
/** Not asked for again so soon, ms: there was no room; it could not be read. */
const FULL_MS = 4000, BROKEN_MS = 60_000;
const rigs = new Map<string, ModelRig>(), made = new Map<string, Kept>(), coming = new Map<string, Needs & { far: number; done: Promise<Dressed | null> }>(), later = new Map<string, { until: number; seen: boolean }>();
const asks = new Map<string, { worn: readonly string[]; far: number }>(), gone: ((d: Dressed) => void)[] = [];
const now = (): number => performance.now(), keyOf = (worn: readonly string[]): string => worn.join('+');
const rigFor = (index: ArtIndex, name: string): ModelRig => { let r = rigs.get(name); if (!r) rigs.set(name, (r = modelRig(index.skeletons[name]!))); return r; };
/** Whoever has been there since then came with the country one is in, and does not give way to somebody who is only expected. */
let arrived = 0, moved = -Infinity, busy = 0, most = AT_ONCE;
/** Nobody sees the world yet. */
export function hurry(on: boolean): void { const next = on ? HURRIED : AT_ONCE; if (next !== most) { most = next; pace.hurry(on); work(); } }

/** What is ready, or null; then `dress` or `ask` fetches it. */
export const dressed = (worn: readonly string[]): Dressed | null => made.get(keyOf(worn)) ?? null;
/** Somebody wears it now. The answer gives it back. */
export function hold(d: Dressed): () => void {
  const k = d as Kept; let held = true; k.users++; diary.note(k.key, 'worn');
  return () => { if (held) { held = false; k.users--; k.last = now(); } };
}
/** Called with whoever is gone for good. */
export const onGone = (f: (d: Dressed) => void): void => { gone.push(f); };
export const wears = (is: (d: Dressed) => boolean): boolean => { for (const d of made.values()) if (is(d)) return true; return false; };

/** Whoever has not been seen for longest, and not after `before`, goes, unless somebody is just about to put it on. False: there is nobody. */
function giveUp(before: number): boolean {
  const looked = now() - Math.max(WANTED_MS, pace.picture * 4);
  let d: Kept | null = null; for (const k of made.values()) if (k.users === 0 && k.last < before && k.wanted < looked && (!d || k.last < d.last)) d = k;
  if (!d) return false;
  made.delete(d.key); diary.note(d.key, 'gone'); for (const g of d.levels) g.dispose();
  const still = new Set([...made.values(), ...coming.values()].flatMap((k) => [...k.skins, ...k.files]));
  for (const s of d.skins) if (!still.has(s)) pages().drop(s);
  for (const f of d.files) if (!still.has(f)) forgetBundle(f);
  for (const f of gone) f(d);
  return true;
}

/**
 * What somebody has on, as words: `worn_sword`, the id of a piece. `worn_sword@back_weapon`: on the back and not in the hand. `blood_levy@bare`: without what he usually holds. `human_m_upper_arms@shown`: also under a shirt that says it hides them. `quiver_iron_back@over`: over a cloak. `=mainhand/axe_plain/iron`: one of ours (oldArms.ts). `town_guard_chest~2`: in the second of
 * the coats of colours he brings along (cast/index.ts), so that every piece can be dyed by itself.
 */
export interface Worn { readonly id: string; readonly grip?: string; readonly coat: number }
export function wornOf(word: string): Worn { const m = /^([^@~]+)(?:@(\w+))?(?:~(\d+))?$/.exec(word); return { id: m?.[1] ?? word, ...(m?.[2] ? { grip: m[2] } : {}), coat: Number(m?.[3] ?? 0) }; }

/** Fetches what is needed and puts it together. Null: there are no models, or one of these is not among them, or there is no room. `far`: as in `ask`. */
export function dress(worn: readonly string[], far = 0): Promise<Dressed | null> {
  const key = keyOf(worn), index = art(), there = made.get(key); if (there) return Promise.resolve(there);
  const all = worn.map(wornOf); for (const { id } of all) if (id.startsWith('=')) oldArm(id.slice(1));
  if (!index || all.length === 0 || !all.every(({ id }) => index.pieces[id])) return Promise.resolve(null);
  // Whoever comes in one piece has a weapon of his own.
  for (const { id, coat, grip: how } of [...all]) if (how !== 'bare') for (const [grip, what] of Object.entries(index.pieces[id]!.holds ?? {})) if (index.pieces[what]) all.push({ id: what, grip, coat });
  const on = coming.get(key), expected = far >= EXPECTED; if (on) { on.far = Math.min(on.far, far); return on.done; }
  const shown = shownOf(index, all.map((w) => w.id), all.flatMap((w, i) => (w.grip === 'shown' ? [i] : []))).map((x) => ({ ...x, grip: all[x.at]!.grip, coat: all[x.at]!.coat })), pieces = shown.map(({ id }) => index.pieces[id]!), body = pieces.filter((p) => p.kind !== 'weapon'), skeleton = (body[0] ?? pieces[0]!).skeleton, moves = pieces.find((p) => p.moves)?.moves ?? 'human';
  const rows: Row[] = [], files = [...new Set([...pieces.flatMap((p) => p.file || []), ...Object.values(index.moves[moves]?.clips ?? {}).map((c) => c.file)])];
  for (const [i, p] of pieces.entries()) for (const { skin } of p.levels) if (!rows.some((r) => r.skin === skin && r.coat === shown[i]!.coat)) rows.push({ skin, coat: shown[i]!.coat });
  const skins = [...new Set(rows.map((r) => r.skin))], grip = gripOf(pieces.flatMap((p, i) => (p.weapon && shown[i]!.grip !== 'back_weapon' ? [p.weapon] : [])));
  const done = (async (): Promise<Dressed | null> => {
    if (body.some((p) => p.skeleton !== skeleton)) throw new Error('its pieces were made for different bodies');
    // Even to ask for two dozen files takes a few milliseconds.
    const came = <T>(x: T): T => { moved = now(); return x; }, bundles = files.map((f) => pace.work(() => bundle(f)).then(came)), placed = skins.map((id) => pace.work(() => skinReady(id, () => giveUp(expected ? arrived : Infinity), !expected)).then(came));
    if (diary.on) { diary.note(key, 'begun'); void Promise.all(bundles).then(() => diary.note(key, 'files'), () => {}); void Promise.all(placed).then(() => diary.note(key, 'placed'), () => {}); }
    await Promise.all([...bundles, ...placed]); await pages().ready(skins, far <= 0); diary.note(key, 'painted');
    const rig = rigFor(index, skeleton), levels: THREE.BufferGeometry[] = [];
    // One at a time, and only as many before the next picture as nobody feels.
    for (let l = 0; l < Math.max(...pieces.map((p) => p.levels.length)); l++) levels.push(await pace.work(() => sew(key, index, shown, rows, rig, l, (id) => pages().at(id))));
    const d: Kept = { key, rig, skeleton, moves, levels, skins, rows, grip, pull: pieces.find((p, i) => p.pull && shown[i]!.grip !== 'back_weapon')?.pull?.map((v) => v * rig.items), files, triangles: levels[0]!.index!.count / 3, tall: tallOf(index, shown.map((x) => x.id)), users: 0, last: now(), wanted: -Infinity };
    made.set(key, d); moved = now(); diary.note(key, 'here'); if (made.size > SPARE) { let idle = 0; for (const k of made.values()) if (k.users === 0) idle++; if (idle > SPARE) giveUp(now() - 1000); }
    return d;
  })().catch((e: unknown) => {
    diary.note(key, e instanceof NoRoom ? 'full' : 'failed'); later.set(key, { until: now() + (e instanceof NoRoom ? FULL_MS : BROKEN_MS), seen: !expected }); if (!(e instanceof NoRoom)) console.warn('[art]', key, e);
    return null;
  }).finally(() => { coming.delete(key); if (!made.has(key)) { const still = new Set([...made.values(), ...coming.values()].flatMap((k) => k.skins)); for (const s of skins) if (!still.has(s)) pages().drop(s); } });
  coming.set(key, { skins, files, far, done });
  return done;
}

/** Up to the top of the head: hats, crests and what he holds up do not make him any taller. A creature is as tall as it is. */
function tallOf(index: ArtIndex, ids: readonly string[]): number {
  const heads = ids.filter((id) => index.pieces[id]!.kind === 'head' && index.pieces[id]!.region === undefined), of = heads.length ? heads : ids.filter((id) => index.pieces[id]!.kind !== 'weapon'); let y = 0;
  for (const id of of.length ? of : ids) { const { position } = cornersOf(id, 0); for (let i = 1; i < position.length; i += 3) y = Math.max(y, position[i]!); }
  return y;
}

/** True: he is here. Else he is fetched, those nearest first. `far`: metres, or EXPECTED and more. Cheap: may be asked again and again. */
export function ask(worn: readonly string[], far: number): boolean {
  const key = keyOf(worn), d = made.get(key); if (d) { d.last = now(); if (far < EXPECTED) d.wanted = d.last; return true; }
  const c = coming.get(key); if (c) { c.far = Math.min(c.far, far); return false; }
  const l = later.get(key); if (l && l.until > now() && (l.seen || far >= EXPECTED)) return false;
  const a = asks.get(key); if (a) a.far = Math.min(a.far, far); else { asks.set(key, { worn, far }); if (far < EXPECTED) diary.note(key, 'asked'); }
  work();
  return false;
}
function work(): void {
  while (asks.size > 0) {
    let key = '', best: { worn: readonly string[]; far: number } | null = null; for (const [k, a] of asks) if (!best || a.far < best.far) { key = k; best = a; }
    // I myself, and whoever stands in a window, wait for nobody.
    if (best!.far > 0 && busy >= pace.atOnce(most)) return;
    asks.delete(key); busy++; const seen = best!.far < EXPECTED;
    void dress(best!.worn, best!.far).then((d) => { if (d && seen) (d as Kept).wanted = now(); }).finally(() => { busy--; work(); });
  }
}
/** Everybody who lives in the country one has come to, those near by first. Whoever is still expected from the last one is not any more. */
export function expect(all: readonly (readonly string[])[]): void {
  arrived = now(); for (const [k, a] of asks) if (a.far >= EXPECTED) asks.delete(k);
  all.forEach((worn, i) => ask(worn, EXPECTED + i));
}
/** Is he on his way? */
export const isComing = (worn: readonly string[]): boolean => asks.has(keyOf(worn)) || coming.has(keyOf(worn));
/** So long ago something came, a file, a picture, a whole body, ms: as long as it goes on it pays to wait. */
export const sinceLast = (): number => now() - moved;
/** Somebody one can see is waited for. */
export const waiting = (): boolean => { for (const a of asks.values()) if (a.far < EXPECTED) return true; for (const c of coming.values()) if (c.far < EXPECTED) return true; return false; };
/** For whoever looks after it: bodies here, on their way, what their corners take, bytes, and how many pages of the book are on somebody at the moment: more than there are cannot be. */
export function dressStats(): { here: number; worn: number; coming: number; bytes: number; pages: number } {
  const on = new Set<string>(); let worn = 0, bytes = 0, taken = 0; for (const d of made.values()) { if (d.users > 0) { worn++; for (const s of d.skins) on.add(s); } for (const g of d.levels) { bytes += g.index!.array.byteLength; for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; } }
  for (const s of on) if (pages().has(s)) taken += pages().at(s).size ** 2;
  return { here: made.size, worn, coming: asks.size + coming.size, bytes, pages: Number(taken.toFixed(2)) };
}

/** `keeps`: whatever is lighter than that (0..1, linear light) keeps its own colour under a tint: horns, teeth, claws. `shade`: how light the rest is, 1 as painted. */
export interface Coat { readonly keeps?: number; readonly shade?: number }
/** What somebody picks is rubbed into old cloth: so much of its strength goes. What was delivered in a colour stays as it is. */
const FADED: Readonly<Record<string, number>> = { cloth: 0.34, 'second color: trim': 0.42, leather: 0.15, metal: 0.25, hair: 0.3 };
const CHANNELS: readonly MaskChannel[] = ['R', 'G', 'B', 'A'], colour = new THREE.Color(), grey = new THREE.Color();
/** `hex` rubbed in as `what`, in `to`. */
function rubbed(what: string, hex: string, to: THREE.Color): THREE.Color { to.set(hex); const pale = FADED[what]; if (!pale) return to; const l = 0.2126 * to.r + 0.7152 * to.g + 0.0722 * to.b; return to.lerp(grey.setRGB(l, l, l), pale); }
/** The colour a piece has where it is of this stuff, as #rrggbb: what was picked for it, or as delivered. */
export function stuffOf(id: string, what: string, picked: Picked): string | null {
  const index = art(), skin = index?.pieces[id]?.levels[0]?.skin, usual = skin === undefined ? undefined : Object.values(index!.skins[skin]?.colours ?? {}).find((c) => c?.what === what)?.usual;
  return picked[what] ? `#${rubbed(what, picked[what], colour).getHexString()}` : usual ?? null;
}
/**
 * Columns of a skin's sixteen numbers: what its first, second, third and fourth colour is multiplied with; behind the first, 1 if it glows instead.
 * `coats`: colours for some of the pieces only, see `wornOf`. The first sixteen are for all of it: a tint and how much of it, and a hue for whatever glows on it, 1 behind it if there is one.
 */
export function paletteOf(d: Dressed, picked: Picked = {}, tint?: readonly [hex: string, k: number], light?: string, coats: readonly Picked[] = [], whole: Coat = {}): Float32Array {
  const index = art()!, out = new Float32Array((PALETTE_ROWS + d.rows.length) * 16);
  // A tint of more than all of it bleaches, one below nothing darkens: the same as `shade`, said shorter.
  if (tint) { const k = tint[1]; colour.set(tint[0]); out.set([colour.r, colour.g, colour.b, k < 0 ? 1 : Math.min(1, k)]); out.set([whole.keeps ?? 0, whole.shade ?? (k > 1 ? k : k < 0 ? -k : 1)], 8); }
  if (light) { colour.set(light); const most = Math.max(colour.r, colour.g, colour.b, 0.01); out.set([colour.r / most, colour.g / most, colour.b / most, 1], 4); }
  d.rows.forEach(({ skin, coat }, i) => {
    const own = coat > 0 ? { ...picked, ...coats[coat - 1] } : picked, s = index.skins[skin]!, o = (PALETTE_ROWS + i) * 16, plain = colour.setRGB(s.neutral, s.neutral, s.neutral, THREE.SRGBColorSpace).r;
    CHANNELS.forEach((c, k) => { const w = s.colours[c]; if (!w) { out.set([1, 1, 1], o + k * 4); return; } if (own[w.what]) rubbed(w.what, own[w.what]!, colour); else colour.set(w.usual); out.set([colour.r / plain, colour.g / plain, colour.b / plain], o + k * 4); });
    out[o + 3] = s.glow ? 1 : 0;
  });
  return out;
}

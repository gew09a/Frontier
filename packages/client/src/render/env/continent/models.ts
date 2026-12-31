import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import { PLAIN } from '../../graphics.ts';
import { structureDepthMaterial, toonBatchMaterial } from '../../materials/index.ts';
import type { Item } from '../frontier/batch.ts';
import type { Finesse } from './detail.ts';
import { createFoundry, playedBy, type Foundry } from './foundry.ts';
import { turned, type Lie } from '../lie.ts';
import { grown } from '../kit/grown/on.ts';
import { rowOf, theirs } from '../kit/grown/table.ts';
import { KIT, type KitId } from '../kit/structures.ts';
import { probe } from '../probe.ts';
import { QuickBatch } from '../quickBatch.ts';
import { sight, waitsFor } from '../sight.ts';

/**
 * Everything one can walk up to: trees, rocks, houses, barrels. One batch per kind, made when the
 * first of its kind comes near and given up when nobody has needed it for a while: the whole land
 * has far more kinds than would fit on a card at once, any one place has a dozen.
 */
export interface Thing extends Item { readonly kind: KitId; readonly variant: number; /** Brightness, so that no two trees are twins. */ readonly shade: number; /** Rise per metre along its own x and z. Change them, then `pose`. */ lean: number; tilt: number; /** Turned that way as one piece, not skewed. */ stiff: boolean; mesh: QuickBatch | null; /** Which of the shares in detail.ts holds for it. */ readonly sort: Sort; /** Since when its card is there to stand in for it (sight.ts). -Infinity: it has none. */ card: number; /** `hide` and `card` as its batch knows them. */ told: number; carded: number }
export interface Models {
  readonly object: THREE.Group;
  /** Whether a kind that stands somewhere has no model yet. */
  readonly waiting: boolean;
  /** Stand something somewhere. It is seen as soon as its model is there. */
  add(kind: KitId, variant: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, lod: number, hide: number, shade?: number, lie?: Pick<Lie, 'gx' | 'gz'> | null, leans?: readonly [number, number], sort?: Sort, card?: number): Thing;
  remove(t: Thing): void;
  /** Temporary pose while something rises or falls: vertical stretch, spread, sinking, tilt. */
  pose(t: Thing, stretch: number, spread: number, sink: number, tilt: number): void;
  /** Tell the batches what has been changed about the things, and give up what nobody has needed for a while. */
  refresh(): void;
  /** While nobody can look, things are there at once; otherwise what comes late comes up. Says how it was before. */
  hush(on: boolean): boolean;
  /** For slower and for quicker machines: shares of the distances up to which something is there in full, and up to which it is there at all. */
  finesse(f: Pick<Finesse, 'things' | 'large' | 'trees' | 'strewn'>): void;
  /** Build missing models until the clock says so. True while there is something to do on this side. `waiting`: somebody looks at a loading screen. */
  work(until: number, waiting?: boolean): boolean;
  readonly items: ReadonlySet<Thing>;
  readonly stats: { kinds: number; items: number; vertices: number };
  dispose(): void;
}

interface Batch { kind: KitId; mesh: QuickBatch | null; near: number[]; far: number[]; /** Of somebody else's models (kit/grown; those of trees and rocks come after our own looks, those of what people put up play them): the shape between the two. */ mid: (number | undefined)[]; /** So many looks of ours are in it, and of theirs. */ own: number; theirs: number; room: number; items: Set<Thing>; /** When it was last needed, in refreshes. */ used: number; vertices: number;
  /** Its shapes for far off, as long as that is all there is of it: carved houses (kit/modelled) have thirty times the corners close by, and most stand where nobody ever sees them. */ plain: THREE.BufferGeometry[] | null }
/** Batches nobody needs are kept until there are more than this many of them, or more vertices than that. */
const IDLE = 10, MOST_VERTICES = 4_200_000;
/** Whatever is gone from view this near is a small thing: a bench, a barrel, a string of flags. */
const SMALL = 270;
/** Which of the shares in detail.ts holds for it. */
type Sort = 'built' | 'large' | 'tree' | 'strewn' | 'room';

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color();

/** So many metres before it is seen in full its full shape is ordered: at a gallop that is four seconds. */
const AHEAD_M = 70;
/** Kinds whose shapes are being cast at once: what is nearest comes first, so few enough that it still can. */
const AT_ONCE = 5;

export function createModels(foundry: Foundry = createFoundry(null)): Models {
  const object = new THREE.Group(), batches = new Map<KitId, Batch>(), queue: Batch[] = [], items = new Set<Thing>(), stats = { kinds: 0, items: 0, vertices: 0 };
  object.name = 'things';
  const shares: Record<Sort, [full: number, far: number]> = { built: [1, 1], large: [1, 1], tree: [1, 1], strewn: [1, 1], room: [1, 1] };
  let job: Steps<void> | null = null, clock = 0;
  /** Nobody is looking: a cover hides the land. */
  let quiet = true;

  const slot = (b: Batch, variant: number): number => (variant < 0 ? b.own - 1 - variant : variant);
  const pick = (t: Thing): void => {
    if (!t.mesh) return;
    const k = shares[t.sort]; t.told = t.hide; t.carded = t.card;
    // A rock has no card that takes over from it: in Potato, where the shares are small, it would come up at one's feet.
    const alone = PLAIN && t.sort === 'tree' && t.card === -Infinity;
    const b = batches.get(t.kind)!, row = t.variant < 0 ? rowOf(t.kind) : undefined, mid = b.mid[slot(b, t.variant)];
    // Theirs change twice, and stand close by with more corners and further off with fewer than ours: a wood of them costs no more.
    if (mid !== undefined) t.mesh.setRange(t.id, t.near, mid, t.lod * k[0] * (row?.near ?? 0.5), t.hide * k[1], !quiet, t.card, t.far, t.lod * k[0] * (row?.mid ?? 1.35));
    else t.mesh.setRange(t.id, t.near, t.far, t.lod * k[0], t.hide * (alone ? 0.8 : k[1]), !quiet, t.card);
  };
  const pose: Models['pose'] = (t, stretch, spread, sink, tilt) => {
    if (!t.mesh) return;
    M.compose(P.set(t.x, t.y - sink, t.z), t.stiff ? turned(Q, t.yaw, t.lean, t.tilt) : Q.setFromEuler(E.set(tilt, t.yaw, tilt * 0.6)), S.set(t.sx * spread, Math.max(0.001, t.sy * stretch), t.sz * spread));
    if (!t.stiff && (t.lean || t.tilt)) { M.elements[1] += t.lean * t.sx * spread; M.elements[9] += t.tilt * t.sz * spread; }
    if (t.lx || t.lz) { M.elements[4]! += t.lx * t.sy; M.elements[6]! += t.lz * t.sy; }
    t.mesh.setMatrixAt(t.id, M, t);
  };
  const stand = (b: Batch, t: Thing): void => {
    const mesh = b.mesh!;
    // The batch itself says how much room it has: while its successor is put together, `b.room` may already be that one's.
    if (mesh.instanceCount >= mesh.maxInstanceCount) { b.room = Math.ceil(mesh.maxInstanceCount * 1.7) + 16; mesh.setInstanceCount(b.room); }
    const at = slot(b, t.variant); t.near = b.near[at]!; t.far = b.far[at]!; t.mesh = mesh;
    t.id = mesh.addInstance(t.far);
    mesh.setColorAt(t.id, C.setScalar(t.shade)); mesh.visible = true;
    pose(t, 1, 1, 0, 0); pick(t);
    if (probe.late && !quiet) { const d = Math.hypot(t.x - sight.x, t.y - sight.y, t.z - sight.z), to = t.hide * shares[t.sort][1]; if (d < to) probe.late(t.sort, d, to, t.x, t.z); }
  };
  /** Shapes on their way: the kinds they belong to, and those of which every shape has come. */
  interface Shapes { b: Batch; near: THREE.BufferGeometry[]; far: THREE.BufferGeometry[]; mid: (THREE.BufferGeometry | undefined)[] }
  const casting = new Set<Batch>(), ready: Shapes[] = [];
  /** How many metres it still is until the nearest of a kind has to be there in full. */
  const until_ = (b: Batch): number => { let best = Infinity; for (const t of b.items) { const d = Math.hypot(t.x - sight.x, t.z - sight.z) - t.lod * shares[t.sort][0]; if (d < best) best = d; } return best; };
  const order = (b: Batch): void => {
    const n = b.own + b.theirs, between = (v: number): boolean => which[0] === 0 && (v >= b.own || playedBy(b.kind, v) !== null), s: Shapes = { b, near: [], far: b.plain ?? [], mid: [] }, which = b.plain ? [0] as const : foundry.carving && until_(b) > AHEAD_M ? [1] as const : [0, 1] as const; let left = n * which.length; for (let v = 0; v < n; v++) if (between(v)) left++; casting.add(b);
    const cast = (v: number, d: 0 | 1 | 2, to: (THREE.BufferGeometry | undefined)[], at: number): void => { foundry.cast(b.kind, v < b.own ? v : theirs(v - b.own), d, (g) => { to[at] = g; if (--left === 0) { casting.delete(b); ready.push(s); } }); };
    for (let v = 0; v < n; v++) { for (const d of which) cast(v, d, d ? s.far : s.near, v); if (between(v)) cast(v, 2, s.mid, v); }
  };
  /** Somebody comes nearer to what has only its far shape. Not looked at in every picture, except while he still waits to be let in; `lacking`: so many he already sees too well. */
  let looked = 0, lacking = 0;
  const approach = (now: boolean): void => {
    if (!foundry.carving || (++looked % 12 && !now)) return; lacking = 0;
    for (const b of batches.values()) { if (!b.plain || !b.items.size) continue; const m = until_(b); if (m < 0) lacking++; if (m >= AHEAD_M || !b.mesh || casting.has(b) || casting.size >= AT_ONCE || ready.some((r) => r.b === b)) continue; order(b); }
  };
  /** How far off the nearest of a kind stands, as a share of how far it is seen: who is missed most is made first, and what he looks at before what lies behind him. */
  const missed = (b: Batch): number => { let best = Infinity; for (const t of b.items) { const d = waitsFor(t.x - sight.x, t.z - sight.z) / (Math.abs(t.hide) || 1); if (d < best) best = d; } return best; };
  function* make({ b, near, far, mid }: Shapes): Steps<void> {
    const n = b.own + b.theirs, only = near.length === 0, was = b.mesh; let verts = 0, idx = 0;
    for (const g of [...near, ...mid, ...far]) if (g) { verts += g.getAttribute('position').count; idx += g.index!.count; }
    b.room = Math.max(24, b.items.size + 16); const nears: number[] = [], fars: number[] = [], mids: (number | undefined)[] = [];
    const mesh = new QuickBatch(b.room, verts, idx, toonBatchMaterial(b.theirs > 0));
    mesh.name = `things-${b.kind}`; mesh.customDepthMaterial = structureDepthMaterial(); mesh.castShadow = mesh.receiveShadow = true;
    yield 0;
    for (const g of near) { nears.push(mesh.addGeometry(g)); g.dispose(); yield 0; }
    for (const [v, g] of mid.entries()) if (g) { mids[v] = mesh.addGeometry(g); g.dispose(); yield 0; }
    for (const g of far) { fars.push(mesh.addGeometry(g)); if (!only) g.dispose(); yield 0; }
    if (!only) for (let v = 0; v < n; v++) mesh.rougher.set(nears[v]!, fars[v]!);
    // Carved, its corners weigh so much that they need not lie in both memories; until something new comes only the card has to know them.
    mesh.complete(PLAIN || foundry.carving);
    if (was) { was.removeFromParent(); was.dispose(); stats.vertices -= b.vertices; stats.kinds--; }
    b.near = only ? fars : nears; b.far = fars; b.mid = mids; b.plain = only ? far : null; b.mesh = mesh; b.vertices = verts; stats.vertices += verts; stats.kinds++;
    // Drawn empty it would ask for a shader without the brightness of single things, and nobody ever needs that one again.
    mesh.visible = false;
    object.add(mesh);
    // Who has been standing there goes on standing there: nothing comes up a second time.
    const hushed = quiet; if (was) quiet = true; for (const t of b.items) { t.mesh = null; stand(b, t); } quiet = hushed;
  }
  const drop = (b: Batch): void => { if (b.mesh) { b.mesh.removeFromParent(); b.mesh.dispose(); stats.vertices -= b.vertices; stats.kinds--; } batches.delete(b.kind); const i = queue.indexOf(b); if (i >= 0) queue.splice(i, 1); };
  /** Give up what has not been needed for longest. */
  const sweep = (): void => {
    const idle: Batch[] = [];
    for (const b of batches.values()) { if (b.items.size) b.used = clock; else if (b.mesh) idle.push(b); }
    idle.sort((a, b) => a.used - b.used);
    while (idle.length > IDLE || (idle.length && stats.vertices > MOST_VERTICES)) drop(idle.shift()!);
  };

  return {
    object, items, pose, stats, get waiting() { return job !== null || queue.length > 0 || casting.size > 0 || ready.length > 0 || lacking > 0; },
    add(kind, variant, x, y, z, yaw, sx, sy, sz, lod, hide, shade = 1, lie, leans, sort = kind === 'home_rooms' ? 'room' : hide < SMALL ? 'built' : 'large', card = -Infinity) {
      let b = batches.get(kind);
      if (!b) { b = { kind, mesh: null, near: [], far: [], mid: [], own: KIT[kind].variants, theirs: grown.on ? rowOf(kind)?.looks.length ?? 0 : 0, room: 0, items: new Set(), used: clock, vertices: 0, plain: null }; batches.set(kind, b); queue.push(b); }
      const v = variant < 0 && b.theirs > 0 ? theirs((-1 - variant) % b.theirs) : Math.abs(variant) % b.own, t: Thing = { kind, variant: v, shade, lean: 0, tilt: 0, stiff: false, mesh: null, id: 0, near: 0, far: 0, x, y, z, yaw, sx, sy, sz, gx: lie?.gx ?? 0, gz: lie?.gz ?? 0, lx: leans?.[0] ?? 0, lz: leans?.[1] ?? 0, lod, hide, plume: v < 0 ? null : KIT[kind].plume?.(v) ?? null, key: `${kind}:${v}`, harm: 0, quiet: false, sort, card, told: NaN, carded: NaN };
      b.items.add(t); items.add(t); stats.items = items.size;
      if (b.mesh) stand(b, t);
      return t;
    },
    remove(t) {
      if (t.id < 0) return;
      const b = batches.get(t.kind);
      if (t.mesh) t.mesh.deleteInstance(t.id);
      b?.items.delete(t); items.delete(t); stats.items = items.size;
      t.id = -1; t.mesh = null;
    },
    finesse({ things: [full, small], large, trees: [leaves, model], strewn }) {
      shares.built = [full, small]; shares.large = [full, large]; shares.tree = [leaves, model]; shares.strewn = [strewn, strewn];
      for (const t of items) pick(t);
    },
    hush(on) { const was = quiet; quiet = on; return was; },
    refresh() {
      clock++;
      // Eighteen thousand of them every few metres: only who has changed is asked.
      for (const t of items) if (t.hide !== t.told || t.card !== t.carded) pick(t);
      if (clock % 16 === 0) sweep();
    },
    work(until, waiting = false) {
      approach(waiting);
      for (;;) {
        while (queue.length && casting.size < AT_ONCE) {
          let i = 0, best = Infinity; for (const [k, b] of queue.entries()) { const m = missed(b); if (m < best) { best = m; i = k; } }
          const b = queue.splice(i, 1)[0]!; if (b.items.size) order(b); else batches.delete(b.kind);
        }
        if (!job) {
          const r = ready.shift();
          // What nobody needs any more by the time it is there may go again.
          if (r && batches.get(r.b.kind) !== r.b) { for (const g of [...r.near, ...r.mid, ...r.far]) g?.dispose(); continue; }
          if (r) job = make(r); else if (!foundry.work(until, waiting) && !ready.length) return false;
        }
        if (job?.next().done) job = null;
        if (performance.now() > until) return true;
      }
    },
    dispose() { object.removeFromParent(); for (const b of [...batches.values()]) drop(b); items.clear(); queue.length = 0; job = null; for (const r of ready.splice(0)) for (const g of [...r.near, ...r.mid, ...r.far]) g?.dispose(); },
  };
}

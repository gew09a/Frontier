import * as THREE from 'three';
import { DUNGEONS, groundOf, type DungeonId } from '@frontier/shared';
import type { Steps } from '../../../../steps.ts';
import { PLAIN, PLAIN_NAME } from '../../../graphics.ts';
import { PAINTED } from '../../../materials/look.ts';
import { WAY_NAME } from '../../../materials/way.ts';
import { lampsOf } from '../light.ts';
import { LOOKS } from '../looks/index.ts';
import { fieldOf } from './field.ts';
import { planOf, type Plan } from './ofGround.ts';
import type { Counts, Crew, Fields, Laid } from './place.ts';

/**
 * A valley is five seconds of work for one, and the page stands still meanwhile. Here it is given to helpers: one grows the rock and the ground, the others build
 * and furnish as soon as they have heard from him where there is stone. The page only pours what comes back into its batches. Each of them works the place out for
 * himself from what is written down about it, so nothing but numbers has to travel; and when they go home, what they needed for it goes with them.
 */
export type Job = 'grown' | 'built' | 'things';
export interface FieldGoods { nx: number; ny: number; nz: number; bare: Int16Array; field: Int16Array }
type Span = [v: number, vn: number, i: number, n: number];
interface Row { name: string; at: Laid['at']; lod?: number; hide?: number; /** First corner, how many, first number of the index, how many. */ full: Span; plain?: Span }
type Numbers = Float32Array | Int16Array | Int8Array | Uint8Array;
export interface Pack { rows: Row[]; corners: Record<string, { v: Numbers; n: number; one: boolean }>; index: Uint32Array }
export type ToCrew = { k: 'job'; id: DungeonId; job: Job } | { k: 'fields'; f: FieldGoods };
export type FromCrew = { k: 'fields'; f: FieldGoods } | { k: 'laid'; job: Job; pack: Pack; counts: Counts } | { k: 'error'; why: string };

/** The same on both sides. */
export function planFor(id: DungeonId): Plan {
  const def = DUNGEONS[id], look = LOOKS[id]!; return planOf(def, groundOf(id), look, { cell: PLAIN ? 2.5 : look.rock.cell, mirror: PLAIN ? 0 : 1, key: PLAIN ? 1024 : 4096 }, lampsOf(def, id));
}

/** All shapes in one run of numbers for each property: ten things to send instead of ten thousand. The list is used up. */
export function packed(list: Laid[]): Pack {
  let verts = 0, many = 0; for (const q of list) for (const g of [q.geo, q.plain]) if (g) { verts += g.getAttribute('position').count; many += g.index!.count; }
  const corners: Pack['corners'] = {}, index = new Uint32Array(many), rows: Row[] = []; let v = 0, i = 0;
  if (list[0]) for (const [name, a] of Object.entries(list[0].geo.attributes) as [string, THREE.BufferAttribute][]) corners[name] = { v: new (a.array.constructor as new (n: number) => Numbers)(verts * a.itemSize), n: a.itemSize, one: a.normalized };
  const put = (g: THREE.BufferGeometry): Span => { const vn = g.getAttribute('position').count, n = g.index!.count, at: Span = [v, vn, i, n]; for (const [name, c] of Object.entries(corners)) c.v.set(g.getAttribute(name).array as ArrayLike<number>, v * c.n); index.set(g.index!.array, i); v += vn; i += n; g.dispose(); return at; };
  for (let k = 0; k < list.length; k++) { const { geo, plain, ...rest } = list[k]!; list[k] = null as never; rows.push({ ...rest, full: put(geo), ...(plain ? { plain: put(plain) } : {}) }); }
  return { rows, corners, index };
}
export function unpacked(p: Pack): Laid[] {
  const geo = ([v, vn, i, n]: Span): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); for (const [name, c] of Object.entries(p.corners)) g.setAttribute(name, new THREE.BufferAttribute(c.v.subarray(v * c.n, (v + vn) * c.n), c.n, c.one)); g.setIndex(new THREE.BufferAttribute(p.index.subarray(i, i + n), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  return p.rows.map(({ full, plain, ...rest }) => ({ ...rest, geo: geo(full), ...(plain ? { plain: geo(plain) } : {}) }));
}
export const goods = (p: Pack): ArrayBuffer[] => [...Object.values(p.corners).map((c) => c.v.buffer as ArrayBuffer), p.index.buffer as ArrayBuffer];
export const fieldsFrom = ({ place: { box, cell } }: Plan, f: FieldGoods): Fields => ({ bare: fieldOf(box, cell, f.nx, f.ny, f.nz, f.bare), field: fieldOf(box, cell, f.nx, f.ny, f.nz, f.field) });

/** Its name says for which of the worlds it paints: it cannot see how the page was opened. */
const hire = (): Worker => new Worker(new URL('./crew.worker.ts', import.meta.url), { type: 'module', name: PAINTED ? `deep${WAY_NAME}${PLAIN_NAME}` : 'deep classic' });
/** Null where there are none to be had. Two of them where the machine has two hands, three where it has more. */
export function hireCrew(id: DungeonId, plan: () => Plan, helper: (() => Worker) | null = typeof Worker === 'undefined' ? null : hire): Crew | null {
  if (!helper) return null;
  const t0 = performance.now(), ms = (): number => Math.round(performance.now() - t0); let failed = false, heard = 0, fields: FieldGoods | null = null; const done = new Map<Job, { pack: Pack; counts: Counts }>(), all: Worker[] = [], many = (typeof navigator === 'undefined' ? 4 : navigator.hardwareConcurrency || 4) > 3 ? 3 : 2;
  const dismiss = (): void => { for (const w of all.splice(0)) w.terminate(); };
  const quit = (why: unknown): void => { if (failed) return; failed = true; console.warn('the place is built without help:', why); dismiss(); };
  const take = (e: MessageEvent<FromCrew>): void => {
    const m = e.data;
    if (m.k === 'error') quit(m.why); else if (m.k === 'fields') { fields = m.f; heard = ms(); for (const w of all.slice(1)) w.postMessage({ k: 'fields', f: m.f } satisfies ToCrew); } else done.set(m.job, { pack: m.pack, counts: { ...m.counts, msFields: heard, [`ms ${m.job}`]: ms() } });
  };
  try {
    for (let i = 0; i < many; i++) { const w = helper(); w.onmessage = take; w.onerror = (e) => { quit(e.message); }; all.push(w); }
    (['grown', 'built', 'things'] as const).forEach((job, i) => { all[Math.min(i, many - 1)]!.postMessage({ k: 'job', id, job } satisfies ToCrew); });
  } catch (err) { quit(err); return null; }
  return {
    *fields() { while (!fields) { if (failed) return null; yield NaN; } return fieldsFrom(plan(), fields); },
    *laid(what, counts) { for (;;) { const d = done.get(what); if (d) { done.delete(what); Object.assign(counts, d.counts); return unpacked(d.pack); } if (failed) return null; yield NaN; } },
    dismiss,
  };
}

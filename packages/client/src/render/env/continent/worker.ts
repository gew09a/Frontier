import { keepCells, landFrom } from '@frontier/shared';
import { nearArrives, nearLeaves } from '@frontier/shared/frontline';
import { ensureLand, fetchNeighbor } from '../../../net/land.ts';
import type { Steps } from '../../../steps.ts';
import { paintSoil } from './grounds.ts';
import { RANK, doTask, goods, type Answers, type Colours, type FromWorker, type NearOrder, type ToWorker } from './labour.ts';
import { createWorkshop } from './workshop.ts';

/**
 * Works out land, woods and maps away from the picture. It has a land of its own, and everything that
 * decides what stands on it has to be loaded here as well: whoever calls setCellSource() on the page
 * must be imported in this file too, or trees will grow through houses. (The regions' books come with
 * '@frontier/shared' and call it themselves.)
 */
const page = self as unknown as { postMessage(m: FromWorker, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToWorker | Colours | NearOrder>) => void) | null };
interface Job { m: ToWorker; steps: Steps<Answers[keyof Answers]> | null }
const jobs: Job[] = [];
/** After this long a job lets others through that matter more. */
const TURN_MS = 14;
let shop: ReturnType<typeof createWorkshop> | null = null, asleep = true;
const next = new MessageChannel();

function turn(): void {
  if (!shop || !jobs.length) { asleep = true; return; }
  let j = jobs[0]!;
  for (const o of jobs) if (RANK[o.m.t.k] < RANK[j.m.t.k]) j = o;
  const { n, t } = j.m, stop = performance.now() + TURN_MS;
  try {
    j.steps ??= doTask(shop, t);
    for (let s = j.steps.next(); ; s = j.steps.next()) {
      if (s.done) { jobs.splice(jobs.indexOf(j), 1); page.postMessage({ n, a: s.value }, t.k === 'cell' ? [] : goods(s.value)); break; }
      if (performance.now() > stop) break;
    }
  } catch (err) { jobs.splice(jobs.indexOf(j), 1); page.postMessage({ n, error: String(err) }); }
  // A message to oneself: whatever has come in meanwhile gets its turn first.
  next.port2.postMessage(0);
}
next.port1.onmessage = turn;
const wake = (): void => { if (asleep && shop) { asleep = false; next.port2.postMessage(0); } };
/** Sixteen megabytes: handed over they cost the page nothing, copied a picture or two. */
const buffersOf = (v: unknown, out = new Set<ArrayBuffer>()): ArrayBuffer[] => { if (ArrayBuffer.isView(v)) out.add(v.buffer as ArrayBuffer); else if (v && typeof v === 'object') for (const q of Object.values(v)) buffersOf(q, out); return [...out]; };
/** A neighbor's ground: put in place here first, a copy of it, and then handed on, so that everything the page is sent after it has been worked out with it. */
async function bring({ near, gone }: NearOrder): Promise<void> {
  try { await ensureLand(); if (gone) { nearLeaves(near); page.postMessage({ near, data: null }); return; } const data = await fetchNeighbor(near); nearArrives(near, landFrom(structuredClone(data))); page.postMessage({ near, data }, buffersOf(data)); } catch (err) { page.postMessage({ near, data: null, error: String(err) }); }
}
page.onmessage = (e) => { if ('near' in e.data) { void bring(e.data); return; } if ('bold' in e.data) { paintSoil(e.data.bold); return; } jobs.push({ m: e.data, steps: null }); wake(); };

keepCells(1500);
ensureLand().then((land) => { shop = createWorkshop(land); page.postMessage({ ready: true }); wake(); }, (err: unknown) => { page.postMessage({ n: 0, error: String(err) }); });

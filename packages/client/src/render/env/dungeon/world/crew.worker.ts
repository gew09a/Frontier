import { finish } from '../../../../steps.ts';
import { fieldsFrom, goods, packed, planFor, type FromCrew, type Job, type ToCrew } from './crew.ts';
import type { Plan } from './ofGround.ts';
import { builtOf, fieldsOf, grownOf, lightsOf, quarryOf, thingsOf, type Counts, type Fields } from './place.ts';

/** One of those who build a great place away from the picture (crew.ts). */
const page = self as unknown as { postMessage(m: FromCrew, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToCrew>) => void) | null };
let plan: Plan | null = null, fields: Fields | null = null; const jobs: Job[] = [];
/** For whoever wants to know where the time goes: since this helper was born. */
const born: Counts = {};
const lay = (job: Job): void => {
  const counts: Counts = {}, p = plan!.place; let list;
  if (job === 'grown') { const q = quarryOf(p), f = finish(fieldsOf(p, q)); page.postMessage({ k: 'fields', f: { nx: f.bare.nx, ny: f.bare.ny, nz: f.bare.nz, bare: f.bare.d, field: f.field.d } }); list = finish(grownOf(p, q, f, lightsOf(p, f).light, counts)); }
  else list = finish((job === 'built' ? builtOf : thingsOf)(p, lightsOf(p, fields!).light, counts));
  const pack = packed(list); page.postMessage({ k: 'laid', job, pack, counts: { ...counts, ...born } }, goods(pack));
};
page.onmessage = (e) => {
  try {
    if (e.data.k === 'fields') { fields = fieldsFrom(plan!, e.data.f); for (const j of jobs.splice(0)) lay(j); return; }
    const { id, job } = e.data; born[`msHere ${job}`] = Math.round(performance.now()); plan ??= planFor(id); born[`msPlan ${job}`] = Math.round(performance.now()); if (job === 'grown' || fields) lay(job); else jobs.push(job);
  } catch (err) { page.postMessage({ k: 'error', why: String((err as Error).stack ?? err) }); }
};

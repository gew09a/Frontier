import { isMore, renderTake, SOUND_NAMES, soundDef, type SoundName } from './bank.ts';
import { SR } from './dsp.ts';

/** Holds the rendered takes. Sounds that are not ready yet are simply not played: silence beats a late clang. */
export interface Library {
  /** A take different from the last one played, or null while it is still being rendered. */
  take(name: SoundName): AudioBuffer | null;
  readonly ready: number;
  readonly total: number;
  dispose(): void;
}

/** Combat first, then rewards, then weather: the order in which a new player meets them. */
const ORDER = [...SOUND_NAMES].sort((a, b) => cost(a) - cost(b));
function cost(n: SoundName): number { const d = soundDef(n); return (d.bus === 'ambience' ? 100 : 0) + (d.loop ? 5 : 0) + d.len; }

export function createLibrary(ctx: BaseAudioContext): Library {
  const store = new Map<SoundName, (AudioBuffer | undefined)[]>(), last = new Map<SoundName, number>();
  const jobs: { name: SoundName; take: number }[] = [];
  // First takes of everything before any second take.
  for (let take = 0; take < 6; take++) for (const name of ORDER) if (take < soundDef(name).takes && !soundDef(name).late) jobs.push({ name, take });
  const total = jobs.length;
  let ready = 0, disposed = false, timer = 0;

  const put = (name: SoundName, take: number, data: Float32Array): void => {
    if (disposed) return;
    const buf = ctx.createBuffer(1, data.length, SR);
    buf.getChannelData(0).set(data);
    let list = store.get(name);
    if (!list) { list = []; store.set(name, list); }
    list[take] = buf;
    ready++;
  };

  /** Where workers are not available: a take at a time, in the gaps. */
  const renderHere = (): void => {
    const job = jobs.shift();
    if (!job || disposed) return;
    put(job.name, job.take, renderTake(job.name, job.take));
    timer = window.setTimeout(renderHere, 30);
  };

  /** What is only heard in one place, once somebody is there: a worker of its own, that goes when it is done. */
  const asked = new Set<SoundName>(); let latecomers: SoundName[] = []; const slow = new Set<Worker>();
  const fetchLate = (name: SoundName): void => {
    if (asked.has(name) || !soundDef(name).late) return; asked.add(name); latecomers.push(name);
    if (latecomers.length === 1) window.setTimeout(() => {
      const all = latecomers; latecomers = []; if (disposed) return;
      // What only the second world has is made by a helper of its own (frontline/).
      for (const own of [false, true]) {
        const list = all.filter((n) => isMore(n) === own).flatMap((n) => Array.from({ length: soundDef(n).takes }, (_, i) => ({ name: n, take: i }))).sort((x, y) => x.take - y.take); if (!list.length) continue;
        try {
          const w = own ? new Worker(new URL('./frontline/render.worker.ts', import.meta.url), { type: 'module' }) : new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' }); let left = list.length; slow.add(w);
          w.onmessage = (e: MessageEvent<{ name: SoundName; take: number; data: Float32Array }>) => { put(e.data.name, e.data.take, e.data.data); if (--left === 0) { slow.delete(w); w.terminate(); } }; w.postMessage(list);
        } catch { jobs.push(...list); renderHere(); }
      }
    }, 400);
  };

  let worker: Worker | null = null;
  try {
    worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ name: SoundName; take: number; data: Float32Array }>) => {
      put(e.data.name, e.data.take, e.data.data);
      if (ready === total) { worker?.terminate(); worker = null; }
    };
    worker.onerror = () => { worker?.terminate(); worker = null; if (ready === 0) renderHere(); };
    worker.postMessage(jobs);
  } catch { renderHere(); }

  return {
    take(name) {
      const list = store.get(name);
      if (!list) { fetchLate(name); return null; }
      const n = list.length, prev = last.get(name) ?? -1;
      let i = Math.floor(Math.random() * n);
      if (i === prev && n > 1) i = (i + 1) % n;
      const buf = list[i] ?? list.find((b) => b !== undefined) ?? null;
      last.set(name, i);
      return buf;
    },
    get ready() { return ready; },
    total,
    dispose() { disposed = true; worker?.terminate(); for (const w of slow) w.terminate(); clearTimeout(timer); store.clear(); },
  };
}

/** Counts what is alive when it is asked (SIGUSR2), and writes all of it down (SIGHUP). */
import { writeHeapSnapshot } from 'node:v8';

const mb = (v) => Math.round(v / 1e6);
process.on('SIGUSR2', () => { globalThis.gc(); globalThis.gc(); const m = process.memoryUsage(); console.log(`HEAP alive ${mb(m.heapUsed)}, buffers ${mb(m.arrayBuffers)}, resident ${mb(m.rss)} MB`); });
process.prependListener('SIGHUP', () => { if (process.env.SNAP) writeHeapSnapshot(process.env.SNAP); console.log('WRITTEN'); });

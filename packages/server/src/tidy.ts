import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

/**
 * Laying out the world leaves as much rubbish as world, and Node only gets round to it when it is short of room: on a small machine
 * that is memory somebody pays for. So it is swept once, at a moment when a fifth of a second is nobody's.
 */
export function tidyUp(): void {
  try { setFlagsFromString('--expose-gc'); (runInNewContext('gc') as (o: object) => void)({ type: 'major', execution: 'sync', flavor: 'last-resort' }); } catch { /* it goes without */ }
}

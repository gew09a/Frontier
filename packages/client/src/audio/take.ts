import type { SoundDef } from './bank.ts';
import { finish, seamless, track } from './dsp.ts';

/** Render one take. Pure: the same name and take give the same samples everywhere. */
export function takeOf(name: string, d: SoundDef, take: number): Float32Array {
  let seed = 2166136261;
  for (let i = 0; i < name.length; i++) seed = Math.imul(seed ^ name.charCodeAt(i), 16777619);
  const t = track(d.len, (seed ^ (take * 7919)) >>> 0);
  d.make(t);
  return finish(d.loop ? seamless(t.data, d.loop) : t.data, d.peak, d.loop !== undefined);
}

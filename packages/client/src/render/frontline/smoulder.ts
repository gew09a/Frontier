import type { FrontierCharacter } from '../characters/view.ts';
import { columns } from '../env/frontier/columns.ts';
import type { Item } from '../env/frontier/batch.ts';

/** What smokes once it has been burnt or lit, by its body: how high over the ground, how large, and for how many seconds it burns before it only smoulders (left out: as long as it is lit). */
const SMOKES: Readonly<Record<string, { readonly high: number; readonly size: number; readonly burns?: number }>> = {
  job_tent: { high: 2.6, size: 1.15, burns: 40 }, job_grain: { high: 2.6, size: 1.2, burns: 40 }, job_engine: { high: 2.8, size: 1.2, burns: 40 }, job_ladders: { high: 1.2, size: 0.95, burns: 40 }, job_boat: { high: 1.2, size: 1.0, burns: 40 }, job_beacon: { high: 2.9, size: 1.35 },
};
export const isSmoky = (def: string): boolean => Object.hasOwn(SMOKES, def);
/** A black column as long as it burns, a thin one afterwards, nothing any more when it stands there again. Whoever comes later finds the thin one. */
export function smoking(view: FrontierCharacter, def: string): FrontierCharacter {
  const s = SMOKES[def]!, { update, setDead, dispose } = view; let item: Item | null = null, dead = false, since = 0, thin = false;
  const none = (): void => { if (item) columns.remove(item); item = null; };
  view.setDead = (on, instant) => { setDead.call(view, on, instant); if (on === dead) return; dead = on; since = on && instant ? Infinity : 0; none(); };
  view.update = (dt, m) => {
    update.call(view, dt, m); if (!dead) return; since += dt; const over = s.burns !== undefined && since > s.burns;
    if (since < 1.6 || (item && over === thin)) return;
    none(); thin = over; const { x, y, z } = view.object.position; item = columns.add(x, y + (thin ? 0.3 : s.high), z, thin ? { at: [0, 0, 0], size: 0.45, soot: 0.55 } : { at: [0, 0, 0], size: s.size, soot: 0.82, tall: 2.1 });
  };
  view.dispose = () => { none(); dispose.call(view); };
  return view;
}

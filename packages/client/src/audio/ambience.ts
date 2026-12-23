import { AREAS, PEOPLE, areaAt, isDungeon, type AreaId } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import type { SoundName } from './bank.ts';
import type { Mixer, Playing } from './mixer.ts';

/**
 * What the land sounds like when nobody is fighting. Beds are loops whose level follows where I
 * stand; calls are single voices somewhere out there, with long silences between them. The vale is
 * cold and wide, so its one warm room can be heard from the square.
 */
export interface Ambience { update(dt: number): void; dispose(): void }

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Full inside `r`, gone `soft` metres further out. */
const near = (x: number, z: number, id: AreaId, soft = 40): number => { const a = AREAS[id]; return clamp01((a.r + soft - Math.hypot(x - a.x, z - a.z)) / (soft + a.r * 0.4)); };
const INN = Object.values(PEOPLE).find((p) => p.inn) ?? AREAS.larkwell;
const HEARTH_M = 24;

type Call = readonly [SoundName, number];
const OPEN: readonly Call[] = [['crow', 5], ['creak', 0.6]];
/** Weights per area. Crows are everywhere; they do well here. */
const CALLS: Readonly<Partial<Record<AreaId, readonly Call[]>>> = {
  larkwell: [['crow', 3], ['creak', 3], ['far_bell', 1]], goldmeadow: [['crow', 6], ['creak', 1]], southwood: [['crow', 2], ['owl', 3], ['creak', 2], ['howl_answer', 1]], stillmere: [['far_frog', 5], ['crow', 2]],
  crossways: [['crow', 5], ['howl_answer', 1]], candlepit: [['drip', 5], ['creak', 3], ['crow', 1]], webwood: [['creak', 5], ['owl', 2], ['whisper', 1]], northwatch: [['crow', 4], ['creak', 2]],
  redsash: [['crow', 4], ['creak', 3]], barrowfield: [['crow', 4], ['whisper', 4], ['far_bell', 1]], thornkeep: [['whisper', 4], ['creak', 4], ['crow', 2], ['far_bell', 1]],
};
const GAP_S = [8, 22] as const;

/** Level of every bed at a place. Written into `out`, called every frame. */
export type BedName = 'wind' | 'volcano' | 'cold_wind' | 'tree_wind' | 'lake_lap' | 'hearth';
export const BEDS: readonly BedName[] = ['wind', 'volcano', 'cold_wind', 'tree_wind', 'lake_lap', 'hearth'];
export function bedsAt(zone: string | null, x: number, z: number, out: Record<BedName, number>): void {
  if (zone !== null && isDungeon(zone)) { for (const n of BEDS) out[n] = 0; return; }
  const vale = zone === 'briarvale';
  const inn = vale ? clamp01(1 - Math.hypot(x - INN.x, z - INN.z) / HEARTH_M) : 0;
  out.hearth = inn ** 1.5 * 1.3;
  // By the fire the wind is something that happens to other people.
  out.cold_wind = (vale ? 0.75 + 0.45 * clamp01(-z / 260) : 0.4) * (1 - 0.55 * inn);
  out.tree_wind = vale ? Math.max(near(x, z, 'southwood'), near(x, z, 'webwood')) : 0;
  out.lake_lap = vale ? near(x, z, 'stillmere', 25) : 0;
  out.wind = vale ? 0 : 1;
  // The mountain is north of the proving ground: walking toward it, the ground starts to hum.
  out.volcano = vale ? 0 : zone === 'sandbox' ? 0.55 + 0.75 * clamp01((12 - z) / 28) : 0.5;
}

export function createAmbience(ctx: GameContext, mix: Mixer, random: () => number = Math.random): Ambience {
  const { state } = ctx;
  const level = { wind: 0, volcano: 0, cold_wind: 0, tree_wind: 0, lake_lap: 0, hearth: 0 } satisfies Record<BedName, number>;
  const playing: Partial<Record<BedName, Playing | null>> = {};
  const spot = { x: 0, y: 0, z: 0 };
  let wait = 6;

  const call = (x: number, y: number, z: number): void => {
    const area = state.zone === 'briarvale' ? areaAt(x, z) : null, list = (area ? CALLS[area] : undefined) ?? OPEN;
    let total = 0;
    for (const c of list) total += c[1];
    let pick = random() * total, name = list[0]![0];
    for (const c of list) { pick -= c[1]; if (pick <= 0) { name = c[0]; break; } }
    const a = random() * Math.PI * 2, far = 16 + 22 * random();
    spot.x = x + Math.sin(a) * far; spot.y = y + 5; spot.z = z + Math.cos(a) * far;
    mix.play(name, { at: spot, prio: 1, gain: 0.7 + 0.4 * random() });
  };

  return {
    update(dt) {
      const me = state.me;
      if (!me) return;
      bedsAt(state.zone, me.x, me.z, level);
      for (const n of BEDS) {
        const v = playing[n];
        if (level[n] < 0.02) { if (v) { v.stop(1.2); playing[n] = null; } continue; }
        // Loops are rendered last; keep asking until they exist.
        if (!v || v.done) playing[n] = mix.play(n, { start: level[n] }); else v.set(level[n], 1);
      }
      // Birds do not sing over a fight, and nobody would hear them.
      wait -= state.me?.state === 'combat' ? dt * 0.25 : dt;
      if (wait > 0 || (state.zone !== null && isDungeon(state.zone))) return;
      wait = GAP_S[0] + (GAP_S[1] - GAP_S[0]) * random() * (state.zone === 'briarvale' ? 1 : 1.8);
      call(me.x, me.y, me.z);
    },
    dispose() { for (const n of BEDS) playing[n]?.stop(0.05); },
  };
}

import { PLACES, dayShare, isDungeon, nightAt, theMouths } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import { HUB_CALLS, createEar, type Call, type Ear } from './lands.ts';
import type { Mixer, Playing } from './mixer.ts';
import { over } from '../render/env/showers.ts';
import { sunkNow } from '../render/env/sunk.ts';
import { bedsInVale, callsInVale } from './vale.ts';

/**
 * What the land sounds like when nobody is fighting. Beds are loops whose level follows where I
 * stand; calls are single voices somewhere out there, with long silences between them. The vale has a
 * table of its own for every place in it (vale.ts), the continent one for every kind of land (lands.ts).
 */
export interface Ambience { update(dt: number): void; dispose(): void }

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Where nobody has written down what it sounds like. */
const OPEN: readonly Call[] = [['crow', 5], ['creak', 0.6]];
const GAP_S = [8, 22] as const;

/** Level of every bed at a place. Written into `out`, called every frame. */
export type BedName = 'wind' | 'volcano' | 'cold_wind' | 'tree_wind' | 'lake_lap' | 'hearth' | 'surf' | 'stream' | 'sand_wind' | 'insects' | 'bees' | 'hall_air' | 'rain_in' | 'deep_water';
export const BEDS: readonly BedName[] = ['wind', 'volcano', 'cold_wind', 'tree_wind', 'lake_lap', 'hearth', 'surf', 'stream', 'sand_wind', 'insects', 'bees', 'hall_air', 'rain_in', 'deep_water'];
export function bedsAt(zone: string | null, x: number, z: number, out: Record<BedName, number>, /** 0 by day, 1 in the dark. */ night = 0): void {
  for (const n of BEDS) out[n] = 0;
  if (zone !== null && isDungeon(zone)) return;
  if (zone === 'briarvale') { bedsInVale(x, z, night, out); return; }
  out.cold_wind = 0.4; out.wind = 1;
  // The mountain is north of the proving ground: walking toward it, the ground starts to hum.
  out.volcano = zone === 'sandbox' ? 0.55 + 0.75 * clamp01((12 - z) / 28) : 0.5;
}
/** The same for somebody on the continent, from what their ear has gathered. */
export function bedsOnLand(ear: Ear, out: Record<BedName, number>): void {
  out.wind = ear.wind; out.volcano = ear.fire; out.cold_wind = ear.cold; out.tree_wind = ear.trees; out.lake_lap = ear.lap;
  out.hearth = ear.hearth; out.surf = ear.surf; out.stream = ear.stream; out.sand_wind = ear.sand; out.insects = ear.insects; out.bees = out.hall_air = out.rain_in = out.deep_water = 0;
}
/** What goes over the land, on top of what is always there. Under a roof it is further away; birds and crickets wait for it to stop. */
export function bedsInWeather(w: { kind: string; fall: number; indoors: boolean }, out: Record<BedName, number>): void {
  if (w.fall <= 0) return;
  const heard = w.fall * (w.indoors ? 0.45 : 1);
  if (w.kind === 'dust') out.sand_wind = Math.max(out.sand_wind, 1.15 * heard); else if (w.kind === 'snowfall') out.cold_wind = Math.max(out.cold_wind, 0.95 * heard); else out.rain_in = (w.kind === 'drizzle' ? 0.45 : 1) * heard;
  out.insects *= 1 - 0.8 * w.fall; out.bees *= 1 - 0.7 * w.fall;
}

/** So many metres into a cave nothing of the land is heard any more. */
const DEAF_M = 24;
/** Metres to the nearest mouth. */
export const outOfDoors = (x: number, z: number): number => { let d = Infinity; for (const m of theMouths()) if (m.from === 0) d = Math.min(d, Math.hypot(m.x - x, m.z - z)); return d; };

export function createAmbience(ctx: GameContext, mix: Mixer, random: () => number = Math.random, wall: () => number = Date.now): Ambience {
  const { state } = ctx, dark = (): number => nightAt(dayShare(wall()));
  const level = Object.fromEntries(BEDS.map((b) => [b, 0])) as Record<BedName, number>, ear = createEar();
  const playing: Partial<Record<BedName, Playing | null>> = {};
  const spot = { x: 0, y: 0, z: 0 };
  let wait = 6;

  const callsAt = (x: number, z: number): readonly Call[] => {
    if (state.zone === 'briarvale') return callsInVale(x, z, dark());
    if (state.zone !== 'continent') return OPEN;
    return state.area && PLACES[state.area].hub && random() < 0.5 ? HUB_CALLS : ear.landAt(random()).calls;
  };
  const call = (x: number, y: number, z: number): void => {
    const list = callsAt(x, z);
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
      const land = state.zone === 'continent';
      if (land) { ear.listen(me.x, me.y, me.z); bedsOnLand(ear, level); } else bedsAt(state.zone, me.x, me.z, level, dark());
      if (land || state.zone === 'briarvale') bedsInWeather(over, level);
      // The land goes on being heard for a little way into a cave, and further down not at all.
      const under = me.sheet ? Math.max(0, 1 - outOfDoors(me.x, me.z) / DEAF_M) : 1; if (under < 1) for (const n of BEDS) level[n] *= under * under;
      if (sunkNow.on) { for (const n of BEDS) level[n] *= 0.3; level.deep_water = 1; }
      for (const n of BEDS) {
        const v = playing[n];
        if (level[n] < 0.02) { if (v) { v.stop(1.2); playing[n] = null; } continue; }
        // Loops are rendered last; keep asking until they exist.
        if (!v || v.done) playing[n] = mix.play(n, { start: level[n] }); else v.set(level[n], 1);
      }
      // Birds do not sing over a fight, and nobody would hear them.
      wait -= state.me?.state === 'combat' ? dt * 0.25 : dt;
      if (sunkNow.on || under < 0.8 || wait > 0 || (state.zone !== null && isDungeon(state.zone))) return;
      wait = GAP_S[0] + (GAP_S[1] - GAP_S[0]) * random() * (land ? 1 / (ear.landAt(0).busy ?? 1) : state.zone === 'briarvale' ? 1 : 1.8);
      call(me.x, me.y, me.z);
    },
    dispose() { for (const n of BEDS) playing[n]?.stop(0.05); },
  };
}

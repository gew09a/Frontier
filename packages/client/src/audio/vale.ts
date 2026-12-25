import { AREAS, PEOPLE, VALE_STRUCTURES, areaAt, brookAt, galleryDistance, lakeAt, type AreaId } from '@frontier/shared';
import type { Call } from './lands.ts';

/**
 * Briarvale by ear: what each of its places sounds like when nobody is fighting, by day and after dark. One should know with
 * one's eyes shut whether one stands among Fell's hives or before the Paymaster's cages. Ambience plays it (ambience.ts); here
 * is only what, how much and where.
 */
type Bed = 'hall_air' | 'cold_wind' | 'tree_wind' | 'lake_lap' | 'hearth' | 'stream' | 'insects' | 'bees';
interface Place {
  /** Single voices and how often each, against each other. */
  day: readonly Call[]; /** After dark; left out: the same. */ night?: readonly Call[];
  /** What goes on all the time, on top of the wind that is everywhere. */
  beds?: Readonly<Partial<Record<Bed, number>>>;
  /** Crickets, once it is dark. */ dusk?: number;
}
const HOUSES: readonly Call[] = [['creak', 3], ['far_bell', 1]];
export const VALE_SOUNDS: Readonly<Record<AreaId, Place>> = {
  larkwell: { day: [['crow', 3], ['songbird', 2], ...HOUSES], night: [['owl', 3], ['howl_answer', 0.5], ...HOUSES] },
  goldmeadow: { day: [['songbird', 5], ['crow', 4], ['creak', 1], ['hen', 1]], night: [['owl', 3], ['creak', 1]], beds: { insects: 0.6 }, dusk: 0.9 },
  // Old oaks and no birdsong, says the map, and it is right.
  southwood: { day: [['creak', 3], ['crow', 2], ['owl', 1], ['howl_answer', 1]], night: [['owl', 4], ['howl_answer', 3], ['creak', 2]], beds: { tree_wind: 1 } },
  stillmere: { day: [['far_frog', 5], ['gull_far', 2], ['crow', 1], ['creak', 1]], night: [['far_frog', 8], ['owl', 1]], beds: { lake_lap: 1 }, dusk: 0.6 },
  crossways: { day: [['crow', 5], ['creak', 2], ['howl_answer', 1]], night: [['howl_answer', 3], ['owl', 2], ['creak', 2]] },
  candlepit: { day: [['drip', 5], ['creak', 3], ['crow', 1]], night: [['drip', 5], ['creak', 3], ['whisper', 0.5]] },
  webwood: { day: [['creak', 5], ['owl', 2], ['whisper', 1]], night: [['creak', 5], ['whisper', 2], ['owl', 2]], beds: { tree_wind: 1 } },
  northwatch: { day: [['crow', 4], ['creak', 2], ['hawk', 1]], night: [['howl_answer', 3], ['owl', 2], ['creak', 2]] },
  redsash: { day: [['crow', 4], ['creak', 3]], night: [['owl', 3], ['creak', 3], ['howl_answer', 1]] },
  barrowfield: { day: [['crow', 4], ['whisper', 4], ['far_bell', 1]], night: [['whisper', 6], ['far_bell', 2], ['owl', 1]] },
  thornkeep: { day: [['whisper', 4], ['creak', 4], ['crow', 2], ['far_bell', 1]], night: [['whisper', 5], ['creak', 4], ['far_bell', 2]], beds: { cold_wind: 0.2 } },
  // Poplars, and the pass with the wind in it.
  dawnroad: { day: [['songbird', 2], ['hawk', 2], ['crow', 2]], night: [['owl', 3], ['howl_answer', 1]], beds: { tree_wind: 0.6, cold_wind: 0.1 }, dusk: 0.4 },
  // What snores in the brambles.
  sowhollow: { day: [['bark_boar', 3], ['crow', 3], ['creak', 1]], night: [['bark_boar', 3], ['owl', 2]], beds: { insects: 0.35, tree_wind: 0.4 }, dusk: 0.7 },
  orchard: { day: [['songbird', 8], ['crow', 1]], night: [['owl', 3], ['creak', 1]], beds: { bees: 0.3, tree_wind: 0.35 }, dusk: 0.7 },
  // They sleep at night, but not all of them.
  hives: { day: [['songbird', 2], ['crow', 1]], night: [['owl', 2]], beds: { bees: 1 }, dusk: 0.3 },
  smoulder: { day: [['creak', 4], ['crow', 2]], night: [['owl', 3], ['creak', 3]], beds: { tree_wind: 0.8 } },
  farshore: { day: [['gull_far', 6], ['hawk', 1], ['far_frog', 1]], night: [['far_frog', 3], ['far_bell', 1]], beds: { lake_lap: 1, cold_wind: 0.1 } },
  // The Host keeps time. One hears it before one sees anybody.
  tithepost: { day: [['march_drum', 2], ['crow', 3], ['creak', 3]], night: [['march_drum', 2], ['creak', 3], ['owl', 2]], beds: { tree_wind: 0.3 } },
  lookout: { day: [['hawk', 4], ['crow', 2], ['march_drum', 1]], night: [['owl', 2], ['march_drum', 1], ['creak', 1]], beds: { cold_wind: 0.3 } },
  // There are no sheep there. There is a bleating, now and then.
  highfold: { day: [['crow', 3], ['bleat', 2], ['whisper', 1]], night: [['bleat', 2], ['whisper', 2], ['owl', 1]], beds: { cold_wind: 0.3, tree_wind: 0.4 } },
  // Cages and wagons: iron, wood, and somebody who beats the hour.
  wagonroad: { day: [['creak', 5], ['march_drum', 2], ['crow', 2]], night: [['creak', 5], ['march_drum', 2]], beds: { cold_wind: 0.15 } },
};
/** Between the places: birds in the south, where there are still fields, fewer and other ones towards the castle. */
const SOUTH: Place = { day: [['songbird', 5], ['crow', 3], ['creak', 0.6]], night: [['owl', 4], ['howl_answer', 1]], beds: { insects: 0.3 }, dusk: 0.6 };
const NORTH: Place = { day: [['crow', 5], ['hawk', 1], ['creak', 1]], night: [['owl', 3], ['howl_answer', 2]] };
/** Metres from Larkwell northward where the one turns into the other, and over how many. */
const TURN_Z = 60, TURN_M = 50;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Full well inside, gone `soft` metres outside. */
const near = (x: number, z: number, id: AreaId, soft: number): number => { const a = AREAS[id]; return clamp01((a.r + soft - Math.hypot(x - a.x, z - a.z)) / (soft + a.r * 0.4)); };
const IDS = Object.keys(AREAS) as AreaId[];

export const callsInVale = (x: number, z: number, night: number): readonly Call[] => { const id = areaAt(x, z), p = id ? VALE_SOUNDS[id] : z > TURN_Z ? SOUTH : NORTH; return night > 0.5 ? p.night ?? p.day : p.day; };

const INN = Object.values(PEOPLE).find((p) => p.inn) ?? AREAS.larkwell;
/** The inn's own fire, and every other one: how far it carries and how loud it is beside the inn's. */
const HEARTH_M = 24, FIRE_M = 13, FIRE = 0.6;
const BURNS: ReadonlySet<string> = new Set(['campfire', 'smithy', 'clamp', 'drawn_clamp', 'watch_kettle', 'war_fire']);
let fires: readonly { x: number; z: number }[] | null = null;
const spot = { x: Infinity, z: Infinity, fire: 0 };

/** How loud each bed is here. The wind is in all of them; by the fire it is something that happens to other people. */
export function bedsInVale(x: number, z: number, night: number, out: Record<Bed, number>): void {
  out.insects = out.bees = out.tree_wind = out.lake_lap = 0;
  let wind = 0.75 + 0.45 * clamp01(-z / 260);
  const south = clamp01((z - TURN_Z) / TURN_M + 0.5);
  out.insects = south * ((SOUTH.beds!.insects ?? 0) * (1 - night) + SOUTH.dusk! * night);
  for (let i = 0; i < IDS.length; i++) {
    const p = VALE_SOUNDS[IDS[i]!], w = near(x, z, IDS[i]!, IDS[i] === 'stillmere' || IDS[i] === 'farshore' ? 18 : 30);
    if (w <= 0) continue;
    const b = p.beds;
    if (b) { wind += (b.cold_wind ?? 0) * w; out.tree_wind = Math.max(out.tree_wind, (b.tree_wind ?? 0) * w); out.lake_lap = Math.max(out.lake_lap, (b.lake_lap ?? 0) * w); out.bees = Math.max(out.bees, (b.bees ?? 0) * w * (1 - 0.7 * night)); }
    // A place has its own grass: that of the open land gives way to it.
    out.insects += (((b?.insects ?? 0) * (1 - night) + (p.dusk ?? 0) * night) - out.insects) * w;
  }
  // Nobody knows where a lake ends better than its edge.
  out.lake_lap = Math.max(out.lake_lap * 0.5, out.lake_lap * clamp01(1.9 - lakeAt(x, z)));
  // Fires do not move, and neither does anybody in a quarter of a metre.
  if (Math.abs(x - spot.x) + Math.abs(z - spot.z) > 0.25) {
    fires ??= VALE_STRUCTURES.filter((s) => BURNS.has(s.kind)); spot.x = x; spot.z = z; spot.fire = 0;
    for (let i = 0; i < fires.length; i++) { const f = fires[i]!, dx = f.x - x, dz = f.z - z; if (dx * dx + dz * dz < FIRE_M * FIRE_M) spot.fire = Math.max(spot.fire, FIRE * (1 - Math.hypot(dx, dz) / FIRE_M)); }
  }
  const inn = clamp01(1 - Math.hypot(x - INN.x, z - INN.z) / HEARTH_M), warm = Math.max(inn, spot.fire * 0.8);
  out.hearth = Math.max(inn ** 1.5 * 1.3, spot.fire);
  // In the mine the wind stays at the mouth of it, and the dark has a sound of its own.
  const under = x < -258 ? clamp01(0.4 - galleryDistance(x, z) / 5) : 0;
  out.hall_air = 1.2 * under; out.insects *= 1 - under;
  out.cold_wind = wind * (1 - 0.55 * warm) * (1 - 0.8 * under);
  // The Lark is heard before it is seen, and hardly beyond the next hedge.
  out.stream = 1.1 * clamp01((26 - brookAt(x, z).d) / 23) ** 1.6;
}

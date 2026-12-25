import type { SoundDef } from './bank.ts';
import * as R from './recipes/weather.ts';

/** What the lands of the continent sound like (lands.ts says which land has what). All of it quiet: it lies under everything else. */
const bed = (make: SoundDef['make'], len: number, peak: number, loop: number): SoundDef => ({ make, len, peak, prio: 1, takes: 1, loop, bus: 'ambience' });
const call = (make: SoundDef['make'], len: number, peak: number, reach: number, takes = 3): SoundDef => ({ make, len, peak, prio: 1, takes, reach, bus: 'ambience' });

export const WEATHER_BANK = {
  surf: bed(R.surf, 12, -23, 1.2), stream: bed(R.stream, 9, -26, 1), sand_wind: bed(R.sandWind, 11, -26, 1.4), insects: bed(R.insects, 8, -33, 0.8), bees: bed(R.bees, 10, -30, 1),
  songbird: call(R.songbird, 1.1, -27, 26, 4), gull_far: call(R.gullFar, 1.6, -26, 34, 2), hawk: call(R.hawk, 1.3, -26, 40, 2), bleat: call(R.bleat, 0.85, -26, 26),
  hooves: call(R.hooves, 2.6, -15, 62, 3), march_drum: call(R.marchDrum, 1.1, -14, 85, 2),
  thunder_far: call(R.thunderFar, 4, -20, 90, 2), ice_crack: call(R.iceCrack, 1.2, -25, 40, 2),
} as const satisfies Record<string, SoundDef>;

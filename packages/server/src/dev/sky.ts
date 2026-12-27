import { SKY_DAY_MS, dayShare, type HeldWeather, type ServerMsg } from '@frontier/shared';
import { wallClock } from '../world/vale/night.ts';

/**
 * The hour and the weather for everybody, as the one who runs the game wants them. The hour goes on from where he has put it: the
 * clock everybody goes by (world/vale/night.ts) is only set forward, so that people go to bed and the dead come out as they would.
 * It is not saved, and it is given back when he leaves.
 */
const real = (): number => Date.now();
let ahead = 0, weather: HeldWeather = null;

export const skyHeld = (): boolean => ahead !== 0 || weather !== null;
export const skyMsg = (): Extract<ServerMsg, { t: 'sky' }> => ({ t: 'sky', wall: wallClock.now(), weather, held: skyHeld() });
/** `hour`: 0 to 24. */
export function setHour(hour: number): void {
  const share = (hour % 24) / 24, now = real();
  ahead = ((((share - dayShare(now)) % 1) + 1) % 1) * SKY_DAY_MS;
  wallClock.now = () => real() + ahead;
}
export function holdWeather(w: HeldWeather): void { weather = w; }
export function giveSkyBack(): void { ahead = 0; weather = null; wallClock.now = real; }

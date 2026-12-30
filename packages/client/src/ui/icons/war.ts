import type { HoldKind } from '@frontier/shared';
import { at, inked, line, p } from './draw.ts';

/** Holds on the map, twice each: ash grey under the white hand, and in wood and green once they are free. They join the "mk" family as `host_…` and `free_…`. */
interface Tone { body: string; shade: string; light: string; flag: string; flagShade: string; sign: string; fire: string }
const HOST: Tone = { body: '#8b847c', shade: '#5b544f', light: '#aba49a', flag: '#6d6660', flagShade: '#4a4440', sign: '#fbf7ee', fire: '#ff7a24' }, FREE: Tone = { body: '#b98a57', shade: '#84592f', light: '#d8ad78', flag: '#2f9d96', flagShade: '#1d6a70', sign: '#ffd15c', fire: '#6b6058' };
/** A hand pressed into something: palm, four fingers, a thumb. */
const hand = (c: string, x: number, y: number, k: number): string => at(`translate(${x} ${y}) scale(${k})`, p(c, 'M-7 2C-8 10 8 10 7 2V-2H-7z') + line(c, 3.6, 'M-5.500 0V-9M-1.800 0V-12M1.900 0V-11M5.500 0V-7M-6 4L-11 -1'));
const mark = (t: Tone, x: number, y: number, k: number): string => (t === HOST ? hand(t.sign, x, y, k) : p(t.sign, `M${x - 6 * k} ${y}L${x} ${y - 11 * k}L${x + 6 * k} ${y}L${x} ${y + 7 * k}z`));
const flame = (t: Tone, x: number, y: number, k: number): string => at(`translate(${x} ${y}) scale(${k})`, p(t.fire, 'M0 0C-14 -3 -13 -16 -6 -23C-5 -18 -3 -17 -2 -17C-4 -27 2 -36 6 -40C6 -31 14 -26 14 -14C14 -5 8 0 0 0z') + p(t === HOST ? '#ffd36b' : '#8d8278', 'M1 -3C-5 -5 -5 -11 -1 -15C0 -12 2 -11 3 -11C2 -16 4 -20 6 -22C6 -17 10 -14 9 -9C9 -5 6 -3 1 -3z'));
const banner = (t: Tone, x: number, y: number, w: number, h: number): string => line('#4a3420', 3.4, `M${x} ${y + h + 14}V${y - 3}`) + p(t.flag, `M${x} ${y}H${x + w}L${x + w - 5} ${y + h / 2}L${x + w} ${y + h}H${x}z`) + p(t.flagShade, `M${x} ${y + h / 2}H${x + w - 5}L${x + w} ${y + h}H${x}z`);
const stakes = (t: Tone, from: number, n: number, y: number, h: number, w: number): string => Array.from({ length: n }, (_, i) => { const x = from + i * w; return p(i % 2 ? t.body : t.light, `M${x} ${y + h}V${y + 6}L${x + w / 2} ${y}L${x + w} ${y + 6}V${y + h}z`) + p(t.shade, `M${x + w * 0.62} ${y + h}V${y + 3}L${x + w} ${y + 6}V${y + h}z`); }).join('');

const DRAW: Readonly<Record<HoldKind, (t: Tone) => string>> = {
  watch: (t) => inked(p(t.shade, 'M20 61L27 30H37L44 61H37L34 44H30L27 61z') + p(t.body, 'M16 24H48L43 35H21z') + p(t.light, 'M16 24H48L46.500 27.500H17.500z'), 6) + inked(flame(t, 32, 25, 0.62), 5),
  camp: (t) => inked(p(t.body, 'M32 14L58 56H6z') + p(t.shade, 'M32 14L58 56H40z') + p('#2b221e', 'M32 30L41 56H24z'), 6) + mark(t, 21, 44, 0.62),
  works: (t) => inked(p(t.body, 'M8 30L32 14L56 30V58H8z') + p(t.shade, 'M36 17L56 30V58H40z') + p(t.light, 'M5 32L32 13L59 32L56 37L32 20L8 37z'), 6) + inked(line('#7a5435', 5, 'M20 56L42 34') + line('#d8d4cc', 6, 'M34 29L47 42') + line('#7a5435', 5, 'M44 56L23 35') + p('#d8d4cc', 'M15 37C17 30 22 27 29 27L27 33C23 33 21 35 20 40z'), 4),
  toll: (t) => inked(p(t.body, 'M7 60V20H19V60z') + p(t.shade, 'M14 60V20H19V60z') + p(t.body, 'M45 60V20H57V60z') + p(t.shade, 'M52 60V20H57V60z') + p(t.light, 'M4 11H60V22H4z') + p(t.shade, 'M4 18H60V22H4z'), 6) + inked(line('#d8463a', 6, 'M17 44H48') + line('#fbf7ee', 6, 'M24 44H31M38 44H45'), 4),
  fort: (t) => inked(stakes(t, 4, 7, 26, 34, 8), 6) + p('#2b221e', 'M26 60V47C26 39 38 39 38 47V60z') + inked(banner(t, 30, 5, 22, 15), 4.5) + mark(t, 40, 14, 0.42),
  stronghold: (t) => inked(p(t.body, 'M5 60V24H11V29H16V24H22V29H42V24H48V29H53V24H59V60z') + p(t.shade, 'M36 60V29H42V24H48V29H53V24H59V60z') + p(t.light, 'M20 34V8H26V13H29V8H35V13H38V8H44V34z') + p(t.shade, 'M34 34V11H38V8H44V34z'), 6) + p('#2b221e', 'M24 60V48C24 39 40 39 40 48V60z') + mark(t, 32, 26, 0.72),
  kiln: (t) => inked(p(t.body, 'M8 60C6 38 18 32 23 20L25 6H39L41 20C46 32 58 38 56 60z') + p(t.shade, 'M36 6H39L41 20C46 32 58 38 56 60H38C48 40 38 26 36 6z') + p(t.light, 'M22 4H42V10H22z'), 6) + p('#241a17', 'M21 60V50C21 38 43 38 43 50V60z') + flame(t, 32, 60, 0.42) + mark(t, 32, 31, 0.68),
};
export const WAR_ICONS: Readonly<Record<string, string>> = {
  /** A wagon of ours, under its sheet. */
  wagon: inked(p('#e8dfc8', 'M8 36C6 8 20 8 32 9C46 8 58 8 56 36z') + p('#b9ac8c', 'M36 9C50 8 58 10 56 36H42C46 22 44 14 36 9z') + p('#8a5f38', 'M5 35H59V44H5z') + p('#5f3f22', 'M5 41H59V44H5z'), 6) + inked(p('#7a5435', 'M8 50A9 9 0 1 0 26 50A9 9 0 1 0 8 50z') + p('#7a5435', 'M38 50A9 9 0 1 0 56 50A9 9 0 1 0 38 50z'), 5) + p('#2b221e', 'M14 50A3 3 0 1 0 20 50A3 3 0 1 0 14 50zM44 50A3 3 0 1 0 50 50A3 3 0 1 0 44 50z'),
  ...Object.fromEntries((Object.keys(DRAW) as HoldKind[]).flatMap((k) => [[`host_${k}`, DRAW[k](HOST)], [`free_${k}`, DRAW[k](FREE)]])),
  /** Somebody of theirs who runs for help: a horn on a red ground. */
  runner: inked(p('#c9321f', 'M32 3L61 32L32 61L3 32z') + p('#8f1f17', 'M61 32L32 61L3 32z'), 6) + inked(p('#fbf0d2', 'M14 24C28 22 36 28 40 38L52 48L42 52C28 50 18 42 14 24z') + p('#d9b777', 'M14 24C22 38 32 45 42 52C28 50 16 42 14 24z') + p('#e2a33a', 'M37 35L44 31L55 44L49 51z'), 4),
  /** A party on the road: the banner, going forward. */
  march: inked(line('#4a3420', 5, 'M14 62V5') + p('#d0453a', 'M16 6H60L50 21L60 36H16z') + p('#94262a', 'M16 24H52L60 36H16z'), 6) + hand('#fbf7ee', 33, 23, 0.95),
};

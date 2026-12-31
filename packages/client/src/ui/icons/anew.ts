import { at, dot, line, p } from './draw.ts';
import type { Made } from './weathered.ts';

/**
 * Drawn anew for The Crossing: the first abilities of each class, and those of the coast whose old picture was a joke. Dull colours to begin with;
 * edge, light, dirt and shadow come from weathered.ts. Read at 32 px: one thing, large. Light from the upper left.
 */
export const C = {
  steel: '#8f989d', hi: '#b3bbbd', low: '#48525a', iron: '#454b51', ironHi: '#6b737a', leather: '#74492b', leatherLow: '#432a1a', leatherHi: '#98683f', wood: '#74512f', woodLow: '#432d1b',
  brass: '#a38248', brassHi: '#cfae6c', brassLow: '#634a25', bone: '#cfbd97', boneLow: '#8a7856', paper: '#b9a47c', paperLow: '#836d47', blood: '#84241e', bloodLow: '#4a1312', bloodHi: '#a23a2e', dark: '#15110f', teal: '#33625e', tealLow: '#1d3b39',
} as const;
const wrap = (x0: number, x1: number, y0: number, y1: number, step = 3): string => line(C.leatherLow, 1.1, Array.from({ length: Math.floor((y1 - y0) / step) }, (_, i) => `M${x0} ${y0 + i * step + 2}L${x1} ${y0 + i * step}`).join(''));
/** Point up, 72 long, around x = 32: a blade that has been used. `red`: how it looks afterwards. */
export const sword = (red = false): string => p(C.hi, 'M32 -10L26.4 0L26 14L27 16L25.9 18L25.6 39H32z') + p(C.low, 'M32 -10L37.6 0L37.9 9L36.6 11.5L38 14L38.400 39H32z') + p('#3b444a', 'M30.9 4H33.1L33.300 36H30.7z')
  + (red ? p(C.blood, 'M32 -10L26.400 0L26 14L29 11L30 19L33 13L35 22L38 12L37.600 0z') : '') + p(C.leather, 'M29 43H35V59H29z') + wrap(29, 35, 44, 59) + p(C.iron, 'M16.500 36C22 39.500 27 37.500 32 37.500C37 37.500 42 39.500 47.500 36L48.500 41C42 45 37 43.500 32 43.500C27 43.500 22 45 15.500 41z') + p(C.ironHi, 'M17 36.500C22 40 27 38.300 32 38.300V40C27 40 22 41.500 17 38.500z') + dot(C.iron, 32, 61.500, 4.600) + dot(C.ironHi, 30.800, 60.300, 1.600);
/** Along +x, the point at 0: a broad iron head, a grey feather and a red one. */
export const arrow = (long: number): string => line(C.wood, 3.2, `M-9 0H${-long}`) + line(C.woodLow, 1, `M-9 1.100H${-long}`) + p(C.hi, 'M4 0L-15 -8.500L-11 0z') + p(C.low, 'M4 0L-15 8.500L-11 0z') + line(C.dark, 1.6, 'M-13 -2.500V2.500M-15.500 -2.500V2.500')
  + p('#8d857a', `M${-long + 13} -1L${-long + 6} -8H${-long - 6}L${-long + 1} -1z`) + p(C.blood, `M${-long + 13} 1L${-long + 6} 8H${-long - 6}L${-long + 1} 1z`) + line(C.dark, 0.8, `M${-long + 7} -7L${-long + 4} -2M${-long + 1} -7L${-long - 1} -2M${-long + 6} 7L${-long + 4} 2`);
const streaks = (c: string, ...of: string[]): string => of.map((d) => p(c, d)).join('');
const boot = p(C.leather, 'M19 4L41 6L39.500 29L43 34L56 41C60 44 60 50 58.500 53L15 52L17 38z') + p(C.leatherLow, 'M34 5.500L41 6L39.500 29L43 34L56 41C60 44 60 50 58.500 53L36 52.500C42 46 38 40 34 34z') + p('#2a1b12', 'M14.500 51L59 52.500L58.500 58L42 58L40 55.500L29 55.500L28 59L14.500 58z')
  + p(C.leatherHi, 'M18.500 3L42 5L41.300 13L18.700 11z') + line(C.dark, 1.2, 'M20 20L39.500 22M18.500 34L40 31') + p(C.brass, 'M27 18.500L33 19V24L27 23.500z') + dot(C.dark, 30, 21.200, 1.200) + line(C.leatherLow, 1, 'M47 40L44 46M51 42.500L48 48');
const plank = (x: number, w: number, c: string): string => p(c, `M${x} 6H${x + w}V58H${x}z`);
const roundShield = '<clipPath id="o"><circle cx="32" cy="32" r="27"/></clipPath><g clip-path="url(#o)">' + plank(4, 11, C.wood) + plank(15, 10, '#805a36') + plank(25, 12, C.wood) + plank(37, 11, '#66462a') + plank(48, 12, '#553a22') + line(C.dark, 1.2, 'M15 4V60M25 4V60M37 4V60M48 4V60') + line('#2f1f13', 1, 'M19 14L20 26M42 40L41 52M30 48V58M8 30L10 40') + '</g>'
  + `<circle cx="32" cy="32" r="26" fill="none" stroke="${C.iron}" stroke-width="6"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => dot(C.steel, 32 + 26 * Math.cos(i * 0.785 + 0.4), 32 + 26 * Math.sin(i * 0.785 + 0.4), 1.7)).join('') + dot(C.iron, 32, 32, 11) + dot(C.steel, 32, 32, 7.500) + dot(C.hi, 30, 29.500, 3);
const bolt = p('#e0a63c', 'M38 2L18 29H28L22 41L36 30H31L44 12H35z') + p('#fff0c0', 'M36 7L23 27H31L28 34L33 28H28L40 13H33z');

export const ANEW_ABILITIES: Readonly<Record<string, Made>> = {
  // ── Warrior ────────────────────────────────────────────────────────────────────
  auto_warrior: { base: '#7a5638', layers: [['steel', at('rotate(45 32 32) translate(0 2)', sword())]] },
  savage_strike: { base: '#7c1b1b', layers: [
    ['solid', p(C.blood, 'M2 58C8 46 12 44 14 34L20 42L24 28L29 40L40 34L36 45L52 46L40 51L48 62L30 56L22 64L18 56z') + p(C.bloodLow, 'M14 54C20 50 26 50 33 47C30 53 24 54 20 58z') + dot(C.blood, 8, 32, 2.600) + dot(C.blood, 56, 54, 2.800) + dot(C.bloodHi, 47, 38, 1.800) + dot(C.blood, 5, 41, 1.600)],
    ['steel', at('rotate(222 34 30) translate(2 0) scale(1.040)', sword(true))]] },
  cleave: { base: '#8a4a22', layers: [
    ['fire', p('#7c2412', 'M1 44C2 14 30 -6 63 12C46 8 26 14 12 46z') + p('#d9c3a0', 'M2 38C6 14 32 -2 62 12C40 4 18 14 5 40z')],
    ['steel', at('translate(-2 14) rotate(78 32 32) scale(.96)', sword())]] },
  rush: { base: '#8c3d1d', layers: [
    ['haze', streaks('#d9c7a6', 'M-4 14L26 17L24 22L-4 20z', 'M-4 31L20 32L20 38L-4 37z', 'M-4 48L26 47L28 54L-4 55z')],
    ['steel', at('rotate(10 36 34)', p(C.steel, 'M15 34C13 15 25 5 38 6C51 7 58 17 58 29L62 36L54 40L55 56L38 61C24 58 16 48 15 34z') + p(C.low, 'M38 6C51 7 58 17 58 29L62 36L54 40L55 56L38 61C36 54 40 48 41 41L34 39C32 26 34 14 38 6z') + p(C.dark, 'M34 28L60 27L60.500 32L36 35z') + p(C.iron, 'M33 22L58 22L59.500 27L33 29z') + p(C.brass, 'M20 11C28 1 46 0 54 14L50 16C42 7 30 7 24 14z') + line(C.dark, 1.8, 'M45 42L47 54M50 41L51.500 53') + line(C.low, 1.2, 'M20 26L28 22M19 38L30 42M22 46L27 47') + dot(C.hi, 24, 33, 1.700) + dot(C.hi, 29, 50, 1.700))]] },
  shield_bash: { base: '#4a7090', layers: [['solid', at('translate(-5 6) rotate(-14 32 32) scale(.92)', roundShield)], ['fire', at('translate(19 -1) scale(.98)', bolt)]] },
  shield_slam: { base: '#94642c', layers: [
    ['haze', p('#e8d6b0', 'M36 34L62 2L52 26L68 28L54 38L66 58L46 46L42 62z')],
    ['steel', at('translate(-6 3) rotate(-10 30 32)', p(C.iron, 'M8 9L32 2L56 9C57 35 47 52 32 62C17 52 7 35 8 9z') + p(C.blood, 'M13 13L32 7.500V56C20 48 12.500 34 13 13z') + p(C.bloodLow, 'M51 13L32 7.500V56C44 48 51.500 34 51 13z') + p(C.steel, 'M29 6H35V57L32 59.500L29 57zM10 25H54V31H11z') + dot(C.steel, 32, 28, 7) + dot(C.hi, 30.500, 26.500, 2.600) + line(C.dark, 1.3, 'M18 38L25 46M40 14L47 20M44 40L40 48'))]] },
  // ── Mage ───────────────────────────────────────────────────────────────────────
  auto_mage: { base: '#46567c', layers: [
    ['solid', at('rotate(45 32 32)', p(C.wood, 'M29 16C31 24 28.500 34 30 44L29 74H35L34.500 46C36 36 33.500 26 35.500 16z') + p(C.woodLow, 'M33 18C34 28 32.500 38 34 48V74H35L34.500 46C36 36 33.500 26 35.500 16z') + line(C.wood, 4.200, 'M31 18C20 16 17 6 22 -5M33 18C44 16 47 6 42 -5') + line(C.woodLow, 1.300, 'M35 18C44 15 46 6 42.500 -3') + wrap(28.500, 36, 26, 36, 2.600))],
    ['fire', at('rotate(45 32 32)', p('#4f9fc4', 'M32 -12L39.500 1L32 14L24.500 1z') + p('#d9f4ff', 'M32 -7L35 1L32 8L28 1z'))]] },
  firebolt: { base: '#7a2614', layers: [
    ['fire', p('#8c2410', 'M60 2C68 22 58 46 38 48C28 49 22 54 2 63C10 52 8 48 13 42L0 45C10 36 15 30 18 23C24 8 42 0 60 2z') + p('#d9581a', 'M57 6C62 22 53 41 38 42C28 43 22 47 12 53C18 44 18 38 23 29C29 14 42 6 57 6z') + p('#f4a537', 'M54 11C57 24 49 35 39 36C31 37 26 40 20 45C24 37 25 33 29 27C34 16 43 11 54 11z') + p('#fff0c4', 'M50 15C52 24 46 31 40 31C34 31 33 26 36 22C39 17 44 15 50 15z')],
    ['fire', dot('#f08a2c', 8, 24, 1.500) + dot('#f0b04a', 24, 58, 1.400) + dot('#d9581a', 14, 14, 1.300) + dot('#f0b04a', 46, 55, 1.500)]] },
  arcane_blast: { base: '#4b3277', layers: [
    ['fire', p('#4c2590', 'M33 1L38 19L54 8L46 24L64 28L47 36L58 53L41 45L36 63L28 46L11 57L19 39L0 37L18 29L6 11L25 20z') + p('#9a5ad6', 'M33 10L36 23L47 16L42 27L54 30L42 34L48 46L38 40L34 53L29 40L18 47L24 36L11 35L24 30L16 18L27 24z') + p('#f0ddff', 'M33 20L35 28L43 30L36 34L34 43L30 35L22 33L29 29z')],
    ['solid', p('#2c1c48', 'M52 44L60 48L55 55zM8 20L3 24L9 28zM44 4L49 1L50 7zM18 52L23 55L19 60z')]] },
  blink: { base: '#3d2f70', layers: [
    ['fire', p('#6a40ba', 'M38 -4C66 10 68 54 40 68C12 54 12 10 38 -4z') + p('#a97de8', 'M39 3C60 16 61 50 40 61C20 50 20 16 39 3z') + p('#efe2ff', 'M39 16C44 26 44 40 40 50C35 40 35 26 39 16z')], ['haze', streaks('#8f78c8', 'M-4 20L18 22L18 26L-4 25z', 'M-4 34L14 35L14 40L-4 39z', 'M-4 50L12 50L12 54L-4 55z')],
    ['solid', at('translate(14 8) scale(.84)', p('#1b1524', 'M29 9C35 9 38 15 36 21C42 27 41 38 39 44L43 62H33L30 50L22 63H12L18 44C15 34 17 26 23 21C22 14 24 9 29 9z') + p('#5a4a78', 'M25 13C22 16 23 20 24 22C18 27 17 35 20 43L15 60L22 44C20 36 21 28 27 23C25 19 25 16 25 13z') + p('#0b0810', 'M30 12C34 13 35 18 33 21C30 21 28 18 28 15z'))]] },
  lull: { base: '#2f3a63', layers: [
    ['ice', p('#b9b8a8', 'M36 2C18 5 5 18 5 35C5 52 19 63 36 62C46 61 54 56 59 48C41 53 26 43 24 28C23 17 28 8 36 2z') + p('#74746c', 'M5 35C5 52 19 63 36 62C46 61 54 56 59 48C44 57 20 52 13 26C8 28 5 31 5 35z') + dot('#8b8a7e', 15, 30, 3) + dot('#8b8a7e', 24, 48, 3.800) + dot('#8b8a7e', 18, 20, 1.800)],
    ['solid', line('#d3c9b4', 3.600, 'M34 24C40 32 53 32 60 22') + line('#d3c9b4', 2.600, 'M38 28L35 34M44 30.500L43 37M51 30L53 36M56.500 26.500L61 31')]] },
  // ── Ranger ─────────────────────────────────────────────────────────────────────
  auto_ranger: { base: '#59653a', layers: [
    ['solid', at('rotate(45 32 32)', line('#a49a82', 1.300, 'M21 -3L13 32L21 67') + p(C.wood, 'M18 -7C24 -4 40 8 46 24C48 29 48 35 46 40C40 56 24 68 18 71L22 66C32 56 39 46 40 38V26C39 18 32 8 22 -2z') + p(C.woodLow, 'M42 16L46 24C48 29 48 35 46 40C40 56 24 68 18 71C34 58 43 46 43.500 32z') + p(C.leatherLow, 'M39 24H48V40H39z') + wrap(39, 48, 25, 40))], ['steel', at('rotate(45 32 32) translate(63 32)', arrow(47))]] },
  quick_shot: { base: '#8d6a35', layers: [['haze', streaks('#dccba3', 'M-2 40L28 12L31 15L2 46z', 'M18 66L46 38L49 41L26 68z')], ['steel', at('translate(59 5) rotate(-45) scale(1.120)', arrow(56))]] },
  aimed_shot: { base: '#6d2a26', layers: [
    ['solid', p('#5d3d2c', 'M-2 26C14 8 50 6 66 24L66 44C50 58 14 58 -2 40z') + p('#2a1a14', 'M2 33C14 15 50 14 62 32C50 50 14 50 2 33z') + p('#b8ab8f', 'M6 33C17 20 47 19 58 32C47 45 17 45 6 33z') + p('#6f6350', 'M6 33C17 20 47 19 58 32C47 26 17 27 6 33z') + line('#3a251b', 2.600, 'M-2 20C16 3 48 2 66 17') + line('#3a251b', 1.400, 'M10 52C22 58 42 58 54 51') + line('#a3705a', 1.800, 'M50 4L44 18M42 48L39 60')],
    ['fire', dot('#7a4a12', 32, 32, 12.500) + dot('#d08a28', 32, 32, 10)], ['solid', dot(C.dark, 32, 32, 5) + line(C.dark, 1, 'M32 21V26M32 38V43M21 32H26M38 32H43') + dot('#f2e9d4', 28.500, 28, 1.900)]] },
  disengage: { base: '#28655d', layers: [
    ['haze', streaks('#c9d2c0', 'M-4 8L20 14L20 19L-4 15z', 'M-4 27L14 30L14 35L-4 34z', 'M-4 46L16 47L18 53L-4 53z') + dot('#b7ab90', 52, 60, 5) + dot('#b7ab90', 40, 63, 4)], ['solid', at('translate(8 -4) rotate(-24 32 32) scale(.96)', boot)]] },
  pinning_shot: { base: '#6d5a3c', layers: [
    ['solid', p('#3b2d1e', 'M-2 56L10 53L22 56L34 52L46 56L58 53L66 56V66H-2z') + at('translate(-9 7) scale(.86 .84)', boot)], ['solid', p(C.blood, 'M27 43C31 39 38 40 40 44C41 50 39 55 34 60C33 54 26 52 25 48z')],
    ['steel', at('translate(26 57) rotate(125) scale(1.160)', p(C.wood, 'M-12 -2H-50V2H-12z') + line(C.woodLow, 1.100, 'M-12 1.300H-50') + p('#8d857a', 'M-34 -1L-41 -9.500H-55L-47 -1z') + p(C.blood, 'M-34 1L-41 9.500H-55L-47 1z') + line(C.dark, 0.900, 'M-40 -8L-43 -2M-46 -8L-48 -2M-41 8L-43 2'))]] },
  // ── The coast, where the old picture was a joke ────────────────────────────────
  smoke_pot: { base: '#4c4c4e', layers: [
    ['haze', dot('#8f8b84', 20, 20, 14) + dot('#a6a29a', 42, 16, 15) + dot('#c4bfb5', 31, 27, 12) + dot('#77736d', 52, 30, 9)], ['solid', p(C.dark, 'M20 34C20 30 44 30 44 34L43 38H21z') + p('#7b4b30', 'M19 34C24 38 40 38 45 34L47 40C54 46 52 58 42 62H22C12 58 10 46 17 40z') + p('#472a1b', 'M40 37L45 34L47 40C54 46 52 58 42 62H32C44 56 44 44 40 37z') + line('#2b1a10', 1.500, 'M14 47C24 51 40 51 50 47M24 53L27 61')]] },
  grit: { base: '#6a5b49', layers: [
    ['steel', p(C.steel, 'M10 30C9 20 15 16 20 18C22 12 29 11 32 15C36 11 43 12 45 17C51 15 56 20 55 28L54 42C53 50 48 53 46 55L47 64H19L19 55C13 51 10 42 10 30z') + p(C.low, 'M36 64C46 56 48 40 45 17C51 15 56 20 55 28L54 42C53 50 48 53 46 55L47 64z') + line(C.dark, 1.900, 'M20 18L21 33M32 15V33M44.500 17L43.500 33M11 34H37C41 34 42 41 37 42H25') + line(C.dark, 1.300, 'M18 54H47') + dot(C.brass, 24, 59, 1.600) + dot(C.brass, 33, 59, 1.600) + dot(C.brass, 41, 59, 1.600) + dot(C.hi, 16, 24, 1.700) + dot(C.hi, 27, 20, 1.700) + dot(C.hi, 39, 20, 1.700)]] },
  rouse: { base: '#8a3a24', layers: [
    ['fire', p('#8a3216', 'M4 62C8 40 20 26 40 24C30 34 40 40 58 36C50 50 34 60 4 62z')], ['solid', at('rotate(8 32 32)', p(C.woodLow, 'M11 0H15.500V66H11z') + p(C.brass, 'M13.200 -7L17.500 0L13.200 4L9 0z') + p(C.teal, 'M15 5C26 1 38 10 58 5L52 16L60 24L48 28L56 38L44 37L42 44L34 38L15 41z') + p(C.tealLow, 'M36 7C42 8 50 7 58 5L52 16L60 24L48 28L56 38L44 37L42 44L34 38C38 30 40 18 36 7z') + p(C.bone, 'M29 13L37 23L29 33L21 23z') + p(C.teal, 'M29 18L33 23L29 28L25 23z'))]] },
  hush: { base: '#43366e', layers: [
    ['fire', p('#5a35a0', 'M32 0C52 6 62 20 60 38C58 54 44 64 30 62C12 60 2 46 4 28C6 12 18 2 32 0z')],
    ['solid', p('#a07f63', 'M18 64L16 46C9 41 4 33 5 28C7 24 12 26 14 30L18 34L16 12C16 7 22 7 23 12L26 28L27 6C28 1 34 1 34 6L35 28L39 9C40 4 46 5 45 10L43 30L48 21C51 17 56 20 54 25L48 46L46 64z') + p('#5f4736', 'M34 64C42 54 44 42 43 30L48 21C51 17 56 20 54 25L48 46L46 64z') + line('#3b2a20', 1.500, 'M17 46C24 40 34 39 42 43M22 54C28 49 36 49 40 52M26 30L27 36M35 30V36') + p(C.leatherLow, 'M17 57H47V64H18z')]] },
  field_dressing: { base: '#5c7048', layers: [
    ['solid', at('rotate(-18 32 32)', p('#b9ab8c', 'M22 14H50V40H22z') + p('#7d7058', 'M22 32H50V40H22z') + p('#c9bb9b', 'M50 14C57 14 59 40 50 40C43 40 43 14 50 14z') + line('#6b5e47', 1.500, 'M50 19C53.500 20 54 34 50 35C47 34 47 22 50 19M50 24V30') + line('#8b7d62', 1, 'M22 20H44M22 26H44') + p('#b3a585', 'M22 14C16 14 14 20 16 27L6 44L4 60L18 54L26 40H22z') + p(C.blood, 'M10 46L17 38L22 42L16 51L8 54z') + p(C.bloodHi, 'M12 46L17 41L19 43L14 49z') + line('#8b7d62', 1, 'M8 58L10 48M14 56L22 40'))]] },
  mark_prey: { base: '#6e2224', layers: [
    ['solid', p('#7f6b52', 'M6 12L30 3L56 10L60 36L48 58L20 61L4 42z') + p('#4e4031', 'M56 10L60 36L48 58L20 61C40 50 52 34 56 10z') + `<circle cx="32" cy="32" r="15.500" fill="none" stroke="#86201a" stroke-width="4.800"/>` + line('#86201a', 4.200, 'M32 6V21M32 43V58M7 32H21M43 32H57') + dot('#a3301f', 32, 32, 4) + line('#4e4031', 1.200, 'M12 18L20 14M44 52L52 40')]] },
  split_plate: { base: '#4c5a6c', layers: [
    ['steel', p(C.steel, 'M12 8L23 4C26 11 38 11 41 4L52 8L56 27L49 33L50 54L32 62L14 54L15 33L8 27z') + p(C.low, 'M41 4L52 8L56 27L49 33L50 54L32 62C42 44 44 24 41 4z') + line(C.low, 1.500, 'M17 38L30 43M47 38L36 43M17 46L29 51M47 46L36 51') + dot(C.hi, 15, 12, 1.700) + dot(C.hi, 49, 12, 1.700)],
    ['solid', p(C.dark, 'M40 -2L30 16L37 20L25 34L32 38L22 58L36 40L30 36L42 22L36 17L46 2z')], ['fire', p('#d9902e', 'M39 4L33 16L39 20L29 33L34 37L28 48L35 38L31 34L41 21L36 17z')]] },
  defensive_stance: { base: '#2d6b66', layers: [
    ['steel', at('translate(0 1)', p(C.iron, 'M7 9L32 1L57 9C58 36 48 53 32 63C16 53 6 36 7 9z') + p(C.teal, 'M12 13L32 6.500V57C19 49 11.500 34 12 13z') + p(C.tealLow, 'M52 13L32 6.500V57C45 49 52.500 34 52 13z') + p(C.bone, 'M32 13L43 30L32 47L21 30z') + p(C.boneLow, 'M32 13L43 30L32 47z') + p(C.teal, 'M32 21L37.500 30L32 39L26.500 30z') + [[13, 13], [51, 13], [11.500, 28], [52.500, 28], [18, 44], [46, 44]].map(([x, y]) => dot(C.steel, x!, y!, 1.800)).join('') + line(C.dark, 1.200, 'M16 22L24 18M42 50L46 40'))]] },
  ember_brand: { base: '#6b2616', layers: [
    ['steel', line(C.iron, 5.500, 'M2 62L34 30') + line(C.ironHi, 1.400, 'M2 60L33 29') + p(C.leatherLow, 'M-2 58L12 44L18 50L4 66z')], ['fire', p('#7a1d0c', 'M22 18L42 2L62 20L46 42L26 40z')],
    ['fire', `<circle cx="42" cy="22" r="13" fill="none" stroke="#d9581a" stroke-width="6.500"/>` + `<circle cx="42" cy="22" r="13" fill="none" stroke="#ffc561" stroke-width="2.200"/>` + line('#e8812a', 5, 'M42 10V34M33 28L51 16') + line('#ffd587', 1.600, 'M42 11V33M34 27.500L50 16.500')]] },
  cold_needles: { base: '#2c6284', layers: [['ice', [[18, 20, 0.8], [33, 33, 1.050], [48, 46, 0.8]].map(([x, y, k]) => at(`translate(${x} ${y}) rotate(45) scale(${k})`, p('#cfe6ee', 'M0 -34L-5.500 -6L-2.500 32H0z') + p('#5f9ab8', 'M0 -34L5.500 -6L2.500 32H0z'))).join('')]] },
};

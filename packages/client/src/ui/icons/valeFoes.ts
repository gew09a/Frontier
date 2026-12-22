import { at, dot, INK, inked, line, p, poly, star } from './draw.ts';

/** Portraits of what lives in Briarvale: one head per kind, dressed up for its leaders. Read at 46 px. */
const GOLD = '#ffd15c', GOLD_D = '#d9861c', BONE = '#f3e6c4', BONE_D = '#bfa77c';

const boar = inked(p('#8a5a40', 'M12 14L8 2L22 9C28 7 36 7 42 9L56 2L52 14C58 24 58 38 50 48L42 58H22L14 48C6 38 6 24 12 14z') + p('#5f3a2c', 'M42 9L56 2L52 14C58 24 58 38 50 48L42 58H32V8C36 7.500 39 8 42 9z') + p('#4a2c24', 'M25 6L32 1L39 6L35 26H29z'))
  + p(INK, 'M17 26L28 30L26 36H19zM47 26L36 30L38 36H45z') + dot('#ff5a3c', 23.500, 32, 2) + dot('#ff5a3c', 40.500, 32, 2) + inked(p('#c98a78', 'M20 43C20 38 44 38 44 43V52C44 57 20 57 20 52z'), 4) + dot(INK, 27.500, 47.500, 3) + dot(INK, 36.500, 47.500, 3) + inked(p(BONE, 'M18 52C10 50 8 42 10 34C14 40 18 44 23 46zM46 52C54 50 56 42 54 34C50 40 46 44 41 46z'), 4);

const wolf = (a: string, b: string, muzzle: string, eye: string, extra = ''): string =>
  inked(p(a, 'M8 30L10 3L24 15H40L54 3L56 30L49 42L41 47L36 61H28L23 47L15 42z') + p(b, 'M32 15H40L54 3L56 30L49 42L41 47L36 61H32z')) + p(muzzle, 'M24 38L32 33L40 38L37 57H27z') + p(INK, 'M27 53H37L34 59H30z')
  + p(INK, 'M13 27L28 32L26 38L18 36zM51 27L36 32L38 38L46 36z') + p(eye, 'M17 30.500L26 33.500L24.500 36L19 34.500zM47 30.500L38 33.500L39.500 36L45 34.500z') + extra;

const bear = inked(dot('#6d4a34', 13, 15, 10) + dot('#4a3024', 51, 15, 10) + p('#7d563c', 'M8 32C8 14 20 8 32 8C44 8 56 14 56 32C56 48 46 60 32 60C18 60 8 48 8 32z') + p('#54382a', 'M32 8C44 8 56 14 56 32C56 48 46 60 32 60C44 46 46 26 32 8z')) + p('#c9a27c', 'M20 42C20 32 44 32 44 42C44 54 38 57 32 57C26 57 20 54 20 42z') + p(INK, 'M26 37H38L35 43H29zM31 43H33V50H31z') + p(INK, 'M14 25L26 29L25 34L17 32zM50 25L38 29L39 34L47 32z') + dot('#ffc25e', 21.500, 30.500, 1.800) + dot('#ffc25e', 42.500, 30.500, 1.800);

const frog = (a: string, b: string, belly: string, extra = ''): string =>
  inked(dot(a, 16, 16, 12) + dot(b, 48, 16, 12) + p(a, 'M4 36C4 22 16 16 32 16C48 16 60 22 60 36C60 50 50 59 32 59C14 59 4 50 4 36z') + p(b, 'M32 16C48 16 60 22 60 36C60 50 50 59 32 59C46 48 48 30 32 16z')) + p(belly, 'M10 42C20 50 44 50 54 42C52 52 44 57 32 57C20 57 12 52 10 42z') + line(INK, 3, 'M8 38C18 47 46 47 56 38')
  + dot('#fff3b0', 16, 16, 7.500) + dot('#fff3b0', 48, 16, 7.500) + p(INK, 'M14 10H18V22H14zM46 10H50V22H46z') + dot(INK, 27, 30, 1.800) + dot(INK, 37, 30, 1.800) + extra;

const mole = (a: string, b: string, extra: string): string =>
  inked(p(a, 'M10 40C10 24 20 18 32 18C44 18 54 24 54 40C54 52 45 61 32 61C19 61 10 52 10 40z') + p(b, 'M32 18C44 18 54 24 54 40C54 52 45 61 32 61C42 50 44 32 32 18z')) + inked(p('#f0a898', 'M25 40C25 36 39 36 39 40C39 46 35 49 32 49C29 49 25 46 25 40z'), 4) + p(BONE, 'M28 50H36V57H28z') + line(INK, 1.500, 'M32 50V57')
  + dot(INK, 21, 36, 5) + dot(INK, 43, 36, 5) + dot('#ffd36b', 20, 35, 2.200) + dot('#ffd36b', 42, 35, 2.200) + line(INK, 2, 'M22 45L11 43M22 48L12 50M42 45L53 43M42 48L52 50') + extra;
const candle = (x: number, y: number, h: number): string => p('#fff0c4', `M${x - 4} ${y - h}h8V${y}h-8z`) + p('#d9bf82', `M${x + 1} ${y - h}h3V${y}h-3z`) + p('#ff9a2e', `M${x} ${y - h - 13}c6 5 5 12 0 12c-5 0 -6 -7 0 -12z`);

const spider = (a: string, b: string, eye: string, extra = ''): string =>
  inked(line('#3a3040', 5, 'M20 26L6 12L3 24M18 34L2 34M19 42L5 50L4 60M44 26L58 12L61 24M46 34L62 34M45 42L59 50L60 60'), 5) + inked(p(a, 'M12 32C12 16 22 10 32 10C42 10 52 16 52 32C52 46 42 54 32 54C22 54 12 46 12 32z') + p(b, 'M32 10C42 10 52 16 52 32C52 46 42 54 32 54C44 42 44 22 32 10z')) + inked(p(BONE, 'M24 48L28 60L31 49zM40 48L36 60L33 49z'), 4)
  + [[23, 34, 5], [41, 34, 5], [28, 24, 3], [36, 24, 3], [19, 25, 2.200], [45, 25, 2.200]].map(([x, y, r]) => dot(INK, x!, y!, r! + 1.500) + dot(eye, x!, y!, r!)).join('') + extra;

const bandit = (hood: string, hoodD: string, extra = ''): string =>
  inked(p(hood, 'M32 3C48 5 56 20 56 40L50 60H14L8 40C8 20 16 5 32 3z') + p(hoodD, 'M32 3C48 5 56 20 56 40L50 60H36C48 42 46 18 32 3z')) + p('#d9a47c', 'M18 24C22 17 42 17 46 24V36H18z') + p(INK, 'M20 27L30 30L28 34H22zM44 27L34 30L36 34H42z') + dot('#fff6dc', 25.500, 31.500, 1.500) + dot('#fff6dc', 38.500, 31.500, 1.500) + inked(p('#d63a34', 'M14 35H50L46 54L32 62L18 54z') + p('#96202c', 'M34 35H50L46 54L32 62z'), 4) + line('#96202c', 2.500, 'M18 41L30 46') + extra;

const skull = (a: string, b: string, glow: string, extra = ''): string =>
  inked(p(a, 'M10 28C10 12 20 5 32 5C44 5 54 12 54 28C54 38 48 40 47 46V59H17V46C16 40 10 38 10 28z') + p(b, 'M34 5C46 7 54 14 54 28C54 38 48 40 47 46V59H34C44 46 44 22 34 5z')) + p(INK, 'M17 25L30 29L27 40L18 38zM47 25L34 29L37 40L46 38zM32 39L36 47H28z') + dot(glow, 24, 33.500, 2.800) + dot(glow, 40, 33.500, 2.800) + line(INK, 2.500, 'M24 51V59M32 51V59M40 51V59') + extra;
const crown = (y: number, a: string, b: string): string => inked(p(a, `M9 ${y}L6 ${y - 18}L19 ${y - 8}L32 ${y - 22}L45 ${y - 8}L58 ${y - 18}L55 ${y}z`) + p(b, `M32 ${y - 22}L45 ${y - 8}L58 ${y - 18}L55 ${y}H32z`), 5);

export const VALE_EMBLEMS: Readonly<Record<string, string>> = {
  boar,
  wolf: wolf('#8d8a8c', '#5f5b63', '#d6d0c8', '#ffd84a'),
  greymaw: wolf('#6a6672', '#3e3a48', '#eceaea', '#ff5a3c', inked(line('#ff8a78', 2.500, 'M44 14L37 27M49 16L43 28'), 2) + inked(p('#fffaf0', 'M26 47L28 55L30 48zM38 47L36 55L34 48z'), 2)),
  bear,
  bogling: frog('#7fae4a', '#4f7c33', '#d3dd8a'),
  bogling_caller: frog('#4f9fa0', '#2f6c74', '#c9e6d0', inked(p('#bfeaff', 'M32 1C36 6 38 9 38 12A6 6 0 0 1 26 12C26 9 28 6 32 1z'), 4)),
  mudwallow: at('translate(2 6) scale(.92)', frog('#8a7a3c', '#5c5128', '#d9c98a', dot('#6b5d2c', 22, 26, 2.500) + dot('#6b5d2c', 43, 27, 3) + dot('#6b5d2c', 33, 23, 2) + inked(p(GOLD, 'M22 8L20 -2L27 3L32 -4L37 3L44 -2L42 8z') + p(GOLD_D, 'M32 -4L37 3L44 -2L42 8H32z'), 4))),
  burrowkin: at('translate(3 8) scale(.88)', mole('#8a6a58', '#5f463c', inked(p('#c98b45', 'M14 24C14 12 50 12 50 24z') + p('#8f5f28', 'M34 15C44 16 50 19 50 24H34z') + candle(32, 15, 6), 4))),
  fusetosser: mole('#7a5e6a', '#523d4a', inked(p('#a8313a', 'M12 23C20 14 44 14 52 23L48 28C40 23 24 23 16 28z'), 4) + inked(dot('#4a3a44', 53, 52, 9) + line('#d9bf82', 3, 'M57 44C60 40 58 37 62 35'), 4) + star('#ffd36b', 61, 34, 5, 5, 2)),
  tallowick: at('translate(3 8) scale(.88)', mole('#a98a6c', '#75583f', inked(candle(16, 20, 6) + candle(48, 20, 6) + candle(32, 16, 6) + p(GOLD, 'M9 17H55L52 27H12z') + p(GOLD_D, 'M34 17H55L52 27H34z'), 4))),
  spinner: spider('#6a6188', '#443c5e', '#e34a5a'),
  spiderling: at('translate(8 10) scale(.76)', spider('#8d84aa', '#5f5680', '#ffb0a8')),
  silkmother: spider('#e6dfe8', '#a89ab4', '#c4243a', inked(p('#c4243a', 'M32 12L37 20L32 27L27 20z'), 3) + inked(p('#c9bcd4', 'M20 14L18 2L25 9L32 1L39 9L46 2L44 14C38 8 26 8 20 14z'), 4)),
  cutthroat: bandit('#6b5a4c', '#453930'),
  poacher: bandit('#5f7a44', '#3e542c', inked(p('#e8c04a', 'M50 18C58 10 60 4 60 -1C52 3 47 9 46 15z') + line('#8a5a24', 1.500, 'M58 3L49 15'), 3)),
  rusk: bandit('#3f3a58', '#28243c', inked(p('#2b2740', 'M2 20C8 6 22 0 32 0C42 0 56 6 62 20C52 14 42 12 32 12C22 12 12 14 2 20z') + p(GOLD, 'M3 20C13 14 22 12 32 12C42 12 51 14 61 20L60 23C50 17 42 15.500 32 15.500C22 15.500 14 17 4 23z'), 4)),
  skeleton: skull(BONE, BONE_D, '#ffb35c'),
  wight: skull('#b7cfd0', '#7d999f', '#7ff0e0', inked(p('#3d5a66', 'M4 60C2 30 8 6 32 1C56 6 62 30 60 60L51 46C54 24 46 11 32 11C18 11 10 24 13 46z'), 4)),
  barrow_guard: skull('#d9cba6', '#a08f68', '#ff7a3c', inked(p('#77808c', 'M8 24C8 8 20 1 32 1C44 1 56 8 56 24V30H50V22H36V36H28V22H14V30H8z') + p('#525a68', 'M34 1C46 2 56 9 56 24V30H50V22H36V36H34z'), 4)),
  hollow_king: at('translate(3 7) scale(.89)', skull('#c9c2b0', '#8f8672', '#8affd0', crown(18, '#d9b45c', '#97712a') + line('#4a5c3a', 3, 'M10 15C18 20 24 10 32 16C40 22 48 10 55 15') + poly('#4a5c3a', '20 15L18 8L24 13') + poly('#4a5c3a', '44 16L47 9L49 15'))),
};

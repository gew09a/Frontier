import { C } from './anew.ts';
import { at, dot, line, p } from './draw.ts';
import type { Made } from './weathered.ts';

/** The buttons on the right side, by what they open. Without a ground: they lie on a dark plate, so each has a side that catches the light. */
const lines = (d: string): string => line('#5c4526', 1.7, d);
const person = (cloak: string, low: string, hair: string): string => p(cloak, 'M4 64C4 50 12 43 24 40H40C52 43 60 50 60 64z') + p(low, 'M36 40H40C52 43 60 50 60 64H40C44 54 42 46 36 40z') + p('#8d6a50', 'M26 32H39V42C35 47 30 47 26 42z') + p('#b18d6d', 'M20 18C20 8 26 5 32.500 5C40 5 45 9 45 18C45 28 40 38 32.500 38C25 38 20 28 20 18z') + p('#7a5a44', 'M34 5C41 6 45 10 45 18C45 28 40 38 33 38C39 30 40 16 34 5z')
  + p(hair, 'M18 22C15 6 24 0 33 0C43 0 50 7 47 23C44 20 44 13 40 11C33 14 26 13 22 11C20 14 20 19 18 22z') + p(hair, 'M22 27C26 31 39 31 43 27C43 36 38 43 32.500 43C27 43 22 36 22 27z') + line('#3a271c', 1.600, 'M25 20.500H30M36 20.500H41') + dot(C.brass, 32, 48, 3.400);
const teeth = Array.from({ length: 8 }, (_, i) => at(`rotate(${i * 45 + 8} 32 32)`, p(i % 3 ? C.iron : '#5d5148', 'M26.500 1.500L37.500 2L39.500 14H24.500z'))).join('');

export const ANEW_MENU: Readonly<Record<string, Made>> = {
  map: { layers: [
    ['solid', p(C.paper, 'M3 13L21 6L42 13L61 7L59 25L62 36L60 52L43 58L22 51L3 58L5 40L2 28z') + p(C.paperLow, 'M42 13L61 7L59 25L62 36L60 52L43 58z') + p('#9d8760', 'M21 6L30 9L30 54L22 51z') + p('#5b4526', 'M3 58L5 50L10 55zM61 7L60 14L54 9.500zM26 7.600L29 12L31 9.300z') + line('#7d6a48', 1.500, 'M8 22C12 18 15 23 18 19M46 46C50 42 53 47 56 43M34 18L38 14L42 19') + line(C.blood, 3.200, 'M10 46L16 41M20 38L26 39M30 36L34 30M38 27L43 27') + line(C.blood, 4, 'M46 17L55 26M55 17L46 26')]] },
  log: { layers: [
    ['solid', p(C.paper, 'M13 9H50L52 24L49 34L51 54H15L13 40L16 28z') + p(C.paperLow, 'M38 9H50L52 24L49 34L51 54H40C45 40 43 22 38 9z') + lines('M21 21H43M21 28H40M21 35H43') + p(C.wood, 'M7 3H57V11H7z') + p(C.woodLow, 'M7 8H57V11H7zM7 52H57V61H7z') + p(C.wood, 'M7 52H57V57H7z') + dot(C.brass, 7, 7, 4) + dot(C.brass, 57, 7, 4) + dot(C.brass, 7, 56.500, 4) + dot(C.brass, 57, 56.500, 4)], ['solid', p(C.bloodHi, 'M37 37C42 35 48 38 47 44C47 49 41 52 37 49C32 48 32 40 37 37z') + dot(C.blood, 40, 43.500, 3.200)]] },
  character: { layers: [
    ['steel', p(C.iron, 'M2 62C2 48 10 43 21 43L32 48L43 43C54 43 62 48 62 62z') + p(C.low, 'M3 60C3 49 10 45 19 45L22 60zM61 60C61 49 54 45 45 45L42 60z') + line(C.hi, 1.500, 'M5 53C8 48 13 46.500 18 46.500M59 53C56 48 51 46.500 46 46.500')],
    ['steel', p(C.steel, 'M12 25C12 9 21 2 32 2C43 2 52 9 52 25V40L42 53H22L12 40z') + p(C.low, 'M32 2C43 2 52 9 52 25V40L42 53H32z') + p(C.dark, 'M16 24L30 26V33L18 32zM48 24L34 26V33L46 32zM30 33H34V52H30z') + p(C.brass, 'M29.500 2H34.500V26H29.500z') + p(C.brass, 'M13 19L32 22L51 19V23.500L32 26.500L13 23.500z') + dot(C.dark, 24, 42, 1.200) + dot(C.dark, 24, 47, 1.200) + dot(C.dark, 40, 42, 1.200) + dot(C.dark, 40, 47, 1.200)]] },
  bag: { layers: [
    ['solid', line(C.leatherLow, 5, 'M20 14C20 1 44 1 44 14') + p(C.leather, 'M10 14C16 10 48 10 54 14L60 54C58 62 6 62 4 54z') + p(C.leatherLow, 'M40 11C46 11 52 12 54 14L60 54C59 59 46 61 38 61C46 46 46 26 40 11z')],
    ['solid', p(C.leatherHi, 'M8 13C16 8 48 8 56 13L58 33C50 41 14 41 6 33z') + p('#5b3a22', 'M44 9.500C49 10 54 11 56 13L58 33C54 37 46 39 38 39.500C44 30 46 20 44 9.500z') + line('#2f1d12', 1.100, 'M11 32C18 36 46 36 53 32M11 17C22 13 42 13 53 17') + p('#4a2f1c', 'M27 24H37V50H27z') + p(C.brass, 'M24.500 37H39.500V47H24.500z') + p(C.dark, 'M28 40H36V44H28z') + p(C.brassHi, 'M31 38H33.500V46H31z')]] },
  craft: { layers: [
    ['steel', p(C.ironHi, 'M2 33H50L62 36C58 43 50 44 44 45L42 51L50 62H14L22 51L20 45C10 44 4 40 2 33z') + p(C.iron, 'M20 45L44 45L42 51L50 62H14L22 51z') + p(C.steel, 'M2 32H50L62 36L50 37.500H4z')], ['solid', at('rotate(-32 34 18)', p(C.wood, 'M26 14H64V20H26z') + p(C.woodLow, 'M26 18H64V20H26z') + p(C.steel, 'M12 4L28 3V31L12 30L9 26V8z') + p(C.low, 'M20 3.500L28 3V31L20 30.500z') + p(C.iron, 'M28 8H32V26H28z'))]] },
  spellbook: { layers: [
    ['solid', p('#b7a27a', 'M14 50L52 46L56 58L16 63z') + line('#6d5a38', 1.100, 'M16 54L54 49.500M16 57L55 52.500M17 60L55 55.500') + p('#3f2f52', 'M9 6L47 2L53 47L14 52C8 53 8 60 14 63L10 63C4 60 3 53 4 46L5 12C5 8 7 6 9 6z') + p('#271c35', 'M36 3L47 2L53 47L36 49.500C42 34 40 16 36 3z') + p('#5c4a70', 'M9 6L14 5.500L18 51L14 52L9 54z')],
    ['steel', p(C.brass, 'M39 3L47 2L48.500 13zM46 48L53 47L51.500 36zM16 5.200L25 4.300L17 14zM19 51L28 50L18.500 41z') + `<circle cx="33" cy="26.500" r="9.500" fill="none" stroke="${C.brass}" stroke-width="3"/>` + p(C.brassHi, 'M32 17L36 25L43 27L35 30L34 37L30 30L23 28L30 24z')], ['fire', dot('#8d56c8', 33, 27, 3.400)]] },
  talents: { layers: [
    ['steel', line(C.iron, 8, 'M32 13L32 34M32 34L14 50M32 34L50 50') + line(C.ironHi, 2, 'M30.500 14V33L13 48.500') + [[32, 12], [13, 50], [51, 50]].map(([x, y]) => dot(C.iron, x!, y!, 12) + dot(C.dark, x!, y!, 8.800)).join('') + dot(C.iron, 32, 35, 8) + dot(C.steel, 32, 35, 4.500)],
    ['steel', dot('#8a2f28', 32, 12, 7.600) + dot('#456c86', 13, 50, 7.600) + dot('#61773a', 51, 50, 7.600) + dot('#c08a7c', 29.500, 9.500, 1.800) + dot('#9bb6c6', 10.500, 47.500, 1.800) + dot('#aebb8c', 48.500, 47.500, 1.800)]] },
  friends: { layers: [['solid', at('translate(23 1) scale(.68)', person('#33625e', '#1d3b39', '#8a7a64'))], ['solid', at('translate(-3 10) scale(.84)', person(C.leather, C.leatherLow, '#4a3020'))]] },
  feedback: { layers: [
    ['solid', at('rotate(-6 32 32)', p(C.paper, 'M4 13L60 12L61 34L59 53L5 54L3 36z') + p(C.paperLow, 'M5 54L26 32H38L59 53z') + p('#a08a60', 'M4 13L26 33L5 54L3 36z') + p('#c2ad84', 'M4 13L60 12L33 39H31z') + line('#6d5733', 1.500, 'M5 14L32 39L59 13'))], ['solid', p(C.blood, 'M27 26C33 22 42 25 43 33C45 41 38 46 31 46C24 46 20 40 22 33C22 30 24 28 27 26z') + p(C.bloodHi, 'M32 28A7.500 7.500 0 1 0 32.010 28z') + p(C.bloodLow, 'M32 30.500L36.500 36L32 41.500L27.500 36z')]] },
  settings: { layers: [['steel', teeth + dot(C.ironHi, 32, 32, 22) + dot(C.iron, 32, 32, 17.500) + [0, 1, 2, 3].map((i) => dot(C.dark, 32 + 12.500 * Math.cos(i * 1.571 + 0.500), 32 + 12.500 * Math.sin(i * 1.571 + 0.500), 2.600)).join('') + dot('#6d5a4c', 32, 32, 8.500) + p(C.dark, 'M27.500 27.500H36.500V36.500H27.500z')], ['solid', p('#7a4a2a', 'M10 40L16 38L18 46L13 47zM40 12L46 14L44 18L39 17z')]] },
  dev: { layers: [['steel', p(C.brass, 'M4 15L18 29L32 6L46 29L60 15L55 45H9z') + p(C.brassLow, 'M32 6L46 29L60 15L55 45H32z') + p(C.brassHi, 'M8 44H56V54H8z') + p(C.brassLow, 'M34 44H56V54H34zM8 52H56V54H8z') + dot(C.brassHi, 4, 14, 3.600) + dot(C.brassHi, 32, 6, 4) + dot(C.brassHi, 60, 14, 3.600)], ['steel', p('#8e211c', 'M32 26L38 34L32 42L26 34z') + p('#c4584a', 'M32 28L34 33L30 35L28 33.500z') + dot('#45687c', 17, 49, 2.600) + dot('#45687c', 47, 49, 2.600)]] },
};

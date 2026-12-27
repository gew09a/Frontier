import { INK, dot, ground, inked, line, p, star } from './draw.ts';

/** What Number Nine leaves on people. They join the "au" family. */
const BRASS = '#c79c4c', IRON = '#6c6f74', SNOW = '#f0f4f7';
export const SHAFT_AURAS_ICONS: Readonly<Record<string, string>> = {
  pit_water: ground('#1f3a48', '#3f6a7c', '#0d1c26') + inked(p('#9cc4d2', 'M4 34C12 26 18 40 26 32C34 24 40 40 48 32C54 26 60 34 60 34V60H4z')) + line('#e4f2f7', 3, 'M8 44C16 38 22 50 30 44C38 38 44 50 56 43') + p('#c9dde6', 'M32 6L37 18L32 24L27 18z'),
  bad_air: ground('#5c5826', '#938c40', '#312f12') + line('#e8dc7a', 6, 'M14 58C6 46 26 42 16 30C8 20 24 16 20 6') + line('#c3b558', 5, 'M34 58C26 46 46 42 36 30C28 20 44 16 40 6') + line('#e8dc7a', 4, 'M52 56C46 46 60 40 52 30C46 22 56 18 54 10'),
  thinks_it_is_night: ground('#22263c', '#4a5276', '#0f1120') + inked(p('#6b6450', 'M8 22C14 8 50 8 56 22L60 56C50 48 44 60 32 54C20 60 14 48 4 56z')) + star('#ffe9a8', 46, 14, 5, 8, 3.4) + line(INK, 4, 'M18 34Q23 39 28 34M36 34Q41 39 46 34'),
  taken_up: ground('#7f98ab', '#b9cddb', '#4f6476') + inked(p('#d8d2c2', 'M4 14C18 4 26 10 32 20C38 10 46 4 60 14C50 14 44 20 40 30H24C20 20 14 14 4 14z') + line('#b08a48', 5, 'M26 30V42M38 30V42')) + inked(dot('#d6b18c', 32, 46, 5) + p('#5a5a4a', 'M26 52H38L40 62H24z')),
  counted_up: ground('#6a5128', '#a5844a', '#392a12') + inked(line(IRON, 5, 'M32 4V14C32 20 40 20 40 14')) + inked(dot(BRASS, 32, 40, 18)) + dot(INK, 32, 28, 3) + line(INK, 4, 'M24 36V50M29 36V50M34 36V50M39 36V50M21 48L43 38'),
};

/** Those with a name of their own. The others wear the emblem of the body they have. They join the "en" family. */
export const SHAFT_EMBLEMS: Readonly<Record<string, string>> = {
  // A bell for a head, and a hook.
  cageman: inked(p('#7a4a2e', 'M6 60C6 42 16 36 32 36C48 36 58 42 58 60z') + p(BRASS, 'M16 36C18 34 18 12 32 8C46 12 46 34 48 36z') + p('#8f6d33', 'M32 8C46 12 46 34 48 36H36C40 26 38 14 32 8z')) + p('#ffd48c', 'M22 24H29V29H22zM35 24H42V29H35z') + dot(INK, 32, 40, 4) + line(IRON, 5, 'M52 40V50C52 56 44 56 44 50'),
  // One hat. It is his turn.
  nock: inked(p('#5a5a4a', 'M8 60C8 46 18 40 32 40C46 40 56 46 56 60z') + p('#a98a63', 'M14 30C14 44 22 50 32 50C42 50 50 44 50 30z') + p('#e8dcc4', 'M26 44H31V52H26zM33 44H38V52H33z') + p('#3f4038', 'M4 28C14 22 18 8 32 8C46 8 50 22 60 28C46 32 18 32 4 28z')) + dot(INK, 24, 35, 3) + dot(INK, 40, 35, 3),
  // And the one who is not wearing it.
  latch: inked(p('#5a5a4a', 'M10 60C10 48 18 42 32 42C46 42 54 48 54 60z') + p('#b8996e', 'M12 26C12 42 20 50 32 50C44 50 52 42 52 26C52 14 44 10 32 10C20 10 12 14 12 26zM8 12L20 14L12 26zM56 12L44 14L52 26z')) + dot(INK, 24, 29, 3.4) + dot(INK, 40, 29, 3.4) + line('#ff9a3c', 4, 'M42 44L54 36') + star('#ffd48c', 56, 33, 6, 7, 3),
  the_load: inked(p('#4a5566', 'M4 58L10 30L22 14L40 10L54 24L60 58z') + p('#66717f', 'M10 30L22 14L40 10L30 28z') + p('#333c49', 'M54 24L60 58H36L42 34z')) + p('#ffb75c', 'M18 34L27 37L25 41L17 38zM44 33L35 37L37 41L45 37z') + line(INK, 4, 'M20 50H42'),
  // Yellow. Nobody went back for it.
  canary: inked(p('#e8c23a', 'M12 60C6 40 12 10 34 8C52 8 56 22 54 34C52 48 46 56 48 60z') + p('#b8922a', 'M34 8C52 8 56 22 54 34C52 48 46 56 48 60H34C46 44 46 20 34 8z') + p('#d98a4a', 'M52 24L64 31L52 37z')) + dot(INK, 41, 25, 4.4) + dot('#fff6d8', 42.4, 23.6, 1.5) + line(IRON, 3, 'M6 4V62M20 2V12M20 50V62'),
  // She has counted twice.
  mother_of_nine: inked(p('#ece6d6', 'M2 26C16 18 20 8 34 6C50 6 56 18 54 30C52 46 40 58 26 60C32 50 30 42 22 40C14 38 6 34 2 26z') + p('#bfb6a2', 'M34 6C50 6 56 18 54 30C52 46 40 58 26 60C42 48 48 22 34 6z') + p('#b08a48', 'M50 24C60 26 62 36 56 42C56 36 52 34 48 34z')) + dot('#ffb040', 41, 23, 4.6) + dot(INK, 42, 23, 2.2) + line(INK, 3, 'M34 17L45 18') + line(SNOW, 2.5, 'M8 26L18 27M12 32L22 32'),
};

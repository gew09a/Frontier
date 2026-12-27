import { INK, dot, ground, inked, line, p } from './draw.ts';

/** What the weather leaves on people, and on itself. They join the "au" family. */
const PALE = '#e6eef2', GLASS = '#9fc6cc', BRASS = '#d8ab4e';
const BOLT = 'M37 5L16 35H30L24 59L48 26H34z';
export const GALE_AURAS_ICONS: Readonly<Record<string, string>> = {
  gale_damp: ground('#56717c', '#87a2ab', '#2f444d') + inked(p('#7c8b78', 'M22 8H42L56 20L48 30L44 26V56H20V26L16 30L8 20z')) + line(GLASS, 4, 'M25 34V42M33 30V40M39 38V46') + line(PALE, 3, 'M14 40V50M52 38V50M32 48V54'),
  gale_scattered: ground('#6a5f8f', '#a294c4', '#3b3357') + line(PALE, 5, 'M12 20C24 8 34 26 22 28M38 14C54 10 56 28 42 28M20 50C34 36 48 48 34 56') + dot(INK, 32, 36, 3) + dot(PALE, 12, 40, 4) + dot(PALE, 52, 42, 4),
  setting_in: ground('#5d6b75', '#8c9aa3', '#36414a') + inked(p('#c3cdd2', 'M16 36C6 36 6 22 17 22C18 10 38 8 41 19C54 16 60 34 47 36z')) + line(GLASS, 4, 'M18 42L14 52M29 42L25 56M40 42L36 52M50 42L46 54'),
  gale_lull: ground('#3f6d86', '#83b3c4', '#23425a') + dot('#fff3cc', 42, 20, 9) + line(PALE, 4, 'M8 40H56M14 48H50M22 56H42') + inked(p('#7a5638', 'M18 32H46L41 40H23z')) + line(INK, 2.5, 'M32 32V24'),
};

const swirl = (c: string, w: number): string => line(c, w, 'M10 22C20 10 46 10 54 22M14 32C24 22 42 22 50 32M20 42C28 34 38 34 44 42M27 52C30 48 35 48 37 52');
/** Those with a name. The others wear the emblem of the body they have. They join the "en" family. */
export const GALE_EMBLEMS: Readonly<Record<string, string>> = {
  little_nan: swirl('#cfdce6', 7) + inked(p('#8a4b3a', 'M14 14H50V18H42L39 4H25L22 18H14z')) + dot(INK, 26, 32, 3) + dot(INK, 38, 32, 3) + line(INK, 3, 'M27 40C30 44 35 44 38 39'),
  long_wednesday: inked(p('#8d9aa3', 'M32 5C44 20 54 30 52 42C50 54 42 60 32 60C22 60 14 54 12 42C10 30 20 20 32 5z')) + line('#5c6972', 3, 'M18 36H27M37 36H46') + line(INK, 3, 'M25 49C29 46 35 46 39 49') + line('#dfe6ea', 3, 'M24 24V30M40 24V30M32 16V24'),
  gale_cut: inked(p('#ffd873', BOLT)) + line('#fff8df', 3, 'M33 14L23 30M36 30L30 44'),
  hollis: inked(p('#e3b18c', 'M20 20H44V38C44 50 38 57 32 57C26 57 20 50 20 38z') + p('#d9d6cc', 'M20 38C24 44 40 44 44 38C46 54 38 62 32 62C26 62 18 54 20 38z') + p('#33475c', 'M14 20L18 8H46L50 20z')) + dot(INK, 27, 30, 2.6) + dot(INK, 37, 30, 2.6) + dot(BRASS, 32, 14, 4),
  rowan_night: swirl('#4b5a7c', 10) + inked(p('#ffe9a8', 'M35 8L22 33H31L27 56L45 27H35z')) + dot('#e7f2ff', 18, 26, 3) + dot('#e7f2ff', 48, 26, 3),
};

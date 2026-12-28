import { INK, dot, ground, inked, line, p, star } from './draw.ts';

/** What the Drowned Abbey leaves on people, and on its own. They join the "au" family. */
const PALE = '#e6fff8', CREAM = '#fff3d2';
const wave = (c: string, y: number, w = 5): string => line(c, w, `M4 ${y}C12 ${y - 8} 20 ${y - 8} 26 ${y}C34 ${y + 8} 42 ${y + 8} 48 ${y}C52 ${y - 5} 57 ${y - 6} 62 ${y - 3}`);
export const ABBEY_AURAS_ICONS: Readonly<Record<string, string>> = {
  cold_hands: ground('#2b5a78', '#5b9cba', '#173a52') + inked(p(PALE, 'M20 60V40C12 34 8 26 9 20C11 16 15 18 17 24L21 31V9C21 4 28 4 28 9V26V5C28 0 35 0 35 5V26V8C35 3 42 3 42 8V28V14C42 9 49 9 49 14V38C49 47 45 52 43 60z') + p('#9ed3e6', 'M35 60V34H49V38C49 47 45 52 43 60z')),
  dragged: ground('#164a4e', '#2f7f80', '#0c2c30') + inked(p(PALE, 'M27 3H37V22H47L32 40L17 22H27z')) + wave('#9fe9dd', 46) + wave('#5fb9ae', 56),
  inked: ground('#3a3550', '#6a6388', '#1f1b30') + inked(p('#15121f', 'M32 6C40 18 52 26 52 39C52 51 43 59 32 59C21 59 12 51 12 39C12 26 24 18 32 6z') + p('#6b628f', 'M22 40C22 34 26 30 30 27C27 33 27 42 32 48C26 49 22 46 22 40z')),
  vigil: ground('#8a5a1c', '#d09a3c', '#553410') + inked(p(CREAM, 'M25 32H39V60H25z') + p('#ffb347', 'M32 3C41 14 43 20 40 26C38 30 26 30 24 26C21 20 26 15 32 3z')) + star('#fff', 48, 14, 5, 6, 3),
  harmony: ground('#6a7a3a', '#a9b860', '#404a20') + inked(p(CREAM, 'M24 8L52 3V40C52 47 40 50 38 44C36 38 43 34 47 36V15L29 18V48C29 55 17 58 15 52C13 46 20 42 24 44z')),
  hymn: ground('#2f6f6b', '#5fb9ae', '#173f3e') + inked(p(PALE, 'M8 14C18 10 27 11 32 16C37 11 46 10 56 14V52C46 48 37 49 32 54C27 49 18 48 8 52z') + p('#9fd9cd', 'M32 16C37 11 46 10 56 14V52C46 48 37 49 32 54z')) + line('#1b3f3d', 3, 'M14 24H26M14 32H26M14 40H26M38 24H50M38 32H50M38 40H50'),
  good_year: ground('#5b1f33', '#94405a', '#36101d') + inked(p(CREAM, 'M16 6H48C49 24 45 34 36 36V52H46V59H18V52H28V36C19 34 15 24 16 6z') + p('#a8283f', 'M18.500 18H45.500C44 27 40 32 32 32C24 32 20 27 18.500 18z')),
  knocked_silly: ground('#7a6a3a', '#b8a460', '#4b4020') + star(CREAM, 32, 34, 5, 20, 9) + star('#ffcf4a', 12, 14, 5, 8, 4) + star('#ffcf4a', 52, 14, 5, 8, 4),
  turning_pages: ground('#4a3a7a', '#7a68b0', '#2a1f4b') + inked(p(CREAM, 'M12 10L40 5L46 44L18 50z') + p('#cbbf98', 'M24 18L52 20L48 58L20 56z')) + line('#6b5a8a', 3, 'M29 29L46 30M28 37L45 38M27 45L40 46'),
  overdue: ground('#5a1626', '#9c2f42', '#310a14') + inked(p(CREAM, 'M14 5H50V13C50 22 41 27 37 32C41 37 50 42 50 51V59H14V51C14 42 23 37 27 32C23 27 14 22 14 13z') + p('#c23b4a', 'M20 57C22 47 28 45 32 40C36 45 42 47 44 57zM22 12H42C41 19 35 23 32 27C29 23 23 19 22 12z')),
  wading: ground('#1f5a63', '#48949c', '#113840') + inked(p('#8a5f3c', 'M22 4H40V30L54 39C58 43 56 48 50 48H22z')) + wave(PALE, 40, 6) + wave('#8fd6d0', 54, 5),
  in_his_place: ground('#4a4436', '#857a5e', '#2a261d') + inked(p('#6b5f49', 'M32 5C43 5 48 14 48 24C54 32 57 46 57 60H7C7 46 10 32 16 24C16 14 21 5 32 5z') + p('#17140f', 'M32 13C38 13 41 18 41 25C41 33 37 38 32 38C27 38 23 33 23 25C23 18 26 13 32 13z')) + line(CREAM, 3, 'M20 46H44'),
  dry_feet: ground('#7c6a35', '#c0a85c', '#4d411d') + inked(p('#8a5f3c', 'M10 22C10 16 18 14 21 20L26 36C32 40 35 44 33 48C31 51 12 51 9 48z') + p('#a87a4e', 'M34 18C34 12 42 10 45 16L50 32C56 36 60 40 58 44C56 47 37 47 34 44z')) + star('#fffce2', 50, 10, 5, 7, 3),
};

/** A face under a hood: everybody in the abbey wears one, and hardly anybody has anything left to put in it. */
const hood = (a: string, b: string, skin: string, skinD: string, eye: string, extra = ''): string =>
  inked(p(a, 'M32 3C46 5 55 18 56 36L60 60H4L8 36C9 18 18 5 32 3z') + p(b, 'M32 3C46 5 55 18 56 36L60 60H38C48 44 46 18 32 3z')) + p(INK, 'M32 14C43 16 48 27 47 40C46 52 40 58 32 60C24 58 18 52 17 40C16 27 21 16 32 14z')
  + p(skin, 'M32 21C40 22 43 30 42 39C41 49 37 54 32 55C27 54 23 49 22 39C21 30 24 22 32 21z') + p(skinD, 'M32 21C40 22 43 30 42 39C41 49 37 54 32 55C37 46 37 32 32 21z') + p(INK, 'M23.500 34L31 37L29.500 42H24.500zM40.500 34L33 37L34.500 42H39.500z') + dot(eye, 27, 39, 2) + dot(eye, 37, 39, 2) + extra;

/** Those with a name of their own. The others wear the emblem of the body they have. They join the "en" family. */
export const ABBEY_EMBLEMS: Readonly<Record<string, string>> = {
  gudgeon: inked(p('#5f7f4c', 'M3 36C6 20 18 12 34 12C50 12 61 22 61 36C61 50 50 58 34 58C18 58 6 52 3 36z') + p('#3c5636', 'M34 12C50 12 61 22 61 36C61 50 50 58 34 58C50 48 50 26 34 12z') + p('#7c9a5c', 'M18 14C22 4 32 2 38 12z')) + p('#c9d3a0', 'M5 40C18 50 46 50 60 40C58 52 48 57 34 57C18 57 8 52 5 40z') + line(INK, 4, 'M6 39C18 49 46 49 59 38')
    + p('#f7f0d4', 'M14 43L18 50L21 45zM26 47L30 54L33 47zM38 47L42 53L45 46z') + dot('#f4e27a', 19, 27, 7) + dot('#f4e27a', 47, 27, 7) + p(INK, 'M17 21H21V33H17zM45 21H49V33H45z') + line('#9fc4b4', 3, 'M8 46C4 50 3 56 5 61M56 46C61 50 62 56 60 61'),
  scrivener: hood('#3f3a5c', '#282440', '#d6cfae', '#a79f80', '#b99bff', line('#d6cfae', 2, 'M27 48H37') + inked(p('#f3ead0', 'M46 64L58 20C62 26 62 34 58 42L50 64z') + p('#c9bd98', 'M58 20C62 26 62 34 58 42L52 58z'), 4) + p('#1b1630', 'M47 58L52 58L49 64H45z') + dot('#15121f', 25, 50, 2.5) + p('#15121f', 'M23.500 50H26.500L25 58z')),
  precentor: hood('#7f98a6', '#516876', '#e3ecec', '#aabcc0', '#8ff0e0', p(INK, 'M28 46C28 43 36 43 36 46C36 52 34 55 32 55C30 55 28 52 28 46z') + line('#8ff0e0', 3, 'M46 50C51 48 51 40 46 38M52 55C61 51 61 37 52 33') + line('#8ff0e0', 3, 'M18 50C13 48 13 40 18 38M12 55C3 51 3 37 12 33')),
  cellarer: inked(p('#8a4a4f', 'M10 30C10 12 20 4 32 4C44 4 54 12 54 30L58 60H6z') + p('#5c2d36', 'M32 4C44 4 54 12 54 30L58 60H36C48 44 46 18 32 4z')) + p('#b98a86', 'M14 34C14 22 22 16 32 16C42 16 50 22 50 34C50 48 42 57 32 57C22 57 14 48 14 34z') + p('#8f5f62', 'M32 16C42 16 50 22 50 34C50 48 42 57 32 57C42 46 42 28 32 16z') + p(INK, 'M18 30L29 33L27 38H20zM46 30L35 33L37 38H44z') + dot('#ffcf6a', 24, 35, 2) + dot('#ffcf6a', 40, 35, 2)
    + p('#a03a44', 'M27 36C27 32 37 32 37 36C38 42 35 44 32 44C29 44 26 42 27 36z') + p(INK, 'M20 47C26 45 38 45 44 47C41 54 23 54 20 47z') + p('#f3e6c4', 'M24 47H28V50H24zM35 47H39V50H35z') + line('#6a1f2c', 3, 'M36 51C38 55 38 58 37 61'),
  abbot: hood('#2f6a64', '#1a4442', '#cfd6c2', '#98a594', '#a8fff0', inked(p('#ffd15c', 'M22 16L20 2L27 8L32 0L37 8L44 2L42 16z') + p('#d9861c', 'M32 0L37 8L44 2L42 16H32z'), 4) + line('#cfd6c2', 2, 'M26 49C30 47 34 47 38 49') + inked(p('#8a7a3c', 'M4 64C4 52 6 47 11 46C16 47 18 52 18 64z') + p('#c9b45c', 'M4 64C4 52 6 47 11 46V64z'), 4) + dot('#a8fff0', 11, 60, 2.500)),
};

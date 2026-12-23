import { ground, inked, line, p, star } from './draw.ts';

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
  dry_feet: ground('#7c6a35', '#c0a85c', '#4d411d') + inked(p('#8a5f3c', 'M10 22C10 16 18 14 21 20L26 36C32 40 35 44 33 48C31 51 12 51 9 48z') + p('#a87a4e', 'M34 18C34 12 42 10 45 16L50 32C56 36 60 40 58 44C56 47 37 47 34 44z')) + star('#fffce2', 50, 10, 5, 7, 3),
};

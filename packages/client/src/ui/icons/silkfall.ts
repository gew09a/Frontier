import { INK, dot, ground, inked, line, p } from './draw.ts';

/** What the infirmary leaves on its own and on others. They join the "au" family. */
const LINEN = '#f1ead6', SHADE = '#c2b698';
export const SILK_AURAS_ICONS: Readonly<Record<string, string>> = {
  silk_wrap: ground('#59707a', '#8aa4ac', '#33454d') + inked(p(LINEN, 'M20 6H44L48 58H16z')) + line(SHADE, 5, 'M18 16L46 26M17 30L47 40M16 44L46 54') + line(INK, 1.6, 'M19 12L46 22M18 26L47 36M17 40L47 50'),
  lights_out: ground('#2c2a44', '#544f78', '#15142a') + inked(p('#8d87a8', 'M24 10H40V16H46V52H18V16H24z')) + p('#1d1b30', 'M23 21H41V47H23z') + line('#6d6790', 3, 'M32 44C28 38 36 34 32 26') + line(LINEN, 4, 'M12 54L52 12'),
  bed_rest: ground('#5b7a5c', '#8fae88', '#354a37') + inked(p('#7a5a3c', 'M4 18H11V38H53V30H60V54H53V48H11V54H4z') + p(LINEN, 'M12 24H26V36H12zM28 28H53V37H28z')) + line('#fff7dc', 3.5, 'M36 8H48L36 20H48'),
  nobody_leaves: ground('#6b6455', '#a39a84', '#403b30') + inked(p(LINEN, 'M32 4C46 4 54 16 54 32C54 48 46 60 32 60C18 60 10 48 10 32C10 16 18 4 32 4z')) + line(SHADE, 4, 'M13 22C26 30 38 30 51 22M11 34C24 43 40 43 53 34M15 47C26 54 38 54 49 47') + dot(INK, 26, 17, 3) + dot(INK, 38, 17, 3),
};

const eyes = (c: string, y: number): string => [[20, 0], [27, -3], [37, -3], [44, 0]].map(([x, d]) => dot(c, x!, y + d!, 3)).join('') + [[25, 7], [32, 6], [39, 7]].map(([x, d]) => dot(c, x!, y + d!, 2)).join('');
/** Those with a name. The others wear the emblem of the body they have. They join the "en" family. */
export const SILK_EMBLEMS: Readonly<Record<string, string>> = {
  night_sister: line('#4d4a66', 6, 'M14 30L3 14M12 38L2 40M50 30L61 14M52 38L62 40M18 48L10 60M46 48L54 60') + inked(p('#5c5880', 'M32 12C47 12 54 23 53 36C52 49 44 57 32 57C20 57 12 49 11 36C10 23 17 12 32 12z') + p('#dcd6ea', 'M17 20C20 8 44 8 47 20C40 15 24 15 17 20z')) + eyes('#ffe39a', 32) + line(INK, 3, 'M27 48L29 54M37 48L35 54'),
  litter: line('#b0a68c', 6, 'M12 24L2 12M10 38L1 46M52 24L62 12M54 38L63 46') + inked(p('#e8e0cb', 'M14 14H50V22C46 28 46 40 50 46V54H14V46C18 40 18 28 14 22z')) + line('#a89d80', 3, 'M18 26H46M19 32H45M19 38H45') + dot(INK, 26, 48, 2.5) + dot(INK, 38, 48, 2.5) + dot(INK, 32, 50, 2),
  surgeon: line('#cfd6d8', 7, 'M20 24L4 4M44 24L60 4') + inked(p('#e6e2d8', 'M32 14C46 14 53 24 52 37C51 50 43 58 32 58C21 58 13 50 12 37C11 24 18 14 32 14z') + p('#9fb8b4', 'M15 42C24 48 40 48 49 42C47 53 41 58 32 58C23 58 17 53 15 42z')) + eyes('#8a1f2c', 30) + line(INK, 2, 'M22 48H42'),
  long_patient: inked(p('#c79a78', 'M32 5C47 5 55 16 54 32C53 50 45 60 32 60C19 60 11 50 10 32C9 16 17 5 32 5z') + p(LINEN, 'M11 14C22 6 42 6 53 14L55 28L9 22zM10 34L36 40L34 48L13 44z')) + dot(INK, 24, 32, 3.5) + dot(INK, 42, 33, 3.5) + line(INK, 3.5, 'M26 53C31 49 38 49 43 53') + line(SHADE, 2.5, 'M10 19L54 25M12 39L35 44'),
  matron: line('#cfc7b2', 7, 'M12 30L2 12M10 42L1 52M52 30L62 12M54 42L63 52') + inked(p('#d9d1ba', 'M32 14C48 14 56 26 54 40C52 54 44 61 32 61C20 61 12 54 10 40C8 26 16 14 32 14z') + p('#fffaf0', 'M12 22L16 5H48L52 22C40 16 24 16 12 22z')) + line('#a32638', 4, 'M32 7V16M27.5 11.5H36.5') + eyes('#3a1420', 34) + line(INK, 3, 'M25 51C29 54 35 54 39 51'),
};

import { dot, inked, line, p, poly } from './draw.ts';

/** What the finds of the continent look like on the map, one drawing for each way they behave. */
const GOLD = '#ffd35a', GOLD_D = '#d9942c', PAPER = '#f3e4bd', PAPER_D = '#cbb27e', INK = '#1b1322';
export const FIND_ICONS: Readonly<Record<string, string>> = {
  /** Told of, not seen yet. */
  told: inked(p(PAPER, 'M32 6C46 6 56 16 56 29C56 44 40 50 32 60C24 50 8 44 8 29C8 16 18 6 32 6z') + p(PAPER_D, 'M32 6C46 6 56 16 56 29C56 44 40 50 32 60z'), 6) + line(INK, 6, 'M24 25C24 14 41 14 41 25C41 32 32 31 32 38') + dot(INK, 32, 46, 3.6),
  take: inked(p('#a9713c', 'M8 28C8 15 16 11 23 11H41C48 11 56 15 56 28V30H8z') + p('#7c4f28', 'M41 11C48 11 56 15 56 28V30H44z') + p('#8f5f33', 'M8 32H56V54H8z') + p('#6b4326', 'M44 32H56V54H44z'), 6) + inked(p(GOLD, 'M26 25H38V41H26z') + p(GOLD_D, 'M33 25H38V41H33z'), 4),
  read: inked(p(PAPER, 'M12 8H44L54 18V56H12z') + p(PAPER_D, 'M44 8L54 18H44z'), 6) + line('#6b5334', 4, 'M20 22H36M20 31H46M20 40H46M20 48H36'),
  bless: inked(p('#ffb23e', 'M32 4C38 16 50 22 50 38C50 50 42 58 32 58C22 58 14 50 14 38C14 28 22 26 24 16C28 20 30 24 30 28C33 22 34 12 32 4z') + p('#fff1b0', 'M32 32C36 38 40 41 40 47C40 53 36 56 32 56C28 56 24 53 24 47C24 41 30 40 32 32z'), 6),
  view: inked(p('#e8f0f4', 'M4 32C14 16 24 11 32 11C40 11 50 16 60 32C50 48 40 53 32 53C24 53 14 48 4 32z'), 6) + dot('#3f7fa8', 32, 32, 12) + dot(INK, 32, 32, 6) + dot('#ffffff', 28, 28, 3),
  folk: inked(p('#e8b98a', 'M32 6C40 6 45 12 45 20C45 28 40 34 32 34C24 34 19 28 19 20C19 12 24 6 32 6z') + p('#7a5a8c', 'M10 58C10 44 20 37 32 37C44 37 54 44 54 58z') + p('#5b4168', 'M32 37C44 37 54 44 54 58H38z'), 6),
  choose: inked(p('#c9a2e8', 'M32 4L60 32L32 60L4 32z') + p('#8d62b8', 'M32 4L60 32L32 60z'), 6) + line('#fff6e0', 6, 'M25 26C25 17 40 17 40 26C40 32 32 32 32 38') + dot('#fff6e0', 32, 46, 3.4),
  fight: inked(p('#d0503f', 'M10 8C18 16 20 26 18 38C14 30 10 20 10 8zM27 5C35 16 36 30 31 48C26 34 24 20 27 5zM46 8C52 20 50 34 42 50C40 36 41 20 46 8z'), 7) + line('#5a1a18', 3, 'M16 50L22 58M32 52L36 60M44 52L46 58'),
  grow: inked(p('#8fce58', 'M32 58C30 40 14 40 8 20C26 18 34 28 34 42C36 26 44 14 58 10C60 30 50 42 36 46L35 58z') + p('#5b9c36', 'M34 42C36 26 44 14 58 10C60 30 50 42 36 46z'), 6),
  /** All of a set. */
  whole: inked(poly(GOLD, '32 4L41 23L61 26L46 40L50 60L32 50L14 60L18 40L3 26L23 23') + poly(GOLD_D, '32 4L41 23L61 26L46 40L50 60L32 50'), 6),
};

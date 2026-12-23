import { dot, INK, inked, line, p, poly } from './draw.ts';

/** What the regions have besides tusks and pelts: pictures for kinds of things. Which good gets which: logic/goodArt.ts. */
export const REALM_GOOD_ICONS: Readonly<Record<string, string>> = {
  feather: inked(p('#dfe6ea', 'M52 5C30 6 16 20 14 44L22 48C42 46 54 28 52 5z') + p('#93a2ad', 'M52 5C54 28 42 46 22 48L20 46C34 34 44 20 52 5z') + poly('#93a2ad', '18 34L8 32L16 40'), 6) + line('#5e6d78', 3, 'M50 8C36 20 24 34 10 59'),
  paper: inked(p('#fff3d2', 'M12 6H42L54 18V58H12z') + p('#d9c491', 'M42 6L54 18V58H44V20z') + p('#c3aa72', 'M42 6V18H54z'), 6) + line('#7d5c3c', 3, 'M20 24H36M20 32H44M20 40H40') + inked(dot('#c8302a', 40, 50, 6), 3),
  button: inked(dot('#c98b45', 32, 32, 24), 6) + dot('#e6b26a', 29, 29, 18) + dot('#a56c2b', 32, 32, 14) + dot(INK, 26, 27, 3) + dot(INK, 38, 27, 3) + dot(INK, 26, 38, 3) + dot(INK, 38, 38, 3) + line('#f3e2bd', 2.500, 'M26 27L38 38M38 27L26 38'),
  horn: inked(p('#d8c49a', 'M8 52C6 30 18 8 44 6C56 6 60 16 54 22C48 27 41 22 43 16C30 18 24 34 26 54z') + p('#a08657', 'M43 16C30 18 24 34 26 54H18C16 34 24 16 43 12z'), 6) + line('#8a7044', 3, 'M10 40L25 44M14 27L28 33M23 16L34 24'),
  wood: inked(p('#a9713c', 'M4 30L44 8L60 26L20 52z') + p('#7c4f28', 'M20 52L60 26V36L20 62z') + p('#7c4f28', 'M4 30L20 52V62L4 40z') + p('#d9a45c', 'M4 30L20 52L14 40z'), 6) + line('#7c4f28', 2.500, 'M16 30L42 15M24 38L50 22'),
  rope: inked(line('#d0a866', 11, 'M32 12C52 12 54 34 32 34C10 34 12 54 32 54C44 54 50 50 54 46'), 5) + line('#8f6b34', 3, 'M38 9L36 17M47 17L42 22M47 28L41 26M34 30L34 38M20 33L23 40M13 42L21 43M18 52L24 47M32 50L33 58M43 48L46 55'),
  wool: inked(dot('#f2ead6', 22, 26, 13) + dot('#f2ead6', 40, 24, 14) + dot('#e2d6b8', 46, 40, 13) + dot('#e2d6b8', 20, 42, 13) + dot('#f2ead6', 33, 36, 14), 6) + line('#b9a67e', 3, 'M17 24C22 19 28 23 25 28M36 20C42 16 49 21 45 27M28 40C33 35 40 39 37 45M15 42C19 38 25 41 23 46'),
  shell: inked(p('#f0dcc4', 'M32 56L6 32C6 14 20 6 32 6C44 6 58 14 58 32z') + p('#c9a688', 'M32 56L58 32C58 14 44 6 40 7C46 20 42 40 32 56z') + p('#c9a688', 'M22 52H42L38 61H26z'), 6) + line('#a67f60', 3, 'M32 50V12M26 48L15 20M38 48L49 20'),
  stone: inked(p('#a9c4c2', 'M10 40L18 16L38 8L56 24L52 50L26 58z') + p('#6f9290', 'M38 8L56 24L52 50L26 58L34 36z') + p('#d6ebe8', 'M18 16L38 8L34 36L10 40z'), 6),
  key_ring: inked(line('#8b97a8', 8, 'M32 6V24M32 24C14 24 12 44 26 50C38 55 50 46 46 34'), 5) + line('#d3dae2', 3, 'M32 7V24M30 27C18 28 17 43 28 47C37 50 45 44 43 36'),
};

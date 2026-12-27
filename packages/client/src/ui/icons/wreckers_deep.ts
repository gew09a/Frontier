import { INK, dot, ground, inked, line, p } from './draw.ts';

/** What the harbour leaves on people, and on itself. They join the "au" family. */
const ROPE = '#d2b57a', OAK = '#8a5c38', IRON = '#9aa3ab', SEA = '#8fd0cc', WOOL = '#b5564a', PALE = '#efe6d2';
const water = (y: number): string => line(SEA, 5, `M4 ${y}C12 ${y - 7} 18 ${y - 7} 25 ${y}C32 ${y + 7} 38 ${y + 7} 45 ${y}C50 ${y - 5} 56 ${y - 5} 60 ${y}`);
export const WRECK_AURAS_ICONS: Readonly<Record<string, string>> = {
  wreck_fast: ground('#5a6470', '#8a95a0', '#333b45') + inked(p('#d8a684', 'M26 6H40V34C50 36 54 44 52 52H22C24 42 26 38 26 30z')) + line(ROPE, 5, 'M20 22H46M20 30H46M46 26L60 14'),
  wreck_tarred: ground('#6b6154', '#968a78', '#40392f') + inked(p('#25232a', 'M8 12H56V26C56 34 50 34 50 26C48 48 40 50 40 28C38 40 32 40 30 30C28 58 18 58 18 30C16 36 8 34 8 26z')) + line('#6f6b78', 3, 'M14 17H40'),
  wreck_to_the_rail: ground('#5d3f6d', '#8f6aa3', '#35223f') + line(OAK, 6, 'M6 46H58M14 46V60M32 46V60M50 46V60') + inked(p('#f0dcff', 'M28 8L46 4V28C46 35 35 36 35 29C35 25 40 23 42 25V12L32 14V34C32 41 21 42 21 35C21 31 26 29 28 31z')),
  wreck_hooked: ground('#4e4a52', '#7d7884', '#2c2a30') + inked(p('#d8a684', 'M34 40H54V60H34z')) + line(IRON, 6, 'M12 4V22C12 38 34 38 34 24') + line(ROPE, 4, 'M4 4H20'),
  wreck_gang_bars: ground('#4b4034', '#7a6a55', '#2b241c') + inked(p(OAK, 'M22 16H42V52H22z') + p(IRON, 'M18 20H46V28H18z')) + line(PALE, 5, 'M4 24H18M46 24H60M32 4V16'),
  wreck_hull: ground('#41525a', '#6d828b', '#263238') + inked(p(OAK, 'M8 18H56C54 42 44 54 32 58C20 54 10 42 8 18z')) + line(INK, 2.5, 'M11 28H53M15 38H49M23 48H41') + line(PALE, 3, 'M12 18H52'),
  wreck_stove_in: ground('#7a3a2c', '#ad6249', '#4a2018') + inked(p(OAK, 'M8 14H56C54 40 44 54 32 58C20 54 10 40 8 14z')) + inked(p('#17141a', 'M24 22L32 28L42 20L40 32L48 38L37 39L32 50L27 38L16 36L25 31z'), 3),
  wreck_under_water: ground('#23586b', '#4a93a3', '#12323f') + water(16) + dot(PALE, 22, 46, 5) + dot(PALE, 36, 36, 4) + dot(PALE, 44, 50, 6) + dot(PALE, 28, 30, 3),
  wreck_shutters: ground('#5e553f', '#8f8361', '#393322') + inked(p('#3f4650', 'M10 10H54V54H10z')) + line(IRON, 4, 'M14 18H50M14 26H50M14 34H50M14 42H50') + dot('#e8b84a', 32, 48, 4),
  wreck_gone_down: ground('#1f4a5c', '#3f7f90', '#0f2833') + inked(p(OAK, 'M14 34L24 6L38 10L46 40z')) + line(PALE, 3, 'M27 14L37 17') + water(42) + water(54),
  wreck_handed_back: ground('#2d6d74', '#62a8a8', '#184046') + inked(p(SEA, 'M6 58C6 34 16 26 24 28L22 12C22 6 29 6 30 12L32 26L36 8C37 2 44 4 43 10L40 28L49 16C53 12 58 16 55 21C48 34 48 46 42 58z')),
  wreck_mallets: ground('#6d5236', '#a07c52', '#443220') + line(PALE, 6, 'M14 56L36 26M50 56L28 26') + inked(p(OAK, 'M24 12L44 26L36 36L18 22z') + p('#a8754a', 'M40 12L20 26L28 36L46 22z')),
  wreck_cork_jacket: ground('#8a6a42', '#bf9a66', '#5a4326') + inked(p(WOOL, 'M12 12L26 16L38 16L52 12L54 52L36 56L34 24L30 24L28 56L10 52z')) + line(PALE, 4, 'M18 20L18 48M46 20L46 48') + line('#7c342c', 3, 'M10 34L54 34'),
};

const face = (skin: string, hat: string, brim: string): string => p(skin, 'M20 24H44V42C44 52 38 58 32 58C26 58 20 52 20 42z') + p(hat, 'M18 22C18 8 46 8 46 22z') + p(brim, 'M10 26C18 16 46 16 54 26L48 30H16z');
/** Those with a name. The others wear the emblem of the body they have. They join the "en" family. */
export const WRECK_EMBLEMS: Readonly<Record<string, string>> = {
  figurehead: inked(p('#6b4630', 'M20 60L26 40H40L46 60z') + p('#c04a3a', 'M18 44C18 32 24 30 32 30C40 30 46 32 46 44z') + p('#d9b98e', 'M23 10H41V24C41 30 37 33 32 33C27 33 23 30 23 24z') + p('#7a4326', 'M20 22C16 4 48 4 44 22C40 12 24 12 20 22z')) + dot(INK, 28, 20, 2) + dot(INK, 36, 20, 2) + dot(INK, 32, 27, 2.4),
  press_gang: inked(face('#d8a684', '#2f4668', '#22344e')) + dot(INK, 27, 36, 2.4) + dot(INK, 37, 36, 2.4) + line(INK, 3, 'M26 47H38') + line(IRON, 5, 'M50 34V50C50 60 38 60 40 52'),
  gang_gag: inked(face('#cf9a78', '#2c2a30', '#1d1b20') + p(PALE, 'M19 40H45V50H19z')) + dot(INK, 27, 34, 2.4) + dot(INK, 37, 34, 2.4),
  gang_tie: inked(face('#e0b594', '#cfc4a8', '#a2967a')) + dot(INK, 27, 36, 2.4) + dot(INK, 37, 36, 2.4) + line(ROPE, 5, 'M12 52C22 44 42 60 54 50'),
  bower: inked(p(OAK, 'M8 26H56C54 44 44 52 32 54C20 52 10 44 8 26z') + p('#a8543c', 'M4 8C14 6 18 14 14 22L6 20z') + p('#a8543c', 'M60 8C50 6 46 14 50 22L58 20z')) + line(IRON, 5, 'M32 10V46M22 38C24 46 40 46 42 38M24 16H40') + dot(PALE, 22, 32, 3) + dot(PALE, 42, 32, 3),
  purser: inked(face('#e3b18c', '#6b5a2c', '#4a3e1e')) + line(INK, 2.5, 'M22 36H42') + dot('#dfe8ec', 27, 36, 4) + dot('#dfe8ec', 37, 36, 4) + line(INK, 3, 'M28 49H36') + inked(dot('#e8b84a', 52, 52, 7)),
  captain_thrice: inked(p('#c9d6d4', 'M20 24H44V42C44 52 38 58 32 58C26 58 20 52 20 42z') + p('#1f3440', 'M8 24L18 8H46L56 24L32 18z')) + dot(INK, 27, 34, 2.6) + dot(INK, 37, 34, 2.6) + line(INK, 3, 'M27 48C30 45 34 45 37 48') + line('#e8b84a', 3, 'M24 14H40') + line(SEA, 4, 'M14 34V48M50 34V48M20 54V60M44 54V60'),
};

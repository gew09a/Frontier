import { INK, dot, ground, inked, line, p, star } from './draw.ts';

/** What the Evening Society leaves on people. They join the "au" family. */
const PALE = '#fff3d2', TAG = '#e3d6b2', PLUM = '#6a4a63';
/** The small lamp all of it is about: burning, or not. */
const lamp = (glass: string, x = 0, y = 0): string => p('#4a5054', `M${22 + x} ${54 + y}H${42 + x}V${60 + y}H${22 + x}zM${26 + x} ${12 + y}H${38 + x}L${42 + x} ${20 + y}H${22 + x}z`) + p(glass, `M${24 + x} ${21 + y}H${40 + x}C${46 + x} ${32 + y} ${46 + x} ${42 + y} ${40 + x} ${53 + y}H${24 + x}C${18 + x} ${42 + y} ${18 + x} ${32 + y} ${24 + x} ${21 + y}z`) + line('#4a5054', 3, `M${27 + x} ${12 + y}C${27 + x} ${3 + y} ${37 + x} ${3 + y} ${37 + x} ${12 + y}`);
export const UNDERCROFT_AURAS_ICONS: Readonly<Record<string, string>> = {
  half_forgotten: ground('#2b2836', '#565068', '#14121c') + inked(p('#d9ccb4', 'M32 6C46 6 54 16 54 30C54 46 44 58 32 58C20 58 10 46 10 30C10 16 18 6 32 6z')) + p('#2b2836', 'M32 6C46 6 54 16 54 30C54 46 44 58 32 58C40 50 26 40 34 32C42 24 28 16 32 6z') + dot(INK, 22, 29, 3.4),
  lamp_smoke: ground('#3a3a42', '#6a6a74', '#1c1c22') + line('#c9c4ba', 6, 'M22 60C10 48 36 44 24 32C14 22 34 18 28 6') + line('#94908a', 5, 'M42 60C32 50 54 42 44 30C36 22 50 16 46 8'),
  turned_up: ground('#8a5a1c', '#d09a3c', '#553410') + inked(lamp('#ffcf6a')) + star('#fff6d8', 32, 38, 6, 14, 5),
  hung_up: ground('#5a3f55', '#94708c', '#2f1f2c') + inked(line('#c9a45a', 6, 'M32 4V20C32 28 46 26 46 18') + p('#3a4048', 'M32 24L50 34L56 60H8L14 34z')) + inked(p(TAG, 'M36 40H52V56H36z')) + line(INK, 3, 'M40 45V52M40 45L38 47M46 45V52'),
  carried_unread: ground('#3b3047', '#6d5c80', '#1d1626') + inked(p('#e8d9c4', 'M10 60V34H18V60zM22 60V26H30V60zM34 60V26H42V60zM46 60V34H54V60z') + p('#c9b79c', 'M10 34V22C10 18 18 18 18 22V34zM22 26V14C22 10 30 10 30 14V26zM34 26V14C34 10 42 10 42 14V26zM46 34V22C46 18 54 18 54 22V34z')),
  nobody_there: ground('#15141c', '#35323f', '#07070b') + inked(lamp('#23272b')) + line('#7a7686', 3, 'M32 30C28 26 35 23 31 18'),
  on_record: ground('#4a4032', '#8a7a5c', '#28221a') + inked(p(TAG, 'M12 6H46L54 14V58H12z') + p('#b9a981', 'M46 6L54 14H46z')) + line('#3b2f22', 3, 'M18 20H40M18 28H48M18 36H46M18 44H48') + line('#8a2f26', 4, 'M16 32L50 30'),
  edmunds_lamp: ground('#7a5a24', '#c79c4c', '#403012') + inked(lamp('#ffdf96')) + p('#f3e4c0', 'M44 40C40 34 46 28 50 32C54 28 60 34 56 40L50 46z') + star(PALE, 32, 38, 4, 9, 3.5),
};

/** Those with a name of their own. The others wear the emblem of the body they have. They join the "en" family. */
export const UNDERCROFT_EMBLEMS: Readonly<Record<string, string>> = {
  // Grey hair, put up; a pin right through it; and a number.
  pym: inked(p(PLUM, 'M8 60C10 48 20 45 32 45C44 45 54 48 56 60z') + p('#e0c3a4', 'M17 26C17 40 24 50 32 50C40 50 47 40 47 26z') + p('#bfa084', 'M32 50C40 50 47 40 47 26H38C42 36 40 46 32 50z') + p('#b8b2a8', 'M14 30C10 14 20 8 32 8C44 8 54 14 50 30C46 22 40 19 32 19C24 19 18 22 14 30z') + dot('#cfc9bf', 32, 8, 7)) + line('#c9a45a', 4, 'M12 4L52 14') + dot('#e8d08a', 12, 4, 3.4) + dot(INK, 25, 31, 2.8) + dot(INK, 39, 31, 2.8) + line('#7a4a3a', 3, 'M26 41C30 44 34 44 38 41'),
  coat_hook: inked(line('#c9a45a', 8, 'M32 6V30C32 48 52 46 52 32')) + inked(p(TAG, 'M8 8H26V24H8z')) + line(INK, 3, 'M13 12V20H17M17 11V21M21 12V20'),
  // Nine mouths, and all of them open.
  unanimous: inked(p('#3b3047', 'M4 60C2 30 12 6 32 6C52 6 62 30 60 60z')) + [[18, 22], [32, 17], [46, 22], [14, 36], [28, 33], [42, 34], [22, 49], [36, 48], [50, 47]].map(([x, y]) => p('#e8d9c4', `M${x! - 5} ${y}A5 6 0 1 1 ${x! + 5} ${y}A5 6 0 1 1 ${x! - 5} ${y}z`) + dot(INK, x!, y! + 1.6, 2.6)).join(''),
  dissenter: inked(p('#b9a9bd', 'M8 60C8 40 16 34 32 34C48 34 56 40 56 60z') + dot('#e8d9c4', 32, 20, 14)) + line(INK, 4, 'M22 13L42 27M42 13L22 27'),
  sear: inked(p('#c9a45a', 'M10 60C10 44 18 38 32 38C46 38 54 44 54 60z') + p('#d6b18c', 'M20 18H44V32C44 42 38 46 32 46C26 46 20 42 20 32z') + p('#5a4526', 'M16 22C16 8 24 4 32 4C40 4 48 8 48 22C42 16 22 16 16 22z')) + dot('#ffcf6a', 26, 28, 4) + dot('#ffcf6a', 38, 28, 4) + inked(line('#c7ccd0', 5, 'M46 62L60 34M60 62L46 34') + dot('#8f6c3e', 46, 62, 3) + dot('#8f6c3e', 60, 62, 3)),
  snuffer: inked(p('#8f8a7c', 'M14 20L34 12L40 30L20 38z') + line('#8f8a7c', 6, 'M36 22L60 12')) + line('#c9c4ba', 5, 'M24 60C16 52 34 50 26 42'),
  minutes: inked(p('#e6dcc4', 'M8 4H50L58 14V60H8z') + p('#b9ab89', 'M50 4L58 14H50z')) + p('#15131d', 'M18 26A7 8 0 1 1 32 26A7 8 0 1 1 18 26zM36 26A7 8 0 1 1 50 26A7 8 0 1 1 36 26z') + p('#15131d', 'M14 44L20 40L26 46L32 40L38 46L44 40L52 44L48 54H18z') + line('#8a7a5c', 2, 'M14 12H42') + dot('#ffc65a', 25, 27, 2.6) + dot('#ffc65a', 43, 27, 2.6),
  // A mask. There is another one under it.
  the_chair: inked(p('#2c2a34', 'M4 60C2 34 12 4 32 4C52 4 62 34 60 60z')) + inked(p('#ded6c6', 'M16 18C22 12 42 12 48 18C50 36 44 54 32 56C20 54 14 36 16 18z') + p('#a9a08f', 'M32 56C44 54 50 36 48 18C44 15 38 13.500 32 13.500C40 26 40 44 32 56z')) + p(INK, 'M21 30L30 33L28 37L21 35zM43 30L34 33L36 37L43 35z') + line('#6a6258', 2, 'M26 47H38'),
  other_business: inked(p(PLUM, 'M12 60C12 40 20 34 32 34C44 34 52 40 52 60z') + dot('#d9ccb4', 32, 22, 13)) + star('#ffcf6a', 32, 48, 6, 11, 5) + dot(INK, 27, 21, 2.6) + dot(INK, 37, 21, 2.6),
};

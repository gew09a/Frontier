import { INK, dot, ground, inked, line, p } from './draw.ts';

/** What the mill leaves on its own. They join the "au" family. */
const PALE = '#f1ead6', DUST = '#b7a988';
export const MILL_AURAS_ICONS: Readonly<Record<string, string>> = {
  short_measure: ground('#4a4458', '#7a7290', '#2a2536') + inked(p(PALE, 'M29 8H35V50H44V57H20V50H29z') + p(PALE, 'M8 16L56 22V27L8 21z') + p(DUST, 'M2 34H24C23 42 18 45 13 45C8 45 3 42 2 34zM42 40H62C61 47 57 50 52 50C47 50 43 47 42 40z')) + line(INK, 2, 'M12 21L4 34M12 21L22 34M52 27L44 40M52 27L60 40'),
  on_the_rope: ground('#4c5a4a', '#7f9078', '#2b352a') + inked(p('#c9ac70', 'M29 0H35V24H29z') + p(PALE, 'M22 24H42L46 34C54 42 52 60 32 60C12 60 10 42 18 34z')) + line('#8a6a3a', 3, 'M20 30H44') + line('#fff7dc', 4, 'M52 26V8M46 14L52 7L58 14'),
  at_the_stone: ground('#5f5a4c', '#948d78', '#38352c') + inked(p('#c8c0aa', 'M32 5C48 5 59 17 59 32C59 47 48 59 32 59C16 59 5 47 5 32C5 17 16 5 32 5z')) + line('#6f6a5a', 4, 'M32 26C36 18 42 13 48 12M38 32C46 34 51 40 53 46M32 38C28 46 22 51 16 52M26 32C18 30 13 24 11 18') + dot(INK, 32, 32, 6),
};

/** Those with a name. The others wear the emblem of the body they have. They join the "en" family. */
export const MILL_EMBLEMS: Readonly<Record<string, string>> = {
  weigher: inked(p('#7a6a50', 'M32 3C48 5 57 18 58 38L61 61H3L6 38C7 18 16 5 32 3z')) + p(INK, 'M32 14C43 15 48 26 47 38C46 50 40 57 32 58C24 57 18 50 17 38C16 26 21 15 32 14z') + p('#dcd3b6', 'M32 20C41 21 44 29 43 38C42 47 38 52 32 53C26 52 22 47 21 38C20 29 23 21 32 20z') + dot(INK, 27, 36, 4) + dot(INK, 37, 36, 4) + inked(p('#c9a45a', 'M6 8L58 4V9L6 13zM2 24H16C15 30 12 32 9 32C6 32 3 30 2 24zM48 18H62C61 24 58 26 55 26C52 26 49 24 48 18z'), 3),
  hoistman: inked(p('#5a6a5c', 'M32 6C48 6 56 18 56 34L60 62H4L8 34C8 18 16 6 32 6z')) + p('#c4b48e', 'M18 28H46L43 46C40 54 24 54 21 46z') + p(INK, 'M16 28H48V36H16z') + dot('#f0e6b8', 25, 32, 2.5) + dot('#f0e6b8', 39, 32, 2.5) + line('#d2b06c', 6, 'M32 0V10M14 54C24 62 40 62 50 54') + line('#8a6a3a', 2, 'M29 2L35 6M18 55L24 61M40 61L46 55'),
  old_grist: inked(p('#b9ae92', 'M12 26C10 10 22 3 33 4C46 5 55 13 53 27L60 62H4z')) + p('#d9cfb4', 'M16 32C16 20 24 14 33 14C43 14 49 21 48 33C47 47 41 55 32 55C23 55 17 46 16 32z') + p(INK, 'M19 29L29 32L27 39H20zM46 27L35 32L38 39H45zM21 46C27 43 38 43 44 46C41 53 24 53 21 46z') + dot('#ff9a3c', 25, 35, 2.5) + dot('#ff9a3c', 40, 35, 2.5) + line('#8a8068', 2.5, 'M40 15L36 22L41 26M14 44L20 42'),
  wheelbound: inked(p('#4f8f94', 'M32 4C46 14 58 26 58 42C58 54 47 61 32 61C17 61 6 54 6 42C6 26 18 14 32 4z')) + p('#8fd0cc', 'M32 10C40 18 48 28 48 38C40 28 30 26 18 34C20 24 26 17 32 10z') + p(INK, 'M18 38L29 41L27 47H20zM46 38L35 41L37 47H44z') + dot('#eafffb', 24, 43, 2.5) + dot('#eafffb', 40, 43, 2.5) + line('#5a4a36', 5, 'M4 20L60 12M8 58L56 52'),
  miller: inked(p('#e3dcc8', 'M10 20C10 6 22 2 32 2C42 2 54 6 54 20L50 26L58 62H6L14 26z')) + p('#a79f8a', 'M32 2C42 2 54 6 54 20L50 26L58 62H38C46 44 44 20 32 2z') + p('#c9c0a8', 'M19 26H45L43 46C40 55 24 55 21 46z') + p(INK, 'M20 29L30 32L28 38H21zM44 29L34 32L36 38H43zM27 47H37V49H27z') + dot('#ffd98a', 25, 34, 2.5) + dot('#ffd98a', 39, 34, 2.5),
};

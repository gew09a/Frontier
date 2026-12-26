import { GEAR_SLOTS, ITEM_BASES, PALETTES, type ClassId, type GearSlot } from '@frontier/shared';
import { BRASS, BRASS_D, CREAM, STEEL, STEEL_D, WOOD, WOOD_D, brokenBolt } from './abilities.ts';
import { at, dot, INK, inked, line, p, poly, star } from './draw.ts';
import { MOTIFS } from './motifs.ts';
import { gearArt } from './gearArt.ts';

/** Class emblems for medallions. Same three shapes as the entry screen, painted. */
export const CLASS_EMBLEMS: Readonly<Record<ClassId, string>> = {
  warrior: inked(p('#f0dfb6', 'M10 10L32 4L54 10C55 34 46 51 32 60C18 51 9 34 10 10z')) + p('#c8433b', 'M15 14.500L32 10V54C21 46 14.500 33 15 14.500z') + p('#96293a', 'M49 14.500L32 10V54C43 46 49.500 33 49 14.500z')
    + p('#ffd976', 'M29 17H35V27H45V33H35V46H29V33H19V27H29z'),
  mage: inked(p('#3f9be0', 'M35 3C37 16 53 24 53 41A21 21 0 0 1 11 41C11 31 16 26 19 19C21 26 24 28 27 29C25 19 28 10 35 3z')) + p('#8fd9ff', 'M35 12C38 23 47 29 47 41A15 15 0 0 1 36 55C44 44 38 36 32 31C28 38 20 42 24 53A15 15 0 0 1 17 41C17 36 18 33 20 30C24 34 28 35 32 36C30 27 31 19 35 12z')
    + p('#f3fcff', 'M32 58C25 58 22 53 23 48C24 43 29 41 31 36C37 41 42 44 41 50C40 55 37 58 32 58z'),
  ranger: inked(line('#fff3d2', 3, 'M16 5V59') + line('#a8713f', 7, 'M16 5C42 12 47 24 47 32C47 40 42 52 16 59')) + line('#d59d5c', 2.500, 'M20 7C41 14 45 25 45 32')
    + at('translate(61 32)', inked(line(CREAM, 4, 'M-6 0H-54') + poly('#eef2f4', '1 0L-14 -9L-10 0L-14 9') + poly('#7fcf5a', '-44 0L-52 -8H-60L-54 0L-60 8H-52'))),
};

/** Enemy portraits. Eyes and silhouette only: they are read at 60 px. */
export const ENEMY_EMBLEMS: Readonly<Record<string, string>> = {
  skirmisher: inked(p('#e6d3ab', 'M32 14L44 4L43 16L57 10L50 26L48 42L39 56L32 60L25 56L16 42L14 26L7 10L21 16L20 4z')) + p('#b89a70', 'M32 14L44 4L43 16L57 10L50 26L48 42L39 56L32 60z')
    + p(INK, 'M18 29L29 34L26 41L19 38zM46 29L35 34L38 41L45 38zM32 44L35 50H29z') + dot('#ffc25e', 24, 36, 2.200) + dot('#ffc25e', 40, 36, 2.200),
  cultist: inked(p('#a61f30', 'M32 4C49 8 55 26 56 58H8C9 26 15 8 32 4z')) + p('#701428', 'M32 4C49 8 55 26 56 58H40C46 40 42 18 32 4z') + p('#160d1e', 'M32 17C42 21 45 33 43 52H21C19 33 22 21 32 17z')
    + inked(p('#ff8a2a', 'M32 52C24 50 24 42 29 37C30 40 32 40 33 41C33 35 34 31 38 28C37 35 43 40 41 46C40 50 37 52 32 52z'), 0) + p('#ffe08a', 'M32 51C28 49 30 45 33 43C35 46 38 48 36 51z'),
  brute: inked(p('#a68c80', 'M14 24C16 12 24 9 32 9C40 9 48 12 50 24L54 40L44 57H20L10 40z') + p('#efe0bd', 'M15 24C4 22 2 12 5 4C10 10 18 12 22 14zM49 24C60 22 62 12 59 4C54 10 46 12 42 14z')) + p('#7c645e', 'M32 9C40 9 48 12 50 24L54 40L44 57H32z')
    + p(INK, 'M18 27L30 32L28 37H19zM46 27L34 32L36 37H45zM22 46H42L39 52H25z') + p('#efe0bd', 'M24 46L27 39L30 46zM34 46L37 39L40 46z') + dot('#ff8a2a', 24.500, 33, 2) + dot('#ff8a2a', 39.500, 33, 2),
  champion: inked(p('#514364', 'M14 28L6 6L20 14L26 2L32 14L38 2L44 14L58 6L50 28L48 48L32 61L16 48z')) + p('#33283f', 'M32 14L38 2L44 14L58 6L50 28L48 48L32 61z') + p(BRASS, 'M14 28L32 22L50 28L49 33L32 27.500L15 33z')
    + p('#ff5a1f', 'M19 36L30 40V44L20 42zM45 36L34 40V44L44 42z') + p('#ffc25e', 'M22 38.500L29 41V43zM42 38.500L35 41V43z') + p(INK, 'M31 42H33V58L32 59L31 58z'),
  cinderling: inked(p('#ff8a2a', 'M20 58C6 50 10 34 18 26C19 32 22 33 24 34C22 22 28 12 36 5C35 18 44 22 48 32C53 44 46 56 34 58z')) + p('#ffd36b', 'M28 56C18 50 22 40 31 30C33 40 42 42 40 52C38 56 33 58 28 56z') + p(INK, 'M22 40L30 44L23 46zM43 40L35 44L42 46z'),
  commander: inked(p('#c22a34', 'M26 4H38V24H26z') + p('#6b5a72', 'M14 24L32 16L50 24V46L32 61L14 46z')) + p('#463853', 'M32 16L50 24V46L32 61z') + p(BRASS, 'M29 18H35V58L32 61L29 58z') + p('#ff5a1f', 'M17 33L28 37V41L18 39zM47 33L36 37V41L46 39z'),
  worldboss: inked(p('#e4d2ac', 'M12 30C12 12 22 8 32 8C42 8 52 12 52 30C52 39 47 41 46 46V58H18V46C17 41 12 39 12 30z') + p(STEEL_D, 'M8 22L2 4L18 12zM56 22L62 4L46 12z')) + p('#b09a74', 'M32 8C42 8 52 12 52 30C52 39 47 41 46 46V58H32z')
    + p('#3b0d18', 'M18 28L30 33L27 42L18 39zM46 28L34 33L37 42L46 39zM32 42L36 49H28z') + dot('#ff5a1f', 24, 36, 3) + dot('#ff5a1f', 40, 36, 3) + line(INK, 2.500, 'M25 51V58M32 51V58M39 51V58'),
};
export const UNKNOWN_EMBLEM = inked(p(CREAM, 'M32 6A14 14 0 1 1 31.990 6zM8 60C8 42 18 37 32 37C46 37 56 42 56 60z'));

const PLAIN = { ...PALETTES.walnut!, band: 1 };
/** Every kind of thing in plain colours. A real item is drawn in its own (see itemIcon in index.ts). */
export const ITEM_ICONS: Readonly<Record<string, string>> = Object.fromEntries(Object.keys(ITEM_BASES).flatMap((id) => { const art = gearArt(id, PLAIN); return art ? [[id, art]] : []; }));

const HINT: Readonly<Record<GearSlot, string>> = {
  head: 'leather_head', neck: 'amulet', shoulders: 'mail_shoulders', back: 'cloak', chest: 'leather', wrists: 'leather_wrists', hands: 'leather_hands', waist: 'leather_waist', legs: 'leather_legs', feet: 'leather_feet',
  finger1: 'ring', finger2: 'ring', trinket1: 'charm', trinket2: 'charm', mainhand: 'sword', offhand: 'shield',
};
/** Faint shape shown in an empty place: the thing itself, all in black. */
export const SLOT_HINTS: Readonly<Record<GearSlot, string>> = Object.fromEntries(GEAR_SLOTS.map((s) => [s, ITEM_ICONS[HINT[s]]!.replace(/ (fill|stroke)="#[0-9a-f]+"/gi, ' $1="#000"')])) as Record<GearSlot, string>;

/** Single-purpose marks. */
export const GLYPHS: Readonly<Record<string, string>> = {
  interrupt: brokenBolt(),
  shield: inked(p('#e4e8ea', 'M10 9L32 3L54 9C55 34 46 51 32 61C18 51 9 34 10 9z')) + p('#aab4bd', 'M32 3L54 9C55 34 46 51 32 61z') + p('#5f6b77', 'M27 18H37V46L32 50L27 46z'),
  lock: inked(line('#d9c79c', 7, 'M20 30V20A12 12 0 0 1 44 20V30') + p(BRASS, 'M12 28H52V58H12z') + p(BRASS_D, 'M32 28H52V58H32z')) + p(INK, 'M28 38H36V50H28z'),
  combat: at('rotate(45 32 32)', inked(poly('#ffffff', '32 -6L37 3V40H27V3') + p('#ffb02e', 'M20 40H44V46H20zM29 46H35V60H29z'), 7)) + at('rotate(-45 32 32)', inked(poly('#dfe5ea', '32 -6L37 3V40H27V3') + p('#ffb02e', 'M20 40H44V46H20zM29 46H35V60H29z'), 7)),
  target: inked(line('#ff4b36', 7, 'M32 12A20 20 0 1 0 32.010 12') + line('#ff4b36', 7, 'M32 2V18M32 46V62M2 32H18M46 32H62'), 6),
  loose: inked(p('#ffd22e', 'M32 3L62 58H2z')) + p(INK, 'M28 22H36L34.500 41H29.500zM28 46H36V53H28z'),
  loot: inked(p('#c98b45', 'M24 20C8 30 5 44 9 52C13 60 51 60 55 52C59 44 56 30 40 20z') + p('#e0ab62', 'M20 6L28 11L32 5L36 11L44 6L40 20H24z') + p('#8f5f28', 'M23 18H41V24H23z')) + star('#ffe27a', 32, 41, 4, 12, 4.500),
  bag: inked(line('#8f5f28', 6, 'M22 18V10H42V18') + p('#b0733f', 'M8 18H56L58 58H6z') + p('#8a5530', 'M32 18H56L58 58H32z')) + inked(p('#d79f45', 'M8 18H56V32L38 38H26L8 32z'), 4) + p('#fff3d2', 'M28 32H36V42H28z'),
  log: inked(p('#a8313a', 'M4 14L32 20L60 14V54L32 60L4 54z') + p('#fff3d2', 'M8 10C18 8 26 10 32 15V54C26 49 18 47 8 49z') + p('#d9c491', 'M56 10C46 8 38 10 32 15V54C38 49 46 47 56 49z'), 6) + line('#7d5c3c', 3, 'M14 20L25 22M14 29L25 31M14 38L25 40M50 20L39 22M50 29L39 31'),
  letter: inked(p('#f0dfb6', 'M4 14H60V52H4z') + p('#c9b283', 'M4 52L26 33H38L60 52z')) + p('#fff3d2', 'M7 16H57L32 38z') + line('#7d5c3c', 3, 'M6 16L32 39L58 16') + inked(dot('#c8433b', 32, 39, 9), 4) + dot('#ef8a72', 29, 36, 2.500),
  person: inked(dot('#f0dfb6', 32, 18, 13) + p('#d79f45', 'M6 60C6 42 16 36 32 36C48 36 58 42 58 60z') + p('#a56c2b', 'M32 36C48 36 58 42 58 60H32z')) + p('#c9b283', 'M32 5A13 13 0 0 1 32 31z'),
  friends: inked(dot('#c9b283', 44, 19, 10) + p('#4d8f86', 'M26 58C26 42 34 34 44 34C54 34 62 42 62 58z')) + inked(dot('#f0dfb6', 23, 21, 12) + p('#d79f45', 'M2 61C2 44 11 37 23 37C35 37 44 44 44 61z') + p('#a56c2b', 'M23 37C35 37 44 44 44 61H23z')) + p('#c9b283', 'M23 9A12 12 0 0 1 23 33z'),
  cog: inked(star(STEEL, 32, 32, 8, 30, 21) + dot(STEEL, 32, 32, 21)) + dot('#a4abb1', 32, 32, 15) + inked(dot('#3d3130', 32, 32, 7), 3),
  book: MOTIFS.book!, mend: MOTIFS.cross!,
  talents: inked(line('#dcb670', 6, 'M32 10V34M32 34L14 50M32 34L50 50') + dot('#ffd976', 32, 11, 9) + dot('#8be35a', 32, 33, 8) + dot('#4fa3ff', 13, 51, 9) + dot('#ff7a24', 51, 51, 9)),
  close: inked(line('#fff3d2', 9, 'M16 16L48 48M48 16L16 48'), 6),
  skull: inked(p('#fff0dd', 'M10 28C10 12 20 5 32 5C44 5 54 12 54 28C54 38 48 40 47 45V57H17V45C16 40 10 38 10 28z'), 6) + p(INK, 'M18 25L29 29L26 38L18 36zM46 25L35 29L38 38L46 36zM32 38L36 46H28z') + line(INK, 3, 'M25 50V57M32 50V57M39 50V57'),
  elite: inked(p('#ffd15c', 'M4 14L18 26L32 6L46 26L60 14L54 50H10z') + p('#c98427', 'M32 6L46 26L60 14L54 50H32z'), 6) + dot('#ff5a1f', 32, 38, 6),
  heart: inked(p('#e5483f', 'M32 58C10 42 4 30 6 19C9 6 26 5 32 17C38 5 55 6 58 19C60 30 54 42 32 58z')) + p('#ff8a78', 'M14 18C17 12 24 13 27 19C20 20 17 25 16 31C12 26 12 22 14 18z'),
  next: inked(p('#e8a13a', 'M4 24H32V8L60 32L32 56V40H4z') + p('#a8641c', 'M4 32H60L32 56V40H4z')),
  up: inked(p('#8be35a', 'M32 6L56 34H42V58H22V34H8z')),
  down: inked(p('#ff6a5a', 'M32 58L8 30H22V6H42V30H56z')),
};

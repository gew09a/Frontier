import { at, ground, inked, line, p, poly } from './draw.ts';

/** Abilities that belong to a weapon of the second world. */
const CREAM = '#fff3d2', STEEL = '#dfe5ea', STEEL_D = '#94a0ac', WOOD = '#8a5a34', GOLD = '#ffd84a';
const axe = (tf: string): string => at(tf, inked(p(WOOD, 'M29 -8H35V74H29z') + p(STEEL, 'M35 -2C54 -9 66 10 57 36C50 25 43 23 35 23z')) + p(STEEL_D, 'M35 14C44 14 52 20 57 36C50 25 43 23 35 23z') + p('#ffffff', 'M52 2C59 9 61 20 58 30C57 20 55 10 50 4z'));
export const KIT_ICONS: Readonly<Record<string, string>> = {
  hook_and_haul: ground('#3f5a52', '#6b9083', '#263832') + inked(line(GOLD, 6, 'M60 50H34M44 40L33 50L44 60')) + axe('translate(-4 2) rotate(62 32 32) scale(.86)'),
  fell: ground('#7a3b1c', '#b9632f', '#4a220f') + inked(poly(CREAM, '32 64L26 46L6 52L22 40L4 30L25 32L32 14L39 32L60 30L42 40L58 52L38 46'), 5) + axe('translate(4 -8) rotate(150 32 32) scale(.82)'),
};
export const KIT_AURA_ICONS: Readonly<Record<string, string>> = {
  hauled: ground('#4a5a56', '#748a84', '#2c3835') + inked(line(GOLD, 6, 'M56 32H16M28 20L15 32L28 44')),
  felled: ground('#6b5f9c', '#9689c9', '#453c6d') + inked(poly(CREAM, '8 46H56V54H8') + poly(GOLD, '32 8L38 24H48L32 42L16 24H26')),
};

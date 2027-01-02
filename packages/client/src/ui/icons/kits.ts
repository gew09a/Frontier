import { at, ground, inked, line, p, poly } from './draw.ts';

/** Abilities that belong to a weapon of the second world. */
const CREAM = '#fff3d2', STEEL = '#dfe5ea', STEEL_D = '#94a0ac', WOOD = '#8a5a34', GOLD = '#ffd84a';
const axe = (tf: string): string => at(tf, inked(p(WOOD, 'M29 -8H35V74H29z') + p(STEEL, 'M35 -2C54 -9 66 10 57 36C50 25 43 23 35 23z')) + p(STEEL_D, 'M35 14C44 14 52 20 57 36C50 25 43 23 35 23z') + p('#ffffff', 'M52 2C59 9 61 20 58 30C57 20 55 10 50 4z'));
const KIT_MORE: Record<string, string> = {};
export const KIT_ICONS: Readonly<Record<string, string>> = KIT_MORE;
Object.assign(KIT_MORE, {
  hook_and_haul: ground('#3f5a52', '#6b9083', '#263832') + inked(line(GOLD, 6, 'M60 50H34M44 40L33 50L44 60')) + axe('translate(-4 2) rotate(62 32 32) scale(.86)'),
  fell: ground('#7a3b1c', '#b9632f', '#4a220f') + inked(poly(CREAM, '32 64L26 46L6 52L22 40L4 30L25 32L32 14L39 32L60 30L42 40L58 52L38 46'), 5) + axe('translate(4 -8) rotate(150 32 32) scale(.82)'),
});
const needle = (x: number, y: number, s: number): string => at(`translate(${x} ${y}) rotate(45) scale(${s})`, inked(poly('#dff7ff', '0 -26L6 -4L3 24H-3L-6 -4') + poly('#8fdcff', '0 -26L6 -4L3 24H0')));
KIT_MORE.cold_needles = ground('#1f5f8a', '#4a9ac8', '#123c5a') + needle(20, 44, 0.8) + needle(32, 32, 0.95) + needle(45, 20, 0.8);
KIT_MORE.slow_moon = ground('#14284c', '#2f5288', '#0a1630') + inked(p('#cfeeff', 'M32 8A18 18 0 1 1 31.9 8z')) + p('#8fc6e8', 'M38 9A18 18 0 0 1 32 44C44 38 46 20 38 9z') + p('#ffffff', 'M22 16C25 12 30 11 33 12C28 14 24 18 22 23z') + inked(poly('#dff7ff', '14 40L17 52L11 52') + poly('#dff7ff', '32 46L36 62L28 62') + poly('#dff7ff', '50 40L53 52L47 52'), 4);
const bolt = (tf: string): string => at(tf, inked(p('#8a5a34', 'M29 6H35V50H29z') + poly('#dfe5ea', '32 -18L41 4H23') + poly('#c23a2e', '29 40L20 52V60L29 52M35 40L44 52V60L35 52')) + poly('#94a0ac', '32 -18L41 4H32'));
KIT_MORE.crank_bolt = ground('#5a4a34', '#8c7450', '#362b1d') + inked(line('#cfd3d6', 7, 'M8 40C10 22 22 10 40 8') + line('#ffd84a', 5, 'M46 44A10 10 0 1 1 45.9 44M56 54L62 60')) + bolt('translate(-2 0) rotate(45 32 32) scale(.86)');
KIT_MORE.through_the_lot = ground('#7a2a1c', '#b84a2c', '#481710') + inked([14, 30, 46].map((x) => `<ellipse cx="${x}" cy="32" rx="6" ry="18" fill="none" stroke="${CREAM}" stroke-width="4"/>`).join(''), 4) + bolt('translate(6 0) rotate(90 32 32) scale(.9)');
const MAUL = p('#8a6038', 'M29 -4H36V72H29z') + p('#8d867c', 'M12 -8C22 -16 44 -16 54 -7C60 4 58 18 50 25C38 30 24 30 14 24C6 14 6 2 12 -8z');
const maul = (tf: string): string => at(tf, inked(MAUL) + p('#aba397', 'M16 -5C24 -12 40 -12 49 -6C40 -4 26 -4 16 -5z') + line('#4c4f57', 5, 'M20 -11C16 2 18 16 24 27M46 -11C50 2 48 16 42 27'));
KIT_MORE.maul_crush = ground('#5d4a34', '#8f7450', '#382b1d') + inked(poly(CREAM, '32 66L24 50L4 58L16 44L-2 36L20 36L32 24L44 36L66 36L48 44L60 58L40 50')) + maul('translate(2 -2) rotate(168 32 32) scale(.72)');
KIT_MORE.maul_hurl = ground('#4a5668', '#75869c', '#2c3441') + inked(line(CREAM, 5, 'M4 50C12 58 26 60 36 56M2 36C6 42 12 46 18 47')) + maul('translate(8 0) rotate(52 32 32) scale(.74)');
export const KIT_AURA_ICONS: Readonly<Record<string, string>> = {
  moonstruck: KIT_MORE.slow_moon!, mark_struck_dumb: KIT_MORE.slow_moon!, mark_heavy: KIT_MORE.fell!,
  arms_brutes_maul: ground('#5d4a34', '#8f7450', '#382b1d') + maul('translate(2 6) rotate(28 32 32) scale(.8)'),
  hauled: ground('#4a5a56', '#748a84', '#2c3835') + inked(line(GOLD, 6, 'M56 32H16M28 20L15 32L28 44')),
  mended: ground('#c9a45a', '#ecd9a0', '#7d5f2c') + inked(poly(CREAM, '8 48H56V56H8') + poly('#5c3d1c', '26 44V26H16L32 8L48 26H38V44z')),
  front_off_balance: ground('#6a4a2a', '#97703f', '#3f2a16') + inked(poly(CREAM, '8 46H56V54H8') + line(GOLD, 6, 'M18 40C10 24 22 10 36 12C48 14 52 26 44 32C36 37 28 30 33 24')),
  front_crouched: ground('#3c4636', '#5c6a4e', '#242b20') + inked(p('#cfc6b2', 'M4 34C16 24 48 24 60 34C48 44 16 44 4 34z')) + line('#242b20', 5, 'M10 34H54') + inked(line('#9cb06a', 5, 'M14 60C16 48 14 42 10 36M30 60C30 50 33 44 38 38M48 60C47 50 50 45 55 40')),
  front_runs: ground('#8f1f17', '#c9321f', '#55110d') + inked(line(CREAM, 7, 'M14 32H46M34 18L48 32L34 46')),
  felled: ground('#6b5f9c', '#9689c9', '#453c6d') + inked(poly(CREAM, '8 46H56V54H8') + poly(GOLD, '32 8L38 24H48L32 42L16 24H26')),
};

import { at, dot, INK, inked, line, p } from './draw.ts';

const FIRE = '#ff7a24', FIRE_D = '#d9441a', FIRE_HI = '#ffd36b', WAX = '#c22a34', WAX_HI = '#e8584f', WAX_D = '#8a1626', GOLD = '#ffd15c', GOLD_D = '#d9861c', CLOTH = '#2f9d96', CLOTH_D = '#1d6a70';
const flame = (x: number, y: number, k: number): string => at(`translate(${x} ${y}) scale(${k})`,
  p(FIRE, 'M0 0C-17 -4 -18 -20 -9 -30C-8 -24 -5 -22 -4 -21C-6 -34 2 -46 9 -52C8 -40 19 -34 19 -18C19 -7 11 0 0 0z') + p(FIRE_D, 'M9 -52C8 -40 19 -34 19 -18C19 -7 11 0 0 0C10 -10 6 -22 7 -30C7 -40 8 -46 9 -52z') + p(FIRE_HI, 'M1 -3C-7 -6 -7 -14 -2 -20C0 -16 2 -16 3 -14C3 -20 5 -24 8 -27C8 -18 13 -8 1 -3z'));

/** Marks of a siege. They join the "mk" family. */
export const SIEGE_ICONS: Readonly<Record<string, string>> = {
  fire: inked(flame(31, 60, 1.08), 6),
  /** Laid over a settlement on the map: the picture stays readable behind it. */
  blaze: inked(flame(11, 63, 0.52) + flame(53, 63, 0.6) + flame(33, 65, 0.4), 4),
  /** Red wax with a sword pressed into it. */
  seal: inked(p('#8a1626', 'M20 40L12 63L22 57L28 63L32 46z') + p('#a51f2f', 'M44 40L52 63L42 57L36 63L32 46z'), 5)
    + inked(p(WAX, 'M32 3C39 1 43 6 48 8C55 10 58 16 57 23C61 29 57 35 54 40C51 47 44 48 38 50C31 53 24 50 19 47C11 45 8 39 8 32C4 26 7 18 12 14C16 6 24 6 32 3z') + p(WAX_D, 'M57 23C61 29 57 35 54 40C51 47 44 48 38 50C31 53 24 50 19 47C40 46 50 38 48 8C55 10 58 16 57 23z'), 6)
    + p(WAX_HI, 'M14 24C15 15 24 11 31 10L30 13C23 14 18 18 17 25z') + p(WAX_D, 'M30 13L32 10L34 13V31H40V35H34V42H30V35H24V31H30z') + p('#ffb3a0', 'M30 13L32 10V31H30zM24 31H40V32.500H24z'),
  boss: inked(p('#e4d2ac', 'M12 30C12 12 22 8 32 8C42 8 52 12 52 30C52 39 47 41 46 46V58H18V46C17 41 12 39 12 30z') + p('#b99d72', 'M38 8C46 10 52 16 52 30C52 39 47 41 46 46V58H36C44 44 46 24 38 8z') + p('#5d4d74', 'M14 22C4 20 2 10 5 2C9 10 15 11 21 11zM50 22C60 20 62 10 59 2C55 10 49 11 43 11z'), 6)
    + p('#3b0d18', 'M18 28L30 33L27 42L18 39zM46 28L34 33L37 42L46 39zM32 42L36 49H28z') + dot('#ff5a1f', 24, 36, 3) + dot('#ff5a1f', 40, 36, 3) + line(INK, 2.500, 'M26 51V58M32 51V58M38 51V58'),
  /** The counter-offensive: our colours going forward. */
  boon: inked(line('#8f6038', 5, 'M13 61V5') + p(CLOTH, 'M15 7H57L48 20L57 33H15z') + p(CLOTH_D, 'M15 24H51L57 33H15z') + p(GOLD, 'M10 5L13 0L16 5z'), 6) + p(GOLD, 'M31 10L41 20H35.500V29H26.500V20H21z') + p(GOLD_D, 'M31 10L41 20H35.500V29H31z'),
  affix: inked(p('#5d4d74', 'M32 3L55 19V45L32 61L9 45V19z') + p('#382c49', 'M32 3L55 19V45L32 61z'), 6) + p(FIRE, 'M32 12L42 30L35 28L38 51L22 32L30 34z') + p(FIRE_HI, 'M32 20L37 28L32 27L34 41L27 33L32 34z'),
  spoils: inked(p('#c98b45', 'M20 20C6 34 6 58 32 60C58 58 58 34 44 20z') + p('#8f5f28', 'M44 20C58 34 58 58 32 60C44 48 44 32 36 20z') + p('#e0ab62', 'M18 8L32 13L46 8L42 20H22z'), 6) + line(GOLD, 4, 'M21 20H43') + inked(p(GOLD, 'M32 30L42 40L32 50L22 40z'), 3) + p('#fff0b8', 'M32 34L37 40L32 45L27 40z'),
  /** The town, as one end of the bar. */
  hold: inked(p('#f0dfb6', 'M10 20H18V27H26V20H38V27H46V20H54V60H10z') + p('#c9b283', 'M32 27H38H46V20H54V60H32z'), 6) + p('#6b4326', 'M24 60V47C24 38 40 38 40 47V60z') + p(CLOTH, 'M32 2L46 7L32 12z') + line(INK, 2.500, 'M32 20V2'),
};

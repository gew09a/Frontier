import type { Palette } from '@frontier/shared';
import { at, dot, INK, inked, line, p, poly } from './draw.ts';

/**
 * A drawing for every kind of gear, in the colours of the piece itself: one shape per base, and what a better band adds to it.
 * Flat facets, light from the top left, shade on the right half, like every other icon.
 */
export interface Paint extends Palette { /** 0 ragged … 5 magnificent. */ band: number }

/** Mixed toward another colour. Hex in, hex out. */
export function mix(a: string, b: string, k: number): string {
  const n = (s: string, i: number): number => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}
const lit = (c: string): string => mix(c, '#fff2d8', 0.28), dim = (c: string): string => mix(c, '#140d1c', 0.36);
/** Icons are read at 35 px on brown: a little more of everything than the cloth itself has. */
const loud = (c: string): string => mix(c, '#ffffff', 0.12);

type Art = (c: Paint) => string;
/** A gem where better things have one: dull below, glowing at the top. */
const gem = (c: Paint, x: number, y: number, r: number): string => (c.band < 3 ? '' : inked(poly(c.glow ?? c.trim, `${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}`), 3) + poly(lit(c.glow ?? c.trim), `${x} ${y - r}L${x + r * 0.5} ${y}L${x} ${y}L${x - r} ${y}`));
/** A line of light or embroidery, from the second band on. */
const seam = (c: Paint, w: number, d: string): string => (c.band < 1 ? '' : line(c.band >= 4 ? c.glow ?? c.trim : c.trim, w, d));

const suit = (cloth: Art, leather: Art, mail: Art): Readonly<Record<'cloth' | 'leather' | 'mail', Art>> => ({ cloth, leather, mail });
const SUITS = {
  head: suit(
    (c) => inked(p(c.main, 'M32 4C49 6 56 24 53 40L58 58H6L11 40C8 24 15 6 32 4z')) + p(dim(c.main), 'M32 4C49 6 56 24 53 40L58 58H38C45 40 44 20 32 4z') + p('#150e1b', 'M32 20C43 22 46 34 43 47L37 56H27L21 47C18 34 21 22 32 20z') + seam(c, 4, 'M18 50C13 32 20 17 32 16C44 17 51 32 46 50') + gem(c, 32, 16, 6),
    (c) => inked(p(c.main, 'M30 3C47 5 57 22 56 42L49 58H15L8 42C9 24 14 10 30 3z')) + p(dim(c.main), 'M30 3C47 5 57 22 56 42L49 58H40C46 38 44 18 30 3z') + p('#150e1b', 'M33 21C43 23 47 33 44 45L36 54H26L21 45C19 33 23 23 33 21z') + line(c.second, 4, 'M12 44L20 48M52 44L45 48') + seam(c, 3, 'M30 5C29 11 30 16 33 20') + gem(c, 32, 18, 5),
    (c) => inked((c.band >= 3 ? p(c.trim, 'M27 1H37L40 16H24z') : '') + (c.band >= 5 ? p(lit(c.metal), 'M12 24L1 6L20 14zM52 24L63 6L44 14z') : '') + p(c.metal, 'M11 30C11 13 21 7 32 7C43 7 53 13 53 30V50L43 59H21L11 50z')) + p(dim(c.metal), 'M32 7C43 7 53 13 53 30V50L43 59H32z') + p(lit(c.metal), 'M16 28C16 17 22 12 28 11C22 17 21 22 21 28z') + p(INK, 'M17 29H47V36H36V53H28V36H17z') + p(c.band >= 1 ? c.trim : dim(c.metal), 'M29 7H35V29H29z'),
  ),
  shoulders: suit(
    (c) => inked(p(c.main, 'M22 9H42L62 44L49 54L41 34H23L15 54L2 44z')) + p(dim(c.main), 'M42 9L62 44L49 54L41 34H32V9z') + seam(c, 4, 'M6 45L15 50L23 31H41L49 50L58 45') + gem(c, 32, 21, 6),
    (c) => inked(p(c.main, 'M3 42C3 22 13 11 27 12L30 34L19 53z') + p(dim(c.main), 'M61 42C61 22 51 11 37 12L34 34L45 53z')) + p(lit(c.main), 'M8 38C9 25 15 17 25 16L26 24C18 26 13 31 11 41z') + line(c.second, 4, 'M7 45L27 30M57 45L37 30') + seam(c, 2.5, 'M10 49L28 36M54 49L36 36'),
    (c) => inked((c.band >= 4 ? p(c.trim, 'M6 24L1 6L16 16zM58 24L63 6L48 16z') : '') + p(c.metal, 'M3 40C3 20 13 10 28 12L31 40L17 52z') + p(dim(c.metal), 'M61 40C61 20 51 10 36 12L33 40L47 52z')) + p(lit(c.metal), 'M8 34C9 23 15 16 25 16L26 23C17 24 12 29 11 38z') + line(c.band >= 1 ? c.trim : dim(c.metal), 4, 'M5 42L17 49L29 39M59 42L47 49L35 39') + gem(c, 17, 30, 5),
  ),
  chest: suit(
    (c) => inked(p(c.main, 'M22 5H42L56 22L50 32L45 27L52 60H12L19 27L14 32L8 22z')) + p(dim(c.main), 'M32 5H42L56 22L50 32L45 27L52 60H32z') + p(c.band >= 1 ? c.trim : c.second, 'M29 5H35V60H29z') + p(c.second, 'M18 33H46V39H18z') + seam(c, 3, 'M14 57H50') + gem(c, 32, 36, 6),
    (c) => inked(p(c.main, 'M12 10L24 5L32 14L40 5L52 10L55 28L46 30L48 58H16L18 30L9 28z')) + p(dim(c.main), 'M40 5L52 10L55 28L46 30L48 58H32V14z') + line(c.band >= 1 ? c.trim : lit(c.main), 2.5, 'M27 24L37 30M37 24L27 30M27 36L37 42M37 36L27 42') + p(c.second, 'M16 48H48V53H16z') + (c.band >= 2 ? [14, 50].map((x) => dot(c.metal, x, 18, 2.6)).join('') : '') + gem(c, 32, 51, 4.5),
    (c) => inked(p(c.metal, 'M10 12L24 6C27 13 37 13 40 6L54 12L56 28L47 30L48 56L32 61L16 56L17 30L8 28z')) + p(dim(c.metal), 'M40 6L54 12L56 28L47 30L48 56L32 61V12C36 12 39 10 40 6z') + (c.band >= 1 ? p(c.trim, 'M29 14H35V60L32 61L29 60z') : '') + line(INK, 2, 'M18 40L30 45M46 40L34 45') + (c.band >= 2 ? p(c.main, 'M18 44L46 44L47 55L32 60L17 55z') + line(c.trim, 2.5, 'M18 45H46') : '') + gem(c, 32, 27, 6),
  ),
  wrists: suit(
    (c) => inked(p(c.main, 'M8 14L28 8L32 48L14 56z') + p(dim(c.main), 'M56 14L36 8L33 48L50 56z')) + line(c.second, 3, 'M10 24L29 18M11 34L30 28M13 44L31 38M54 24L36 18M53 34L35 28M51 44L34 38') + seam(c, 3.5, 'M9 16L28 10M55 16L36 10'),
    (c) => inked(p(c.main, 'M7 12L27 7L31 46L14 57z') + p(dim(c.main), 'M57 12L37 7L33 46L50 57z')) + line(c.second, 4, 'M9 22L28 17M55 22L36 17M12 46L30 38M52 46L34 38') + dot(c.metal, 19, 20, 2.8) + dot(c.metal, 45, 20, 2.8) + seam(c, 2.5, 'M19 26L21 40M45 26L43 40'),
    (c) => inked(p(c.metal, 'M6 12L28 6L31 46L14 58z') + p(dim(c.metal), 'M58 12L36 6L33 46L50 58z')) + p(lit(c.metal), 'M10 16L16 14L19 48L15 50z') + line(c.band >= 1 ? c.trim : dim(c.metal), 4, 'M7 16L28 10M57 16L36 10M13 53L31 42M51 53L33 42') + gem(c, 20, 28, 5),
  ),
  hands: suit(
    (c) => inked(p(c.main, 'M17 60V38L7 27L13 20L24 29V9H31V27H33V6H40V27H42V11H49V31L52 37V46L45 60z')) + p(dim(c.main), 'M33 6H40V27H42V11H49V31L52 37V46L45 60H33z') + p(c.second, 'M16 51H48L46 60H17z') + seam(c, 3, 'M17 52H47') + gem(c, 34, 40, 5),
    (c) => inked(p(c.main, 'M17 60V38L7 27L13 20L24 29V9H31V27H33V6H40V27H42V11H49V31L52 37V46L45 60z')) + p(dim(c.main), 'M33 6H40V27H42V11H49V31L52 37V46L45 60H33z') + p(c.second, 'M15 46H50L46 53H16z') + dot(c.metal, 26, 34, 2.6) + dot(c.metal, 35, 33, 2.6) + dot(c.metal, 44, 35, 2.6) + seam(c, 2.5, 'M18 57H45'),
    (c) => inked(p(c.metal, 'M14 60L17 38L7 28L13 20L24 29V9H31V27H33V6H40V27H42V11H49V31L52 37L54 60z')) + p(dim(c.metal), 'M33 6H40V27H42V11H49V31L52 37L54 60H33z') + line(INK, 2, 'M24 20H31M33 17H40M42 21H49M19 40H51') + p(c.band >= 1 ? c.trim : dim(c.metal), 'M15 50H53L54 56H14z') + gem(c, 34, 42, 5),
  ),
  waist: suit(
    (c) => inked(p(c.main, 'M3 16C18 26 46 26 61 16L59 33C46 41 18 41 5 33z') + p(dim(c.main), 'M27 34L14 60L26 56L33 38z') + p(c.main, 'M36 34L30 40L42 62L52 54z')) + p(dim(c.main), 'M32 23.500C44 23.500 54 21 61 16L59 33C52 37 42 39 32 39z') + line(c.second, 2, 'M7 24C20 32 44 32 57 24') + seam(c, 3, 'M5 19C20 28 44 28 59 19M17 55L25 53M42 58L50 52') + inked(p(lit(c.main), 'M25 22L39 22L42 32L36 41H27L22 32z'), 4) + gem(c, 32, 31, 6),
    (c) => inked(p(c.main, 'M2 23H62V43H2z')) + p(dim(c.main), 'M32 33H62V43H2V38z') + inked(p(c.metal, 'M21 17H43V49H21z'), 4) + p(c.second, 'M27 23H37V43H27z') + dot(c.metal, 10, 33, 2.6) + dot(c.metal, 54, 33, 2.6) + p(lit(c.metal), 'M29 31H43V35H29z') + seam(c, 2, 'M3 27H18M46 27H61'),
    (c) => inked(p(c.metal, 'M2 22H62V42L52 56L44 44H20L12 56L2 42z')) + p(dim(c.metal), 'M32 22H62V42L52 56L44 44H32z') + line(INK, 2, 'M14 23V48M50 23V48') + inked(p(c.trim, 'M22 16H42V48L32 54L22 48z'), 4) + p(dim(c.trim), 'M32 16H42V48L32 54z') + gem(c, 32, 32, 7),
  ),
  legs: suit(
    (c) => inked(p(c.main, 'M15 5H49L56 60H36L32 30L28 60H8z')) + p(dim(c.main), 'M32 5H49L56 60H36L32 30z') + p(c.second, 'M14 5H50V13H14z') + seam(c, 3, 'M10 55H28M36 55H54') + gem(c, 32, 10, 5),
    (c) => inked(p(c.main, 'M15 5H49L54 60H37L32 28L27 60H10z')) + p(dim(c.main), 'M32 5H49L54 60H37L32 28z') + p(c.second, 'M14 5H50V12H14zM13 34H27L26 42H12zM37 34H51L52 42H38z') + dot(c.metal, 32, 9, 3) + seam(c, 2.5, 'M22 14L20 32M42 14L44 32'),
    (c) => inked(p(c.metal, 'M14 5H50L55 60H37L32 26L27 60H9z')) + p(dim(c.metal), 'M32 5H50L55 60H37L32 26z') + line(INK, 2, 'M13 24H28M36 24H51M11 48H28M36 48H54') + inked(p(c.band >= 1 ? c.trim : lit(c.metal), 'M12 32L20 28L28 32L26 42L19 45L11 41zM52 32L44 28L36 32L38 42L45 45L53 41z'), 3),
  ),
  feet: suit(
    (c) => inked(p(dim(c.main), 'M30 12H46V36L60 44V54H30z') + p(c.main, 'M8 16H26V40L44 48V60H8z')) + p(dim(c.main), 'M8 54H44V60H8z') + seam(c, 3.5, 'M9 19H25') + p(c.second, 'M8 34H26V39H8z'),
    (c) => inked(p(dim(c.main), 'M32 5H50V34L62 42V52H32z') + p(c.main, 'M8 9H28V40L46 48V60H8z')) + p(c.second, 'M8 9H28V17H8zM8 54H46V60H8z') + p(dim(c.main), 'M20 17H28V40L46 48V54H30z') + dot(c.metal, 17, 30, 2.6) + dot(c.metal, 17, 40, 2.6) + seam(c, 2.5, 'M9 13H27'),
    (c) => inked(p(dim(c.metal), 'M32 5H50V34L62 42V52H32z') + p(c.metal, 'M7 9L18 4L29 9V40L47 48V60H7z')) + p(dim(c.metal), 'M18 4L29 9V40L47 48V60H26z') + line(INK, 2, 'M8 26H28M8 40H29M22 50L40 53') + p(c.band >= 1 ? c.trim : lit(c.metal), 'M7 9L18 4L29 9V14L18 10L7 14z') + gem(c, 18, 21, 4.5),
  ),
} as const;

const SHAPES: Readonly<Record<string, Art>> = {
  cloak: (c) => inked(p(c.main, 'M23 5H41L57 58L44 53L32 61L20 53L7 58z')) + p(dim(c.main), 'M32 5H41L57 58L44 53L32 61z') + (c.band >= 3 ? inked(p(mix(c.second, '#ffffff', 0.2), 'M17 16C20 4 44 4 47 16L40 22H24z'), 3) : p(c.second, 'M22 5H42L44 13H20z')) + seam(c, 3, 'M10 55L20 49L32 57L44 49L54 55') + inked(dot(c.metal, 32, 15, 4.5), 3) + gem(c, 32, 15, 5),
  amulet: (c) => inked(line(c.metal, 4, 'M12 3C10 22 22 34 32 36C42 34 54 22 52 3') + poly(c.glow ?? c.trim, '32 28L45 41L32 61L19 41')) + poly(dim(c.glow ?? c.trim), '32 41L45 41L32 61') + poly(lit(c.glow ?? c.trim), '32 31L38 40L32 44L26 40'),
  ring: (c) => inked(line(c.metal, 9, 'M32 24A17 17 0 1 0 32.01 24')) + line(dim(c.metal), 5, 'M44 30A17 17 0 0 1 32 58') + line(lit(c.metal), 2.5, 'M20 32A17 17 0 0 0 18 46') + inked(poly(c.glow ?? c.trim, '32 3L43 13L32 26L21 13'), 5) + poly(lit(c.glow ?? c.trim), '32 6L38 13L32 16L25 13'),
  charm: (c) => inked(line(c.metal, 5, 'M14 4C12 22 24 28 32 28C40 28 52 22 50 4') + p(c.main, 'M17 30H47L51 52L32 62L13 52z')) + p(dim(c.main), 'M32 30H47L51 52L32 62z') + poly(c.glow ?? c.trim, '32 35L41 45L32 55L23 45') + poly(lit(c.glow ?? c.trim), '32 38L36 45L32 48L26 45'),
  ember: (c) => inked(poly(c.glow ?? '#ff7a24', '32 4L54 20V44L32 60L10 44V20') + poly(dim(c.glow ?? '#ff7a24'), '32 32L54 20V44L32 60')) + poly(lit(c.glow ?? '#ffb35a'), '32 14L45 24L32 32L19 24') + poly(mix(c.glow ?? '#ff9b3a', '#fff2d8', 0.15), '19 24L32 32V50L19 40'),

  sword: (c) => at('rotate(45 32 32)', inked(poly(lit(c.metal), '32 -6L38 3V38H26V3') + poly(c.metal, '32 -6L38 3V38H32') + p(c.trim, 'M17 38H47V44H17z') + p(c.second, 'M29 44H35V58H29z') + dot(c.trim, 32, 61, 5)) + seam(c, 2, 'M32 6V34')),
  greatsword: (c) => at('translate(32 32) rotate(45) scale(0.82) translate(-32 -30)', inked(poly(lit(c.metal), '32 -14L41 -3V40H23V-3') + poly(c.metal, '32 -14L41 -3V40H32') + p(c.trim, 'M12 38H52V45H12z') + p(c.second, 'M28 45H36V68H28z') + dot(c.trim, 32, 71, 5)) + line(c.band >= 4 ? c.glow ?? c.trim : dim(c.metal), 3, 'M32 0V35')),
  axe: (c) => at('translate(32 32) rotate(45) scale(0.86) translate(-32 -32)', inked(p(c.main, 'M29 -6H35V70H29z') + p(c.metal, 'M35 0C52 -4 60 12 54 32C48 24 42 22 35 22z')) + p(lit(c.metal), 'M47 1C58 6 59 20 54 32C51 27 50 26 47 24C51 16 51 9 47 1z') + seam(c, 2.5, 'M38 11H46') + line(c.second, 3, 'M29 48H35M29 56H35')),
  greataxe: (c) => at('translate(32 32) rotate(45) scale(0.74) translate(-32 -30)', inked(p(c.main, 'M29 -12H35V72H29z') + p(c.metal, 'M35 -6C56 -12 66 10 58 34C50 24 43 22 35 22z') + p(dim(c.metal), 'M29 -6C8 -12 -2 10 6 34C14 24 21 22 29 22z')) + p(lit(c.metal), 'M50 -5C63 1 63 18 58 34C55 28 53 27 50 25C55 15 55 5 50 -5z') + gem(c, 32, 8, 6)),
  mace: (c) => at('translate(32 32) rotate(45) scale(0.88) translate(-32 -30)', inked(p(c.main, 'M29 20H35V70H29z') + (c.band >= 2 ? p(c.metal, 'M32 -10L46 -2L48 14L38 24H26L16 14L18 -2z') : dot(c.metal, 32, 8, 14))) + p(dim(c.metal), c.band >= 2 ? 'M32 -10L46 -2L48 14L38 24H32z' : 'M32 -6A14 14 0 0 1 32 22z') + (c.band >= 2 ? line(INK, 2, 'M25 -4V20M39 -4V20') : '') + gem(c, 32, 7, 6) + line(c.second, 3, 'M29 52H35M29 60H35')),
  maul: (c) => at('translate(32 32) rotate(45) scale(0.76) translate(-32 -32)', inked(p(c.main, 'M28 14H36V74H28z') + p(c.metal, 'M8 -10H56V20H8z')) + p(dim(c.metal), 'M32 4H56V20H8V14z') + p(c.band >= 1 ? c.trim : dim(c.metal), 'M14 -10H20V20H14zM44 -10H50V20H44z') + gem(c, 32, 5, 7)),
  dagger: (c) => at('rotate(45 32 32)', inked(poly(lit(c.metal), '32 -2L39 10L36 38H28L25 10') + poly(c.metal, '32 -2L39 10L36 38H32') + p(c.trim, 'M20 38H44V43H20z') + p(c.second, 'M28 43H36V58H28z') + dot(c.trim, 32, 61, 4.5)) + gem(c, 32, 61, 4)),
  offblade: (c) => at('rotate(-45 32 32)', inked(poly(lit(c.metal), '32 -6L38 6V34H26V6') + poly(c.metal, '32 -6L38 6V34H32') + line(c.trim, 5, 'M12 28C14 38 22 38 32 38C42 38 50 38 52 28') + p(c.second, 'M29 40H35V58H29z') + dot(c.trim, 32, 60, 4.5)) + (c.band >= 2 ? line(INK, 2, 'M26 12H32M26 18H32M26 24H32') : '')),
  staff: (c) => at('translate(32 32) rotate(45) scale(0.8) translate(-32 -31)', inked(p(c.main, 'M29 16H35V74H29z') + (c.band >= 1 ? line(c.trim, 5, 'M20 0C18 14 25 20 32 20C39 20 46 14 44 0') : dot(c.main, 32, 12, 8))) + (c.band >= 1 ? inked(poly(c.glow ?? c.trim, '32 -10L41 3L32 15L23 3'), 5) + poly(lit(c.glow ?? c.trim), '32 -10L41 3H32L26 3') : '') + line(c.second, 3, 'M29 34H35M29 42H35')),
  wand: (c) => at('rotate(45 32 32)', inked(p(c.main, 'M29 10L35 10L37 56H27z') + p(c.trim, 'M26 46H38V52H26z')) + (c.band >= 1 ? inked(poly(c.glow ?? c.trim, '32 -6L40 3L32 13L24 3'), 5) + poly(lit(c.glow ?? c.trim), '32 -6L38 3H27') : inked(dot(c.main, 32, 8, 5), 4)) + seam(c, 2.5, 'M29 20H35M28 28H36')),
  crossbow: (c) => at('translate(32 32) rotate(45) scale(0.84) translate(-32 -32)', inked(line(c.glow ?? '#e8dcc0', 2.5, 'M-4 18L32 36L68 18') + line(c.metal, 8, 'M-4 18C6 2 20 -2 32 -2C44 -2 58 2 68 18') + p(c.main, 'M27 -4H37V54L42 70H24L27 54z')) + line(lit(c.metal), 2, 'M2 11C10 2 20 0 30 0') + p(dim(c.main), 'M32 -4H37V54L42 70H32z') + p(c.band >= 2 ? c.trim : dim(c.metal), 'M24 0H40V9H24z') + inked(poly(lit(c.metal), '32 -18L37 -8H34V34H30V-8H27'), 3)),
  bow: (c) => at('translate(32 32) rotate(45) scale(0.8) translate(-37 -32)', inked(line(c.glow ?? '#e8dcc0', 2.5, 'M24 -2V66') + line(c.main, 7, 'M24 -2C48 8 52 22 52 32C52 42 48 56 24 66')) + line(lit(c.main), 2, 'M28 1C47 9 50 23 50 30') + line(c.second, 7, 'M51 26V38') + (c.band >= 2 ? line(c.metal, 5, 'M24 -2L31 1M24 66L31 63') : '') + seam(c, 2.5, 'M46 16L50 20M46 48L50 44')),
  shield: (c) => inked(p(c.metal, 'M9 9L32 3L55 9C56 34 47 51 32 62C17 51 8 34 9 9z')) + p(c.main, 'M15 14L32 9L49 14C49 33 43 46 32 54C21 46 15 33 15 14z') + p(dim(c.main), 'M32 9L49 14C49 33 43 46 32 54z') + (c.band >= 1 ? line(c.trim, 4, 'M32 12V50M18 25H46') : dot(c.metal, 32, 28, 7)) + gem(c, 32, 26, 8),
  orb: (c) => inked(p(c.trim, 'M18 46H46L52 60H12z') + dot(c.glow ?? c.metal, 32, 28, 22)) + p(dim(c.glow ?? c.metal), 'M32 6A22 22 0 0 1 32 50C46 42 46 14 32 6z') + dot(lit(c.glow ?? c.metal), 24, 19, 6) + (c.band >= 2 ? line(lit(c.trim), 2.5, 'M12 32C22 38 42 38 52 24') : '') + line(dim(c.trim), 3, 'M16 54H48'),
  tome: (c) => inked(p(c.main, 'M10 6H48L56 12V58H18L10 52z') + p('#e6d9b6', 'M14 50H54V56H18z')) + p(dim(c.main), 'M40 6H48V48H40z') + p(c.second, 'M10 6H18V50H10z') + (c.band >= 2 ? p(c.trim, 'M18 6H26L18 14zM48 6H40L48 14zM18 48H26L18 40zM48 48H40L48 40z') : line(c.trim, 3, 'M24 16H42M24 22H38')) + gem(c, 33, 27, 8),
  quiver: (c) => inked([18, 27, 36].map((x, i) => line('#d8c49a', 3, `M${x + 6} ${26 - i * 3}L${x + 12} ${6 - i}`) + poly(i === 1 ? c.trim : loud(c.metal), `${x + 8} ${10 - i}L${x + 15} ${2 - i}L${x + 17} ${12 - i}L${x + 11} ${18 - i}`)).join('') + p(c.main, 'M14 22L48 18L44 60H22z')) + p(dim(c.main), 'M34 20L48 18L44 60H32z') + p(c.band >= 1 ? c.trim : c.second, 'M14 22L48 18L47 26L15 30z') + line(c.second, 4, 'M19 44L46 41') + gem(c, 32, 35, 6),
};

const CHESTS: Readonly<Record<string, 'cloth' | 'leather' | 'mail'>> = { robe: 'cloth', leather: 'leather', plate: 'mail' };
/** By base id. Null when there is no such thing. */
export function gearArt(base: string, c: Paint): string | null {
  const paint: Paint = { ...c, main: loud(c.main), metal: loud(c.metal), trim: loud(c.trim) };
  if (Object.hasOwn(CHESTS, base)) return SUITS.chest[CHESTS[base]!](paint);
  const [armor, slot] = base.split('_') as ['cloth' | 'leather' | 'mail', keyof typeof SUITS];
  if (slot && Object.hasOwn(SUITS, slot)) return SUITS[slot][armor]?.(paint) ?? null;
  return Object.hasOwn(SHAPES, base) ? SHAPES[base]!(paint) : null;
}

import { ABILITY_ICONS, AURA_ICONS } from './abilities.ts';
import { dataUri, ground, svg } from './draw.ts';
import { VALE_AURAS } from './effects.ts';
import { CLASS_EMBLEMS, ENEMY_EMBLEMS, GLYPHS, ITEM_ICONS, SLOT_HINTS, UNKNOWN_EMBLEM } from './glyphs.ts';
import { frames } from './frames.ts';
import { COIN_ICONS, GOOD_ICONS } from './goods.ts';
import { MARK_ICONS, NODE_ICONS } from './nodes.ts';
import { SIEGE_ICONS } from './siege.ts';
import { TALENT_ICONS, TREE_CRESTS } from './talents.ts';
import { AREA_ICONS, SERVICE_ICONS } from './vale.ts';
import { VALE_EMBLEMS } from './valeFoes.ts';

/**
 * Every icon becomes one CSS class with a data-URI background. Switching an icon is then a class
 * change, the browser rasterises each drawing once, and no SVG nodes live in the page.
 */
export type IconFamily = 'ab' | 'au' | 'cl' | 'en' | 'it' | 'gl' | 'sl' | 'nd' | 'mk' | /** Goods. */ 'gd' | /** Coins. */ 'cn' | /** Services and trades. */ 'sv' | /** Areas of Briarvale. */ 'ar' | /** Talents, and the crests of their trees. */ 'tl' | 'cr';

const FAMILIES: Readonly<Record<IconFamily, Readonly<Record<string, string>>>> = {
  ab: ABILITY_ICONS, au: { ...AURA_ICONS, ...VALE_AURAS }, cl: CLASS_EMBLEMS, en: { ...ENEMY_EMBLEMS, ...VALE_EMBLEMS, unknown: UNKNOWN_EMBLEM }, it: ITEM_ICONS, gl: GLYPHS, sl: SLOT_HINTS, nd: NODE_ICONS, mk: { ...MARK_ICONS, ...SIEGE_ICONS },
  gd: GOOD_ICONS, cn: COIN_ICONS, sv: SERVICE_ICONS, ar: AREA_ICONS, tl: TALENT_ICONS, cr: TREE_CRESTS,
};
const FALLBACK = ground('#5b4f66', '#7a6c88', '#3a3044');

export const iconClass = (family: IconFamily, id: string): string => `ic ic-${family}-${id in FAMILIES[family] ? id : 'unknown'}`;

/** What there is of one kind. For the preview, and for tests that nothing is missing. */
export const iconIds = (family: IconFamily): string[] => Object.keys(FAMILIES[family]);

let sheet: CSSStyleSheet | null = null;

/** Installs the icon and frame styles once per page. */
export function installIcons(): void {
  if (sheet) return;
  const css: string[] = [];
  for (const [family, icons] of Object.entries(FAMILIES)) {
    for (const [id, art] of Object.entries(icons)) css.push(`.ic-${family}-${id}{background-image:${dataUri(svg(art))}}`);
  }
  for (const f of ['ab', 'au', 'it', 'tl'] as const) css.push(`.ic-${f}-unknown{background-image:${dataUri(svg(FALLBACK))}}`);
  css.push(`:root{${Object.entries(frames()).map(([k, v]) => `--frame-${k}:${v}`).join(';')}}`);
  // Not a <style> element: the game master's page forbids inline styles.
  sheet = new CSSStyleSheet();
  sheet.replaceSync(css.join('\n'));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

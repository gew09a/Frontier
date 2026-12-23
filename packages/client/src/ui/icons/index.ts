import { ENEMIES, type EnemyId } from '@frontier/shared';
import { ABBEY_AURAS_ICONS, ABBEY_EMBLEMS } from './abbey.ts';
import { ABILITY_ICONS, AURA_ICONS } from './abilities.ts';
import { dataUri, ground, svg } from './draw.ts';
import { VALE_AURAS } from './effects.ts';
import { CLASS_EMBLEMS, ENEMY_EMBLEMS, GLYPHS, ITEM_ICONS, SLOT_HINTS, UNKNOWN_EMBLEM } from './glyphs.ts';
import { frames } from './frames.ts';
import { COIN_ICONS, GOOD_ICONS } from './goods.ts';
import { MARK_ICONS, NODE_ICONS } from './nodes.ts';
import { SIEGE_ICONS } from './siege.ts';
import { AREA_ICONS, SERVICE_ICONS } from './vale.ts';
import { VALE_EMBLEMS } from './valeFoes.ts';
import { PARTY_VARS } from './party.ts';

/**
 * Every icon becomes one CSS class with a data-URI background. Switching an icon is then a class
 * change, the browser rasterises each drawing once, and no SVG nodes live in the page.
 */
export type IconFamily = 'ab' | 'au' | 'cl' | 'en' | 'it' | 'gl' | 'sl' | 'nd' | 'mk' | /** Goods. */ 'gd' | /** Coins. */ 'cn' | /** Services and trades. */ 'sv' | /** Areas of Briarvale. */ 'ar';

const FAMILIES: Readonly<Record<IconFamily, Readonly<Record<string, string>>>> = {
  ab: ABILITY_ICONS, au: { ...AURA_ICONS, ...VALE_AURAS, ...ABBEY_AURAS_ICONS }, cl: CLASS_EMBLEMS, en: { ...ENEMY_EMBLEMS, ...VALE_EMBLEMS, ...ABBEY_EMBLEMS, unknown: UNKNOWN_EMBLEM }, it: ITEM_ICONS, gl: GLYPHS, sl: SLOT_HINTS, nd: NODE_ICONS, mk: { ...MARK_ICONS, ...SIEGE_ICONS },
  gd: GOOD_ICONS, cn: COIN_ICONS, sv: SERVICE_ICONS, ar: AREA_ICONS,
};
const FALLBACK = ground('#5b4f66', '#7a6c88', '#3a3044');

export function iconClass(family: IconFamily, id: string): string {
  const known = FAMILIES[family];
  // An enemy without an emblem of its own wears that of the body it has.
  const own = id in known ? id : family === 'en' ? ENEMIES[id as EnemyId]?.body : undefined;
  return `ic ic-${family}-${own !== undefined && own in known ? own : 'unknown'}`;
}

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
  for (const f of ['ab', 'au', 'it'] as const) css.push(`.ic-${f}-unknown{background-image:${dataUri(svg(FALLBACK))}}`);
  css.push(`:root{${Object.entries(frames()).map(([k, v]) => `--frame-${k}:${v}`).join(';')}}`, PARTY_VARS);
  // Not a <style> element: the game master's page forbids inline styles.
  sheet = new CSSStyleSheet();
  sheet.replaceSync(css.join('\n'));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

import { ENEMIES, bandOf, describeLook, type EnemyId, type ItemInstance } from '@frontier/shared';
import { ABBEY_AURAS_ICONS, ABBEY_EMBLEMS } from './abbey.ts';
import { REALM_EMBLEMS, emblemOfBody } from './realmFoes.ts';
import { ABILITY_ICONS, AURA_ICONS } from './abilities.ts';
import { dataUri, ground, svg } from './draw.ts';
import { VALE_AURAS } from './effects.ts';
import { CLASS_EMBLEMS, ENEMY_EMBLEMS, GLYPHS, ITEM_ICONS, SLOT_HINTS, UNKNOWN_EMBLEM } from './glyphs.ts';
import { frames } from './frames.ts';
import { gearArt } from './gearArt.ts';
import { COIN_ICONS, GOOD_ICONS } from './goods.ts';
import { MARK_ICONS, NODE_ICONS } from './nodes.ts';
import { SIEGE_ICONS } from './siege.ts';
import { TALENT_ICONS, TREE_CRESTS } from './talents.ts';
import { AREA_ICONS, SERVICE_ICONS } from './vale.ts';
import { VALE_EMBLEMS } from './valeFoes.ts';
import { PARTY_VARS } from './party.ts';

/**
 * Every icon becomes one CSS class with a data-URI background. Switching an icon is then a class
 * change, the browser rasterises each drawing once, and no SVG nodes live in the page.
 */
export type IconFamily = 'ab' | 'au' | 'cl' | 'en' | 'it' | 'gl' | 'sl' | 'nd' | 'mk' | /** Goods. */ 'gd' | /** Coins. */ 'cn' | /** Services and trades. */ 'sv' | /** Areas of Briarvale. */ 'ar' | /** Talents, and the crests of their trees. */ 'tl' | 'cr';

const FAMILIES: Readonly<Record<IconFamily, Readonly<Record<string, string>>>> = {
  ab: ABILITY_ICONS, au: { ...AURA_ICONS, ...VALE_AURAS, ...ABBEY_AURAS_ICONS }, cl: CLASS_EMBLEMS, en: { ...ENEMY_EMBLEMS, ...VALE_EMBLEMS, ...ABBEY_EMBLEMS, ...REALM_EMBLEMS, unknown: UNKNOWN_EMBLEM }, it: ITEM_ICONS, gl: GLYPHS, sl: SLOT_HINTS, nd: NODE_ICONS, mk: { ...MARK_ICONS, ...SIEGE_ICONS },
  gd: GOOD_ICONS, cn: COIN_ICONS, sv: SERVICE_ICONS, ar: AREA_ICONS, tl: TALENT_ICONS, cr: TREE_CRESTS,
};
const FALLBACK = ground('#5b4f66', '#7a6c88', '#3a3044');

export function iconClass(family: IconFamily, id: string): string {
  const known = FAMILIES[family];
  // An enemy without an emblem of its own wears that of the body it has, or of bodies of its kind.
  const body = id in known || family !== 'en' ? undefined : ENEMIES[id as EnemyId]?.body, own = body === undefined ? id : body in known ? body : emblemOfBody(body) ?? id;
  return `ic ic-${family}-${own in known ? own : 'unknown'}`;
}

/** What there is of one kind. For the preview, and for tests that nothing is missing. */
export const iconIds = (family: IconFamily): string[] => Object.keys(FAMILIES[family]);

let sheet: CSSStyleSheet | null = null;
const drawn = new Set<string>();
/**
 * An item in its own colours. There are thousands of kinds, so each is drawn when it is first seen and stays in the sheet:
 * a few hundred bytes for something one is going to look at again.
 */
export function itemIcon(item: Pick<ItemInstance, 'base' | 'look' | 'ilvl'>): string {
  const { palette, paletteId } = describeLook(item.look), band = bandOf(item.ilvl), id = `${item.base}-${paletteId}-${band}`;
  if (!drawn.has(id)) {
    const art = gearArt(item.base, { ...palette, band });
    if (!art || !sheet) return iconClass('it', item.base);
    sheet.insertRule(`.ic-gi-${id}{background-image:${dataUri(svg(art))}}`, sheet.cssRules.length);
    drawn.add(id);
  }
  return `ic ic-gi-${id}`;
}

/** Installs the icon and frame styles once per page. */
export function installIcons(): void {
  if (sheet) return;
  const css: string[] = [];
  for (const [family, icons] of Object.entries(FAMILIES)) {
    for (const [id, art] of Object.entries(icons)) css.push(`.ic-${family}-${id}{background-image:${dataUri(svg(art))}}`);
  }
  for (const f of ['ab', 'au', 'it', 'tl'] as const) css.push(`.ic-${f}-unknown{background-image:${dataUri(svg(FALLBACK))}}`);
  css.push(`:root{${Object.entries(frames()).map(([k, v]) => `--frame-${k}:${v}`).join(';')}}`, PARTY_VARS);
  // Not a <style> element: the game master's page forbids inline styles.
  sheet = new CSSStyleSheet();
  sheet.replaceSync(css.join('\n'));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

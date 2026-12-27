import { ENEMIES, GOODS, bandOf, describeLook, type ItemInstance, type VendorId } from '@frontier/shared';
import { ABBEY_AURAS_ICONS, ABBEY_EMBLEMS } from './abbey.ts';
import { HEART_AURAS_ICONS, HEART_EMBLEMS } from './hollow_heart.ts';
import { SHAFT_AURAS_ICONS, SHAFT_EMBLEMS } from './griffon_shaft.ts';
import { UNDERCROFT_AURAS_ICONS, UNDERCROFT_EMBLEMS } from './undercroft.ts';
import { ABILITY_ICONS, AURA_ICONS } from './abilities.ts';
import { dataUri, ground, svg } from './draw.ts';
import { VALE_AURAS } from './effects.ts';
import { CLASS_EMBLEMS, ENEMY_EMBLEMS, GLYPHS, ITEM_ICONS, SLOT_HINTS, UNKNOWN_EMBLEM } from './glyphs.ts';
import { FIND_ICONS } from './finds.ts';
import { frames } from './frames.ts';
import { gearArt } from './gearArt.ts';
import { COIN_ICONS, GOOD_ICONS } from './goods.ts';
import { MATERIAL_ICONS } from './materials.ts';
import { MARK_ICONS, NODE_ICONS } from './nodes.ts';
import { REALM_GOOD_ICONS } from './realmGoods.ts';
import { emblemOfBody, REALM_EMBLEMS } from './realmFoes.ts';
import { artOfGood, signOfShop } from '../logic/goodArt.ts';
import { MILL_AURAS_ICONS, MILL_EMBLEMS } from './sunken_mill.ts';
import { GALE_AURAS_ICONS, GALE_EMBLEMS } from './stormglass_light.ts';
import { SIEGE_ICONS } from './siege.ts';
import { TALENT_ICONS, TREE_CRESTS } from './talents.ts';
import { AREA_ICONS, SERVICE_ICONS } from './vale.ts';
import { VALE_EMBLEMS } from './valeFoes.ts';
import { PARTY_VARS } from './party.ts';
import { WAR_ICONS } from './war.ts';

/**
 * Every icon becomes one CSS class with a data-URI background. Switching an icon is then a class
 * change, the browser rasterises each drawing once, and no SVG nodes live in the page.
 */
export type IconFamily = 'ab' | 'au' | 'cl' | 'en' | 'it' | 'gl' | 'sl' | 'nd' | 'mk' | /** Goods. */ 'gd' | /** Coins. */ 'cn' | /** Services and trades. */ 'sv' | /** Areas of Briarvale. */ 'ar' | /** Talents, and the crests of their trees. */ 'tl' | 'cr' | /** Finds, by how they behave. */ 'fd';

const FAMILIES: Readonly<Record<IconFamily, Readonly<Record<string, string>>>> = {
  ab: ABILITY_ICONS, au: { ...AURA_ICONS, ...VALE_AURAS, ...ABBEY_AURAS_ICONS, ...MILL_AURAS_ICONS, ...GALE_AURAS_ICONS, ...HEART_AURAS_ICONS, ...UNDERCROFT_AURAS_ICONS, ...SHAFT_AURAS_ICONS }, cl: CLASS_EMBLEMS, en: { ...ENEMY_EMBLEMS, ...VALE_EMBLEMS, ...ABBEY_EMBLEMS, ...MILL_EMBLEMS, ...GALE_EMBLEMS, ...HEART_EMBLEMS, ...UNDERCROFT_EMBLEMS, ...SHAFT_EMBLEMS, ...REALM_EMBLEMS, unknown: UNKNOWN_EMBLEM }, it: ITEM_ICONS, gl: GLYPHS, sl: SLOT_HINTS, nd: NODE_ICONS, mk: { ...MARK_ICONS, ...SIEGE_ICONS, ...WAR_ICONS },
  gd: { ...GOOD_ICONS, ...REALM_GOOD_ICONS, ...MATERIAL_ICONS }, cn: COIN_ICONS, sv: SERVICE_ICONS, ar: AREA_ICONS, tl: TALENT_ICONS, cr: TREE_CRESTS, fd: FIND_ICONS,
};
const FALLBACK = ground('#5b4f66', '#7a6c88', '#3a3044');

export const iconClass = (family: IconFamily, id: string): string => `ic ic-${family}-${id in FAMILIES[family] ? id : 'unknown'}`;

/** The picture of a good, or of the kind of thing it is. */
export const goodIcon = (id: string): string => { const d = GOODS[id]; return iconClass('gd', d ? artOfGood(d, (a) => a in FAMILIES.gd) : id); };
/** The face of an enemy: its own, or that of the body it borrows. */
export const foeIcon = (def: string): string => { const has = (id: string): boolean => id in FAMILIES.en, body = (ENEMIES as Readonly<Record<string, { body?: string }>>)[def]?.body; return iconClass('en', has(def) ? def : body && has(body) ? body : emblemOfBody(body ?? def) ?? 'unknown'); };
/** The sign of a shop. */
export const shopIcon = (v: VendorId): string => iconClass('sv', signOfShop(v, (a) => a in FAMILIES.sv));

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

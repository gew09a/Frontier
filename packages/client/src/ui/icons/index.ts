import { ENEMIES, GOODS, bandOf, describeLook, type ItemInstance, type VendorId } from '@frontier/shared';
import { ABBEY_AURAS_ICONS, ABBEY_EMBLEMS } from './abbey.ts';
import { AT_HOME } from '@frontier/shared';
import { ANEW_ABILITIES } from './anew.ts';
import { ANEW_MENU } from './anewMenu.ts';
import { bake } from './bake.ts';
import { ABILITY_ICONS, AURA_ICONS } from './abilities.ts';
import { KIT_AURA_ICONS, KIT_ICONS } from './kits.ts';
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
import { forged, seedOf, WEATHERED, weathered, type Made } from './weathered.ts';

/**
 * Every icon becomes one CSS class with a data-URI background. Switching an icon is then a class
 * change, the browser rasterises each drawing once, and no SVG nodes live in the page.
 */
export type IconFamily = 'ab' | 'au' | 'cl' | 'en' | 'it' | 'gl' | 'sl' | 'nd' | 'mk' | /** Goods. */ 'gd' | /** Coins. */ 'cn' | /** Services and trades. */ 'sv' | /** Areas of Briarvale. */ 'ar' | /** Talents, and the crests of their trees. */ 'tl' | 'cr' | /** Finds, by how they behave. */ 'fd' | /** The buttons on the right, by what they open. */ 'mn';

const FAMILIES: Readonly<Record<IconFamily, Readonly<Record<string, string>>>> = {
  ab: AT_HOME ? ABILITY_ICONS : { ...ABILITY_ICONS, ...KIT_ICONS }, au: { ...AURA_ICONS, ...(AT_HOME ? {} : KIT_AURA_ICONS), ...VALE_AURAS, ...ABBEY_AURAS_ICONS, ...MILL_AURAS_ICONS, ...GALE_AURAS_ICONS }, cl: CLASS_EMBLEMS, en: { ...ENEMY_EMBLEMS, ...VALE_EMBLEMS, ...ABBEY_EMBLEMS, ...MILL_EMBLEMS, ...GALE_EMBLEMS, ...REALM_EMBLEMS, unknown: UNKNOWN_EMBLEM }, it: ITEM_ICONS, gl: GLYPHS, sl: SLOT_HINTS, nd: NODE_ICONS, mk: { ...MARK_ICONS, ...SIEGE_ICONS, ...WAR_ICONS },
  gd: { ...GOOD_ICONS, ...REALM_GOOD_ICONS, ...MATERIAL_ICONS }, cn: COIN_ICONS, sv: SERVICE_ICONS, ar: AREA_ICONS, tl: TALENT_ICONS, cr: TREE_CRESTS, fd: FIND_ICONS,
  mn: { map: MARK_ICONS.map!, town: MARK_ICONS.town!, finds: FIND_ICONS.view!, log: GLYPHS.log!, character: GLYPHS.person!, bag: GLYPHS.bag!, craft: SERVICE_ICONS.weapons!, spellbook: GLYPHS.book!, talents: GLYPHS.talents!, friends: GLYPHS.friends!, feedback: GLYPHS.letter!, settings: GLYPHS.cog!, dev: GLYPHS.elite! },
};
let sheet: CSSStyleSheet | null = null;
const drawn = new Set<string>();
const FALLBACK = ground('#5b4f66', '#7a6c88', '#3a3044');

/** Pictures somebody has painted for us, by family and id: `ab-cleave` to its address (vite.config.ts, scripts/art/icons.ts). None, and ours are taken. */
declare const __ART_ICONS__: Readonly<Record<string, string>> | undefined;
const PAINTED: Readonly<Record<string, string>> = typeof __ART_ICONS__ === 'undefined' ? {} : __ART_ICONS__;
/** An ability's picture is also that of what it leaves on people, and of the talent that teaches it: whoever shows the same old drawing gets the same new one. */
const SAME = new Map<string, string>([...Object.entries(FAMILIES.mn).filter(([id]) => id !== 'craft').map(([id, art]) => [art, `mn-${id}`] as const), ...Object.entries(FAMILIES.ab).map(([id, art]) => [art, `ab-${id}`] as const)]);
const MADE = new Map<string, Made>([...Object.entries(ANEW_MENU).map(([id, m]) => [`mn-${id}`, m] as const), ...Object.entries(ANEW_ABILITIES).map(([id, m]) => [`ab-${id}`, m] as const)]);
/** Families that are marks: on the map, over a head, on a button. A talent is one because of the small mark in its corner. */
const SIGNS = /^(mk|gl|sv|tl|ar|nd)-/;
/** The one picture, as it is seen here: painted for us, drawn anew, or the old one weathered. */
function picture(art: string, own?: string): string {
  if (!WEATHERED) return dataUri(svg(art));
  const id = own && (PAINTED[own] || MADE.has(own)) ? own : SAME.get(art) ?? '', made = MADE.get(id);
  return PAINTED[id] ? `url("${PAINTED[id]}")` : dataUri(svg(made ? forged(made, seedOf(art)) : weathered(art, id === '' && SIGNS.test(own ?? ''))));
}
/** Weathered ones cost something to draw, so each is made when it is first asked for, and becomes a plain picture soon after (bake.ts). */
const wanted = new Set<string>();
function show(name: string, art: string): void {
  if (drawn.has(name)) return;
  if (!sheet) { wanted.add(name); return; }
  drawn.add(name);
  const uri = picture(art, name), at = sheet.insertRule(`.ic-${name}{background-image:${uri}}`, sheet.cssRules.length);
  if (WEATHERED && uri.startsWith('url("data:')) bake(uri, sheet.cssRules[at] as CSSStyleRule);
}
const artOf = (name: string): string | undefined => { const [f, ...id] = name.split('-'); return FAMILIES[f as IconFamily]?.[id.join('-')]; };

export function iconClass(family: IconFamily, id: string): string {
  const art = FAMILIES[family][id], name = `${family}-${art === undefined ? 'unknown' : id}`;
  if (WEATHERED && art !== undefined) show(name, art);
  return `ic ic-${name}`;
}

/** The picture of a good, or of the kind of thing it is. */
export const goodIcon = (id: string): string => { const d = GOODS[id]; return iconClass('gd', d ? artOfGood(d, (a) => a in FAMILIES.gd) : id); };
/** The face of an enemy: its own, or that of the body it borrows. */
export const foeIcon = (def: string): string => { const has = (id: string): boolean => id in FAMILIES.en, body = (ENEMIES as Readonly<Record<string, { body?: string }>>)[def]?.body; return iconClass('en', has(def) ? def : body && has(body) ? body : emblemOfBody(body ?? def) ?? 'unknown'); };
/** The sign of a shop. */
export const shopIcon = (v: VendorId): string => iconClass('sv', signOfShop(v, (a) => a in FAMILIES.sv));

/** What there is of one kind. For the preview, and for tests that nothing is missing. */
export const iconIds = (family: IconFamily): string[] => Object.keys(FAMILIES[family]);

/**
 * An item in its own colours. There are thousands of kinds, so each is drawn when it is first seen and stays in the sheet:
 * a few hundred bytes for something one is going to look at again.
 */
export function itemIcon(item: Pick<ItemInstance, 'base' | 'look' | 'ilvl'>): string {
  const { palette, paletteId } = describeLook(item.look), band = bandOf(item.ilvl), id = `${item.base}-${paletteId}-${band}`;
  if (!drawn.has(`gi-${id}`)) {
    const art = gearArt(item.base, { ...palette, band });
    if (!art || !sheet) return iconClass('it', item.base);
    show(`gi-${id}`, art);
  }
  return `ic ic-gi-${id}`;
}

/** Installs the icon and frame styles once per page. */
export function installIcons(): void {
  if (sheet) return;
  const css: string[] = [];
  if (!WEATHERED) for (const [family, icons] of Object.entries(FAMILIES)) {
    for (const [id, art] of Object.entries(icons)) css.push(`.ic-${family}-${id}{background-image:${dataUri(svg(art))}}`);
  }
  for (const f of ['ab', 'au', 'it', 'tl'] as const) css.push(`.ic-${f}-unknown{background-image:${picture(FALLBACK)}}`);
  css.push(`:root{${Object.entries(frames()).map(([k, v]) => `--frame-${k}:${v}`).join(';')}}`, PARTY_VARS);
  // Not a <style> element: the game master's page forbids inline styles.
  sheet = new CSSStyleSheet();
  sheet.replaceSync(css.join('\n'));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  // What was asked for before there was a sheet, and the three whose class is written out somewhere.
  if (WEATHERED) for (const name of [...wanted, 'gl-loot', 'mk-goal', 'en-unknown']) show(name, artOf(name)!);
}

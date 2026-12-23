import type { ClassId } from '@frontier/shared';
import { describeLook, STYLES, type WeaponType } from './contract.ts';
import { CLOTH } from './cloth/index.ts';
import { CLOAKS } from './cloaks.ts';
import { LEATHER } from './leather/index.ts';
import { MAIL } from './mail/index.ts';
import { SPECIALS } from './specials/index.ts';
import { paletteOf, type Palette } from './palettes.ts';
import type { Piece, Slot } from './types.ts';
import { ownWeapon, weaponPiece } from './weapons/index.ts';

/** One style of clothes: a piece for every slot it covers. */
export type Family = Partial<Record<Slot, Piece>>;

const CLOTHES: Readonly<Record<string, Family>> = { ...CLOTH, ...LEATHER, ...MAIL, ...SPECIALS };
/** What somebody wears of whom one only knows the class. */
const PLAIN: Readonly<Record<ClassId, string>> = { warrior: 'footman', mage: 'wayfarer', ranger: 'trapper' };

export interface Garment { key: string; slot: Slot; piece: Piece; pal: Palette; weapon?: WeaponType }

/** Styles only the wardrobe knows: they work like the others. */
export const OWN_STYLES: readonly string[] = [...Object.keys(CLOTHES), ...Object.keys(CLOAKS)].filter((s) => !Object.hasOwn(STYLES, s));
export const KNOWN_STYLES: readonly string[] = [...Object.keys(CLOTHES), ...Object.keys(CLOAKS)];

/** Follows `like` until something is found that has been built. */
function find<T>(styles: Readonly<Record<string, T>>, id: string): T | undefined {
  for (let s: string | undefined = id, n = 0; s && n < 4; n++) { if (Object.hasOwn(styles, s)) return styles[s]; s = Object.hasOwn(STYLES, s) ? STYLES[s]!.like : undefined; }
  return undefined;
}

/** A look as something to draw. Whatever is wrong with it, there is an answer: the plain thing for that place and that class. */
export function garment(slot: Slot, look: string, wearer: ClassId): Garment {
  const [, style = '', palette = ''] = look.split('/');
  const known = Object.hasOwn(STYLES, style) ? STYLES[style] : undefined;
  if (slot === 'mainhand' || slot === 'offhand') {
    const own = ownWeapon(style);
    if (own) { const pal = paletteOf(palette, 'iron'); return { key: `${slot}/${style}/${pal.name}`, slot, piece: own.piece, pal, weapon: own.kind }; }
    const s = known && WEAPON.has(known.kind) ? known : describeLook(`${slot}//`).style, pal = paletteOf(palette, s.palettes[0]);
    return { key: `${slot}/${s.id}/${pal.name}`, slot, piece: weaponPiece(s.id, s.kind as WeaponType, slot), pal, weapon: s.kind as WeaponType };
  }
  if (slot === 'back') {
    const id = find(CLOAKS, style) ? style : 'traveller', pal = paletteOf(palette, STYLES[id]?.palettes[0]);
    return { key: `${slot}/${id}/${pal.name}`, slot, piece: find(CLOAKS, id)!, pal };
  }
  const id = find(CLOTHES, style)?.[slot] ? style : PLAIN[wearer], pal = paletteOf(palette, STYLES[id]?.palettes[0]);
  return { key: `${slot}/${id}/${pal.name}`, slot, piece: find(CLOTHES, id)![slot]!, pal };
}
const WEAPON: ReadonlySet<string> = new Set<WeaponType>(['sword', 'axe', 'mace', 'dagger', 'wand', 'bow', 'greatsword', 'greataxe', 'maul', 'staff', 'shield', 'offblade', 'orb', 'tome', 'quiver']);

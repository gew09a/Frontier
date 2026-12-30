import { MAKES, STYLES, type WeaponType } from '../contract.ts';
import type { Piece, Slot } from '../types.ts';
import { daggers, greatswords, offblades, swords } from './blades.ts';
import { bows, quivers } from './bows.ts';
import { classicBow, classicQuiver, classicShield, classicStaff, classicSword } from './classic.ts';
import { axes, greataxes, maces, mauls } from './hafted.ts';
import { orbs, staves, tomes, wands } from './magic.ts';
import { NAMED } from './named.ts';
import { shields } from './shields.ts';
import { TOOLS } from './tools.ts';

/** Six makes of every kind, crude first. */
const MADE: Readonly<Record<WeaponType, readonly Piece[]>> = { sword: swords, axe: axes, mace: maces, dagger: daggers, wand: wands, bow: bows, greatsword: greatswords, greataxe: greataxes, maul: mauls, staff: staves, shield: shields, offblade: offblades, orb: orbs, tome: tomes, quiver: quivers };

const makeOf = (style: string, kind: WeaponType): Piece | undefined => (style.startsWith(`${kind}_`) ? MADE[kind][(MAKES as readonly string[]).indexOf(style.slice(kind.length + 1))] : undefined);
/** Built, or its nearest relative that is. A sword for the left hand hangs in the left hand. */
export function weaponPiece(style: string, kind: WeaponType, _slot: Slot): Piece {
  for (let s: string | undefined = style, n = 0; s && n < 4; n++) { const p = NAMED[s] ?? makeOf(s, kind); if (p) return p; s = Object.hasOwn(STYLES, s) ? STYLES[s]!.like : undefined; }
  return MADE[kind][1]!;
}

/** Weapons only the wardrobe knows: what the classes carried before there were any others. */
const OWN: Readonly<Record<string, { kind: WeaponType; piece: Piece }>> = {
  tool_pick: { kind: 'axe', piece: TOOLS.tool_pick }, tool_hatchet: { kind: 'axe', piece: TOOLS.tool_hatchet }, tool_hook: { kind: 'dagger', piece: TOOLS.tool_hook }, tool_knife: { kind: 'dagger', piece: TOOLS.tool_knife }, tool_hammer: { kind: 'mace', piece: TOOLS.tool_hammer }, tool_awl: { kind: 'dagger', piece: TOOLS.tool_awl }, tool_torch: { kind: 'mace', piece: TOOLS.tool_torch },
  sword_classic: { kind: 'sword', piece: classicSword }, shield_classic: { kind: 'shield', piece: classicShield }, staff_classic: { kind: 'staff', piece: classicStaff }, bow_classic: { kind: 'bow', piece: classicBow }, quiver_classic: { kind: 'quiver', piece: classicQuiver },
};
export const ownWeapon = (style: string): { kind: WeaponType; piece: Piece } | undefined => (Object.hasOwn(OWN, style) ? OWN[style] : undefined);

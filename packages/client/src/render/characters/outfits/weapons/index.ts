import type { WeaponType } from '../contract.ts';
import type { Piece, Slot } from '../types.ts';
import { classicBow, classicQuiver, classicShield, classicStaff, classicSword } from './classic.ts';

const BUILT: Readonly<Record<string, Piece>> = { sword_classic: classicSword, shield_classic: classicShield, staff_classic: classicStaff, bow_classic: classicBow, quiver_classic: classicQuiver };
const PLAIN: Readonly<Partial<Record<WeaponType, string>>> = { bow: 'bow_classic', staff: 'staff_classic', shield: 'shield_classic', quiver: 'quiver_classic' };
export function weaponPiece(style: string, kind: WeaponType, _slot: Slot): Piece { return BUILT[style] ?? BUILT[PLAIN[kind] ?? 'sword_classic']!; }

/** Weapons only the wardrobe knows: what the classes carried before there were any others. */
const OWN: Readonly<Record<string, { kind: WeaponType; piece: Piece }>> = {
  sword_classic: { kind: 'sword', piece: classicSword }, shield_classic: { kind: 'shield', piece: classicShield }, staff_classic: { kind: 'staff', piece: classicStaff }, bow_classic: { kind: 'bow', piece: classicBow }, quiver_classic: { kind: 'quiver', piece: classicQuiver },
};
export const ownWeapon = (style: string): { kind: WeaponType; piece: Piece } | undefined => (Object.hasOwn(OWN, style) ? OWN[style] : undefined);

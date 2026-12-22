import type { WeaponType } from '../contract.ts';
import type { Piece, Slot } from '../types.ts';
import { classicBow, classicQuiver, classicShield, classicStaff, classicSword } from './classic.ts';

const BUILT: Readonly<Record<string, Piece>> = { sword_classic: classicSword, shield_classic: classicShield, staff_classic: classicStaff, bow_classic: classicBow, quiver_classic: classicQuiver };
const PLAIN: Readonly<Partial<Record<WeaponType, string>>> = { bow: 'bow_classic', staff: 'staff_classic', shield: 'shield_classic', quiver: 'quiver_classic' };
export function weaponPiece(style: string, kind: WeaponType, _slot: Slot): Piece { return BUILT[style] ?? BUILT[PLAIN[kind] ?? 'sword_classic']!; }

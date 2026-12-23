import type { Rarity } from './types.ts';

/** Places in the bag. Gear only: goods stack and take no room. */
export const INVENTORY_SIZE = 40;
/** Bank places per character, reached at the storehouse of any settlement. Like the bag, never touched by a lost siege. */
export const BANK_SIZE = 80;

/** On dark. On parchment the client has inks of its own (css/windows.css). */
export const RARITY: Readonly<Record<Rarity, { name: string; color: string }>> = {
  common: { name: 'Common', color: '#d6d3cb' }, uncommon: { name: 'Uncommon', color: '#6fd35b' }, rare: { name: 'Rare', color: '#4fa3ff' }, epic: { name: 'Epic', color: '#c46bff' }, legendary: { name: 'Legendary', color: '#ff9a2e' },
};

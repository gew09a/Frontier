import { INVENTORY_SIZE } from '@frontier/shared';

/** Which way an item goes, and what stands in the way. '' when nothing does: the server has the last word. */
export type Move = 'deposit' | 'withdraw';
export const refusal = (move: Move, bag: number, bank: number, size: number): string =>
  move === 'deposit' ? (bank >= size ? 'Your storehouse is full' : '') : bag >= INVENTORY_SIZE ? 'Your bag is full' : '';

/** Px the pointer may tremble before a click becomes a drag. */
export const DRAG_PX = 6;
export const isDrag = (dx: number, dy: number): boolean => dx * dx + dy * dy > DRAG_PX * DRAG_PX;

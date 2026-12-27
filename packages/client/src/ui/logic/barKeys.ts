import { BAR_ROW, type ActionBar } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';

export const slotAction = (slot: number): ActionId => `slot${slot + 1}` as ActionId;
/** Label of the key that uses this ability, or '' while it lies nowhere. The first bar first: that is where the fingers are. */
export function keyOfEntry(bar: ActionBar, entry: string, key: (a: ActionId) => string): string {
  const i = bar.indexOf(entry);
  return i < 0 ? '' : key(slotAction(i));
}
/** The same, but on oneself. */
export function selfKeyOfEntry(bar: ActionBar, entry: string, key: (a: ActionId) => string): string {
  const i = bar.indexOf(entry);
  return i < 0 ? '' : key(`self${i + 1}` as ActionId);
}
/** Does anything lie in the second row? */
export const secondRowUsed = (bar: ActionBar): boolean => { for (let i = BAR_ROW; i < bar.length; i++) if (bar[i] !== null) return true; return false; };

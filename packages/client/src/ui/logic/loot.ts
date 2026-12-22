import type { InventoryState } from '@frontier/shared';

/** `coming`: announced, but the bag has not shown it yet. */
export type Whereabouts = 'coming' | 'bag' | 'worn' | 'gone';

/** Where a looted item is now. Only something that was here before can be gone. */
export function whereIs(uid: string, inv: InventoryState | null, before: Whereabouts): Whereabouts {
  if (!inv) return before;
  for (const g of Object.values(inv.gear)) if (g?.uid === uid) return 'worn';
  if (inv.bag.some((i) => i.uid === uid)) return 'bag';
  return before === 'coming' ? 'coming' : 'gone';
}

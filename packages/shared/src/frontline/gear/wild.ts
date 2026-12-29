/** By its id alone, and without a word from anywhere else: whoever tells soldiers from beasts needs nothing but this. */
export const isOldOne = (id: string): boolean => id.startsWith('front:old_');
/** Nobody's soldier: it has a hide and no pockets, and is no deed of war. */
export const isWild = (id: string): boolean => id.startsWith('front:wild_') || id.startsWith('front:great_') || id.startsWith('front:cave_') || isOldOne(id);

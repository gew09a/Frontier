/**
 * Trees, bushes and rocks somebody has made for us by hand (docs/art-land.md) in place of our own: `?land=new` in the address, and off otherwise. Then nothing is
 * asked for, and no shader has a letter more than before. No graphics in this file: the helper who plants the cards needs it as well. It cannot see the
 * address and is told with its name.
 */
declare const __ART__: string | undefined;
/** Where the list of what there is lies (render/models/store.ts). Empty: there is none. */
export const ART_AT: string = typeof __ART__ === 'string' ? __ART__ : '';
const helper = typeof document === 'undefined' && typeof self !== 'undefined' && typeof (self as { name?: unknown }).name === 'string';
/** On the page materials/landPage.ts says so, once it knows how the land is painted. */
const called = helper ? (self as unknown as { name: string }).name : '';
export const grown = { on: ART_AT !== '' && / grown\b/.test(called), /** Their pictures half as wide: for a weak machine. */ small: / grown small\b/.test(called) };
/** What a helper's name says of it. */
export const grownName = (): string => (grown.on ? ` grown${grown.small ? ' small' : ''}` : '');

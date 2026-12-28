import { hashString } from '../../../rng.ts';

/** Names of the people of the crossing, for whoever has none of his own written down. The same person for the same key, on both sides of the wire. */
const FIRST = ['Alder', 'Bess', 'Corin', 'Dessa', 'Edric', 'Fenna', 'Garrick', 'Hilde', 'Ivo', 'Jenna', 'Kester', 'Lotte', 'Merrick', 'Nan', 'Orla', 'Piers', 'Quilla', 'Rafe', 'Sibba', 'Tobin', 'Una', 'Wendel', 'Yorick', 'Zella'] as const;
const LAST = ['Ashdown', 'Barrow', 'Candler', 'Drewe', 'Eaves', 'Fallow', 'Garth', 'Hythe', 'Inkpen', 'Jessop', 'Kettle', 'Larder', 'Mudge', 'Nettle', 'Oakes', 'Pettigrew', 'Quince', 'Rudd', 'Stile', 'Thatcher', 'Udall', 'Vane', 'Whitlock', 'Yarrow'] as const;
export const nameFor = (key: string): string => `${FIRST[hashString(`${key} first`) % FIRST.length]} ${LAST[hashString(`${key} last`) % LAST.length]}`;
/** One of a list, the same for the same key. */
export const oneOf = <T>(list: readonly T[], key: string): T => list[hashString(key) % list.length]!;

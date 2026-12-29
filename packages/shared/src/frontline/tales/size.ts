import { PLACE_SIZE, type PlaceSize } from '../size.ts';
import { PARTY_MAX } from '../../protocol/party.ts';

/**
 * For how many a thing is that somebody wants done (`TaleDef.group`): the same sizes the war itself is made for (../size.ts). Said wherever it is offered, and
 * whoever has not got so many is led to something else by the arrow. Nobody is kept from trying.
 */
export const groupOf = (k: PlaceSize): number => (PLACE_SIZE[k].people <= 3 ? FEW : PLACE_SIZE[k].people);
/** One to three: whoever is alone can do it, and it is quicker with friends. */
export const FEW = 3;
const WORDS: readonly (readonly [upTo: number, said: string, word: string])[] = [[FEW, 'For one to three', 'three'], [5, 'For five', 'five'], [10, 'For ten', 'ten'], [15, 'For fifteen', 'fifteen'], [20, 'The raid, for twenty', 'twenty']];
/** "For ten". Null: nobody has to think about it. */
export const forHowMany = (n: number | undefined): string | null => (n === undefined || n <= 1 ? null : WORDS.find(([m]) => n <= m)?.[1] ?? `For ${n}`);
export const manyWord = (n: number): string => WORDS.find(([m]) => n <= m)?.[2] ?? String(n);
/** Three fifths of what it is made for can try it; and a full party has as many as one can bring along by oneself. */
export const isForUs = (group: number | undefined, us: number): boolean => group === undefined || group <= FEW || us >= Math.min(PARTY_MAX, Math.ceil(group * 0.6));

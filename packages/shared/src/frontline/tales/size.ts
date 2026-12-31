import { PLACE_SIZE, type PlaceSize } from '../size.ts';
import { PARTY_MAX } from '../../protocol/party.ts';

/**
 * For how many a thing is that somebody wants done (`TaleDef.group`): the same sizes the war itself is made for (../size.ts). Said wherever it is offered, and
 * whoever has not got so many is led to something else by the arrow. Nobody is kept from trying.
 */
export const groupOf = (k: PlaceSize): number => (PLACE_SIZE[k].people <= 3 ? FEW : PLACE_SIZE[k].people);
/** One to three: whoever is alone can do it, and it is quicker with friends. */
export const FEW = 3;
/** Made for three: as a size it lies between those few and a full party, and with two one is told so and led elsewhere. */
export const TRIO = 4;
const WORDS: readonly (readonly [upTo: number, said: string, word: string])[] = [[FEW, 'For 1 to 3 players', 'three'], [TRIO, 'For 3 players', 'three'], [5, 'For 5 players', 'five'], [10, 'For 10 players', 'ten'], [15, 'For 15 players', 'fifteen'], [20, 'Raid, for 20 players', 'twenty']];
/** "For ten". Null: nobody has to think about it. */
export const forHowMany = (n: number | undefined): string | null => (n === undefined || n <= 1 ? null : WORDS.find(([m]) => n <= m)?.[1] ?? `For ${n} players`);
export const manyWord = (n: number): string => WORDS.find(([m]) => n <= m)?.[2] ?? String(n);
/** Three fifths of what it is made for can try it; and a full party has as many as one can bring along by oneself. */
export const isForUs = (group: number | undefined, us: number): boolean => group === undefined || group <= FEW || us >= Math.min(PARTY_MAX, Math.ceil(group * 0.6));

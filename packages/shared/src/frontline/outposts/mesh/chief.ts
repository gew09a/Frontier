import { hashString } from '../../../rng.ts';
import type { FrontFoeId } from '../../foes.ts';
import { officerFor } from '../../officers.ts';
import type { OutpostId } from '../types.ts';

/**
 * Who commands in a camp of theirs (1 January). Tents have a sergeant, earthworks an officer, a fort its captain; officers and captain fight like
 * those who hold the quarters of a place (officers.ts), and each is as tough as the group his camp is made for. He is one of its men. If he falls (`OutpostWar.fallen`) the camp has none until
 * men come to it from a town again. A small node has none.
 */
export interface Chief { readonly enemy: FrontFoeId; /** So many of us he is made for. */ readonly people: number; /** Measured like whoever holds a quarter, or like whoever has the say in a place. */ readonly as: 'officer' | 'captain' }
const PEOPLE = [0, 0, 2.5, 5, 9] as const;
export function chiefOf(id: OutpostId, stage: number): Chief | null { const k = Math.max(0, Math.min(4, stage)); return k < 2 ? null : { enemy: k === 2 ? 'front:caller' : officerFor(hashString(`chief ${id}`) % 1000, 0), people: PEOPLE[k as 2], as: k === 3 ? 'officer' : 'captain' }; }

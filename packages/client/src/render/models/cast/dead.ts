import type { CharacterDesc } from '../../../contracts.ts';
import type { Part } from './role.ts';

/** The dead, demons, giants, dragons and the like. `body`: whose body he has in the tables; `enemy`: who he is. Null: nobody of ours. */
export const deadFor = (_body: string, _enemy: string, _tint?: CharacterDesc['tint']): Part | null => null;

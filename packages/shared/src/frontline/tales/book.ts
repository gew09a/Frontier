import type { TaleDef } from '../../realm/tale.ts';
import type { NodeId } from '../types.ts';
import type { PersonRow } from './people.ts';
import type { Pen } from './write.ts';

/** What is written about one land: who has a name there, and what they want done. A further land is one more of these, in a folder of its own, and a line in index.ts. */
export interface LandBook {
  land: string;
  /** What stands over its pages, before "2 of 6". */ thread: string;
  /** Which of the land's countries a node lies in. */ country: Readonly<Partial<Record<NodeId, string>>>;
  people: readonly PersonRow[];
  tales(pen: Pen): readonly TaleDef[];
}

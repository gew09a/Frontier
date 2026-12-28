import type { TaleDef } from '../../realm/tale.ts';
import type { NodeId } from '../types.ts';
import type { PersonRow } from './people.ts';
import type { NodeWords, Step } from './words.ts';
import type { Pen } from './write.ts';

/** What is written about one land: who has a name there, and what they want done. A further land is one more of these, in a folder of its own, and a line in index.ts. */
export interface LandBook {
  land: string;
  /** What stands over its pages, before "2 of 6". */ thread: string;
  /** Which of the land's countries a node lies in. */ country: Readonly<Partial<Record<NodeId, string>>>;
  people: readonly PersonRow[];
  /** What its people say about a node on its way from theirs to ours (chain.ts). Where nothing stands here, they say what everybody says. */ words?: Readonly<Partial<Record<NodeId, NodeWords>>>;
  /** Steps of a node that are written out among `tales`, and not told a second time. */ own?: Readonly<Partial<Record<NodeId, readonly Step[]>>>;
  /** Whoever has not done this yet is not sent about the land. */ first?: string;
  tales(pen: Pen): readonly TaleDef[];
}

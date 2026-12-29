import type { Loud } from '../news.ts';
import { nodeOf } from '../theatre.ts';
import type { FrontPlan } from '../types.ts';
import type { Trouble, TroubleKind, TroubleNews } from './types.ts';

/** One line for each thing that happens, by kind and stage. `{n}` is the place beside it. */
type Line = string | null;
interface Said { begun: Line; grown: readonly Line[]; broken: (left: number) => Line; keeper: Line; mended: Line; done: Line; gone: Line; over: Line; does: Line }
const SAID: Readonly<Record<TroubleKind, Said>> = {
  rift: {
    begun: 'Drums near {n}, on our side of the front. Their singers have raised a gate there.', grown: [null, 'Nobody has silenced the drums near {n}. The gate is as high as a house now, and there are huts round it.', 'The gate near {n} is a road by now. One hears whole companies on it, and they have found the way to us.'],
    broken: (left) => (left > 1 ? 'One drum has burst, and the gate groans. Two still hold it open.' : left === 1 ? 'Only one drum still holds it open.' : null), keeper: 'Somebody has come through to see who is spoiling the music.', mended: 'All the drums near {n} are beating again. Whoever burst them did not stay.',
    done: 'The gate near {n} has come down. There is firewood for everybody, and it smells of goat.', gone: 'The drums near {n} have stopped by themselves. They have gone home.', over: null, does: 'They are coming at {n} from behind, out of their gate.',
  },
  den: {
    begun: 'Something old has come home to its den near {n}, and it has brought company. Count your goats.', grown: [], broken: () => null, keeper: null, mended: null, done: 'The den near {n} is empty, and somebody has a new coat.', gone: 'Whatever lived in the den near {n} has moved on, fat and in no hurry.', over: null, does: 'Something is missing from the stores of {n}, and there are tracks.',
  },
  ruin: {
    begun: 'It has become quiet near {n}. So quiet that one hears them knocking under the old stones.', grown: [null, 'They have got up in the ruin near {n}, and they walk at night.'], broken: (left) => (left > 0 ? 'One of the sleepers lies still.' : null), keeper: 'Somebody under there wants to know who is making this noise.', mended: 'They are knocking again near {n}.',
    done: 'The ruin near {n} is only a ruin again.', gone: 'The knocking near {n} has stopped.', over: null, does: 'One of the watch at {n} did not come back from his round.',
  },
};
/** Null: nobody needs to be told. `near`: only those who are at the node, or at the place itself. */
export function sayTrouble(plan: FrontPlan, n: TroubleNews, t: Trouble): { text: string; loud: Loud; bad?: true } | null {
  const s = SAID[t.kind], line = (text: Line | undefined, loud: Loud, bad = false): ReturnType<typeof sayTrouble> => (text ? { text: text.replaceAll('{n}', nodeOf(plan, t.node).name), loud, ...(bad ? { bad: true as const } : {}) } : null);
  switch (n.t) {
    case 'begun': return line(s.begun, 'land', true);
    case 'grown': return line(s.grown[t.stage], n.t === 'grown' && t.stage > 1 ? 'all' : 'land', true);
    case 'broken': return line(s.broken(n.left), 'near');
    case 'keeper': return line(s.keeper, 'near', true);
    case 'mended': return line(s.mended, 'land', true);
    case 'does': return line(s.does, n.harm === 'breach' ? 'all' : 'near', true);
    case 'ended': return line(n.how === 'done' ? s.done : n.how === 'gone' ? s.gone : s.over, 'land');
  }
}

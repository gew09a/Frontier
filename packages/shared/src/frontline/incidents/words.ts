import type { Loud } from '../news.ts';
import { nodeOf } from '../theatre.ts';
import type { FrontPlan } from '../types.ts';
import type { Trouble, TroubleKind, TroubleNews } from './types.ts';

/** One line for each thing that happens, by kind and stage. `{n}` is the place beside it. */
type Line = string | null;
interface Said { begun: Line; grown: readonly Line[]; broken: (left: number) => Line; keeper: Line; mended: Line; done: Line; gone: Line; over: Line; does: Line }
const SAID: Readonly<Record<TroubleKind, Said>> = {
  rift: {
    begun: 'The Vhar have opened a war gate near {n}, behind our front.', grown: [null, 'The war gate near {n} is getting stronger. Destroy the drums that keep it open.', 'The war gate near {n} is fully open. Vhar soldiers are attacking us from there.'],
    broken: (left) => (left > 1 ? 'One drum destroyed. Two left.' : left === 1 ? 'One drum left.' : null), keeper: 'The leader of the war gate has appeared.', mended: 'The Vhar have repaired the drums at the war gate near {n}.',
    done: 'The war gate near {n} has been closed.', gone: 'The war gate near {n} has closed by itself.', over: null, does: 'Vhar soldiers from the war gate are attacking {n}.',
  },
  den: {
    begun: 'A large beast has moved into a den near {n}.', grown: [], broken: () => null, keeper: null, mended: null, done: 'The beast near {n} has been killed.', gone: 'The beast near {n} has moved on.', over: null, does: 'A beast has raided the stores at {n}.',
  },
  ruin: {
    begun: 'The dead are stirring in a ruin near {n}.', grown: [null, 'The dead have risen in the ruin near {n}.'], broken: (left) => (left > 0 ? 'One Stone Sleeper destroyed. One left.' : null), keeper: 'The Forgotten King has risen.', mended: 'The dead are stirring again near {n}.',
    done: 'The dead near {n} have been put to rest.', gone: 'The dead near {n} have gone quiet.', over: null, does: 'The undead have killed a guard at {n}.',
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

import type { GameContext } from '../../contracts.ts';
import { clamp01, smooth } from './core/ease.ts';

/**
 * How much somebody's effects matter to me, 0 to 1. Mine, those of whoever is after me, of my target and of my friends are always
 * all there. While a handful of others fight beside me, so are theirs; when there are dozens, theirs grow quiet: first what is far
 * away, and in what little there is room for, nothing of theirs takes a place that mine could want.
 */
export interface Matter {
  /** Once a frame: how many strangers are at it. */
  update(): void;
  of(id: number): number;
  /** A blow that somebody deals somebody. */
  between(src: number, dst: number): number;
}

/** So many strangers fighting make no difference to anybody, and from so many on it is a battle. */
const FEW = 7, MANY = 20;
/** In a battle this many of them share what one would have. */
const ROOM = 9;
const NEAR_M = 9, FAR_M = 48;

export function createMatter(ctx: Pick<GameContext, 'state'>): Matter {
  const { state } = ctx;
  let battle = 0, share = 1;
  const party = (id: number): boolean => state.party?.members.some((m) => m.id === id) ?? false;
  const close = (id: number): boolean => { const e = state.entities.get(id); return id === state.me?.id || id === state.targetId || (e?.hostile === true && e.target !== null && e.target === state.me?.id) || party(id); };
  const stranger = (id: number): number => {
    const e = state.entities.get(id), me = state.me;
    if (!e || !me) return 1;
    const near = 1 - 0.75 * clamp01((Math.hypot(e.x - me.x, e.z - me.z) - NEAR_M) / (FAR_M - NEAR_M));
    return 1 - (1 - near * share) * battle;
  };
  return {
    update() {
      let n = 0;
      for (const e of state.entities.values()) if ((e.state === 'combat' || e.cast) && !close(e.id)) n++;
      battle = smooth(clamp01((n - FEW) / (MANY - FEW)));
      share = Math.min(1, (ROOM / Math.max(1, n)) ** 0.6);
    },
    of: (id) => (battle === 0 || close(id) ? 1 : stranger(id)),
    between(src, dst) {
      if (battle === 0 || src === state.me?.id || dst === state.me?.id || party(src)) return 1;
      // Sixty people beat on what I am beating on: I want to see my own blows.
      return Math.max(stranger(src), dst === state.targetId ? 0.5 + 0.5 * (1 - battle) : stranger(dst));
    },
  };
}

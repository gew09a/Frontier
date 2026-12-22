import { contHeight } from '../continent/index.ts';
import { Buckets } from './plan/ground.ts';

/**
 * What people walk on that is not ground: bridges, jetties, quays. Movement asks `walkHeight` and gets the higher
 * of the two. Both sides put down and take up the decks of a settlement together with its walls, so a step
 * that is predicted on a bridge lands on the bridge.
 */
export interface Deck { x: number; z: number; hx: number; hz: number; sin: number; cos: number; /** Height in the middle, and rise per metre along its own z. */ y: number; tilt: number }
export const deckOf = (x: number, z: number, hx: number, hz: number, yaw: number, y: number, tilt: number): Deck => ({ x, z, hx, hz, sin: Math.sin(yaw), cos: Math.cos(yaw), y, tilt });

export interface Decks { set(id: string, decks: readonly Deck[]): void; at(x: number, z: number): number }
export function createDecks(): Decks {
  const all = new Map<string, readonly Deck[]>();
  let near = new Buckets<Deck>(16);
  return {
    set(id, decks) {
      if (decks.length > 0) all.set(id, decks); else if (!all.delete(id)) return;
      near = new Buckets(16);
      for (const list of all.values()) for (const d of list) near.add(d, d.x, d.z, Math.hypot(d.hx, d.hz));
    },
    at(x, z) {
      let y = -Infinity;
      if (all.size === 0) return y;
      for (const d of near.near(x, z)) {
        const dx = x - d.x, dz = z - d.z, lx = dx * d.cos - dz * d.sin, lz = dx * d.sin + dz * d.cos;
        if (Math.abs(lx) <= d.hx && Math.abs(lz) <= d.hz) y = Math.max(y, d.y + lz * d.tilt);
      }
      return y;
    },
  };
}
/** The decks of this process. The game runs one world per process; tests that run two keep them alike. */
export const DECKS = createDecks();
/** Where feet end up on the continent. */
export const walkHeight = (x: number, z: number): number => Math.max(contHeight(x, z), DECKS.at(x, z));

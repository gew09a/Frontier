import { cos, hypot, sin } from '../exact.ts';
import { Buckets } from './before/ground.ts';

/**
 * What people walk on that is not ground: bridges, jetties, quays. The continent's collision keeps them with the
 * walls of whoever built them (see continent/collision.ts, `Built.decks`) and answers with the higher of the two.
 */
export interface Deck { x: number; z: number; hx: number; hz: number; sin: number; cos: number; /** Height in the middle, and rise per metre along its own z. */ y: number; tilt: number }
export const deckOf = (x: number, z: number, hx: number, hz: number, yaw: number, y: number, tilt: number): Deck => ({ x, z, hx, hz, sin: sin(yaw), cos: cos(yaw), y, tilt });

export interface Decks { set(key: string, decks: readonly Deck[] | undefined): void; /** -Infinity where there is none. */ at(x: number, z: number): number }
export function createDecks(): Decks {
  const all = new Map<string, readonly Deck[]>();
  let near = new Buckets<Deck>(16);
  return {
    set(key, decks) {
      if (decks?.length) all.set(key, decks); else if (!all.delete(key)) return;
      near = new Buckets(16);
      for (const list of all.values()) for (const d of list) near.add(d, d.x, d.z, hypot(d.hx, d.hz));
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

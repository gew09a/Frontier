/**
 * Keeps nameplates from covering each other. Plates want to sit right above their owner's head;
 * where two would overlap, the one further back moves up. Runs every frame on ~25 plates, so it
 * works in place and allocates nothing.
 */
export interface PlateBox {
  /** Wanted position of the bottom centre, in screen px. */
  x: number; y: number;
  /** Content size. It starts `foot` px above y: the space where a cast bar would go. */
  w: number; h: number; foot: number;
  /** Never displaced: my target. Everything else gets out of its way. */
  pinned: boolean;
  /** Shown even where there is no room for it: my party, whoever is after me, somebody with something to ask. */
  kept: boolean;
  /** Result: how far up it had to move (>= 0). */
  lift: number;
  /** Result: it would have to sit on top of others, so it had better not be there. */
  crammed: boolean;
}

const GAP = 3;
/** Beyond this a plate no longer reads as belonging to its owner. */
export const MAX_LIFT = 210;
/** Two plates must differ by this much in height before they trade places, or they would flicker. */
const SWAP_PX = 9;

/**
 * Keep `order` sorted front (low on screen) to back. It persists between frames; swapping only on
 * a clear difference gives stable stacking while everybody shuffles around.
 */
export function sortPlates<T extends PlateBox>(order: T[]): void {
  for (let i = 1; i < order.length; i++) {
    const p = order[i]!;
    let j = i - 1;
    while (j >= 0 && before(p, order[j]!)) { order[j + 1] = order[j]!; j--; }
    order[j + 1] = p;
  }
}
const before = (a: PlateBox, b: PlateBox): boolean => (a.pinned !== b.pinned ? a.pinned : a.y > b.y + SWAP_PX);

/** `order` must be sorted by sortPlates. Fills in `lift` and `crammed`. */
export function stackPlates(order: readonly PlateBox[]): void {
  for (let i = 0; i < order.length; i++) {
    const p = order[i]!;
    p.lift = 0; p.crammed = false;
    if (p.pinned) continue;
    // Each pass can only push up, and every push clears at least one placed plate.
    for (let guard = 0; guard <= i; guard++) {
      const hit = blocker(order, i, p);
      if (!hit) break;
      p.lift = p.y - p.foot - (topOf(hit) - GAP);
      if (p.lift > MAX_LIFT) { p.lift = MAX_LIFT; p.crammed = !p.kept; break; }
    }
  }
}

const topOf = (q: PlateBox): number => q.y - q.lift - q.foot - q.h;

function blocker(order: readonly PlateBox[], count: number, p: PlateBox): PlateBox | null {
  const bottom = p.y - p.lift - p.foot, top = bottom - p.h;
  for (let k = 0; k < count; k++) {
    const q = order[k]!;
    if (q.crammed) continue;
    if (Math.abs(q.x - p.x) >= (q.w + p.w) / 2) continue;
    if (top < q.y - q.lift - q.foot && bottom > topOf(q)) return q;
  }
  return null;
}

/** Fade by distance (m). Close plates are solid, far ones step back, very far ones are gone. */
export function plateFade(distance: number, near = 22, far = 42): number {
  if (distance <= near) return 1;
  if (distance >= far) return 0;
  return 1 - (distance - near) / (far - near);
}

/**
 * Too many names are none. Each frame it is told how far off everybody is who would have one, and works out how much nearer one has to
 * be than usual so that only so many are left. It moves slowly: names fade at the edge of the crowd, they do not blink.
 */
export interface Thinning { /** Share of the usual distances, 0..1. */ readonly share: number; /** There is more than there is room for. */ readonly crowded: boolean; begin(): void; count(distance: number): void; end(dt: number): void }
const MOST_COUNTED = 256, THIN_PER_S = 1.6;
export function createThinning(most: number, far: number): Thinning {
  const list = new Float32Array(MOST_COUNTED);
  let n = 0, share = 1;
  return {
    get share() { return share; }, get crowded() { return share < 0.98; },
    begin() { n = 0; },
    count(d) { if (d < far && n < MOST_COUNTED) list[n++] = d; },
    end(dt) {
      let want = 1;
      // The one behind the last who gets a name: there it has faded away.
      if (n > most) { const sorted = list.subarray(0, n).sort(); want = Math.max(0.12, sorted[most]! / far); }
      const step = dt * THIN_PER_S;
      share += Math.max(-step, Math.min(step, want - share));
      // A step or two of somebody at the edge is no reason to change every name.
      if (Math.abs(want - share) < 0.015) share = want;
    },
  };
}

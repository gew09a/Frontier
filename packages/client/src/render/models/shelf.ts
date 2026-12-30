/** Where a picture lies: which page, and within the page, 0..1. */
export interface Tile { layer: number; x: number; y: number; size: number }
export interface Shelf {
  /** Cuts a square out of the smallest free one that is large enough. Null: there is none, and there may be no more pages. */
  take(size: number): Tile | null;
  /** Back again. Four quarters that are free are a whole once more. */
  give(t: Tile): void;
  /** Pages that have been begun. */
  readonly layers: number;
  /** Share of all there may be that is taken. */
  readonly full: number;
}

/** `most`: pages there may be. */
export function createShelf(most: number): Shelf {
  const free: Tile[] = []; let layers = 0, used = 0;
  return {
    get layers() { return layers; }, get full() { return used / most; },
    take(size) {
      let best = -1; for (let i = 0; i < free.length; i++) if (free[i]!.size >= size && (best < 0 || free[i]!.size < free[best]!.size)) best = i;
      if (best < 0 && layers >= most) return null;
      let t: Tile = best >= 0 ? free.splice(best, 1)[0]! : { layer: layers++, x: 0, y: 0, size: 1 };
      while (t.size / 2 >= size) { const h = t.size / 2, { layer, x, y } = t; free.push({ layer, x: x + h, y, size: h }, { layer, x, y: y + h, size: h }, { layer, x: x + h, y: y + h, size: h }); t = { layer, x, y, size: h }; }
      used += t.size * t.size;
      return t;
    },
    give(t) {
      used -= t.size * t.size;
      for (let now = t; ;) {
        const whole = now.size * 2, x = Math.floor(now.x / whole) * whole, y = Math.floor(now.y / whole) * whole, others = free.filter((f) => f.layer === now.layer && f.size === now.size && Math.floor(f.x / whole) * whole === x && Math.floor(f.y / whole) * whole === y);
        if (now.size >= 1 || others.length < 3) { free.push(now); return; }
        for (const o of others) free.splice(free.indexOf(o), 1);
        now = { layer: now.layer, x, y, size: whole };
      }
    },
  };
}

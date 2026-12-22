/**
 * Everything that hangs from the top centre, by height. Titles and news start below it, so they
 * need to know how far down it reaches.
 */
export interface TopStack {
  /** Height including the gap above it, 0 while hidden. In HUD px, matching the css. */
  set(what: 'compass' | 'sign' | 'siege' | 'boss', px: number, /** Part of it that hangs below the boss bar. */ below?: number): void;
}

const EDGE = 8, GAP = 10, LEAST = 40;
export function createTopStack(hud: HTMLElement): TopStack {
  const at = { compass: 0, sign: 0, siege: 0, boss: 0 };
  let last = -1, bossY = -1, extra = 0;
  return {
    set(what, px, below = 0) {
      if (at[what] === px + below && (what !== 'boss' || extra === below)) return;
      at[what] = px + below;
      if (what === 'boss') extra = below;
      const sum = at.compass + at.sign + at.siege + at.boss, top = Math.max(LEAST, EDGE + sum + GAP);
      if (top !== last) { last = top; hud.style.setProperty('--top-y', `${top}px`); }
      const under = EDGE + sum - extra;
      if (under !== bossY) { bossY = under; hud.style.setProperty('--boss-y', `${under}px`); }
    },
  };
}

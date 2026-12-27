/**
 * How many points the picture of the world is painted with. The page over it, names, bars and buttons, is always as sharp as the screen.
 *
 * A screen of the 4K kind on a small laptop has eight million points, and what paints there is often no card of its own but a corner of the
 * processor. Twice as fine as the page used to be the rule for all of them: that was three times the picture of an ordinary screen, and every
 * step down began up there. So the picture begins with what a good ordinary screen has. A card that has room for the rest gets the rest
 * (`sharp` in adaptive.ts), and whoever knows better says so himself.
 */
export interface Screen { width: number; height: number; /** Points of the screen for each of the page. */ dense: number }
export interface Asked {
  /** The player's own word: a share of the screen's points to each side. 0: we find it out. */
  resolution: number;
  /** At most so many points for each of the page (graphics.ts). */
  sharp: number;
  /** What the machine has been found to bear (adaptive.ts). */
  scale: number; whole: boolean;
}

/** Finer than twice the page nobody has ever seen a difference. */
const FINEST = 2, COARSEST = 0.5;
/** 1920 by 1200. */
export const POINTS = 2_304_000;
export const RESOLUTION_MIN = 0.25;

/** `ratio`: points of the picture for each of the page. `more`: how many times as many all of them would be. */
export function pictureSize(s: Screen, a: Asked): { ratio: number; more: number } {
  if (a.resolution > 0) return { ratio: Math.max(RESOLUTION_MIN, Math.min(1, a.resolution)) * s.dense, more: 1 };
  const all = Math.min(FINEST, s.dense, a.sharp), usual = Math.min(all, Math.sqrt(POINTS / (s.width * s.height)));
  return { ratio: Math.min(all, Math.max(COARSEST, (a.whole ? all : usual) * a.scale)), more: (all / usual) ** 2 };
}

/** For the settings: `62%`, and under it what that comes to. */
export const sizeName = (resolution: number): string => (resolution < RESOLUTION_MIN ? 'Auto' : `${Math.round(resolution * 100)}%`);
export function sizeNote(resolution: number, s: Screen): string {
  if (resolution < RESOLUTION_MIN) return 'Names and buttons stay sharp. Auto finds what this machine can keep up with';
  const { ratio } = pictureSize(s, { resolution, sharp: Infinity, scale: 1, whole: true });
  return `The world in ${Math.floor(s.width * ratio)} × ${Math.floor(s.height * ratio)} points. Names and buttons stay sharp`;
}

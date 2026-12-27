/** HUD-only preferences. Game settings (sound, shadows...) live in ClientSettings. */
export interface UiPrefs { scale: number }

const KEY = 'frontier.ui';
export const SCALE_MIN = 0.7, SCALE_MAX = 1.4;
const DEFAULTS: UiPrefs = { scale: 1 };

export function loadPrefs(): UiPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<UiPrefs>;
    const scale = typeof v.scale === 'number' && Number.isFinite(v.scale) ? Math.min(SCALE_MAX, Math.max(SCALE_MIN, v.scale)) : DEFAULTS.scale;
    return { scale };
  } catch { return { ...DEFAULTS }; }
}
export function savePrefs(p: UiPrefs): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: lasts for this visit */ }
}

/** The bottom row (both unit frames and the bar) needs this much room; never scale past it. */
export const MIN_W = 1190, MIN_H = 560;

/**
 * The smallest letters of the HUD, in its own pixels: eleven on the screen, on however small a one. Not on the very smallest, or the words
 * would burst what they stand in.
 */
export const leastPx = (scale: number): number => Math.round(Math.min(13, Math.max(10, 11 / scale)) * 100) / 100;

/** Bigger screens get a bigger HUD, but less than proportionally: extra pixels are mostly for the world. */
export function hudScale(w: number, h: number, user: number): number {
  const fit = Math.min(w / 1280, h / 720);
  const auto = fit >= 1 ? fit ** 0.62 : Math.max(0.6, fit);
  return Math.max(0.55, Math.min(auto * user, w / MIN_W, h / MIN_H));
}

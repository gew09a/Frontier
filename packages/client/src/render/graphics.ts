/**
 * How much of the picture a machine is asked for. `auto` is the game as it always was: everything, and adaptive.ts takes away what the
 * machine cannot bear. `low` begins where that ends on a modest laptop. `potato` is for machines that were never made for this, school
 * Chromebooks with two slow cores and no graphics card to speak of: there the shaders are short ones, the pictures of the surfaces small,
 * and nothing is fetched or built that is not drawn.
 *
 * What nobody may lose, however weak his machine: circles on the ground that say "get out of here", whoever can hit him, what flies at
 * him, bars and numbers, and everything he can run into. Those are not in this file on purpose; KEEPS says so, and a test holds it.
 */
export type Graphics = 'auto' | 'low' | 'potato';

export interface Rules {
  /** Points of the picture for each point of the page, at most. Names, bars and buttons are the page's own and always sharp. */
  readonly sharp: number;
  /** Several samples at every edge. Asked for once, when the page is opened. */
  readonly smooth: boolean;
  readonly shadows: boolean;
  /** The passes over the finished picture (finish.ts). */
  readonly finish: boolean;
  /** Which step of detail (env/continent/detail.ts) is the most it may have. */
  readonly detail: 0 | 1 | 2 | 3;
  /** Share of the blades of grass, at most. */
  readonly blades: number;
  /** Metres one sees; fog hides where that ends. Infinity: as far as the country lets one. */
  readonly sight: number;
  /** Rain, drifting smoke, mist and motes. */
  readonly air: boolean;
  /** Pictures a second at most; 0: as many as the screen shows. */
  readonly fps: number;
  /** So many times nearer than usual bodies are posed less often (game/poseRate.ts). */
  readonly poses: number;
  /** Bodies of those who are too far off to have to do with (further than one hears of blows, net AOI_ENTER), at most: the nearest of them. Whoever is nearer than that, and so everybody who could hurt one, always has one. */
  readonly afar: number;
  /** Milliseconds between two looks at the small map and at what name plates say. Where they are is right in every picture. */
  readonly hudMs: number;
}

export const GRAPHICS: Readonly<Record<Graphics, Rules>> = {
  auto: { sharp: Infinity, smooth: true, shadows: true, finish: true, detail: 3, blades: 1, sight: Infinity, air: true, fps: 0, poses: 1, afar: Infinity, hudMs: 0 },
  low: { sharp: 0.8, smooth: true, shadows: false, finish: false, detail: 0, blades: 0.35, sight: Infinity, air: true, fps: 0, poses: 0.7, afar: 160, hudMs: 0 },
  potato: { sharp: 0.5, smooth: false, shadows: false, finish: false, detail: 0, blades: 0, sight: 150, air: false, fps: 30, poses: 0.4, afar: 60, hudMs: 120 },
};
/** Drawn on every step alike. */
export const KEEPS = ['warnings', 'enemies', 'projectiles', 'castBars', 'numbers', 'whatBlocks', 'roads', 'water'] as const;

/** For the settings, and in their words. */
export const CHOICES: readonly { id: Graphics; name: string; note: string }[] = [
  { id: 'auto', name: 'Auto', note: 'Everything, as far as this machine can keep up' },
  { id: 'low', name: 'Low', note: 'For modest laptops: no shadows, less grass, a softer picture' },
  { id: 'potato', name: 'Potato', note: 'For very weak machines, school Chromebooks: a coarse picture, short sight and no grass, but quick' },
];

/** The same place the other settings are kept in (game/settings.ts): this one has to be known before the first shader is made. */
export const SETTINGS_KEY = 'frontier.settings';
export const isGraphics = (v: unknown): v is Graphics => v === 'auto' || v === 'low' || v === 'potato';
function opened(): Graphics {
  if (typeof location !== 'undefined') { const asked = new URLSearchParams(location.search).get('graphics'); if (isGraphics(asked)) return asked; }
  try { const kept = (JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { graphics?: unknown }).graphics; return isGraphics(kept) ? kept : 'auto'; } catch { return 'auto'; }
}
/** A helper thread cannot see how the page was opened: its name says so (env/continent/foundry.ts). */
const told = typeof document === 'undefined' && typeof self !== 'undefined' ? (self.name ?? '').includes(' plain') : false;
/** What this page was opened with. */
export const OPENED: Graphics = opened();
/** Short shaders and small pictures: decided when the page is opened, like the style of the world, because everything on the card is made for it. */
export const PLAIN = told || OPENED === 'potato';
/** What a helper thread has to be told, as part of its name. */
export const PLAIN_NAME = PLAIN ? ' plain' : '';

let now: Graphics = OPENED;
export const graphicsNow = (): Graphics => now;
/** The rules that hold at the moment. */
export const rules = (): Rules => GRAPHICS[now];
/** Between these two nothing has to be built anew. */
export const atOnce = (from: Graphics, to: Graphics): boolean => from === to || (from !== 'potato' && to !== 'potato');
/** False if it takes a new page. */
export function setGraphics(v: Graphics): boolean { if (!atOnce(now, v)) return false; now = v; return true; }

/** From up in the air one sees further, or there would be nothing below but fog. Metres for `high` metres over the ground. */
const HIGHER = 3.2;
export const SIGHT_MOST = 460;
export const sightFrom = (r: Rules, high: number): number => (r.sight === Infinity ? Infinity : Math.min(SIGHT_MOST, r.sight + Math.max(0, high - 12) * HIGHER));
/** Fog begins at this share of the sight and has closed at that one, before the last thing there is ends. */
export const FOG_FROM = 0.42, FOG_TO = 0.94;

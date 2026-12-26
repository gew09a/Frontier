/** What the frame loop is made of, in this order. */
export const FRAME_PARTS = ['sim', 'actors', 'env', 'modules', 'render'] as const;
export type FramePart = (typeof FRAME_PARTS)[number];

/**
 * How smoothly the last minute ran on somebody's machine. In development the client tells its own server once a minute, and the
 * server writes it into `perf.log` beside the game. No names of anybody: a graphics card, a place on the map and times.
 */
export interface FrameReport {
  card: string; browser: string;
  /** Window in CSS pixels, how many real ones make one of them, and at how many of those it is drawn. */
  width: number; height: number; dpr: number; ratio: number;
  /** What was asked for, and what the machine has been found to bear: see render/adaptive.ts. */
  quality: string; blades: number; shadows: boolean; finish: boolean;
  /** How far and how finely the land is drawn, 0 to 3, and whether shadows are wanted in the settings at all. */
  detail: number; wantsShadows: boolean;
  /** Whether rich light was drawn, and whether it is wanted. */
  light: boolean; wantsLight: boolean;
  /** What a picture has cost the graphics card with it and without, milliseconds, if both have been seen since the game was opened. */
  lightCost: { on: number; off: number } | null;
  seconds: number; frames: number;
  /** Milliseconds from one picture to the next: the middle one, the mean of the slowest hundredth, the longest of all. */
  median: number; worst: number; longest: number;
  /** Where the longest one went: a part of our own frame, or `outside` (the graphics card, the browser, another program), and how long that part took. */
  hitchIn: FramePart | 'outside'; hitchPart: number;
  /** Mean milliseconds of our own work in a picture, part by part. */
  own: Record<FramePart, number>;
  /** The longest each of them took in any one picture. */
  peak: Record<FramePart, number>;
  /** What the graphics card needed for a picture: the middle and the slowest one measured. Null where the browser does not say. */
  gpu: { median: number; longest: number } | null;
  triangles: number; calls: number;
  /** Everybody the client knows of, how many of them are players, and how many bodies are inside the picture. */
  living: number; players: number; seen: number;
  zone: string; place: string; x: number; z: number;
}

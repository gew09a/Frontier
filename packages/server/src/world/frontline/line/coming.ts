import type { FrontWar } from '../war/state.ts';

/** Others of theirs who are on their way somewhere: before whom the gates of the line open (part.ts). Whoever sends some says where they are (traffic.ts). */
export const COMING: ((f: FrontWar) => Iterable<{ readonly x: number; readonly z: number }>)[] = [];

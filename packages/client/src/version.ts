/** Put in by vite.config.ts. Not there in tests. */
declare const __GAME_VERSION__: string | undefined;
/** Which state of the game this is, as short as somebody can still find it again by. */
export const GAME_VERSION = typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : 'unknown';

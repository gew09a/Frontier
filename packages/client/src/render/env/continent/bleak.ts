/**
 * Ground on which nothing pretty hops about: only what lives on carrion and rubbish. Whoever knows of such places says so here
 * (render/frontline/feed.ts: all that the Empire holds); whoever settles small animals asks (smalls.ts).
 */
export const BLEAK: ((x: number, z: number) => boolean)[] = [];
export const isBleak = (x: number, z: number): boolean => BLEAK.some((f) => f(x, z));

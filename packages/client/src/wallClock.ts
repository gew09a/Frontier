/**
 * What time it is where the world is. The hour of the day and the weather are read off the clock on the wall, and that has to be
 * the server's: a player's own may be hours out (an empty battery, two systems on one machine), and then he would stand in the
 * sun while the people round him go to bed, and his friend beside him in the rain at midnight.
 */
let base: number | null = null;
/** The server has said what time it is. Before that there is only one's own clock to go by. */
export function setWall(serverMs: number): void { base = serverMs - performance.now(); }
export const wallNow = (): number => (base === null ? Date.now() : base + performance.now());

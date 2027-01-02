/** Lists that tales/shore/nodes.ts fills. They stand by themselves and ask for no other file, so that whoever is loaded first finds them. */

/**
 * Spots at which somebody who has only just arrived has something to do, and nothing to fear (tales/shore/nodes.ts puts them in here). As long as nobody fights near them no outpost within
 * `BEGIN.hush` of one has a fire: not theirs, or he would have three of them on him, and not ours, or his scouts would be dead before he comes.
 */
export const HUSHED: { readonly x: number; readonly z: number; /** Left out: `BEGIN.hush`. */ readonly r?: number }[] = [];
/** Ground outside our line to which the first evening leads: never behind the enemy's line (ask.ts, `cutOffAt`), so nobody loses anything there and nobody runs for help. */
export const EARLY: { readonly x: number; readonly z: number; readonly r: number }[] = [];

/**
 * The zones round the coast, over whose borders one can walk (near/lands.ts), or the coast alone, as ever: said for a whole process before its first module runs, like the front
 * (outposts/switch.ts). Off unless somebody says so: NEAR=1 for a server and its threads, `frontierNear` for a page (index.html), its name for a helper of the page. Never in the first
 * world, whatever is said. A leaf: imports nothing.
 */
const told = ((): { near: unknown; world: unknown } => {
  const g = globalThis as { frontierNear?: unknown; frontierWorld?: unknown; process?: { env?: Readonly<Record<string, string | undefined>> }; name?: unknown }, called = typeof g.name === 'string' ? g.name : '';
  return { near: g.frontierNear ?? g.process?.env?.NEAR ?? /\bnear=(\w+)/.exec(called)?.[1], world: g.frontierWorld ?? g.process?.env?.WORLD ?? /\bworld=(\w+)/.exec(called)?.[1] };
})();
export const NEAR_ON: boolean = told.world === 'frontline' && (told.near === true || told.near === '1' || told.near === 'on');
/** Metres from the middle of the map to its edge. With the neighbors it is as wide as the ground that is drawn (render/env/continent/grid.ts). A land's file always reaches 5120 m from its own middle. */
export const LAND_HALF = NEAR_ON ? 8192 : 5120;
/** How far to the east the caves lie under their true place (caves/under.ts): the map and as much again. */
export const SHEET_M = NEAR_ON ? 24576 : 12288;

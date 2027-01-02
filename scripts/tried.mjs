/**
 * What is still being tried out, switched on for development only (`npm run dev`, `npm run sandbox`): the owner wants to have all of it before him without asking for it. Whoever starts the
 * finished build (start.mjs, the server online) does not come through here and has it off, until its own environment has DEEP=1, FRONT=1, LAND=new or NEAR=1. One at a time by the environment (`DEEP=0 npm run dev`), all of it with TRIED=0.
 */
const TRIED = {
  /** Behind the lines: stronger enemies one can beat, runners, the answer to a raid. In the game: /deep on, /deep off. */ DEEP: '1',
  /** The front as camps that move, in the place of line and checkpoints. */ FRONT: '1',
  /** The art team's trees, plants and buildings. In the address: ?land=new, ?land=old. */ LAND: 'new',
  /** The four zones round the coast, over whose borders one can walk: to look at, nobody lives there and nothing is to do. */ NEAR: '1',
};
export function whatIsTried(env = process.env) {
  if (env.TRIED === '0') return {};
  const on = Object.fromEntries(Object.entries(TRIED).map(([name, usual]) => [name, env[name] ?? usual]));
  // Pages without a server (preview.html) have nobody else to tell them.
  return { ...on, VITE_LAND: on.LAND };
}

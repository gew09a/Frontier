/**
 * The new front (camps that move) or the old line with its pickets: one or the other for a whole process, said before its first module runs, as with the world itself (which.ts), because the
 * plan of the land and the words of the quests are laid out by then. Off unless somebody says so: FRONT=1 for a server and its threads, `frontierFront` for a page (index.html), its name for a
 * helper of the page. When the owner has said yes the old line goes, and this file with it. A leaf: imports nothing.
 */
const told = ((): unknown => {
  const g = globalThis as { frontierFront?: unknown; process?: { env?: Readonly<Record<string, string | undefined>> }; name?: unknown };
  return g.frontierFront ?? g.process?.env?.FRONT ?? (typeof g.name === 'string' ? /\bfront=(\w+)/.exec(g.name)?.[1] : undefined);
})();
export const FRONT_ON: boolean = told === true || told === '1' || told === 'on';

/**
 * `to.push(...from)` hands every single one over as an argument of a call, and a call bears about a hundred thousand of them, fewer deep in
 * a program: the ways through sixteen countries were more, and no town was built any more. For every list that grows with the land.
 */
export function addAll<T>(to: T[], from: Iterable<T>): void { for (const x of from) to.push(x); }

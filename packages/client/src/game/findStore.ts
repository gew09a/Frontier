import { FINDS, FIND_KINDS, type FindId, type FindState } from '@frontier/shared';

/** What I know of the finds, for the scenery, which is a download of its own and may come later. */
type Listener = (known: ReadonlyMap<string, FindState>, resting: readonly { id: string; ms: number }[]) => void;
let known: ReadonlyMap<string, FindState> = new Map();
const listeners = new Set<Listener>();
export const findStore = {
  set(m: ReadonlyMap<string, FindState>, changed: Readonly<Record<string, FindState>>): void {
    known = m;
    const resting = Object.entries(changed).flatMap(([id, s]) => { const f = FINDS[id as FindId], again = f && FIND_KINDS[f.kind].again; return s === 2 && again ? [{ id, ms: again * 60_000 }] : []; });
    for (const l of listeners) l(known, resting);
  },
  watch(l: Listener): void { listeners.add(l); l(known, []); },
};

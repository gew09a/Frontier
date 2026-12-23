import { holdOfSite, type WireTown } from '@frontier/shared';
import { STAGE_DEFS, foundingSites, layoutKey, layoutWithin, townBuilt, type LayoutState, type TownLayout } from '@frontier/shared/settlements';
import { landBuilt } from './landCollision.ts';

/**
 * The settlements of the continent as something to walk about in. The server says what a place has become;
 * laying it out is done here, by the same rules and with the same result, and takes a while. So it is done in
 * slices, nearest place first. Until a new layout is ready the old one stands. One for the whole session, like
 * the land it stands on; whoever draws or needs a plan of a place watches it.
 */
interface Spot { state: LayoutState; layout: TownLayout | null; key: string }
type Watcher = (id: string, now: TownLayout | null) => void;

/** Nothing is laid out that nobody could see. */
const SIGHT_M = 2000;
/** Close to a place that is not there yet, milliseconds a frame may take for it. Further away it must not be felt. Where frames are slow anyway it is a share of them, or it would take minutes. */
const NEAR_M = 160, HURRY_MS = 26, QUIET_MS = 3;

/** How far its houses go, once they are there; before that, how far they may. */
export const townRadius = (t: Pick<WireTown, 'id' | 'stage'>): number => Math.max(16, (townGround.layoutOf(t.id)?.radius ?? STAGE_DEFS[t.stage]!.houses) + 6);

const all = new Map<string, Spot>(), watching = new Set<Watcher>();
const reach = (s: LayoutState): number => 60 + STAGE_DEFS[s.stage]!.houses;
const tell = (id: string, l: TownLayout | null): void => { landBuilt(`town:${id}`, l?.structures.length ? townBuilt(l) : null); for (const w of watching) w(id, l); };

export const townGround = {
  /** All settlements there are, as they are now. */
  set(list: Iterable<WireTown>): void {
    const seen = new Set<string>(), put = (state: LayoutState): void => { seen.add(state.id); const s = all.get(state.id); if (s) s.state = state; else all.set(state.id, { state, layout: null, key: '' }); };
    for (const t of list) put(t);
    // Where something could begin there is a post already, unless the Host has sat there. The land knows of these, so nobody has to be told.
    for (const s of foundingSites()) if (!seen.has(s.id) && !holdOfSite(s.id)) put({ id: s.id, origin: 'site', x: s.x, z: s.z, yaw: s.yaw, region: s.region, stage: 0, built: [], works: [] });
    for (const [id, s] of all) if (!seen.has(id)) { all.delete(id); if (s.layout) tell(id, null); }
  },
  /** Once per frame on the continent; `frameMs` is how long the last one took. True while there is more to do near by. */
  work(x: number, z: number, frameMs = 16): boolean {
    let next: Spot | null = null, best = SIGHT_M;
    for (const s of all.values()) { const d = Math.hypot(s.state.x - x, s.state.z - z) - reach(s.state); if (d < best && s.key !== layoutKey(s.state)) { best = d; next = s; } }
    if (!next) return false;
    const near = best < NEAR_M && next.layout === null, stop = performance.now() + Math.max(near ? HURRY_MS : QUIET_MS, frameMs * (near ? 0.4 : 0.15)), layout = layoutWithin(next.state, () => performance.now() < stop);
    if (!layout) return near;
    next.layout = layout;
    next.key = layoutKey(next.state);
    tell(next.state.id, layout);
    return near;
  },
  layoutOf: (id: string): TownLayout | null => all.get(id)?.layout ?? null,
  /** Told at once about everything that stands already. */
  watch(fn: Watcher): () => void { watching.add(fn); for (const [id, s] of all) if (s.layout) fn(id, s.layout); return () => { watching.delete(fn); }; },
};

import { DUNGEON_IDS, HOLDS, ZONES, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { CreateModule, EnvironmentView } from '../contracts.ts';
import { createEnvironment } from '../render/env/index.ts';
import { structureFeed } from '../render/env/continent/feed.ts';
import { findStore } from './findStore.ts';
import { PLAIN } from '../render/graphics.ts';
import type { SettlementScenery } from '../render/env/settlements/source.ts';
import { loadSurfaces } from '../render/materials/index.ts';
import { createTurns, runSteps, type Steps } from '../steps.ts';
import type { showHolds, WarFeed } from '../render/env/continent/war/feed.ts';
import { holdGround } from './holdGround.ts';
import { townGround } from './townGround.ts';

/**
 * Everything that takes a while before somebody can play: the downloads (HUD, sound and effects; the
 * scenery of a zone) and then a second or two of building. It starts while the player is still
 * typing a name, in slices short enough not to be felt, and hurries once they press Play. Travelling
 * to a zone nobody has seen yet goes through the same door.
 */
export interface WorldLoader {
  /** Begin quietly with the zone players will probably enter. Another one that has been begun stands still from then on: whoever lives in the Aldermark does not wait for Briarvale as well. */
  begin(zone: ZoneId): void;
  /** Resolves when entering that zone will not stall. Rejects when a download failed; calling again retries. */
  ready(zone: ZoneId, onProgress: (share: number) => void): Promise<void>;
  /** The scenery of a zone, or null while it is not ready. */
  environment(zone: ZoneDef): EnvironmentView | null;
  readonly modules: readonly CreateModule[];
  /** Somebody stands in this one now. A machine with little memory gives up every other: coming back takes a loading screen then, but there is a machine to come back to. */
  settled(zone: ZoneId): void;
  /** Somebody is waiting and there is still work to do: spend nothing on anything else. */
  readonly hurrying: boolean;
  dispose(): void;
}

export interface WorldLoaderDeps {
  /** Get the graphics card ready for a scenery nobody has seen yet. */
  prepare(env: EnvironmentView): Promise<void>;
  /** How long a picture takes at the moment, in ms. */
  frameMs(): number;
}

/** Settlements are laid out by the game and drawn by the scenery, which is a download of its own. Once. */
let towns: SettlementScenery | null = null;
function showTowns(view: SettlementScenery): void {
  if (towns) return;
  towns = view;
  structureFeed.add(view.source);
  townGround.watch((id, layout) => view.show(id, layout));
}

/** The same for the holds of the Host. */
let war: WarFeed | null = null;
function showWar(show: typeof showHolds): void {
  if (war) return;
  const feed = war = show(HOLDS, holdGround.look);
  holdGround.watch((id) => feed.changed(id));
}

/** Milliseconds of work between two pictures while a form is on screen; more where a picture takes long anyway. */
const QUIET_MS = 6;
const QUIET_SHARE = 0.3;
/** While everyone waits for us. The scene behind stands still meanwhile, only the bar moves. */
const HURRY_MS = 60;
/** Shares of the progress bar. */
const LOADED = 0.12, BUILT = 0.85;

/** Big sceneries have a download of their own. The Proving Field is always there: it is behind the login form. */
const SCENERY: Readonly<Partial<Record<ZoneId, () => Promise<(zone: ZoneDef) => Steps<EnvironmentView>>>>> = {
  frontier: async () => (await import('../render/env/frontier/index.ts')).frontierSteps,
  briarvale: async () => (await import('../render/env/vale/index.ts')).valeSteps,
  ...Object.fromEntries(DUNGEON_IDS.map((id) => [id, async () => (await import('../render/env/dungeon/index.ts')).dungeonSteps])),
  continent: async () => {
    const [land, towns, war] = await Promise.all([import('../render/env/continent/index.ts'), import('../render/env/settlements/source.ts'), import('../render/env/continent/war/feed.ts')]);
    showTowns(towns.createSettlementScenery());
    showWar(war.showHolds);
    findStore.watch((known, resting) => { for (const r of resting) land.findBook.hush(r.id, r.ms); land.findBook.set(known); });
    return land.loadContinent();
  },
};

export function createWorldLoader(d: WorldLoaderDeps): WorldLoader {
  /** Kept once built: a trip through the waystone and back must not cost two loading pauses. */
  const environments = new Map<ZoneId, EnvironmentView>();
  interface Work { promise: Promise<void>; share: number; tell: ((share: number) => void) | null }
  const works = new Map<ZoneId, Work>();
  let modules: readonly CreateModule[] = [];
  let hurry = 0;
  const turns = createTurns<ZoneId>();

  const load = async (id: ZoneId, progress: (v: number) => void): Promise<void> => {
    const [steps, m] = await Promise.all([SCENERY[id]?.(), import('./modules.ts'), loadSurfaces()]);
    modules = m.MODULES;
    if (!steps || environments.has(id)) { progress(1); return; }
    progress(LOADED);
    const env = await runSteps(steps(ZONES[id]), () => (hurry > 0 ? HURRY_MS : Math.max(QUIET_MS, d.frameMs() * QUIET_SHARE)), (v) => progress(LOADED + (BUILT - LOADED) * v), () => turns.hold(id));
    environments.set(id, env);
    await d.prepare(env);
    progress(1);
  };
  const start = (id: ZoneId): Work => {
    if (!environments.has(id)) turns.take(id);
    const known = works.get(id);
    if (known) return known;
    const job: Work = { share: 0, tell: null, promise: Promise.resolve() };
    works.set(id, job);
    job.promise = load(id, (v) => { job.share = v; job.tell?.(v); }).catch((err: unknown) => { works.delete(id); throw err; });
    return job;
  };

  return {
    begin(zone) {
      // Not while somebody waits for another one.
      if (hurry > 0) return;
      // A failure is reported to whoever asks for the world; until then it may still heal.
      start(zone).promise.catch(() => {});
    },
    async ready(zone, onProgress) {
      hurry++;
      const w = start(zone);
      w.tell = onProgress;
      onProgress(w.share);
      try { await w.promise; } finally { w.tell = null; hurry--; }
    },
    environment(zone) {
      let env = environments.get(zone.id);
      if (!env && !(zone.id in SCENERY)) environments.set(zone.id, (env = createEnvironment(zone)));
      return env ?? null;
    },
    settled(zone) { if (PLAIN) for (const [id, e] of environments) if (id !== zone) { environments.delete(id); works.delete(id); e.dispose(); } },
    get modules() { return modules; },
    get hurrying() { return hurry > 0; },
    dispose() { for (const e of environments.values()) e.dispose(); environments.clear(); },
  };
}

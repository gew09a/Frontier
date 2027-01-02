import { MODELS } from '../render/materials/kitPage.ts';
import { AT_HOME, DUNGEON_IDS, HOLDS, ZONES, type ZoneDef, type ZoneId } from '@frontier/shared';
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
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { frontGround } from './frontGround.ts';
import { hallGround } from './hallGround.ts';
import { felled } from './felled.ts';
import { warYards } from './warYards.ts';
import { lineGround } from './lineGround.ts';
import { oursLine } from './oursLine.ts';
import { hauntGround } from './hauntGround.ts';
import { outposts } from './outpostGround.ts';
import { troubleGround } from './troubleGround.ts';
import type { FrontFeed, showFront } from '../render/frontline/feed.ts';
import { pitGates } from './proving.ts';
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
  /** The same for a place whose door somebody is walking towards: so quietly that he does not notice (see `quiet` below), and it can be taken back. */
  ahead(zone: ZoneId): void;
  /** He has gone away again: what was begun for him ahead, finished or not, is given back. Not the place somebody is in or is waiting for. */
  forget(zone: ZoneId): void;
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
  /** May something be built now that nobody has asked for yet? */
  spare?(): boolean;
}
/** Where the parts come from. Another place for them only in tests. */
export interface Sources { scenery: Readonly<Partial<Record<ZoneId, () => Promise<(zone: ZoneDef) => Steps<EnvironmentView>>>>>; modules(): Promise<{ MODULES: readonly CreateModule[] }>; surfaces(): Promise<unknown> }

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

/** And for the nodes of the Far Shore. */
let nodes: FrontFeed | null = null;
function showNodes(show: typeof showFront): void {
  if (nodes) return;
  const feed = nodes = show(FRONT_PLAN, frontGround.look, frontGround.wait);
  frontGround.watch((id) => { feed.changed(id); });
}

/** Milliseconds of work between two pictures while a form is on screen; more where a picture takes long anyway. */
const QUIET_MS = 6;
const QUIET_SHARE = 0.3;
/** While everyone waits for us. The scene behind stands still meanwhile, only the bar moves. */
const HURRY_MS = 60;
/** For a place ahead: this much of one picture and not a millisecond more, and if there is no time for it at all, so long until it is asked again. */
const AHEAD_MS = 6, LATER_MS = 150;
const later = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** When the next picture has been begun; in a tab nobody looks at there are none, and then after a while. */
const picture = (): Promise<void> => (typeof requestAnimationFrame === 'undefined' ? later(16) : Promise.race([new Promise<void>((r) => { requestAnimationFrame(() => { r(); }); }), later(250)]));
const GIVEN_UP = new Error('nobody is on his way there any more');
/** Shares of the progress bar. */
const LOADED = 0.12, BUILT = 0.85;

/** Big sceneries have a download of their own. The Proving Field is always there: it is behind the login form. */
const SCENERY: Readonly<Partial<Record<ZoneId, () => Promise<(zone: ZoneDef) => Steps<EnvironmentView>>>>> = {
  frontier: async () => (await import('../render/env/frontier/index.ts')).frontierSteps,
  briarvale: async () => {
    const [vale, cast, batch] = await Promise.all([import('../render/env/vale/index.ts'), MODELS ? import('../render/env/continent/foundry.ts') : null, import('../render/env/frontier/batch.ts')]);
    // Its houses are carved: half of them by a helper, while the loading screen shows.
    if (cast) batch.lent.foundry = cast.createFoundry();
    return vale.valeSteps;
  },
  ...Object.fromEntries(DUNGEON_IDS.map((id) => [id, async () => { const [hall] = await Promise.all([import('../render/env/dungeon/index.ts'), MODELS ? import('../render/env/dungeon/carved.ts').then((c) => c.loadCarved()) : null]); return hall.dungeonSteps; }])),
  proving_pit: async () => (await import('../render/env/proving/index.ts')).pitSteps(() => pitGates.shut),
  proving_field: async () => (await import('../render/env/proving/field.ts')).fieldSteps,
  continent: async () => {
    const [land, towns, war] = await Promise.all([import('../render/env/continent/index.ts'), import('../render/env/settlements/source.ts'), import('../render/env/continent/war/feed.ts')]);
    const front = AT_HOME ? null : Promise.all([import('../render/frontline/standing.ts'), import('../render/frontline/feed.ts'), import('../render/frontline/wargates.ts'), import('../render/frontline/halls.ts'), import('../render/frontline/line.ts')]);
    showTowns(towns.createSettlementScenery());
    showWar(war.showHolds);
    findStore.watch((known, resting) => { for (const r of resting) land.findBook.hush(r.id, r.ms); land.findBook.set(known); });
    const steps = await land.loadContinent();
    // Not before the land itself has come: until then the ground has some other height, and the portal hung twenty metres up in the air.
    if (front) {
      const [standing, nodes, wargates, halls, line] = await front;
      standing.showStanding();
      showNodes(nodes.showFront);
      wargates.showWargates(troubleGround);
      halls.showHalls(hallGround); halls.showHalls(warYards, 'front yards'); halls.showHalls(felled, 'felled trees');
      line.showLine(lineGround); line.showLine(outposts, 'outposts'); line.showLine(oursLine, 'our own line'); hauntGround.begin(); line.showLine(hauntGround, 'places of theirs');
    }
    return steps;
  },
};

const SOURCES: Sources = { scenery: SCENERY, modules: () => import('./modules.ts'), surfaces: loadSurfaces };

export function createWorldLoader(d: WorldLoaderDeps, from: Sources = SOURCES): WorldLoader {
  /** Kept once built: a trip through the waystone and back must not cost two loading pauses. */
  const environments = new Map<ZoneId, EnvironmentView>();
  interface Work { promise: Promise<void>; share: number; tell: ((share: number) => void) | null;
    /** Begun for somebody who may never come. As soon as he is at the door it is a work like any other. */ quiet: boolean; dropped: boolean; /** Built, but the card does not know it yet: that happens at once and is felt, so only when he goes in. */ wanted: (() => void) | null; ready: boolean }
  /** The place somebody is in. */
  let here: ZoneId | null = null;
  const works = new Map<ZoneId, Work>();
  let modules: readonly CreateModule[] = [];
  let hurry = 0;
  const turns = createTurns<ZoneId>();

  const load = async (id: ZoneId, w: Work, progress: (v: number) => void): Promise<void> => {
    const [steps, m] = await Promise.all([from.scenery[id]?.(), from.modules(), from.surfaces()]);
    modules = m.MODULES;
    // Nothing to build (the Proving Field), or built already: it is ready all the same, or whoever goes there is asked to wait for ever.
    if (!steps || environments.has(id)) { w.ready = true; progress(1); return; }
    progress(LOADED);
    const work = steps(ZONES[id]); let drawn = false, env: EnvironmentView;
    /** Quietly: one short slice for each picture, and none while there is something better to do. */
    const hold = (): Promise<void> | null => {
      if (w.dropped) throw GIVEN_UP;
      if (!w.quiet) return turns.hold(id);
      if (hurry > 0 || d.spare?.() === false) { drawn = false; return later(LATER_MS); }
      if (drawn) { drawn = false; return null; }
      drawn = true; return picture();
    };
    try { env = await runSteps(work, () => (w.quiet ? AHEAD_MS : hurry > 0 ? HURRY_MS : Math.max(QUIET_MS, d.frameMs() * QUIET_SHARE)), (v) => progress(LOADED + (BUILT - LOADED) * v), hold); } catch (err) { work.return(undefined as never); throw err; }
    environments.set(id, env);
    if (w.quiet) await new Promise<void>((go) => { w.wanted = go; });
    if (w.dropped) throw GIVEN_UP;
    await d.prepare(env);
    w.ready = true;
    progress(1);
  };
  const start = (id: ZoneId, quiet = false): Work => {
    if (!quiet && !environments.has(id)) turns.take(id);
    const known = works.get(id);
    // Somebody is at the door now: the same work goes on, only in earnest.
    if (known) { if (!quiet && known.quiet) { known.quiet = false; known.wanted?.(); } return known; }
    const job: Work = { share: 0, tell: null, promise: Promise.resolve(), quiet, dropped: false, wanted: null, ready: false };
    works.set(id, job);
    job.promise = load(id, job, (v) => { job.share = v; job.tell?.(v); }).catch((err: unknown) => { if (works.get(id) === job) works.delete(id); throw err; });
    return job;
  };

  return {
    begin(zone) {
      // Not while somebody waits for another one.
      if (hurry > 0) return;
      // A failure is reported to whoever asks for the world; until then it may still heal.
      start(zone).promise.catch(() => {});
    },
    ahead(zone) { if (!environments.has(zone) && !works.has(zone)) start(zone, true).promise.catch(() => {}); },
    forget(zone) {
      const w = works.get(zone); if (zone === here || !w || (!w.ready && !w.quiet)) return;
      w.dropped = true; w.wanted?.(); works.delete(zone);
      const env = environments.get(zone); environments.delete(zone); env?.dispose();
    },
    async ready(zone, onProgress) {
      hurry++;
      const w = start(zone);
      w.tell = onProgress;
      onProgress(w.share);
      try { await w.promise; } finally { w.tell = null; hurry--; }
    },
    environment(zone) {
      if (works.get(zone.id)?.ready === false && environments.has(zone.id)) return null;
      let env = environments.get(zone.id);
      if (!env && !(zone.id in from.scenery)) environments.set(zone.id, (env = createEnvironment(zone)));
      return env ?? null;
    },
    settled(zone) { here = zone; if (PLAIN) for (const [id, e] of environments) if (id !== zone) { environments.delete(id); works.delete(id); e.dispose(); } },
    get modules() { return modules; },
    get hurrying() { return hurry > 0; },
    dispose() { for (const e of environments.values()) e.dispose(); environments.clear(); },
  };
}

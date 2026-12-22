import { FRONTIER, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { CreateModule, EnvironmentView } from '../contracts.ts';
import { createEnvironment } from '../render/env/index.ts';
import { runSteps } from '../steps.ts';

/**
 * Everything that takes a while before somebody can play: two downloads (the HUD with sound and
 * effects, the frontier's scenery) and then a second or two of building. It starts while the player
 * is still typing a name, in slices short enough not to be felt, and hurries once they press Play.
 */
export interface WorldLoader {
  /** Begin quietly. `frontier` false: this server's players start in the Proving Field, the rest can wait until it is needed. */
  begin(frontier: boolean): void;
  /** Resolves when entering the world will not stall. Rejects when a download failed; calling again retries. */
  ready(onProgress: (share: number) => void): Promise<void>;
  /** The scenery of a zone, built on the spot if nobody had it prepared. */
  environment(zone: ZoneDef): EnvironmentView;
  readonly modules: readonly CreateModule[];
  /** Play has been pressed and there is still work to do: spend nothing on anything else. */
  readonly hurrying: boolean;
  dispose(): void;
}

export interface WorldLoaderDeps {
  /** Get the graphics card ready for a scenery nobody has seen yet. */
  prepare(env: EnvironmentView): Promise<void>;
  /** How long a picture takes at the moment, in ms. */
  frameMs(): number;
}

/** Milliseconds of work between two pictures while a form is on screen; more where a picture takes long anyway. */
const QUIET_MS = 6;
const QUIET_SHARE = 0.3;
/** While everyone waits for us. The scene behind stands still meanwhile, only the bar moves. */
const HURRY_MS = 60;
/** Shares of the progress bar. */
const LOADED = 0.12, BUILT = 0.85;

export function createWorldLoader(d: WorldLoaderDeps): WorldLoader {
  /** Kept once built: a trip through the waystone and back must not cost two loading pauses. */
  const environments = new Map<ZoneId, EnvironmentView>();
  let frontier: typeof import('../render/env/frontier/index.ts') | null = null;
  let modules: readonly CreateModule[] = [];
  let wanted = false, hurry = false, share = 0;
  let work: Promise<void> | null = null;
  let tell: ((share: number) => void) | null = null;
  const progress = (v: number) => { share = v; tell?.(v); };

  const load = async (): Promise<void> => {
    const [f, m] = await Promise.all([import('../render/env/frontier/index.ts'), import('./modules.ts')]);
    frontier = f; modules = m.MODULES;
    if (!wanted || environments.has('frontier')) { progress(1); return; }
    progress(LOADED);
    const env = await runSteps(f.frontierSteps(FRONTIER), () => (hurry ? HURRY_MS : Math.max(QUIET_MS, d.frameMs() * QUIET_SHARE)), (v) => progress(LOADED + (BUILT - LOADED) * v));
    environments.set('frontier', env);
    await d.prepare(env);
    progress(1);
  };
  const start = (): Promise<void> => (work ??= load().catch((err: unknown) => { work = null; throw err; }));

  return {
    begin(f) {
      wanted = f;
      // A failure is reported to whoever asks for the world; until then it may still heal.
      start().catch(() => {});
    },
    async ready(onProgress) {
      hurry = true;
      tell = onProgress;
      onProgress(share);
      try { await start(); } finally { tell = null; hurry = false; }
    },
    environment(zone) {
      let env = environments.get(zone.id);
      if (!env) {
        if (zone.id === 'frontier' && !frontier) throw new Error('the frontier has not been loaded');
        environments.set(zone.id, (env = zone.id === 'frontier' ? frontier!.createFrontier(zone) : createEnvironment(zone)));
      }
      return env;
    },
    get modules() { return modules; },
    get hurrying() { return hurry; },
    dispose() { for (const e of environments.values()) e.dispose(); environments.clear(); },
  };
}

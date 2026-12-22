import type { CreateModule, GameContext, GameModule } from '../contracts.ts';

/**
 * Runs the presentation plug-ins (HUD, effects, sound) so that none of them can take the game down.
 * They meet hardware we have never seen: a sound card at an unexpected rate, a driver with an
 * opinion. Whatever fails is reported and left out; a game without sound is still a game, a loading
 * screen that never goes away is not.
 */
export interface ModuleHost {
  /** Does nothing while modules are mounted. */
  mount(modules: readonly CreateModule[], ctx: GameContext): void;
  update(dt: number, nowMs: number): void;
  unmount(): void;
  readonly mounted: number;
}

export function createModuleHost(report: (what: string, err: unknown) => void): ModuleHost {
  let modules: GameModule[] = [];
  /** The last thing each module complained about: the same complaint 60 times a second helps nobody. */
  const said = new WeakMap<GameModule, string>();
  const attempt = (m: GameModule, what: string, run: () => void): void => {
    try { run(); } catch (err) {
      const text = String(err);
      if (said.get(m) === text) return;
      said.set(m, text);
      report(what, err);
    }
  };
  return {
    mount(list, ctx) {
      if (modules.length > 0) return;
      for (const create of list) {
        try { modules.push(create(ctx)); } catch (err) { report(`${create.name || 'a part of the game'} could not start and is left out`, err); }
      }
    },
    update(dt, nowMs) { for (const m of modules) attempt(m, 'a part of the game failed during a frame', () => m.update(dt, nowMs)); },
    unmount() {
      for (const m of modules) attempt(m, 'a part of the game could not be closed', () => m.dispose());
      modules = [];
    },
    get mounted() { return modules.length; },
  };
}

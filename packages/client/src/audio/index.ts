import { AT_HOME } from '@frontier/shared';
import type { CreateModule, GameModule } from '../contracts.ts';
import { useDirector } from '../render/vfx/director.ts';
import { sunkNow } from '../render/env/sunk.ts';
import { createCombatAudio } from './combat.ts';
import { createDoingSounds } from './doings.ts';
import { createGraph, type Graph } from './graph.ts';
import { createEventSounds } from './events.ts';
import { createFrontAudio } from './frontline/index.ts';
import { createLibrary } from './library.ts';
import { createMixer } from './mixer.ts';
import { createWorldAudio } from './world.ts';

const SILENT: GameModule = { update() {}, dispose() {} };

/**
 * Synthesised audio. Nothing is loaded: a worker renders the bank in the first seconds of play,
 * most needed sounds first. Without Web Audio, or with a sound card it cannot get along with, the
 * game simply runs quiet.
 */
export const createAudio: CreateModule = (ctx) => {
  let opened: AudioContext | undefined, graph: Graph;
  try {
    opened = new AudioContext({ latencyHint: 'interactive' });
    graph = createGraph(opened);
  } catch (err) {
    console.warn('no audio', err);
    void opened?.close().catch(() => {});
    return SILENT;
  }
  const context = opened;
  const library = createLibrary(context);
  // A suspended context would queue everything and play it in one clap when it wakes up.
  const mix = createMixer(graph, (name) => (context.state === 'running' ? library.take(name) : null));
  const { director, done } = useDirector(ctx);
  const combat = createCombatAudio(ctx, mix, graph, director);
  const world = createWorldAudio(ctx, mix), events = createEventSounds(ctx, mix), doings = createDoingSounds(ctx, mix);
  // The war of the second world (docs/FRONTLINE.md). In the first there is none of it.
  const front = AT_HOME ? null : createFrontAudio(ctx, mix, { warm: (name) => { library.take(name); }, duck: (amount, seconds) => { graph.duck(amount, seconds); } });

  const wake = (): void => { if (context.state === 'suspended') void context.resume().catch(() => {}); };
  const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
  for (const g of gestures) window.addEventListener(g, wake, { capture: true, passive: true });
  wake();

  return {
    update(dt, nowMs) {
      const { settings, state } = ctx, me = state.me;
      graph.setLevels(settings.master, settings.sfx);
      if (me) mix.listen(me.x, me.y + 1, me.z, ctx.camera);
      // The ears are where the lens is.
      graph.muffle(sunkNow.on ? 1 : 0);
      director.update(nowMs);
      combat.update();
      world.update(dt);
      events.update(dt);
      doings.update(dt);
      front?.update(dt);
    },
    dispose() {
      for (const g of gestures) window.removeEventListener(g, wake, { capture: true });
      combat.dispose(); world.dispose(); doings.dispose(); front?.dispose(); done(); library.dispose();
      void context.close().catch(() => {});
    },
  };
};

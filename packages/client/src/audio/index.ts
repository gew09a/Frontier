import type { CreateModule, GameModule } from '../contracts.ts';
import { useDirector } from '../render/vfx/director.ts';
import { createCombatAudio } from './combat.ts';
import { createGraph } from './graph.ts';
import { createLibrary } from './library.ts';
import { createMixer } from './mixer.ts';
import { createWorldAudio } from './world.ts';

const SILENT: GameModule = { update() {}, dispose() {} };

/**
 * Synthesised audio. Nothing is loaded: a worker renders the bank in the first seconds of play,
 * most needed sounds first. Without Web Audio the game simply runs quiet.
 */
export const createAudio: CreateModule = (ctx) => {
  let context: AudioContext;
  try { context = new AudioContext({ latencyHint: 'interactive' }); } catch (err) { console.warn('no audio', err); return SILENT; }

  const graph = createGraph(context);
  const library = createLibrary(context);
  // A suspended context would queue everything and play it in one clap when it wakes up.
  const mix = createMixer(graph, (name) => (context.state === 'running' ? library.take(name) : null));
  const { director, done } = useDirector(ctx);
  const combat = createCombatAudio(ctx, mix, graph, director);
  const world = createWorldAudio(ctx, mix);

  const wake = (): void => { if (context.state === 'suspended') void context.resume().catch(() => {}); };
  const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
  for (const g of gestures) window.addEventListener(g, wake, { capture: true, passive: true });
  wake();

  return {
    update(dt, nowMs) {
      const { settings, state } = ctx, me = state.me;
      graph.setLevels(settings.master, settings.sfx);
      if (me) mix.listen(me.x, me.y + 1, me.z, ctx.camera);
      director.update(nowMs);
      combat.update();
      world.update(dt);
    },
    dispose() {
      for (const g of gestures) window.removeEventListener(g, wake, { capture: true });
      combat.dispose(); world.dispose(); done(); library.dispose();
      void context.close().catch(() => {});
    },
  };
};

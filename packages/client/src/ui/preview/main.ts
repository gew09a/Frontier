/**
 * HUD without a server: /ui-preview.html?scene=pull
 *   scene   one of the names in scenes.ts (default "play", which runs forever)
 *   class   override the class of the scene's player
 *   hold    ms after which time stops, for screenshots (default: the scene's own; 0 = run on)
 *   calm=1  reduced flashing
 *   tip     CSS selector to hover once the scene is up
 */
import { createHud } from '../index.ts';
import { createFake } from './fake.ts';
import { paint } from './paint.ts';
import { SCENES } from './scenes.ts';

declare global { interface Window { __preview?: { frames: number; avgMs: number; maxMs: number; nodes: number }; __ready?: boolean } }

const q = new URLSearchParams(location.search);
const scene = SCENES[q.get('scene') ?? 'play'] ?? SCENES.play!;
const hold = q.has('hold') ? Number(q.get('hold')) : scene.freeze;
const fake = createFake(document.querySelector('#ui')!);

const steps: { at: number; fn: () => void }[] = [];
let clock = 0;
scene.run(fake, (ms, fn) => steps.push({ at: clock + ms, fn }), (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })));

const canvas = document.querySelector<HTMLCanvasElement>('#paint')!;
const repaint = () => { fake.camera.aspect = innerWidth / innerHeight; fake.camera.updateProjectionMatrix(); paint(canvas, fake.camera, fake.state.entities.values(), scene.ash ?? -4, fake.base); };
repaint();
addEventListener('resize', repaint);

const hud = createHud(fake.ctx);
const start = performance.now();
let last = start, frames = 0, total = 0, max = 0;
const tick = () => {
  const now = performance.now();
  clock = now - start;
  for (let i = 0; i < steps.length; i++) if (steps[i]!.at <= clock) { const s = steps.splice(i--, 1)[0]!; s.fn(); }
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  const t0 = performance.now();
  hud.update(dt, now);
  const ms = performance.now() - t0;
  frames++;
  // The first frames build the plates and are not what a fight costs.
  if (frames > 5) { total += ms; max = Math.max(max, ms); }
  window.__preview = { frames, avgMs: total / Math.max(1, frames - 5), maxMs: max, nodes: document.querySelectorAll('.hud *').length };
  if (hold > 0 && clock >= hold) {
    const tip = q.get('tip');
    if (tip) { document.querySelector(tip)?.dispatchEvent(new PointerEvent('pointerenter')); }
    for (const a of document.getAnimations()) a.pause();
    window.__ready = true;
    return;
  }
  if (hold === 0 && clock > 600) window.__ready = true;
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);

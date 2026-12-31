/**
 * HUD without a server: /ui-preview.html?scene=pull
 *   scene   one of the names in scenes.ts (default "play", which runs forever)
 *   class   override the class of the scene's player
 *   hold    ms after which time stops, for screenshots (default: the scene's own; 0 = run on)
 *   calm=1  reduced flashing
 *   icons   families of icons to lay out instead of a scene, e.g. gd,sv,ar
 *   tip     CSS selector to hover once the scene is up
 */
import { createHud } from '../index.ts';
import { createFake, type Fake } from './fake.ts';
import { showIcons } from './iconSheet.ts';
import { paint } from './paint.ts';
import { SCENES } from './scenes.ts';

declare global { interface Window { __preview?: { frames: number; avgMs: number; maxMs: number; nodes: number }; __ready?: boolean; __fake?: Fake } }

const q = new URLSearchParams(location.search);
const scene = SCENES[q.get('scene') ?? 'play'] ?? SCENES.play!;
const hold = q.has('hold') ? Number(q.get('hold')) : scene.freeze;
const fake = createFake(document.querySelector('#ui')!);

window.__fake = fake;
await scene.before?.();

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
  // One a frame: after a slow start they would otherwise all happen before the HUD has seen any of it.
  const due = steps.findIndex((s) => s.at <= clock);
  if (due >= 0) steps.splice(due, 1)[0]!.fn();
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  const t0 = performance.now();
  hud.update(dt, now);
  const ms = performance.now() - t0;
  frames++;
  // The first frames build the plates and are not what a fight costs.
  if (frames > 5) { total += ms; max = Math.max(max, ms); }
  window.__preview = { frames, avgMs: total / Math.max(1, frames - 5), maxMs: max, nodes: document.querySelectorAll('.hud *').length };
  if (hold > 0 && clock >= hold && !steps.some((s) => s.at < hold) && (scene.done?.() ?? true)) {
    const tip = q.get('tip');
    if (tip) { document.querySelector(tip)?.dispatchEvent(new PointerEvent('pointerenter')); }
    for (const a of document.getAnimations()) a.pause();
    window.__ready = true;
    return;
  }
  if (hold === 0 && clock > 600) window.__ready = true;
  requestAnimationFrame(tick);
};
// `icons=old` and `icons=new` say which drawings (icons/weathered.ts); anything else is a list of families to look at.
if (q.has('icons') && !/^(old|new)$/.test(q.get('icons')!)) { showIcons(q.get('icons')!); window.__ready = true; } else requestAnimationFrame(tick);

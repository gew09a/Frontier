import { div, oneOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

export function createPerf(ui: Ui): Part {
  const el = div('perf', ui.layers.dock);
  const ping = div('perf__v', el), fps = div('perf__v', el);
  const pingText = textOf(ping), fpsText = textOf(fps);
  const pingTone = oneOf(ping, 'is-'), fpsTone = oneOf(fps, 'is-');
  let avg = 1 / 60, next = 0;
  return {
    update(dt, now) {
      if (dt > 0) avg += (dt - avg) * 0.06;
      if (now < next) return;
      next = now + 500;
      const p = Math.round(ui.g.state.ping), f = Math.round(1 / avg);
      pingText(`${p} ms`);
      fpsText(`${f} fps`);
      pingTone(p > 220 ? 'bad' : p > 120 ? 'meh' : '');
      fpsTone(f < 25 ? 'bad' : f < 45 ? 'meh' : '');
    },
  };
}

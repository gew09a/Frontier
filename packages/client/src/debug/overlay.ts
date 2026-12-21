import type { GameDebug } from './types.ts';

export interface DebugOverlay { toggle(): void }

const REFRESH_MS = 200;
const cm = (m: number) => `${(m * 100).toFixed(2)} cm`;

/** F3: the numbers that tell whether the game feels right. Costs nothing while hidden. */
export function createDebugOverlay(root: HTMLElement, debug: GameDebug): DebugOverlay {
  const el = document.createElement('pre');
  el.className = 'debug-overlay';
  el.hidden = true;
  root.appendChild(el);
  let timer = 0;

  const refresh = () => {
    const n = debug.net, p = debug.player, t = debug.target;
    el.textContent = [
      `${debug.fps.toFixed(0)} fps  ${debug.frameMs.toFixed(1)} ms  ×${debug.pixelRatio.toFixed(2)}`,
      `${debug.drawCalls} draws  ${(debug.triangles / 1000).toFixed(1)}k tris`,
      `ping ${n.ping.toFixed(0)} ms  ±${n.jitter.toFixed(1)}  ${(n.bytesPerSec / 1024).toFixed(1)} kB/s`,
      `tick ${n.tick}  ${n.tickRate.toFixed(1)} Hz  interp ${n.interpDelay.toFixed(0)} ms (${n.bufferDepth} ahead)`,
      `recon ${cm(n.reconError.last)}  avg ${cm(n.reconError.avg)}  max ${cm(n.reconError.max)}`,
      `corrections ${n.corrections}  (${n.correctionsPerSec.toFixed(1)}/s)  unacked ${n.pendingCommands}`,
      p ? `pos ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}  yaw ${p.yaw.toFixed(2)}  ${p.state}` : 'not in world',
      t ? `target #${t.id} ${t.def} ${t.hp}/${t.maxHp}  ${t.distance.toFixed(1)} m  ${t.state}` : 'no target',
      `gcd ${debug.gcdRemaining.toFixed(0)}  cast ${debug.cast?.abil ?? '-'}  queued ${debug.queued ?? '-'}  entities ${debug.entities.length}`,
    ].join('\n');
  };

  return {
    toggle() {
      el.hidden = !el.hidden;
      clearInterval(timer);
      if (el.hidden) return;
      refresh();
      timer = window.setInterval(refresh, REFRESH_MS);
    },
  };
}

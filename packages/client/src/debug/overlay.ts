import { NODES, STRONGHOLD_NAMES, TIER_NAMES } from '@frontier/shared';
import type { GameDebug } from './types.ts';

/** `toggle` says whether it is shown now. */
export interface DebugOverlay { toggle(): boolean }

const REFRESH_MS = 200;
const cm = (m: number) => `${(m * 100).toFixed(2)} cm`;

/** One line about where I stand: what the node is, what it wants to become, and what is stopping it. */
function nodeLine(debug: GameDebug): string {
  const n = debug.node, day = debug.world ? `  day ${debug.world.day.toFixed(2)}` : '';
  if (!n) return `${debug.zone ?? '-'}  no node${day}`;
  const held = n.owner === 'ai' ? `${STRONGHOLD_NAMES[n.stronghold]} growth ${n.growth.toFixed(0)}%` : `${n.ruined ? 'Ruins' : TIER_NAMES[n.tier]} ${n.xp.toFixed(0)}/${n.need} xp ×${n.rate.toFixed(2)}  cap ${TIER_NAMES[n.cap]}${n.capBy ? ` by ${NODES[n.capBy].name}` : ''}`;
  return `${n.name} (${n.owner})  ${held}  pressure ${n.pressure.toFixed(0)}${day}`;
}

function siegeLine(debug: GameDebug): string {
  const s = debug.siege;
  if (!s) return 'no siege';
  const boss = s.boss ? `  ${s.boss.name} ${s.boss.alive ? `${(s.boss.hp * 100).toFixed(0)}%` : 'dead'}` : '';
  return `siege of ${NODES[s.node].name} by ${NODES[s.from].name}  ${s.stage}${s.outcome ? ` (${s.outcome})` : ''}  meter ${s.meter.toFixed(1)}  day ${s.days.toFixed(2)}/${s.totalDays}${boss}  damage ${debug.world?.nodes[s.node]?.damage ?? 0}`;
}

/** F3: the numbers that tell whether the game feels right. Costs nothing while hidden. */
export function createDebugOverlay(root: HTMLElement, debug: GameDebug): DebugOverlay {
  const el = document.createElement('pre');
  el.className = 'debug-overlay';
  el.hidden = true;
  root.appendChild(el);
  let timer = 0;

  const refresh = () => {
    const n = debug.net, p = debug.player, t = debug.target, c = debug.cpu, q = debug.quests;
    el.textContent = [
      `${debug.fps.toFixed(0)} fps  ${debug.frameMs.toFixed(1)} ms  ×${debug.pixelRatio.toFixed(2)}  ${debug.size.join('×')}`,
      `graphics card ${debug.cardMs > 0 ? `${debug.cardMs.toFixed(1)} ms` : 'does not say'}`,
      `${debug.drawCalls} draws  ${(debug.triangles / 1000).toFixed(1)}k tris`,
      `cpu sim ${c.sim.toFixed(1)}  actors ${c.actors.toFixed(1)}  env ${c.env.toFixed(1)}  ui+fx ${c.modules.toFixed(1)}  render ${c.render.toFixed(1)} ms`,
      `ping ${n.ping.toFixed(0)} ms  ±${n.jitter.toFixed(1)}  ${(n.bytesPerSec / 1024).toFixed(1)} kB/s`,
      `tick ${n.tick}  ${n.tickRate.toFixed(1)} Hz  interp ${n.interpDelay.toFixed(0)} ms (${n.bufferDepth} ahead)`,
      `recon ${cm(n.reconError.last)}  avg ${cm(n.reconError.avg)}  max ${cm(n.reconError.max)}`,
      `corrections ${n.corrections}  (${n.correctionsPerSec.toFixed(1)}/s)  unacked ${n.pendingCommands}`,
      p ? `pos ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}  yaw ${p.yaw.toFixed(2)}  ${p.state}` : 'not in world',
      nodeLine(debug),
      siegeLine(debug),
      `quests ${q.log.map((x) => `${x.def.id} ${x.progress}`).join(', ') || '-'}  carrying ${q.carrying ?? '-'}  F ${debug.interactId ?? '-'}`,
      t ? `target #${t.id} ${t.def} ${t.hp}/${t.maxHp}  ${t.distance.toFixed(1)} m  ${t.state}` : 'no target',
      `gcd ${debug.gcdRemaining.toFixed(0)}  cast ${debug.cast?.abil ?? '-'}  queued ${debug.queued ?? '-'}  entities ${debug.entities.length}`,
    ].join('\n');
  };

  return {
    toggle() {
      el.hidden = !el.hidden;
      clearInterval(timer);
      if (el.hidden) return false;
      refresh();
      timer = window.setInterval(refresh, REFRESH_MS);
      return true;
    },
  };
}

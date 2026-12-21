import { abilitiesForClass, type Rarity } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import { surfaceAt } from '../render/vfx/surface.ts';
import type { SoundName } from './bank.ts';
import type { Mixer, Playing } from './mixer.ts';

/** Feet, weather, rewards, buttons and my own pulse. */
export interface WorldAudio { update(dt: number): void; dispose(): void }

const RANK: Readonly<Record<Rarity, number>> = { common: 0, uncommon: 1, rare: 2, epic: 3 };
const LOOT: readonly SoundName[] = ['loot_common', 'loot_uncommon', 'loot_rare', 'loot_epic'];
const LOW_HP = 0.3;
/** Only cooldowns worth waiting for announce themselves. */
const READY_MIN_MS = 5000;
const ERROR_GAP_MS = 260;

export function createWorldAudio(ctx: GameContext, mix: Mixer): WorldAudio {
  const { state, bus } = ctx;
  const spot = { x: 0, y: 0, z: 0 };
  let wind: Playing | null = null, volcano: Playing | null = null;
  let beat = 0, lastError = -1e9;
  const cooling = new Map<string, number>();

  const offs = [
    bus.on('local:footstep', (ev) => {
      const e = state.entities.get(ev.id), me = state.me;
      if (!e) return;
      spot.x = ev.x; spot.y = ev.y; spot.z = ev.z;
      const heavy = (e.view?.radius ?? 0.5) > 0.8, own = e === me;
      const name: SoundName = heavy ? 'step_heavy' : surfaceAt(state.zone, ev.x, ev.z) === 'ash' ? 'step_ash' : 'step_grass';
      mix.play(name, { at: own ? null : spot, gain: (own ? 0.85 : 0.7) * Math.min(1, 0.45 + e.speed / 11), rate: own ? 1 : 0.96 });
    }),
    bus.on('local:jump', () => { mix.play('jump'); }),
    bus.on('local:land', (ev) => { mix.play('land', { gain: Math.min(1.2, 0.35 + ev.speed / 12) }); }),
    bus.on('respawn', (ev) => { if (ev.id === state.me?.id) mix.play('respawn'); }),
    bus.on('level', (ev) => {
      if (ev.id === state.me?.id) { mix.play('level_up'); return; }
      const e = state.entities.get(ev.id);
      if (e) { spot.x = e.x; spot.y = e.y; spot.z = e.z; mix.play('level_up', { at: spot, gain: 0.45, prio: 3 }); }
    }),
    bus.on('loot', (ev) => { let best = 0; for (const i of ev.items) best = Math.max(best, RANK[i.rarity]); if (ev.items.length) mix.play(LOOT[best]!); }),
    bus.on('local:target', (ev) => { if (ev.id !== null) mix.play('ui_target'); }),
    bus.on('local:castFail', () => { const now = performance.now(); if (now - lastError < ERROR_GAP_MS) return; lastError = now; mix.play('ui_error'); }),
  ];
  // The HUD is someone else's DOM; listening for its buttons keeps the two apart.
  const click = (e: Event): void => { if (e.target instanceof Element && e.target.closest('button, [role="button"], [role="tab"], summary')) mix.play('ui_click'); };
  ctx.uiRoot.addEventListener('pointerdown', click, true);

  const readyTicks = (): void => {
    const cls = state.classId;
    if (!cls) return;
    const now = state.serverNow();
    for (const a of abilitiesForClass(cls)) {
      if (a.cooldownMs < READY_MIN_MS) continue;
      const end = state.cooldownEnd(a.id), was = cooling.get(a.id) ?? 0;
      if (end > now) cooling.set(a.id, end);
      else if (was > 0) { cooling.set(a.id, 0); if (state.me?.state === 'combat') mix.play('ui_ready'); }
    }
  };

  const pulse = (dt: number): void => {
    const me = state.me, share = me && me.maxHp > 0 ? me.hp / me.maxHp : 1;
    if (!me || me.state === 'dead' || share > LOW_HP || share <= 0) { beat = 0; return; }
    beat -= dt;
    if (beat > 0) return;
    const fear = 1 - share / LOW_HP;
    beat = 1.02 - 0.4 * fear;
    mix.play('heartbeat', { gain: 0.6 + 0.55 * fear, rate: 1 + 0.08 * fear });
  };

  return {
    update(dt) {
      // Loops are rendered last; keep asking until they exist.
      if (!wind || wind.done) wind = mix.play('wind');
      if (!volcano || volcano.done) volcano = mix.play('volcano');
      const me = state.me;
      // The mountain is north: walking toward it, the ground starts to hum.
      if (me) volcano?.set(state.zone === 'sandbox' ? 0.55 + 0.75 * Math.min(1, Math.max(0, (12 - me.z) / 28)) : 0.5, 1);
      readyTicks();
      pulse(dt);
    },
    dispose() { for (const off of offs) off(); ctx.uiRoot.removeEventListener('pointerdown', click, true); wind?.stop(0.05); volcano?.stop(0.05); },
  };
}

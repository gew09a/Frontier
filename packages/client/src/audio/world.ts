import { AT_HOME, GOODS, THINGS, WATER_Y, abilitiesForClass, brookAt, lakeAt, type Rarity, type ThingId, type WireBarter } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import { surfaceAt } from '../render/vfx/surface.ts';
import { createAmbience } from './ambience.ts';
import { createHall } from './hall.ts';
import type { SoundName } from './bank.ts';
import { createGearAudio } from './gear.ts';
import type { Mixer } from './mixer.ts';
import type { Playing } from './mixer.ts';
import { FIELD_SOUNDS, thingSound, stepOf, wingOf } from './table.ts';

/** Feet, rewards, meals, buttons and my own pulse. The weather has its own module. */
export interface WorldAudio { update(dt: number): void; dispose(): void }

const RANK: Readonly<Record<Rarity, number>> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 3 };
const LOOT: readonly SoundName[] = ['loot_common', 'loot_uncommon', 'loot_rare', 'loot_epic'];
const LOW_HP = 0.3;
/** Only cooldowns worth waiting for announce themselves. */
const READY_MIN_MS = 5000;
const ERROR_GAP_MS = 260;
/** Of steps further away than this, one in so many milliseconds. */
const STEPS_ALL_M = 7, STEPS_EVERY_MS = 110;

/** Up to the ankles in the Lark or the lake, and not on a bridge over it. */
export function wading(at: { x: number; y: number; z: number }): boolean { const b = brookAt(at.x, at.z); return (b.d < 3 && at.y < b.y - 0.06) || (at.y < WATER_Y - 0.06 && lakeAt(at.x, at.z) < 1); }

export function createWorldAudio(ctx: GameContext, mix: Mixer): WorldAudio {
  const { state, bus } = ctx;
  const spot = { x: 0, y: 0, z: 0 };
  const ambience = createAmbience(ctx, mix), hall = createHall(ctx, mix), wearing = createGearAudio(ctx, mix);
  /** Things a tale asks for, whole or used up, as last seen. */
  const whole = new Map<number, boolean>();
  let table: WireBarter | null = null;
  let beat = 0, lastError = -1e9, nextStep = 0;
  const cooling = new Map<string, number>();
  /** What burns or hums on the ground, by its id. */
  const lying = new Map<number, { end: number; field: string; x: number; y: number; z: number; voice: Playing | null }>();

  const offs = [
    bus.on('local:footstep', (ev) => {
      const e = state.entities.get(ev.id), me = state.me;
      if (!e) return;
      // Everybody beside me is heard, of the crowd behind them one step in so many: sixty a second are no more of a crowd than ten.
      if (me && e !== me && (ev.x - me.x) ** 2 + (ev.z - me.z) ** 2 > STEPS_ALL_M ** 2) { const t = performance.now(); if (t < nextStep) return; nextStep = t + STEPS_EVERY_MS; }
      spot.x = ev.x; spot.y = ev.y; spot.z = ev.z;
      const heavy = (e.view?.radius ?? 0.5) > 0.8, own = e === me;
      const name: SoundName = (e.kind === 'enemy' ? stepOf(e.def) : e.mount ? stepOf(e.mount) : null) ?? (heavy ? 'step_heavy' : hall.wades(ev.x, ev.z) || (state.zone === 'briarvale' && wading(ev)) ? 'step_wet' : hall.step(ev.x, ev.z, e.sheet ?? 0) ?? `step_${surfaceAt(state.zone, ev.x, ev.z)}`);
      mix.play(name, { at: own ? null : spot, gain: (own ? 0.85 : 0.7) * Math.min(1, 0.45 + e.speed / 11), rate: own ? 1 : 0.96 });
    }),
    bus.on('local:wingbeat', (ev) => {
      const name = wingOf(ev.def);
      if (!name) return;
      spot.x = ev.x; spot.y = ev.y; spot.z = ev.z;
      // Great wings are slow and deep. My own mount is with me all day: quieter.
      const own = ev.id === state.me?.id, size = Math.min(3, Math.max(0.6, ev.size / 2));
      mix.play(name, { at: own ? null : spot, gain: own ? 0.55 : Math.min(1.5, 0.6 + 0.4 * size), rate: size ** -0.35 });
    }),
    bus.on('local:stroke', (ev) => {
      const own = ev.id === state.me?.id; spot.x = ev.x; spot.y = ev.y + 1; spot.z = ev.z;
      mix.play(ev.under ? 'stroke_under' : 'stroke_top', { at: own ? null : spot, gain: own ? 0.8 : 0.6 });
    }),
    bus.on('local:water', (ev) => {
      const own = ev.id === state.me?.id; spot.x = ev.x; spot.y = ev.y; spot.z = ev.z;
      const name: SoundName = ev.what === 'plunge' ? 'plunge' : ev.what === 'under' ? 'splash_leap' : ev.what === 'up' ? 'surfacing' : ev.what === 'breath' ? 'exhale' : 'stroke_top';
      mix.play(name, { at: own ? null : spot, gain: (own ? 1 : 0.75) * (ev.what === 'under' ? 0.7 : 1) });
    }),
    bus.on('local:jump', () => { mix.play('jump'); }),
    bus.on('local:crouch', (ev) => { mix.play('wear_cloth', { gain: 0.5, rate: ev.on ? 0.9 : 1.1 }); }),
    bus.on('local:land', (ev) => { mix.play('land', { gain: Math.min(1.2, 0.35 + ev.speed / 12) }); }),
    bus.on('respawn', (ev) => { if (ev.id === state.me?.id) mix.play('respawn'); }),
    bus.on('level', (ev) => {
      if (ev.id === state.me?.id) { mix.play('level_up'); return; }
      const e = state.entities.get(ev.id);
      if (e) { spot.x = e.x; spot.y = e.y; spot.z = e.z; mix.play('level_up', { at: spot, gain: 0.45, prio: 3 }); }
    }),
    bus.on('loot', (ev) => {
      let best = 0;
      for (const i of ev.items) best = Math.max(best, RANK[i.rarity]);
      if (ev.items.length) mix.play(LOOT[best]!);
      if (ev.from === 'quest') mix.play('tale_paid');
      // Money last: it is what the ear waits for.
      if (ev.goods && ev.from !== 'quest') mix.play('goods_take', { delay: ev.items.length ? 0.12 : 0 });
      if ((ev.coins ?? 0) > 0) mix.play('coin_clink', { delay: ev.from === 'quest' ? 0.5 : ev.items.length || ev.goods ? 0.14 : 0 });
    }),
    // Across the table: what is laid down, and the word that it stays so. What comes of it in the end is a 'loot'.
    bus.on('local:barter', () => {
      const was = table, now = table = state.barter;
      if (!now) return;
      if (!was || now.rev !== was.rev) mix.play(was && (now.theirs.coins !== was.theirs.coins || now.mine.coins !== was.mine.coins) ? 'coin_clink' : 'goods_take', { gain: 0.8 });
      else if ((now.theirs.locked && !was.theirs.locked) || (now.theirs.accepted && !was.theirs.accepted)) mix.play('ui_ready');
    }),
    bus.on('local:partyPing', () => { mix.play('ui_ready', { gain: 0.8 }); }),
    // Every blow where it lands; my own a little louder than those of others.
    bus.on('local:beat', (ev) => {
      const what = ev.abil.replace(/^use_(gather|craft)_/, ''), last = ev.n === 2, own = ev.id === state.me?.id;
      const name: SoundName = what === 'metal' ? last ? 'pick_last' : 'pick' : what === 'timber' ? last ? 'axe_last' : 'axe' : what === 'hide' ? 'flay' : what === 'smith' ? 'forge' : ev.abil.startsWith('use_craft_') ? 'stitch' : 'reap';
      spot.x = ev.x; spot.y = ev.y; spot.z = ev.z;
      mix.play(name, { at: spot, gain: (own ? 1 : 0.55) * (last ? 1.1 : 0.9), rate: 1 + ev.n * 0.035 });
    }),
    bus.on('crafted', (ev) => { mix.play('quench', { delay: 0.05 }); if (ev.up) mix.play('mastered', { delay: 0.75 }); }),
    bus.on('consume', (ev) => {
      const e = state.entities.get(ev.id), name: SoundName = GOODS[ev.good]?.kind === 'food' ? 'eat' : 'drink';
      if (!e) return;
      spot.x = e.x; spot.y = e.y + 1.4; spot.z = e.z;
      mix.play(name, { at: e === state.me ? null : spot, gain: e === state.me ? 1 : 0.6 });
    }),
    bus.on('learned', () => { mix.play('learned'); }),
    bus.on('first', () => { mix.play('discovered'); }),
    // The second world has a horn of its own, and somebody who answers it (frontline/).
    bus.on('horn', (ev) => { const e = state.entities.get(ev.id); if (!e || !AT_HOME) return; spot.x = e.x; spot.y = e.y + 1.6; spot.z = e.z; mix.play('horn_call', { at: e === state.me ? null : spot, gain: e === state.me ? 0.8 : 1 }); }),
    bus.on('discovered', () => { mix.play('discovered'); }),
    bus.on('nook', () => { mix.play('discovered'); }),
    bus.on('found', (ev) => { if (ev.how !== 'done') mix.play('discovered'); }),
    // A settlement near by has grown: the first bell it has, or what comes before bells.
    bus.on('local:towns', (ev) => {
      const { me } = state;
      for (const c of ev.changes) { const t = state.towns.all.get(c.id); if (me && t && c.to > (c.from ?? 0) && Math.hypot(t.x - me.x, t.z - me.z) < 900) { mix.play(c.to >= 3 ? 'far_bell' : 'discovered'); return; } }
    }),
    bus.on('local:zone', () => { whole.clear(); for (const f of lying.values()) f.voice?.stop(0.05); lying.clear(); }),
    bus.on('field', (ev) => {
      const s = FIELD_SOUNDS[ev.field];
      if (!s) return;
      const y = ctx.groundHeight(ev.x, ev.z);
      spot.x = ev.x; spot.y = y; spot.z = ev.z;
      mix.play(s.on, { at: spot });
      lying.set(ev.id, { end: ev.end, field: ev.field, x: ev.x, y, z: ev.z, voice: s.loop ? mix.play(s.loop, { at: spot, gain: 1.2 }) : null });
    }),
    bus.on('fieldStop', (ev) => { lying.get(ev.id)?.voice?.stop(0.2); lying.delete(ev.id); }),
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

  /** Whoever used it up, it is heard where it stood. */
  const things = (): void => {
    for (const e of state.entities.values()) {
      if (e.kind !== 'object' || !(e.def in THINGS)) continue;
      const now = e.state !== 'dead', before = whole.get(e.id);
      if (before === now) continue;
      whole.set(e.id, now);
      if (before !== true || now) continue;
      spot.x = e.x; spot.y = e.y + 0.5; spot.z = e.z;
      mix.play(thingSound(e.def as ThingId), { at: spot });
    }
  };

  const grounds = (): void => {
    if (lying.size === 0) return;
    const now = state.serverNow();
    for (const [id, f] of lying) {
      if (now < f.end) continue;
      f.voice?.stop(0.35);
      lying.delete(id);
      const off = FIELD_SOUNDS[f.field]!.off;
      if (!off) continue;
      spot.x = f.x; spot.y = f.y; spot.z = f.z;
      mix.play(off, { at: spot });
    }
  };

  return {
    update(dt) {
      ambience.update(dt);
      hall.update(dt);
      grounds();
      things();
      readyTicks();
      pulse(dt);
    },
    dispose() { for (const off of offs) off(); ctx.uiRoot.removeEventListener('pointerdown', click, true); ambience.dispose(); hall.dispose(); wearing.dispose(); },
  };
}

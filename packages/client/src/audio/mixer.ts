import type * as THREE from 'three';
import { BANK, soundDef, type SoundName } from './bank.ts';
import type { Graph } from './graph.ts';
import { placeSound, type Placed } from './space.ts';
import { createVoiceTable } from './voices.ts';

/** Turns "play this there" into nodes. One buffer source, one gain, a panner and (far away) a filter per voice. */
export interface PlayOptions {
  /** World position. Omit for sounds in my own head (UI, my own hurt). */
  at?: { x: number; y: number; z: number } | null;
  gain?: number;
  /** Playback speed; also pitch. */
  rate?: number;
  /** Seconds from now. */
  delay?: number;
  /** So many seconds into it already. */
  from?: number;
  /** Level a loop starts at, as `set` counts it. Without this a quiet bed would open with a blip. */
  start?: number;
  /** Raise or lower the bank's priority. */
  prio?: number;
}
export interface Playing {
  /** Fade out and free the voice. */
  stop(fade?: number): void;
  /** Glide level and pitch: loops that follow a cast bar. */
  set(gain: number, rate: number): void;
  readonly done: boolean;
}

export interface Mixer {
  play(name: SoundName, o?: PlayOptions): Playing | null;
  /** Call once per frame before playing: where I stand and which way the screen's right is. */
  listen(x: number, y: number, z: number, camera: THREE.Camera): void;
  readonly voices: number;
}

const VOICES = 30;
/** Repeats differ by take, pitch and level. Small on purpose: variety, not vibrato. */
const PITCH_SPREAD = 0.045, LEVEL_SPREAD = 0.14;

interface Slot { src: AudioBufferSourceNode; gain: GainNode; base: number; live: boolean }

export function createMixer(graph: Graph, take: (name: SoundName) => AudioBuffer | null, random: () => number = Math.random): Mixer {
  const { ctx } = graph;
  const table = createVoiceTable(VOICES), slots: (Slot | null)[] = new Array<Slot | null>(VOICES).fill(null);
  const placed: Placed = { level: 1, pan: 0, cutoff: 20_000 };
  let lx = 0, ly = 0, lz = 0, rx = 1, rz = 0;

  const fadeOut = (s: Slot, seconds: number): void => {
    if (!s.live) return;
    s.live = false;
    const t = ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setTargetAtTime(0, t, seconds / 4);
    try { s.src.stop(t + seconds + 0.02); } catch { /* already ended */ }
  };

  return {
    listen(x, y, z, camera) { lx = x; ly = y; lz = z; const m = camera.matrixWorld.elements; rx = m[0]!; rz = m[2]!; },
    get voices() { return table.active(ctx.currentTime); },
    play(name, o = {}) {
      const def = soundDef(name), buf = take(name);
      if (!buf) return null;
      const now = ctx.currentTime;
      if (o.at) placeSound(o.at.x - lx, o.at.y - ly, o.at.z - lz, rx, rz, def.reach ?? 11, placed); else { placed.level = 1; placed.pan = 0; placed.cutoff = 20_000; }
      const loop = def.loop !== undefined, spread = def.bus === 'ui' || loop ? 0 : 1;
      const rate = (o.rate ?? 1) * (1 + (random() * 2 - 1) * PITCH_SPREAD * spread);
      const level = placed.level * (o.gain ?? 1);
      const dur = loop ? 3600 : buf.duration / rate + (o.delay ?? 0);
      const grant = table.request({ name, prio: o.prio ?? def.prio, level, now, dur });
      if (!grant) return null;
      const old = slots[grant.slot];
      if (grant.stole && old) fadeOut(old, 0.03);

      const src = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
      src.buffer = buf; src.loop = loop; src.playbackRate.value = rate;
      const base = level * grant.gain * (1 - random() * LEVEL_SPREAD * spread);
      gain.gain.value = base * (o.start ?? 1);
      pan.pan.value = placed.pan;
      if (placed.cutoff < 15_000) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = placed.cutoff; lp.Q.value = 0.3; src.connect(lp).connect(gain); } else src.connect(gain);
      gain.connect(pan).connect(graph.bus(def.bus ?? 'sfx'));
      src.start(now + grant.delay + (o.delay ?? 0), o.from ?? 0);

      const slot: Slot = { src, gain, base, live: true }, index = grant.slot;
      let lastGain = o.start ?? 1, lastRate = rate;
      slots[index] = slot;
      src.onended = () => { slot.live = false; if (slots[index] === slot) { slots[index] = null; table.release(index); } pan.disconnect(); };
      return {
        get done() { return !slot.live; },
        stop(fade = 0.08) { if (slot.live) { fadeOut(slot, fade); if (slots[index] === slot) table.release(index); } },
        set(g, r) {
          // Called every frame by loops; automation is only written when it would be heard.
          if (!slot.live || (Math.abs(g - lastGain) < 0.012 && Math.abs(r - lastRate) < 0.004)) return;
          lastGain = g; lastRate = r;
          gain.gain.setTargetAtTime(base * g, ctx.currentTime, 0.04); src.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.04);
        },
      };
    },
  };
}
export const hasSound = (n: string): n is SoundName => n in BANK;

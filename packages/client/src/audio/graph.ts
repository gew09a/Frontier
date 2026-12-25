import type { BusName } from './bank.ts';
import { db, SR } from './dsp.ts';
import { mulberry32 } from '@frontier/shared';

/**
 * Mixer. Voices go into one of three buses; combat is glued by a gentle compressor and shares one
 * short room, then everything passes a limiter and a last soft ceiling. Works on a live context
 * and on an OfflineAudioContext, so the mix that is measured is the mix that is heard.
 */
export interface Graph {
  readonly ctx: BaseAudioContext;
  readonly master: GainNode;
  bus(name: BusName): GainNode;
  /** 0..1, from the settings screen. */
  setLevels(master: number, sfx: number): void;
  /** 0 in the air, 1 with the ears under water: only what is low gets through. The interface stays as it is. */
  muffle(amount: number): void;
  /** Pull the ambience down for a moment under something big. */
  duck(amount: number, seconds: number): void;
  readonly out: AudioNode;
}

/** Chrome adds make-up gain to every DynamicsCompressor and offers no switch. This undoes it. */
function makeup(threshold: number, knee: number, ratio: number): number {
  // Level the static curve gives a full-scale input, as in the Web Audio spec.
  const over = -threshold, soft = knee > 0 && over < knee ? over / 2 : Math.max(0, over - knee / 2);
  const fullRange = db(threshold + (over - soft) + soft / ratio);
  return (1 / fullRange) ** 0.6;
}
function compressor(ctx: BaseAudioContext, o: { threshold: number; knee: number; ratio: number; attack: number; release: number }): { input: AudioNode; output: AudioNode } {
  const c = ctx.createDynamicsCompressor(), g = ctx.createGain();
  c.threshold.value = o.threshold; c.knee.value = o.knee; c.ratio.value = o.ratio; c.attack.value = o.attack; c.release.value = o.release;
  g.gain.value = 1 / makeup(o.threshold, o.knee, o.ratio);
  c.connect(g);
  return { input: c, output: g };
}

/** A clearing between rocks: a few early slaps and a dark half-second tail. */
function roomImpulse(ctx: BaseAudioContext): AudioBuffer {
  // Any other buffer may have a rate of its own, but a convolver refuses one that is not the sound
  // card's (44.1 kHz here, 48 on most Windows machines). So: composed at ours, delivered at theirs.
  const rate = ctx.sampleRate, buf = ctx.createBuffer(2, Math.round(0.75 * rate), rate);
  for (let ch = 0; ch < 2; ch++) buf.getChannelData(ch).set(atRate(roomChannel(ch), SR, rate, buf.length));
  return buf;
}
function roomChannel(ch: number): Float32Array {
  const len = Math.round(0.75 * SR), d = new Float32Array(len), rnd = mulberry32(91 + ch);
  let low = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    low += ((rnd() * 2 - 1) - low) * (0.42 * Math.exp(-t * 3.2) + 0.05);
    d[i] = low * Math.exp(-t * 9.5) * Math.min(1, t * 90) * 0.5;
  }
  for (const [ms, g] of [[17 + ch * 5, 0.5], [31 - ch * 4, 0.34], [52 + ch * 7, 0.24], [79 - ch * 6, 0.15]] as const) { const i = Math.round((ms / 1000) * SR); d[i] = d[i]! + g; d[i + 1] = d[i + 1]! + g * 0.6; }
  // Unit energy, so the send level alone says how wet the mix is.
  let e = 0;
  for (const v of d) e += v * v;
  const k = 1 / Math.sqrt(e);
  for (let i = 0; i < len; i++) d[i] = d[i]! * k;
  return d;
}
/** An impulse response at another rate: same length in seconds, same loudness (more samples, each worth less). */
export function atRate(d: Float32Array, from: number, to: number, length: number): Float32Array {
  if (from === to) return d;
  const out = new Float32Array(length), step = from / to;
  for (let i = 0; i < length; i++) { const x = i * step, j = Math.floor(x), f = x - j; out[i] = ((d[j] ?? 0) * (1 - f) + (d[j + 1] ?? 0) * f) * step; }
  return out;
}

/** Everything below -3 dBFS passes untouched; above it bends and never reaches the ceiling. */
function ceilingCurve(): Float32Array<ArrayBuffer> {
  const n = 4097, c = new Float32Array(n), knee = db(-3), top = db(-0.8);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a <= knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
  return c;
}

/** Where the veil over the ears begins in the air, and under water. */
const OPEN_HZ = 20_000, UNDER_HZ = 620;

export function createGraph(ctx: BaseAudioContext): Graph {
  const gain = (v = 1): GainNode => { const g = ctx.createGain(); g.gain.value = v; return g; };
  // A centred voice loses 3 dB per side in its panner; the buses give it back.
  const master = gain(), sfx = gain(1.41), ui = gain(1.41), ambience = gain(), duckGain = gain(), sfxLevel = gain();

  const glue = compressor(ctx, { threshold: -20, knee: 10, ratio: 2.6, attack: 0.004, release: 0.16 });
  const limit = compressor(ctx, { threshold: -7, knee: 2, ratio: 20, attack: 0.001, release: 0.09 });
  const ceiling = ctx.createWaveShaper();
  ceiling.curve = ceilingCurve();
  const room = ctx.createConvolver(), send = gain(0.24);
  room.normalize = false;
  room.buffer = roomImpulse(ctx);

  sfx.connect(glue.input);
  sfx.connect(send).connect(room).connect(glue.input);
  // Two gentle filters one behind the other, wide open in the air.
  const [veilA, veilB] = [0, 1].map(() => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = OPEN_HZ; f.Q.value = 0.5; return f; }) as [BiquadFilterNode, BiquadFilterNode];
  glue.output.connect(sfxLevel).connect(veilA).connect(veilB).connect(master);
  ui.connect(master);
  ambience.connect(duckGain).connect(veilA);
  master.connect(limit.input);
  limit.output.connect(ceiling).connect(ctx.destination);

  const buses: Record<BusName, GainNode> = { sfx, ui, ambience };
  let lastMaster = -1, lastSfx = -1, veiled = 0;
  return {
    ctx, master, out: ceiling,
    bus: (n) => buses[n],
    setLevels(m, s) {
      if (m === lastMaster && s === lastSfx) return;
      // First call sets, later calls glide: dragging a slider must not click.
      const glideS = lastMaster < 0 ? 0 : 0.02;
      lastMaster = m; lastSfx = s;
      for (const [g, v] of [[master, m], [sfxLevel, s], [ambience, 0.35 + 0.65 * s]] as const) { if (glideS === 0) g.gain.value = v; else g.gain.setTargetAtTime(v, ctx.currentTime, glideS); }
    },
    muffle(amount) {
      if (amount === veiled) return;
      veiled = amount;
      const hz = Math.min(ctx.sampleRate * 0.45, OPEN_HZ * (UNDER_HZ / OPEN_HZ) ** amount);
      for (const f of [veilA, veilB]) f.frequency.setTargetAtTime(hz, ctx.currentTime, 0.05);
    },
    duck(amount, seconds) {
      const t = ctx.currentTime, g = duckGain.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(1 - amount, t, 0.015);
      g.setTargetAtTime(1, t + 0.12, seconds / 3);
    },
  };
}

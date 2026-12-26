import { mulberry32, type Rng } from '@frontier/shared/rng';

/**
 * A pocket synthesiser. Sounds are rendered once into buffers (in a worker) instead of being built
 * from live audio nodes: playback then costs one source per voice, every take is identical on every
 * machine, and the whole bank can be measured by a test without a browser.
 */
export const SR = 44_100;
const DT = 1 / SR, TAU = Math.PI * 2;

export type Curve = number | ((t: number) => number);
const at = (c: Curve, t: number): number => (typeof c === 'number' ? c : c(t));

export const db = (v: number): number => 10 ** (v / 20);
export const toDb = (v: number): number => 20 * Math.log10(Math.max(1e-9, v));

// ── Envelopes: functions of time in seconds ─────────────────────────────────────

/** Percussive: linear attack, exponential decay (time to -60 dB). */
export const perc = (attack: number, decay: number) => (t: number): number => (t < attack ? t / attack : Math.exp((-6.9 * (t - attack)) / decay));
/** Swell and fall, peaking at `peak` (share of `dur`). Whooshes. */
export const bell = (dur: number, peak = 0.45, sharp = 2) => (t: number): number => {
  const u = t / dur;
  if (u <= 0 || u >= 1) return 0;
  return (u < peak ? u / peak : (1 - u) / (1 - peak)) ** sharp;
};
/** Exponential glide from a to b, reaching it after `time`. */
export const glide = (a: number, b: number, time: number) => (t: number): number => (t >= time ? b : a * (b / a) ** (t / time));
/** Rise that ends abruptly: reversed percussion. */
export const swell = (dur: number, k = 5) => (t: number): number => (t >= dur ? 0 : Math.exp(k * (t / dur - 1)));

// ── The track being rendered ────────────────────────────────────────────────────

export interface Mode { f: number; decay: number; amp: number }

export interface Track {
  readonly data: Float32Array;
  readonly rng: Rng;
  /** Random value around `v`, ± `spread` as a share of it. */
  vary(v: number, spread: number): number;
  /** Oscillator. `shape` 0 sine, 1 triangle, 2 soft saw, 3 square-ish. */
  tone(o: { f: Curve; amp: Curve; at?: number; dur: number; shape?: 0 | 1 | 2 | 3; fm?: { ratio: number; depth: Curve } }): void;
  /** Filtered noise. `q` above 1 whistles. */
  noise(o: { amp: Curve; at?: number; dur: number; type?: 'lp' | 'hp' | 'bp'; f: Curve; q?: number }): void;
  /** Struck object: a bank of decaying partials. */
  modes(list: readonly Mode[], o: { at?: number; amp?: number; attack?: number }): void;
  /** Plucked string. `damp` 0..1: higher is duller and shorter. */
  pluck(o: { f: number; dur: number; amp: number; damp: number; at?: number }): void;
  /** Vocal tract: a buzzing source through three formants. `rough` adds the rattle of a throat. */
  voice(o: { f: Curve; amp: Curve; dur: number; at?: number; formants: readonly (readonly [number, number, number])[]; rough?: number; breath?: number }): void;
  /** Scatter small events over time. */
  scatter(n: number, from: number, to: number, fn: (t: number, i: number) => void): void;
  /** Saturate: glues layers together and adds body at low peaks. */
  drive(k: number): void;
  /** Whole-track filter. */
  filter(type: 'lp' | 'hp', f: number): void;
}

/** Two-integrator filter, stable while its cutoff is swept every sample. */
function svf(type: 'lp' | 'hp' | 'bp', q: number): (x: number, f: number) => number {
  let low = 0, band = 0;
  const damp = 1 / Math.max(0.5, q);
  return (x, f) => {
    const g = Math.tan(Math.PI * Math.min(0.45, Math.max(10, f) * DT));
    const h = 1 / (1 + g * (g + damp));
    const v3 = x - low;
    const v1 = h * (band + g * v3), v2 = low + g * v1;
    band = 2 * v1 - band; low = 2 * v2 - low;
    return type === 'lp' ? v2 : type === 'bp' ? v1 * damp : x - damp * v1 - v2;
  };
}

const osc = (shape: number, p: number): number => {
  const x = p - Math.floor(p);
  switch (shape) {
    case 1: return 1 - 4 * Math.abs(x - 0.5);
    // A few harmonics instead of a true saw: warm, and free of aliasing where it matters.
    case 2: return (Math.sin(TAU * x) + Math.sin(TAU * 2 * x) / 2 + Math.sin(TAU * 3 * x) / 3 + Math.sin(TAU * 4 * x) / 4 + Math.sin(TAU * 5 * x) / 5 + Math.sin(TAU * 6 * x) / 6) * 0.6;
    case 3: return Math.tanh(Math.sin(TAU * x) * 3.5);
    default: return Math.sin(TAU * x);
  }
};

export function track(seconds: number, seed: number): Track {
  const data = new Float32Array(Math.ceil(seconds * SR)), rng = mulberry32(seed);
  const span = (from: number, dur: number): [number, number] => [Math.max(0, Math.round(from * SR)), Math.min(data.length, Math.round((from + dur) * SR))];

  const self: Track = {
    data, rng,
    vary: (v, spread) => v * (1 + (rng() * 2 - 1) * spread),
    tone(o) {
      const [a, b] = span(o.at ?? 0, o.dur);
      let p = 0, m = 0;
      for (let i = a; i < b; i++) {
        const t = (i - a) * DT, f = at(o.f, t);
        const mod = o.fm ? Math.sin(TAU * m) * at(o.fm.depth, t) : 0;
        data[i] = data[i]! + osc(o.shape ?? 0, p + mod) * at(o.amp, t);
        p += f * DT;
        if (o.fm) m += f * o.fm.ratio * DT;
      }
    },
    noise(o) {
      const [a, b] = span(o.at ?? 0, o.dur), f = svf(o.type ?? 'bp', o.q ?? 0.8);
      for (let i = a; i < b; i++) { const t = (i - a) * DT; data[i] = data[i]! + f(rng() * 2 - 1, at(o.f, t)) * at(o.amp, t); }
    },
    modes(list, o) {
      const attack = o.attack ?? 0.0008;
      for (const m of list) {
        const [a, b] = span(o.at ?? 0, m.decay * 1.15), w = TAU * m.f * DT, ph = rng() * 0.6;
        if (m.f > SR * 0.45) continue;
        // Recurrence instead of sin(): a clang has twenty partials and long tails.
        const k = Math.exp((-6.9 * DT) / m.decay), c = 2 * Math.cos(w);
        let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w), e = m.amp * (o.amp ?? 1);
        for (let i = a; i < b; i++) {
          const y = c * y1 - y2; y2 = y1; y1 = y;
          const n = i - a;
          data[i] = data[i]! + y * e * Math.min(1, (n * DT) / attack);
          e *= k;
        }
      }
    },
    pluck(o) {
      const n = Math.max(2, Math.round(SR / o.f)), line = new Float32Array(n), [a, b] = span(o.at ?? 0, o.dur);
      for (let i = 0; i < n; i++) line[i] = rng() * 2 - 1;
      let last = 0, j = 0;
      const mix = 0.5 + 0.45 * (1 - o.damp), loss = 0.999 - o.damp * 0.06;
      for (let i = a; i < b; i++) {
        const x = line[j]!;
        last = (x * mix + last * (1 - mix)) * loss;
        line[j] = last;
        data[i] = data[i]! + x * o.amp;
        j = (j + 1) % n;
      }
    },
    voice(o) {
      const [a, b] = span(o.at ?? 0, o.dur), bank = o.formants.map(([f, q, g]) => ({ run: svf('bp', q), f, g }));
      const rough = o.rough ?? 0, breath = o.breath ?? 0.08;
      let p = 0, jitter = 0, rattle = 1;
      for (let i = a; i < b; i++) {
        const t = (i - a) * DT;
        // Cycle-to-cycle irregularity is what separates a throat from an oscillator.
        const before = Math.floor(p);
        p += at(o.f, t) * (1 + jitter) * DT;
        if (Math.floor(p) !== before) { jitter = (rng() * 2 - 1) * 0.09 * rough; rattle = 1 - rough * rng() * 0.75; }
        const x = p - Math.floor(p), pulse = (x < 0.32 ? Math.sin((Math.PI * x) / 0.32) ** 2 : 0) * 2 - 0.42;
        const src = (pulse * rattle + (rng() * 2 - 1) * breath) * at(o.amp, t);
        let y = 0;
        for (const f of bank) y += f.run(src, f.f) * f.g;
        data[i] = data[i]! + y;
      }
    },
    scatter(n, from, to, fn) { for (let i = 0; i < n; i++) fn(from + (to - from) * rng(), i); },
    drive(k) { const g = 1 / Math.tanh(k); let peak = 1e-6; for (const v of data) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < data.length; i++) data[i] = Math.tanh((data[i]! / peak) * k) * g; },
    filter(type, f) { const run = svf(type, 0.71); for (let i = 0; i < data.length; i++) data[i] = run(data[i]!, f); },
  };
  return self;
}

/** Partials of a struck plate or bar. `spread` detunes each take, `bright` tilts energy upward. */
export function plate(t: Track, f: number, decay: number, ratios: readonly number[], bright = 0.7): Mode[] {
  return ratios.map((r, i) => ({ f: t.vary(f * r, 0.012), decay: (decay * (0.7 + 0.6 * t.rng())) / (1 + i * 0.32), amp: bright ** i * (0.7 + 0.6 * t.rng()) }));
}
/** Dense, inharmonic: shields and big blades. */
export const SHIELD = [1, 1.52, 1.93, 2.41, 2.74, 3.36, 4.07, 4.93, 5.88, 7.1];
/** Sparse and high: glass, ice, small blades. */
export const GLASS = [1, 2.32, 3.76, 5.18, 6.72];
export const BELL = [0.5, 1, 1.19, 1.5, 2, 2.74, 3];

export interface Measure { peakDb: number; rmsDb: number; /** Loudest 60 ms through a K-style weighting: how loud it feels, not how tall it is. */ loudDb: number; seconds: number; centroidHz: number; dc: number }

/** Remove DC, trim silence, fade the last few ms, set the peak. Loops keep their ends untouched. */
export function finish(data: Float32Array, peakDb: number, loop: boolean): Float32Array {
  let mean = 0;
  for (const v of data) mean += v;
  mean /= data.length;
  let peak = 1e-9;
  for (let i = 0; i < data.length; i++) { data[i] = data[i]! - mean; peak = Math.max(peak, Math.abs(data[i]!)); }
  const g = db(peakDb) / peak;
  let end = data.length;
  if (!loop) { const floor = peak * 0.0012; while (end > 64 && Math.abs(data[end - 1]!) < floor) end--; }
  const out = data.slice(0, end), fade = Math.min(180, out.length >> 2);
  for (let i = 0; i < out.length; i++) out[i] = out[i]! * g;
  if (!loop) for (let i = 0; i < fade; i++) out[out.length - 1 - i] = out[out.length - 1 - i]! * (i / fade);
  return out;
}

/** Fold the tail over the head so the seam is inaudible. */
export function seamless(data: Float32Array, overlap: number): Float32Array {
  const n = Math.round(overlap * SR), len = data.length - n, out = data.slice(0, len);
  for (let i = 0; i < n; i++) { const k = i / n; out[i] = data[i]! * Math.sin((k * Math.PI) / 2) + data[len + i]! * Math.cos((k * Math.PI) / 2); }
  return out;
}

/** Peak, loudness, length and brightness. The centroid uses zero-padded DFT bins on a log grid: rough, but it ranks sounds. */
export function measure(data: Float32Array): Measure {
  let peak = 0, sum = 0, dc = 0;
  for (const v of data) { peak = Math.max(peak, Math.abs(v)); sum += v * v; dc += v; }
  const n = Math.min(4096, data.length);
  let start = 0, best = 0, acc = 0;
  // Analyse the loudest window: tails would drag every sound toward its own reverb.
  for (let i = 0; i < data.length; i++) { acc += data[i]! ** 2; if (i >= n) acc -= data[i - n]! ** 2; if (acc > best) { best = acc; start = Math.max(0, i - n + 1); } }
  const hp = svf('hp', 0.6), shelf = svf('hp', 0.7), win = Math.round(0.06 * SR);
  let run = 0, loud = 0;
  const weighted = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const x = hp(data[i]!, 110), y = x + 0.58 * shelf(x, 1700);
    weighted[i] = y; run += y * y;
    if (i >= win) run -= weighted[i - win]! ** 2;
    loud = Math.max(loud, run);
  }
  let num = 0, den = 0;
  for (let f = 40; f < 16_000; f *= 1.0595) {
    const w = TAU * f * DT;
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) { const x = (data[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((TAU * i) / n)); re += x * Math.cos(w * i); im += x * Math.sin(w * i); }
    const e = (re * re + im * im) * f;
    num += e * f; den += e;
  }
  return { peakDb: toDb(peak), rmsDb: toDb(Math.sqrt(sum / Math.max(1, data.length))), loudDb: toDb(Math.sqrt(loud / win)), seconds: data.length / SR, centroidHz: den > 0 ? num / den : 0, dc: dc / Math.max(1, data.length) };
}

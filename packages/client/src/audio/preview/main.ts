import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { useDirector } from '../../render/vfx/director.ts';
import { SCENARIOS } from '../../render/vfx/preview/scenarios.ts';
import { createFakeWorld } from '../../render/vfx/preview/world.ts';
import { renderTake, SOUND_NAMES, soundDef, type SoundName } from '../bank.ts';
import { createCombatAudio } from '../combat.ts';
import { measure, SR, toDb, type Measure } from '../dsp.ts';
import { createGraph } from '../graph.ts';
import { createMixer, type Mixer } from '../mixer.ts';
import { createWorldAudio } from '../world.ts';
import { WAR_SCENE_S, warBench } from '../frontline/bench.ts';

/**
 * Dev-only audio bench. Renders through the real mixer on an OfflineAudioContext, measures and draws.
 *   ?mode=bank[&names=slam,crit]   every sound alone, waveform over spectrogram
 *   ?mode=mix                      ten different hits on the same instant, twice, over ambience and casts
 *   ?mode=fight[&fx=brawl]         a scripted fight from the VFX preview, through the real event mapping
 *   ?world=frontline&mode=war&scene=wave[&fight=1]   the war of the second world (frontline/bench.ts); what comes out lies in __pcm
 * Add &master=1 to measure without the default 80 % master.
 */
const q = new URLSearchParams(location.search);
const canvas = document.querySelector<HTMLCanvasElement>('#c')!, g = canvas.getContext('2d')!;
const buffers = new Map<string, AudioBuffer>();
const MASTER = Number(q.get('master') ?? 0.8);

/** Offline library: takes are rendered on demand and picked with a seed, so runs can be compared. */
function offlineTake(ctx: BaseAudioContext, rnd: () => number): (n: SoundName) => AudioBuffer {
  return (n) => {
    const take = Math.floor(rnd() * soundDef(n).takes), key = `${n}:${take}`;
    let b = buffers.get(key);
    if (!b) { const d = renderTake(n, take); b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); buffers.set(key, b); }
    return b;
  };
}

/** Run `step(t)` at 60 Hz of audio time while rendering, exactly as the frame loop would. */
async function render(seconds: number, build: (ctx: OfflineAudioContext) => (t: number, dt: number) => void): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.round(seconds * SR), SR), step = build(ctx);
  const frames = Math.floor(seconds * 60) - 1;
  const at = (i: number): void => {
    void ctx.suspend(Math.max(128 / SR, i / 60)).then(() => { step(i / 60, 1 / 60); if (i + 1 < frames) at(i + 1); void ctx.resume(); });
  };
  at(0);
  return ctx.startRendering();
}
const mono = (b: AudioBuffer): Float32Array => { const l = b.getChannelData(0), r = b.getChannelData(1), o = new Float32Array(l.length); for (let i = 0; i < o.length; i++) o[i] = (l[i]! + r[i]!) / 2; return o; };
const peakOf = (b: AudioBuffer): number => { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) p = Math.max(p, Math.abs(v)); return p; };

// ── Drawing ─────────────────────────────────────────────────────────────────────

function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(ang * k), s = Math.sin(ang * k), a = i + k, b = a + len / 2;
      const x = re[b]! * c - im[b]! * s, y = re[b]! * s + im[b]! * c;
      re[b] = re[a]! - x; im[b] = im[a]! - y; re[a] = re[a]! + x; im[a] = im[a]! + y;
    }
  }
}
/** Waveform (±`full`) above a log-frequency spectrogram, 40 Hz to 16 kHz, 70 dB deep. */
function draw(d: Float32Array, x: number, y: number, w: number, h: number, label: string, full: number): void {
  const wave = Math.round(h * 0.34), spec = h - wave - 16;
  g.fillStyle = '#1d212c'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#3a4152'; g.beginPath(); g.moveTo(x, y + 14 + wave / 2); g.lineTo(x + w, y + 14 + wave / 2); g.stroke();
  g.fillStyle = '#ffb35c';
  for (let i = 0; i < w; i++) {
    let lo = 0, hi = 0;
    for (let k = Math.floor((i / w) * d.length); k < Math.floor(((i + 1) / w) * d.length); k++) { lo = Math.min(lo, d[k]!); hi = Math.max(hi, d[k]!); }
    const s = wave / 2 / full;
    g.fillRect(x + i, y + 14 + wave / 2 - hi * s, 1, Math.max(1, (hi - lo) * s));
  }
  const n = 2048, img = g.createImageData(w, spec);
  for (let i = 0; i < w; i++) {
    const re = new Float32Array(n), im = new Float32Array(n), c = Math.floor((i / w) * d.length) - n / 2;
    for (let k = 0; k < n; k++) re[k] = (d[c + k] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / n));
    fft(re, im);
    for (let j = 0; j < spec; j++) {
      const f = 40 * (16_000 / 40) ** (1 - j / spec), b = Math.round((f / SR) * n);
      const v = Math.min(1, Math.max(0, (toDb(Math.hypot(re[b]!, im[b]!) / (n / 4)) + 88) / 70)), o = (j * w + i) * 4;
      img.data[o] = 255 * Math.min(1, v * 2); img.data[o + 1] = 255 * v ** 1.8; img.data[o + 2] = 90 * (1 - v) * Math.min(1, v * 5) + 40 * v; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, x, y + 16 + wave);
  g.fillStyle = '#e8e2d2'; g.font = '600 11px system-ui, sans-serif'; g.fillText(label, x + 4, y + 11);
}

// ── Modes ───────────────────────────────────────────────────────────────────────

const report: Record<string, unknown> = {};
const short = (m: Measure): Record<string, number> => ({ peakDb: +m.peakDb.toFixed(1), rmsDb: +m.rmsDb.toFixed(1), loudDb: +m.loudDb.toFixed(1), seconds: +m.seconds.toFixed(2), centroidHz: Math.round(m.centroidHz) });

async function bank(): Promise<void> {
  const names = (q.get('names')?.split(',') as SoundName[] | undefined) ?? SOUND_NAMES;
  const cols = 8, w = 220, h = 150;
  canvas.width = cols * (w + 6); canvas.height = Math.ceil(names.length / cols) * (h + 6);
  for (const [i, n] of names.entries()) {
    const d = renderTake(n, 0), m = measure(d);
    // Through the whole chain, alone: what the player's speakers get.
    let started = false;
    // Half a second of lead: Chrome's compressors open from zero gain, and live they have long been running.
    const out = await render(Math.min(4, m.seconds + 1), (ctx) => {
      const graph = createGraph(ctx), mix = createMixer(graph, offlineTake(ctx, () => 0), () => 0.5);
      graph.setLevels(MASTER, 1);
      return (t) => { if (!started && t >= 0.5) { started = true; mix.play(n); } };
    });
    report[n] = { ...short(m), outPeakDb: +toDb(peakOf(out)).toFixed(1) };
    draw(d, (i % cols) * (w + 6), Math.floor(i / cols) * (h + 6), w, h, `${n}  ${m.peakDb.toFixed(0)} dB  ${m.seconds.toFixed(2)} s`, 10 ** (soundDef(n).peak / 20));
  }
}

function judge(b: AudioBuffer, sampleVoices: number): void {
  const d = mono(b), m = measure(d), peak = peakOf(b);
  let clipped = 0;
  for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) if (Math.abs(v) > 0.98) clipped++;
  // Loudness over time: a mix that pumps shows up as holes here.
  const win = Math.round(0.4 * SR), st: number[] = [];
  for (let i = 0; i + win < d.length; i += win) { let s = 0; for (let k = 0; k < win; k++) s += d[i + k]! ** 2; st.push(+toDb(Math.sqrt(s / win)).toFixed(1)); }
  Object.assign(report, { ...short(m), stereoPeakDb: +toDb(peak).toFixed(2), clippedSamples: clipped, maxVoices: sampleVoices, shortTermDb: st });
  canvas.width = 1400; canvas.height = 460;
  draw(d, 0, 0, 1400, 460, `peak ${toDb(peak).toFixed(1)} dBFS   rms ${m.rmsDb.toFixed(1)}   ${b.duration.toFixed(1)} s`, 1);
}

async function mix(): Promise<void> {
  const HITS: SoundName[] = ['hit_armor', 'hit_flesh', 'hit_stone', 'hit_heavy', 'shield_slam', 'arrow_heavy', 'fire_hit', 'arcane_hit', 'shadow_hit', 'crit', 'hurt', 'slam'];
  let voices = 0;
  const out = await render(5, (ctx) => {
    const rnd = mulberry32(4), graph = createGraph(ctx), m: Mixer = createMixer(graph, offlineTake(ctx, rnd), rnd);
    graph.setLevels(MASTER, 1);
    let next = 0;
    return (t) => {
      if (next === 0) { next = 1; m.play('wind'); m.play('volcano'); m.play('fire_cast'); m.play('dread_charge'); m.play('shadow_cast'); }
      // Two pile-ups of twelve, then a second of steady trading at ten blows a second.
      if ((next === 1 && t >= 1) || (next === 2 && t >= 2)) { next++; for (const h of HITS) m.play(h); }
      if (next >= 3 && t >= 3 && t >= 3 + (next - 3) * 0.1 && t < 4.3) m.play(HITS[next++ % HITS.length]!);
      voices = Math.max(voices, m.voices);
    };
  });
  judge(out, voices);
}

async function fight(): Promise<void> {
  const sc = SCENARIOS[q.get('fx') ?? 'brawl']!, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 900);
  const world = createFakeWorld(scene, camera);
  sc.run(world, { ash: false, crit: q.has('crit') });
  world.frame(sc.yaw ?? 0, sc.pitch, sc.zoom);
  const seconds = sc.times.at(-1)! + 1.2;
  let voices = 0;
  const heard: Record<string, number> = {};
  const out = await render(seconds, (ctx) => {
    const rnd = mulberry32(9), graph = createGraph(ctx), take = offlineTake(ctx, rnd);
    const m = createMixer(graph, (n) => { heard[n] = (heard[n] ?? 0) + 1; return take(n); }, rnd);
    graph.setLevels(MASTER, 1);
    const { director } = useDirector(world.ctx), combat = createCombatAudio(world.ctx, m, graph, director), ambient = createWorldAudio(world.ctx, m);
    const me = world.hero;
    const module = { update(dt: number, now: number) { m.listen(me.x, me.y + 1, me.z, camera); director.update(now); combat.update(); ambient.update(dt); }, dispose() {} };
    return (t) => { world.step(module, t); voices = Math.max(voices, m.voices); };
  });
  report.heard = heard;
  judge(out, voices);
}

async function war(): Promise<void> {
  const name = q.get('scene') ?? 'wave'; let voices = 0;
  const out = await render(WAR_SCENE_S(name), (ctx) => {
    const rnd = mulberry32(5), graph = createGraph(ctx), m = createMixer(graph, offlineTake(ctx, rnd), rnd), camera = new THREE.PerspectiveCamera();
    graph.setLevels(MASTER, 1);
    const bench = warBench(name, m, { fight: q.has('fight'), random: rnd, duck: (a, s) => { graph.duck(a, s); } });
    report.heard = bench.heard;
    return (t, dt) => { m.listen(bench.me.x, bench.me.y + 1, bench.me.z, camera); bench.step(t, dt); voices = Math.max(voices, m.voices); };
  });
  judge(out, voices);
  Object.assign(window, { __pcm: [0, 1].map((c) => { const d = out.getChannelData(c), b = new Int16Array(d.length); for (let i = 0; i < d.length; i++) b[i] = Math.round(Math.max(-1, Math.min(1, d[i]!)) * 32767); let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }) });
}

const mode = q.get('mode') ?? 'bank';
await (mode === 'mix' ? mix() : mode === 'war' ? war() : mode === 'fight' ? fight() : bank());
Object.assign(window, { __preview: report, __ready: true });

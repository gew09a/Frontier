import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import { ArcStyle, createArcs, ARC_TRIANGLES, type Arcs } from './arcs.ts';
import { createDecals, DecalStyle, DECAL_TRIANGLES, type Decals, type DecalStyleName } from './decals.ts';
import { clamp01, ease, lerp, type EaseName } from './ease.ts';
import { createFrames, type Frames, type ResolveAnchor } from './frames.ts';
import { createGlyphs, Glyph, type Glyphs } from './glyphs.ts';
import { createParticles, type BurstAt, type BurstSpec, type Particles, type Range } from './particles.ts';
import { RAMP_ID, type RampName } from './ramps.ts';
import { createSolids, type Solids } from './solids.ts';

/** Effects are lists of layers. Everything below is data; no effect has code of its own. */
interface Timed { /** Delay in ms. */ at?: number }
interface Look { ramp: RampName; stage?: Range; ms: number; ease?: EaseName }

export interface BurstLayer extends Timed, BurstSpec { k: 'burst' }
export interface ArcLayer extends Timed, Look {
  k: 'arc'; style: keyof typeof ArcStyle;
  /** Outer radius and band width, start → end. */
  r: Range; width: Range;
  /** slash: head travels from → to. crescent: total span, centred ahead. ring: a fixed section, default all round. */
  span?: Range;
  /** `flat` lies in the ground plane facing `yaw`; `wall` stands across the blow. Angles tip it further. */
  plane?: 'flat' | 'wall'; pitch?: number; roll?: number;
  /** Height above the origin, and distance travelled along the blow (in units of the reach with `toTarget`). */
  y?: number; slide?: Range; toTarget?: boolean;
  /** Raises the outer edge: gives a shock front a slope to catch the light. */
  lift?: number;
  /** Fraction of the life after which it starts to break up. */
  hold?: number;
}
export interface GlyphLayer extends Timed, Look {
  k: 'glyph'; glyph: 'star' | 'halo' | 'ring' | 'glint';
  size: Range; aspect?: number; y?: number; alpha?: number; add?: number; hold?: number; spin?: number; rot?: number; follow?: boolean;
  /** A bright full-body flash: shrunk and dimmed when the player asked for less flashing. */
  flash?: boolean;
}
export interface LineLayer extends Timed, Look {
  k: 'line'; glyph: 'streak' | 'shaft'; axis: 'up' | 'along' | 'back' | 'to';
  /** Metres, or units of the reach with `toTarget`. */
  len: Range; toTarget?: boolean; width: Range; y?: number; alpha?: number; add?: number; hold?: number; follow?: boolean;
}
export interface DecalLayer extends Timed, Look {
  k: 'decal'; style: DecalStyleName; r: Range; width?: number; p2?: number; alpha?: number; add?: number; hold?: number;
  /** Runs 0 → 1 over this fraction of the life. */
  sweep?: number;
  /** Starts hot and cools within this fraction of the life. */
  hot?: number;
  /** Reaches its final radius within this fraction of the life, then stands. */
  grow?: number;
}
export interface ShakeLayer extends Timed { k: 'shake'; amount: number }
export type Layer = BurstLayer | ArcLayer | GlyphLayer | LineLayer | DecalLayer | ShakeLayer;
export type Seq = readonly Layer[];

export interface PlayAt extends BurstAt {
  yaw: number;
  /** Mirrors slashes (-1), so repeated swings alternate with the animation. */
  flip: number;
  /** Distance to the target in metres, for layers that bridge the gap. */
  reach: number;
  /** Size of stars, glints and rings alone. Below 1 on a struck body: the flash marks the blow, it must not cover who took it. */
  bloom: number;
}

export interface Stage {
  readonly object: THREE.Group;
  readonly solids: Solids; readonly arcs: Arcs; readonly glyphs: Glyphs; readonly decals: Decals;
  readonly particles: Particles; readonly frames: Frames;
  /** Mutable scratch record for play(); its fields are copied, never kept. */
  readonly at: PlayAt;
  /** Reset the scratch record to neutral values at a point. */
  aim(x: number, y: number, z: number): PlayAt;
  play(seq: Seq, at: PlayAt): void;
  /** Persistent things may draw between begin (dt applied) and end (upload). */
  update(dt: number, eye: THREE.Quaternion): void;
  flush(): void;
  readonly stats: { drawCalls: number; triangles: number; particles: number };
  clear(): void;
  dispose(): void;
}

export interface StageDeps {
  groundHeight(x: number, z: number): number;
  resolve: ResolveAnchor;
  shake(amount: number, x: number, z: number): void;
  calm(): boolean;
  /** Colour of the dust at a place. */
  dust(x: number, z: number): RampName;
  rng: Rng;
}

interface Track { layer: Layer | null; age: number; at: PlayAt; slot: number; seed: number; rot: number }
const newAt = (): PlayAt => ({ bloom: 1, matter: 1, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, yaw: 0, flip: 1, reach: 1, scale: 1, amount: 1, height: 1.8, radius: 0.5, frame: 0, dust: RAMP_ID.haze });
const TRACKS = 150, WAITING = 110;
/** Of every pool this much is for strangers; the rest waits for what is mine. */
const THEIRS = 0.65;
/** What is left out first of an effect that matters this little: marks on the ground, a shaking camera, everything that comes after the first moment. */
const DECAL_FROM = 0.3, SHAKE_FROM = 0.5, AFTER_FROM = 0.22, BURST_FROM = 0.1;

export function createStage(d: StageDeps): Stage {
  const object = new THREE.Group();
  object.name = 'vfx';
  const solids = createSolids(), arcs = createArcs(), glyphs = createGlyphs(), decals = createDecals(d.groundHeight), particles = createParticles(d.groundHeight);
  object.add(solids.object, arcs.object, glyphs.object, decals.object);
  const scratch = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), dir = new THREE.Vector3();
  const frames = createFrames(d.resolve, scratch);
  const pool = (n: number): Track[] => Array.from({ length: n }, () => ({ layer: null, age: 0, at: newAt(), slot: -1, seed: 0, rot: 0 }));
  const live = pool(TRACKS), waiting = pool(WAITING);
  const at = newAt();
  const stats = { drawCalls: 0, triangles: 0, particles: 0 };

  const slotIn = (list: Track[], matter: number): Track | null => { const n = matter < 1 ? list.length * THEIRS : list.length; for (let i = 0; i < n; i++) if (!list[i]!.layer) return list[i]!; return null; };
  const leftOut = (l: Layer, m: number): boolean => m < (l.k === 'decal' ? DECAL_FROM : l.k === 'shake' ? SHAKE_FROM : l.at ? AFTER_FROM : l.k === 'burst' ? BURST_FROM : 0);

  const start = (layer: Layer, a: PlayAt): void => {
    if (layer.k === 'shake') { d.shake(layer.amount * a.scale, a.x, a.z); return; }
    if (layer.k === 'burst') {
      const { frame, amount } = a;
      a.amount *= 0.3 + 0.7 * a.matter;
      if (!layer.follow && frame > 0) {
        // Left behind in the world: take the frame's position now.
        a.x = frames.data[frame * 3]!; a.y = frames.data[frame * 3 + 1]!; a.z = frames.data[frame * 3 + 2]!; a.frame = 0;
      }
      particles.burst(layer, a, d.rng);
      a.frame = frame; a.amount = amount;
      return;
    }
    const t = slotIn(live, a.matter);
    if (!t) return;
    if (layer.k === 'decal') {
      t.slot = decals.claim();
      if (t.slot < 0) return;
      const r = Math.max(layer.r[0], layer.r[1]) * a.scale + 0.15;
      // Only blade marks care about direction, but turning the patch keeps noise from repeating.
      decals.settle(t.slot, a.x, a.z, a.yaw, r, r, 0);
    }
    t.layer = layer; t.age = 0;
    Object.assign(t.at, a);
    t.seed = Math.floor(d.rng() * 97); t.rot = d.rng() * Math.PI * 2;
  };

  const end = (t: Track): void => { decals.release(t.slot); t.slot = -1; t.layer = null; };

  const drawArc = (l: ArcLayer, t: Track, p: number): void => {
    const a = t.at, k = a.scale, m = ease(l.ease, p);
    const hold = l.hold ?? 0.45, erode = clamp01((p - hold) / (1 - hold));
    const slide = l.slide ? lerp(l.slide[0], l.slide[1], m) * (l.toTarget ? a.reach : k) : 0;
    if (l.plane === 'wall') { dir.set(a.dx, a.dy, a.dz); q.setFromUnitVectors(UP, dir); }
    else { e.set(l.pitch ?? 0, a.yaw, (l.roll ?? 0) * a.flip); q.setFromEuler(e); }
    if (l.plane === 'wall' && l.roll) { q2.setFromAxisAngle(dir, l.roll); q.premultiply(q2); }
    let tail = 0, head = Math.PI * 2;
    if (l.style === 'slash') {
      const [s0, s1] = l.span ?? [-1.4, 1.4];
      // The head covers the arc in the first half of the life; the tail then runs after it.
      head = lerp(s0, s1, ease('out', clamp01(p / 0.5))) * a.flip;
      tail = lerp(s0, s1, ease('in', clamp01((p - 0.12) / 0.88)) * 0.9) * a.flip;
    } else if (l.style === 'crescent') { const s = (l.span?.[1] ?? 1.8) / 2; tail = -s; head = s; }
    else if (l.span) { tail = l.span[0]; head = l.span[1]; }
    const sh = shade(l, p);
    arcs.put(a.x + a.dx * slide, a.y + (l.y ?? 0) * k + a.dy * slide, a.z + a.dz * slide, q, lerp(l.r[0], l.r[1], m) * k, lerp(l.width[0], l.width[1], m) * k, tail, head, RAMP_ID[l.ramp], sh, erode, (l.lift ?? 0) * k, ArcStyle[l.style], t.seed);
  };
  const shade = (l: Look, p: number): number => (l.stage ? lerp(l.stage[0], l.stage[1], p) : 0);

  const rampOf = (l: Look, a: PlayAt): number => (l.ramp === 'haze' ? a.dust : RAMP_ID[l.ramp]);

  const drawTrack = (t: Track, p: number): void => {
    const l = t.layer!, a = t.at, k = a.scale;
    if (l.k === 'arc') { drawArc(l, t, p); return; }
    if (l.k === 'decal') {
      const m = ease(l.ease, l.grow ? clamp01(p / l.grow) : p), hold = l.hold ?? 0.5;
      decals.put(t.slot, DecalStyle[l.style], lerp(l.r[0], l.r[1], m) * k, l.width ?? 0.5, (l.p2 ?? 0) + t.age * 0.35, rampOf(l, a), shade(l, p),
        l.sweep ? ease('out', clamp01(p / l.sweep)) : 1, clamp01((p - hold) / (1 - hold)), l.hot ? 1 - clamp01(p / l.hot) : 0, l.alpha ?? 1, t.seed, l.add ?? 0);
      return;
    }
    if (l.k !== 'glyph' && l.k !== 'line') return;
    const m = ease(l.ease, p), hold = l.hold ?? 0.35, erode = clamp01((p - hold) / (1 - hold)), quiet = 0.55 + 0.45 * a.matter;
    let x = a.x, y = a.y, z = a.z;
    if (l.follow && a.frame > 0) { x = frames.data[a.frame * 3]!; y = frames.data[a.frame * 3 + 1]!; z = frames.data[a.frame * 3 + 2]!; }
    y += (l.y ?? 0) * k;
    if (l.k === 'line') {
      const len = lerp(l.len[0], l.len[1], m) * (l.toTarget ? a.reach : k), w = lerp(l.width[0], l.width[1], m) * k;
      if (l.axis === 'up') glyphs.line(Glyph[l.glyph], x, y, z, 0, len, 0, w, RAMP_ID[l.ramp], shade(l, p), erode, (l.alpha ?? 1) * quiet, l.add ?? 0.4, t.seed);
      else if (l.axis === 'to') glyphs.line(Glyph[l.glyph], x, y, z, a.dx * len, a.dy * len, a.dz * len, w, RAMP_ID[l.ramp], shade(l, p), erode, (l.alpha ?? 1) * quiet, l.add ?? 0.3, t.seed);
      else {
        // Other streaks end at the origin (the head), so they point at what they did.
        const s = l.axis === 'along' ? 1 : -1;
        glyphs.line(Glyph[l.glyph], x - a.dx * len * s, y - a.dy * len * s, z - a.dz * len * s, a.dx * len * s, a.dy * len * s, a.dz * len * s, w, RAMP_ID[l.ramp], shade(l, p), erode, (l.alpha ?? 1) * quiet, l.add ?? 0.3, t.seed);
      }
      return;
    }
    const calm = l.flash && d.calm() ? 0.6 : 1;
    const s = lerp(l.size[0], l.size[1], m) * k * calm * a.bloom;
    glyphs.put(Glyph[l.glyph], x, y, z, s, s * (l.aspect ?? 1), (l.rot ?? (l.glyph === 'glint' ? 0 : t.rot)) + (l.spin ?? 0) * t.age, RAMP_ID[l.ramp], shade(l, p), erode, (l.alpha ?? 1) * calm * calm * quiet, l.add ?? 0.25, t.seed);
  };

  return {
    object, solids, arcs, glyphs, decals, particles, frames, at, stats,
    aim(x, y, z) {
      at.x = x; at.y = y; at.z = z; at.dx = 0; at.dy = 0; at.dz = 1; at.yaw = 0; at.flip = 1; at.reach = 1; at.scale = 1; at.bloom = 1; at.matter = 1; at.amount = 1; at.height = 1.8; at.radius = 0.5; at.frame = 0; at.dust = RAMP_ID[d.dust(x, z)];
      return at;
    },
    play(seq, a) {
      for (const l of seq) {
        if (a.matter < 1 && leftOut(l, a.matter)) continue;
        if (!l.at) { start(l, a); continue; }
        const t = slotIn(waiting, a.matter);
        if (!t) continue;
        t.layer = l; t.age = -l.at / 1000;
        Object.assign(t.at, a);
      }
    },
    update(dt, eye) {
      frames.update(dt);
      for (const t of waiting) {
        if (!t.layer) continue;
        t.age += dt;
        if (t.age < 0) continue;
        start(t.layer, t.at);
        t.layer = null;
      }
      for (const t of live) {
        if (!t.layer) continue;
        const life = (t.layer as Look).ms / 1000;
        if (t.age >= life) { end(t); continue; }
        // Drawn before ageing: an effect shows its first frame, however long this one took.
        drawTrack(t, t.age / life);
        t.age += dt;
      }
      particles.update(dt, solids, frames.data, eye);
    },
    flush() {
      stats.particles = particles.alive;
      solids.flush(); arcs.flush(); glyphs.flush(); decals.flush();
      stats.drawCalls = solids.drawCalls + (arcs.count ? 1 : 0) + (glyphs.count ? 1 : 0) + (decals.count ? 1 : 0);
      stats.triangles = solids.triangles + arcs.count * ARC_TRIANGLES + glyphs.count * 2 + decals.count * DECAL_TRIANGLES;
    },
    clear() { for (const t of live) if (t.layer) end(t); for (const t of waiting) t.layer = null; particles.clear(); },
    dispose() { object.removeFromParent(); solids.dispose(); arcs.dispose(); glyphs.dispose(); decals.dispose(); },
  };
}
const UP = new THREE.Vector3(0, 1, 0);

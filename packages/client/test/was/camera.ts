// The camera of 25 December 2026 as it was before there were rules for closed spaces. Kept for one purpose: outside, nothing may change (closed.test.ts asks both).
import * as THREE from 'three';
import type { Collider, CollisionWorld } from '@frontier/shared';
import type { ClientSettings } from '../../src/contracts.ts';
import { BLOCKERS, type Blocker } from '../../src/render/seeThrough.ts';

const MIN_DISTANCE = 2.2;
const MAX_DISTANCE = 17;
const DEFAULT_DISTANCE = 9;
const MOURNING_DISTANCE = 13;
/** In the air one is there for the view: further back, and as far as one likes. */
const AIR_DISTANCE = 21, AIR_MIN = 8, AIR_MAX = 75;
/** Metres further back per m/s, up to that many: speed is seen by how the mount pulls away. */
const AIR_PULL = 0.09, AIR_PULL_MAX = 12;
/** Up and down as far as the neck goes: forward is where one looks. */
const AIR_MIN_PITCH = -1.2, AIR_MAX_PITCH = 1.45;
/** Under water one lies: the pivot is this much lower. The lens stays so far below the surface, and rather sinks behind the diver than comes nearer than this. */
const DIVE_SINK = 0.55, DIVE_SKIN = 0.35, DIVE_LEAST = 4.6;
/** Where a slope is in the way there, the lens slides up along it by steps of this (radians), at most so many in one picture, and tilts up a little, so that whoever looks up still sees what is above. */
const DIVE_SLIDE = 0.08, DIVE_SLIDES = 5, DIVE_TILT = 1.1;
/** Above this nothing stands between the camera and the rider. */
const NOTHING_ABOVE_M = 90;
/** Up to this height the ordinary view shows an enemy from head to toe at any zoom. */
const GIANT_FROM = 3.6;
const GIANT_BACK = 1.5;
const GIANT_UP = 0.5;
const ZOOM_STEP = 1.1;
const MIN_PITCH = -0.35;
const MAX_PITCH = 1.35;
const RADIANS_PER_PX = 0.0034;
const KEY_TURN_RATE = 2.6;
const KEY_PITCH_RATE = 1.3;
/** Pivot height: a little above the shoulders, so the fight ahead sits in the middle of the screen. */
const PIVOT_HEIGHT = 1.65;
const CLEARANCE = 0.35;
const PROBE_STEP = 0.3;
/** However far back the camera is, no more looks than this at what is in between. */
const PROBES = 70;
/** Things lower than this never hide anyone. */
const TALL_M = 1.9;
/** How near the sight line a wall has to be to open up, and how far it must be again to close. */
const BLOCK_NEAR = 0.45;
const BLOCK_FAR = 1.1;
/** A trunk has to stand right on it: one beside the way hides nobody. */
const TRUNK_NEAR = 0.15;
/** So far from the lens a cart, a rack or a fence fills half of the picture without hiding anybody. It goes too, if it is this tall and reaches into the view: so far to the side, and that much more for every metre further off. */
const LENS_M = 4.6, LENS_TALL = 1.2, LENS_NEAR = 0.3, LENS_WIDE = 0.32;
/** A gate is two posts to collide with, but one building to look at: this far from a post lies its middle. */
const GATE_REACH = 4.5;
/** One missing piece of a town wall is a keyhole. Its neighbours within this distance open with it. */
const WALL_REACH = 6.5;
const WALL = /(wall|palisade|gate)$/;
/** Indoors the camera stays in the room if it can, but never closer than this: then the wall makes way (see env/dungeon). */
const INDOOR_LEAST = 4.4, INDOOR_MOST = 11.5;
/** Walls and shut doors of a building one is inside of. */
const SOLID_INSIDE = /^(wall|gate:(great_door|door|secret|rubble))$/;

const TRUNKS: ReadonlySet<string> = new Set(['tree', 'pine', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree', 'deadtree']);
/** Low and broad: the small opening around the character is enough for those. */
const WILD: ReadonlySet<string> = new Set(['boulder', 'obsidian', 'pillar', 'fence']);
/** Nothing but beams, however tall: treated like a cart, and they stick out so far beyond what one bumps into. And what is stone and stands for good does not go, however near the lens it is. */
const BONES = /burnt|scaffold|gallows/, BONES_M = 2.6;
const STAYS = /boulder|obsidian|pillar|rock|stone|cliff|steps|floor|deck|grave|tomb|cairn|well|fountain|pump|cistern|wall/;

/** Is (x, z) inside a collider grown by `margin`? */
function touches(c: Collider, x: number, z: number, margin: number): boolean {
  if (c.k === 'circle') return (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + margin) ** 2;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
  return Math.abs((x - c.x) * co - (z - c.z) * s) < c.hx + margin && Math.abs((x - c.x) * s + (z - c.z) * co) < c.hz + margin;
}

const damp = (halfLife: number, dt: number) => 1 - 0.5 ** (dt / halfLife);

interface Slot extends Blocker { of: Collider | null; seen: boolean }

export interface OrbitCamera {
  /** Direction the camera looks, same convention as character yaw. */
  yaw: number;
  pitch: number;
  readonly distance: number;
  /**
   * 0..1: how much stands between the camera and the character. Buildings never move the camera,
   * which in a town would jam it into the player's back at every corner; they open up instead
   * (see seeThrough.ts).
   */
  readonly blocked: number;
  /** The buildings in question, each opening and closing at its own pace. Pooled: read, do not keep. */
  readonly blockers: readonly Blocker[];
  look(dxPx: number, dyPx: number): void;
  zoom(steps: number): void;
  keyTurn(turn: number, pitch: number, dt: number): void;
  /** Add trauma 0..1. Shake is trauma squared, so small hits stay small. */
  shake(amount: number): void;
  setWorld(world: CollisionWorld | null): void;
  /** Inside a building: how high the ceiling hangs over a place. Null: under the open sky. */
  setIndoors(ceiling: ((x: number, z: number) => number) | null): void;
  /** Things in the way that are not part of the world's collision (camp tents, engines). The array is read every frame. */
  setObstacles(list: readonly Extract<Collider, { k: 'circle' }>[]): void;
  /** Place the camera behind the pivot. The follow itself is rigid: input must never feel elastic. */
  update(dt: number, x: number, y: number, z: number): void;
  /** Fighting something this tall (m; 0 = nothing out of the ordinary): stand back and look up a little. Eased; the angle stays the player's. */
  setGiant(height: number): void;
  /** On a flying mount, at this speed: further back, and free to look straight up and down. Comes and goes gently. */
  setFlight(on: boolean, speed: number): void;
  /** Below water whose surface lies this high; null: not there. The lens goes under with whoever dives, stays there with him, and may look straight up and down. */
  setDiving(surface: number | null): void;
  /** Defeated: drift back and up from the body until told otherwise. */
  setMourning(on: boolean): void;
  /** Put everything where it wants to be without easing (spawn, teleport). */
  snap(yaw: number): void;
}

/** Cheap smooth noise in -1..1 from incommensurate sines. */
const wobble = (t: number, seed: number) => (Math.sin(t * 31.7 + seed) + Math.sin(t * 47.3 + seed * 2.1) * 0.7 + Math.sin(t * 73.1 + seed * 0.7) * 0.4) / 2.1;

export function createOrbitCamera(camera: THREE.PerspectiveCamera, settings: ClientSettings): OrbitCamera {
  let world: CollisionWorld | null = null;
  let wanted = DEFAULT_DISTANCE;
  let zoomed = DEFAULT_DISTANCE;
  /** Actual distance this frame. */
  let boom = DEFAULT_DISTANCE;
  /** Share of the boom that is free of ground, 0..1. */
  let clear = 1;
  let obstacles: readonly Extract<Collider, { k: 'circle' }>[] = [];
  let blocked = 0;
  const slots: Slot[] = Array.from({ length: BLOCKERS }, () => ({ of: null, seen: false, x: 0, z: 0, r: 0, w: 0 }));
  /** Metres above GIANT_FROM, eased. */
  let giant = 0, giantTarget = 0;
  let mourning = 0, mourningTarget = 0;
  /** What the wheel asks for in the air; on foot it stays as it was. */
  let wantedAir = AIR_DISTANCE, air = 0, airTarget = 0, pull = 0, pullTarget = 0;
  /** How much of the view is that of a diver, 0..1, and how high the water stands over him. */
  let sunk = 0, surface: number | null = null, lastSurface = 0;
  /** How far the ground has pushed the lens up under water, and how far it has got with that. */
  let slide = 0, slid = 0;
  let trauma = 0;
  let ceiling: ((x: number, z: number) => number) | null = null;
  let time = 0;
  const pivot = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  /** Longest stretch of the boom that stays above the ground. */
  const freeLength = (pitch: number, length: number): number => {
    if (!world) return length;
    const dx = -Math.sin(self.yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = -Math.cos(self.yaw) * Math.cos(pitch);
    const step = Math.max(PROBE_STEP, length / PROBES), land = surface !== null && world.under ? world.under : world;
    for (let d = step; d <= length; d += step) {
      if (pivot.y + dy * d < land.height(pivot.x + dx * d, pivot.z + dz * d) + CLEARANCE) return Math.max(0.6, d - step);
    }
    return length;
  };

  /** Indoors: how far back there is room, before a wall or the vault. */
  const roomBehind = (pitch: number, length: number): number => {
    if (!world || !ceiling) return length;
    const dx = -Math.sin(self.yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = -Math.cos(self.yaw) * Math.cos(pitch);
    for (let d = PROBE_STEP; d <= length; d += PROBE_STEP) {
      const x = pivot.x + dx * d, z = pivot.z + dz * d;
      let stop = pivot.y + dy * d > ceiling(x, z) - CLEARANCE;
      if (!stop) for (const c of world.query(x, z, CLEARANCE)) if (c.tag !== undefined && SOLID_INSIDE.test(c.tag) && touches(c, x, z, CLEARANCE)) { stop = true; break; }
      if (stop) return Math.min(length, Math.max(INDOOR_LEAST, d - PROBE_STEP));
    }
    return length;
  };

  /** The same thing in the way: this very piece, or another wall of the same house. */
  const same = (a: Collider | null, c: Collider): boolean => a === c || (a !== null && a.whole !== undefined && c.whole !== undefined && a.whole[0] === c.whole[0] && a.whole[1] === c.whole[1]);
  /** Open this one, if there is a slot left. */
  const open = (c: Collider): void => {
    let slot: Slot | undefined;
    for (const s of slots) { if (same(s.of, c)) { s.seen = true; return; } if (s.of === null) slot ??= s; }
    if (!slot) return;
    slot.of = c; slot.seen = true; slot.w = 0;
    slot.x = c.whole ? c.whole[0] : c.x; slot.z = c.whole ? c.whole[1] : c.z;
    slot.r = c.tag?.endsWith('gate') ? GATE_REACH : 0.3;
  };
  const isOpen = (c: Collider): boolean => { for (const s of slots) if (same(s.of, c)) return true; return false; };

  /** Find what stands between the character and the camera, and open it; let go of what no longer does. */
  const watchBlockers = (dt: number): void => {
    for (const s of slots) s.seen = false;
    const eye = camera.position;
    const dx = eye.x - pivot.x, dy = eye.y - pivot.y, dz = eye.z - pivot.z;
    const steps = !world || (airTarget > 0 && Math.min(pivot.y, eye.y) > world.height(pivot.x, pivot.z) + NOTHING_ABOVE_M) ? 0 : Math.min(PROBES, Math.ceil(Math.hypot(dx, dy, dz) / PROBE_STEP));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, x = pivot.x + dx * t, y = pivot.y + dy * t, z = pivot.z + dz * t;
      for (const c of world!.query(x, z, BLOCK_FAR)) {
        if (c.h < TALL_M || (c.tag !== undefined && (WILD.has(c.tag) || (ceiling && SOLID_INSIDE.test(c.tag))))) continue;
        const least = c.tag !== undefined && TRUNKS.has(c.tag) ? TRUNK_NEAR : BLOCK_NEAR;
        // The wider margin grows with the distance: a wall in front of my nose is not behind my back.
        const margin = isOpen(c) ? Math.max(least, Math.min(least + BLOCK_FAR - BLOCK_NEAR, i * PROBE_STEP)) : least;
        if (y > world!.height(c.x, c.z) + c.h + margin || !touches(c, x, z, margin)) continue;
        open(c);
        if (c.whole || c.tag === undefined || !WALL.test(c.tag)) continue;
        for (const n of world!.query(c.x, c.z, WALL_REACH)) {
          if (!n.whole && n.tag !== undefined && WALL.test(n.tag) && (n.x - c.x) ** 2 + (n.z - c.z) ** 2 < WALL_REACH ** 2) open(n);
        }
      }
    }
    // Small things right before the lens, whoever they hide. Under a roof the room is what it is.
    if (steps > 0 && !(ceiling && ceiling(pivot.x, pivot.z) < Infinity)) {
      const long = Math.hypot(dx, dy, dz), reach = Math.min(LENS_M, long * 0.6);
      for (let e = 0.4; e <= reach; e += 0.6) {
        const t = 1 - e / long, x = pivot.x + dx * t, y = pivot.y + dy * t, z = pivot.z + dz * t, wide = LENS_NEAR + LENS_WIDE * e;
        for (const c of world!.query(x, z, wide + 0.4 + BONES_M)) {
          const bones = c.tag !== undefined && BONES.test(c.tag);
          if (c.h < LENS_TALL || (c.h >= TALL_M && !bones) || (c.tag !== undefined && STAYS.test(c.tag))) continue;
          const margin = (isOpen(c) ? wide + 0.4 : wide) + (bones ? BONES_M : 0);
          if (y > world!.height(c.x, c.z) + c.h + margin * 1.6 || !touches(c, x, z, margin)) continue;
          open(c);
        }
      }
    }
    for (const c of obstacles) {
      const margin = isOpen(c) ? BLOCK_FAR : 0;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, y = pivot.y + dy * t;
        if (y < world!.height(c.x, c.z) + c.h + margin && touches(c, pivot.x + dx * t, pivot.z + dz * t, margin)) { open(c); break; }
      }
    }
    blocked = 0;
    for (const s of slots) {
      if (!s.of) continue;
      s.w += ((s.seen ? 1 : 0) - s.w) * damp(s.seen ? 0.05 : 0.12, dt);
      if (!s.seen && s.w < 0.01) { s.of = null; s.w = 0; }
      blocked = Math.max(blocked, s.w);
    }
  };

  const minPitch = (): number => (airTarget > 0 || surface !== null ? AIR_MIN_PITCH : MIN_PITCH), maxPitch = (): number => (airTarget > 0 || surface !== null ? AIR_MAX_PITCH : MAX_PITCH);

  const self: OrbitCamera = {
    yaw: 0,
    // Flat enough for a horizon: steeper, three quarters of every picture were ground.
    pitch: 0.24,
    get distance() { return boom; },
    get blocked() { return blocked; },
    blockers: slots,
    look(dx, dy) {
      const k = RADIANS_PER_PX * settings.mouseSensitivity;
      self.yaw -= dx * k;
      self.pitch = Math.max(minPitch(), Math.min(maxPitch(), self.pitch + dy * k));
    },
    zoom(steps) {
      // Proportional steps: fine control up close, quick travel far out.
      if (airTarget > 0) wantedAir = Math.max(AIR_MIN, Math.min(AIR_MAX, wantedAir + steps * ZOOM_STEP * (0.4 + wantedAir * 0.11)));
      else wanted = Math.max(MIN_DISTANCE, Math.min(MAX_DISTANCE, wanted + steps * ZOOM_STEP * (0.4 + wanted * 0.09)));
    },
    keyTurn(turn, pitch, dt) {
      if (turn) self.yaw -= turn * KEY_TURN_RATE * dt;
      if (pitch) self.pitch = Math.max(minPitch(), Math.min(maxPitch(), self.pitch + pitch * KEY_PITCH_RATE * dt));
    },
    shake(amount) { trauma = Math.min(1, trauma + Math.max(0, amount)); },
    setWorld(w) { world = w; },
    setIndoors(c) { ceiling = c; },
    setObstacles(list) { obstacles = list; },
    setGiant(height) { giantTarget = Math.min(3, Math.max(0, height - GIANT_FROM)); },
    setFlight(on, speed) { airTarget = on ? 1 : 0; pullTarget = on ? Math.min(AIR_PULL_MAX, speed * AIR_PULL) : 0; },
    setDiving(level) { surface = level; if (level !== null) lastSurface = level; },
    setMourning(on) { mourningTarget = on ? 1 : 0; },
    update(dt, x, y, z) {
      time += dt;
      mourning += (mourningTarget - mourning) * damp(0.9, dt);
      zoomed += (wanted - zoomed) * damp(0.045, dt);
      giant += (giantTarget - giant) * damp(0.45, dt);
      air += (airTarget - air) * damp(0.35, dt);
      if (air < 1e-3 && airTarget === 0) air = 0;
      pull += (pullTarget - pull) * damp(0.5, dt);
      // Back on the ground the neck finds its way back by itself.
      sunk += ((surface === null ? 0 : 1) - sunk) * damp(0.14, dt);
      if (sunk < 1e-3 && surface === null) sunk = 0;
      if (airTarget === 0 && surface === null) self.pitch += (Math.max(MIN_PITCH, Math.min(MAX_PITCH, self.pitch)) - self.pitch) * damp(0.12, dt);
      // A ceiling without end is the sky: only somebody under a roof has to stay close.
      let reach = Math.min(ceiling && ceiling(pivot.x, pivot.z) < Infinity ? INDOOR_MOST : Infinity, zoomed + (wantedAir - zoomed) * air + pull + giant * GIANT_BACK + mourning * Math.max(0, MOURNING_DISTANCE - zoomed));
      const sy = Math.sin(self.yaw), cy = Math.cos(self.yaw);
      // Closing in, the pivot rises to the head and the view levels out over the shoulder.
      const near = 1 - Math.min(1, (zoomed - MIN_DISTANCE) / 6);
      pivot.set(x, y + PIVOT_HEIGHT + near * 0.15 - sunk * DIVE_SINK, z);

      let pitch = Math.min(maxPitch(), self.pitch + mourning * 0.28);
      if (sunk > 0) {
        // The surface is a ceiling: nearer first, then flatter, so that one goes down looking ahead into the water and not at its skin from above.
        const room = lastSurface - DIVE_SKIN - pivot.y, up = Math.sin(pitch);
        if (up * reach > room) {
          const near = Math.min(reach, Math.max(DIVE_LEAST, up > 0.01 ? room / up : reach)), flat = Math.min(pitch, Math.asin(Math.max(-0.4, Math.min(1, room / near))));
          reach += (near - reach) * sunk; pitch += (flat - pitch) * sunk;
        }
      }
      if (surface !== null) {
        // The ground is a floor that seldom lies flat: up along it, as far as the surface lets one, and down again by the same way.
        const least = Math.min(reach, DIVE_LEAST), top = Math.max(0, Math.asin(Math.max(-1, Math.min(1, (surface - DIVE_SKIN - pivot.y) / least))) - pitch);
        const fits = (up: number): boolean => freeLength(pitch + up, least) >= least;
        if (slide > 0 && fits(Math.max(0, slide - DIVE_SLIDE))) slide = Math.max(0, slide - DIVE_SLIDE);
        else for (let i = 0; i < DIVE_SLIDES && slide < top && !fits(slide); i++) slide += DIVE_SLIDE;
        slide = Math.min(slide, top);
      } else slide = 0;
      slid += (slide - slid) * damp(slide > slid ? 0.05 : 0.2, dt);
      if (slide === 0 && slid < 1e-3) slid = 0;
      pitch += slid;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const bx = -sy * cp, by = sp, bz = -cy * cp;

      const free = Math.min(freeLength(pitch, reach), roomBehind(pitch, reach)) / reach;
      // Come in at once so a slope never cuts the view, ease back out so a bump does not pump.
      clear = free < clear ? clear + (free - clear) * damp(0.02, dt) : clear + (free - clear) * damp(0.16, dt);
      const d = (boom = reach * clear);
      const side = near * 0.35;
      camera.position.set(pivot.x + bx * d - cy * side, pivot.y + by * d, pivot.z + bz * d + sy * side);

      watchBlockers(dt);

      // Aim past the character: what matters is in front of it, not on top of it.
      const lead = 1.1, over = 0.25 + 0.4 * (1 - near) * (1 - air) + Math.min(DIVE_TILT, slid);
      lookAt.set(pivot.x + sy * lead - cy * side, pivot.y + over + giant * GIANT_UP, pivot.z + cy * lead + sy * side);
      camera.up.set(0, 1, 0);
      camera.lookAt(lookAt);

      if (trauma > 0) {
        if (settings.shake) {
          const s = trauma * trauma;
          camera.position.x += wobble(time, 1) * s * 0.28;
          camera.position.y += wobble(time, 7) * s * 0.28;
          camera.rotateZ(wobble(time, 13) * s * 0.035);
        }
        trauma = Math.max(0, trauma - dt * 1.9);
      }
      camera.updateMatrixWorld();
    },
    snap(yaw) {
      self.yaw = yaw;
      zoomed = wanted;
      clear = 1;
      blocked = 0;
      for (const s of slots) { s.of = null; s.w = 0; }
      air = airTarget; pull = pullTarget;
      sunk = surface === null ? 0 : 1; slide = slid = 0;
      giant = giantTarget = 0;
      mourning = mourningTarget = 0;
      trauma = 0;
    },
  };
  return self;
}

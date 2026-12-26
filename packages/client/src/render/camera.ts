import * as THREE from 'three';
import type { Collider, CollisionWorld } from '@frontier/shared';
import type { ClientSettings, Closed } from '../contracts.ts';
import { LENS_SPEED, SOLID_INSIDE, createClosedLens, sheetOf, touches, type Room } from './closed.ts';
import { BLOCKERS, type Blocker } from './seeThrough.ts';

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
/** Under a roof the camera is never further back than this. Between rock it stays inside (closed.ts); in a house it stays in the room if it can, but never closer than the least: then the wall makes way. */
const INDOOR_LEAST = 4.4, INDOOR_MOST = 11.5;
/** Back again, outside a house: slower than it came. */
const BACK_SPEED = 6;
/** Nearer than from ... to ..., indoors, the view widens by so many degrees: there is less room to stand back than there is to see. */
const WIDE_FROM = 4.6, WIDE_FULL = 1.6, WIDER = 13;
/** So long after a closed space the lens is kept out of the ground as strictly as beside a cliff: the rock one has just left is still behind one. */
const LATELY_S = 1.2;
/** That near one's own body goes. */
const FADE_FROM = 0.95, FADE_FULL = 0.55;
/** With the lens beside the line of sight: how far one stands beside the middle of the picture, as a share of it. */
const OFF_MIDDLE = 0.5;
/** One's own chest stays within so many radians of the middle, sideways and up and down, whatever the lens is up to; it is so far under the pivot. */
const KEEP_SIDE = 0.45, KEEP_UP = 0.36, CHEST_M = 0.4;
/** Except right behind one's neck, from ... to ... metres: there one's body goes, and what counts is what lies ahead, not one's own boots. */
const AHEAD_FROM = 1.05, AHEAD_FULL = 0.7, AHEAD = 1.2;
/** With the wider view there is more room at the lower edge for him: so much more than KEEP_UP, radians. */
const KEEP_WIDER = 0.16;
/** Room the lens needs around it: the picture begins this much in front of it, and in the corners further. */
const lensOf = (near: number): number => 0.16 + near * 1.8;

const TRUNKS: ReadonlySet<string> = new Set(['tree', 'pine', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree', 'deadtree']);
/** Low and broad: the small opening around the character is enough for those. */
const WILD: ReadonlySet<string> = new Set(['boulder', 'obsidian', 'pillar', 'fence']);
/** Nothing but beams, however tall: treated like a cart, and they stick out so far beyond what one bumps into. And what is stone and stands for good does not go, however near the lens it is. */
const BONES = /burnt|scaffold|gallows/, BONES_M = 2.6;
const STAYS = /boulder|obsidian|pillar|rock|stone|cliff|steps|floor|deck|grave|tomb|cairn|well|fountain|pump|cistern|wall/;

const damp = (halfLife: number, dt: number) => 1 - 0.5 ** (dt / halfLife);

interface Slot extends Blocker { of: Collider | null; seen: boolean }

export interface OrbitCamera {
  /** Direction the camera looks, same convention as character yaw. */
  yaw: number;
  pitch: number;
  readonly distance: number;
  /** 0..1: how much of one's own body is gone because the lens stands so near to it. Only in closed spaces. */
  readonly faded: number;
  /** In a room, a cave: the lens stays inside, and nothing opens up for it. */
  readonly closed: boolean;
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
  /** Who knows what is round a place: a room, a cave, or null for the open sky. Asked in every picture. */
  setClosed(ask: ((x: number, z: number) => Closed | null) | null): void;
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
  let ask: ((x: number, z: number) => Closed | null) | null = null;
  let time = 0;
  const pivot = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  /** Closed spaces: where the lens is, the room it is in, and how far over the shoulder. */
  const lens = createClosedLens();
  let closed: Closed | null = null, room: Room | null = null, exact: Room = () => {}, shoulder = 0, faded = 0;
  /** The lens is on its way into a house or out of one. */
  let paced = false, housed = false;
  /** Seconds for which the lens may not cut into the ground, not even for one picture. */
  let firm = 0;
  /** Lens and aim, seen over the shoulder: right, up, back of the pivot. `rest`: what is left of the pose of the room one has just left. */
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), restEye = new THREE.Vector3(), restAim = new THREE.Vector3();
  /** Degrees the view is wider, and what it is without that. */
  let wider = 0, plainFov = camera.fov, ownFov = camera.fov;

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

  /** In a house: how far back there is room, before the wall or the roof. */
  const roomBehind = (ceiling: (x: number, z: number) => number, pitch: number, length: number): number => {
    const dx = -Math.sin(self.yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = -Math.cos(self.yaw) * Math.cos(pitch);
    const over = (d: number): boolean => pivot.y + dy * d > ceiling(pivot.x + dx * d, pivot.z + dz * d) - CLEARANCE;
    for (let d = PROBE_STEP; d <= length; d += PROBE_STEP) {
      if (!over(d)) continue;
      if (d <= INDOOR_LEAST) return Math.min(length, INDOOR_LEAST);
      // To a centimetre, or it would come and go in steps.
      let free = d - PROBE_STEP, shut = d;
      while (shut - free > 0.01) { const m = (free + shut) / 2; if (over(m)) shut = m; else free = m; }
      return Math.min(length, Math.max(INDOOR_LEAST, free));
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

  const isWall = (c: Collider): boolean => c.tag !== undefined && SOLID_INSIDE.test(c.tag);
  /** Under a roof: which room, and the lens goes on from where it is. */
  const enter = (into: Closed): void => {
    const thick = lensOf(camera.near), here = world!;
    closed = into;
    exact = (x, z, gap) => into.air!(here, x, z, thick, gap);
    room = sheetOf(exact, () => time);
    const back = Math.max(0.05, Math.hypot(eye.x - shoulder, eye.z));
    lens.begin(back, Math.atan2(eye.x - shoulder, eye.z), eye.y / back);
    restEye.set(0, 0, 0);
  };
  /** Lens and aim in a closed space. */
  const indoors = (dt: number, reach: number, pitch: number, near: number): void => {
    const sy = Math.sin(self.yaw), cy = Math.cos(self.yaw), at = lens.anchor(room!, dt, pivot.x, pivot.y, pivot.z), offX = at.x - pivot.x, offZ = at.z - pivot.z;
    pivot.y = at.y;
    shoulder = Math.min(lens.sight(exact, at.x, at.y, at.z, self.yaw + Math.PI / 2, near * 0.35), shoulder + (near * 0.35 - shoulder) * damp(0.12, dt));
    lens.step(room!, exact, dt, at.x - cy * shoulder, at.y, at.z + sy * shoulder, self.yaw, reach * Math.cos(pitch), Math.tan(pitch));
    const beside = Math.sin(lens.a) * lens.h, back = Math.cos(lens.a) * lens.h;
    boom = lens.h * Math.hypot(1, lens.s);
    eye.set(shoulder + beside - cy * offX + sy * offZ, lens.s * lens.h, back - sy * offX - cy * offZ);
    // Which way it looks, as angles: the one who is followed never leaves the picture.
    const deep = Math.max(0.3, eye.z + 1.1), body = Math.atan2(-eye.x, Math.max(0.15, back)), chest = Math.atan2(-CHEST_M - eye.y, Math.max(0.3, Math.hypot(eye.x, back)));
    const turn = Math.max(body - KEEP_SIDE, Math.min(body + KEEP_SIDE, Math.atan2(-beside * (1 - OFF_MIDDLE), deep)));
    // Up and down it looks as it would outside, where the lens had all the room it asks for: it may come and go, the picture does not nod.
    const wish = Math.atan2(0.25 + 0.4 * (1 - near) + giant * GIANT_UP - Math.sin(pitch) * reach, Math.cos(pitch) * reach + 1.1);
    const lift = Math.max(chest - KEEP_UP, Math.min(chest + KEEP_UP + KEEP_WIDER * (wider / WIDER) + AHEAD * Math.max(0, Math.min(1, (AHEAD_FROM - boom) / (AHEAD_FROM - AHEAD_FULL))), wish));
    aim.set(eye.x + Math.tan(Math.max(-1.3, Math.min(1.3, turn))) * deep, eye.y + (Math.tan(lift) * deep) / Math.cos(Math.max(-1.3, Math.min(1.3, turn))), back - deep);
  };
  /** From over-the-shoulder to the world. */
  const place = (v: THREE.Vector3, out: THREE.Vector3): void => { const sy = Math.sin(self.yaw), cy = Math.cos(self.yaw); out.set(pivot.x - cy * v.x - sy * v.z, pivot.y + v.y, pivot.z + sy * v.x - cy * v.z); };
  /** Out of the rock: what the lens still has to go it goes no faster than it may. */
  const out = (dt: number): void => {
    const long = restEye.length(), left = Math.max(0, long - Math.min(LENS_SPEED * dt, long * damp(0.14, dt) + 0.15 * dt)), k = long > 0 ? left / long : 1 - damp(0.14, dt);
    restEye.multiplyScalar(k); restAim.multiplyScalar(k);
    if (restEye.length() < 1e-3 && restAim.length() < 1e-2) { restEye.set(0, 0, 0); restAim.set(0, 0, 0); return; }
    eye.add(restEye);
    place(eye, camera.position);
    camera.position.y = Math.max(camera.position.y, world!.height(camera.position.x, camera.position.z) + CLEARANCE);
    const sy = Math.sin(self.yaw), cy = Math.cos(self.yaw);
    lookAt.x += -cy * restAim.x; lookAt.y += restAim.y; lookAt.z += sy * restAim.x;
  };
  /** Beside a cliff: no nearer to the ground than the lens is thick. Along the line to whom it follows there is always such a place. */
  const keepOut = (): void => {
    const p = camera.position, r = lensOf(camera.near) * 0.75, dx = pivot.x - p.x, dy = pivot.y - p.y, dz = pivot.z - p.z, long = Math.hypot(dx, dy, dz), n = Math.ceil(long / 0.1), land = world!;
    for (let i = 0; i < n; i++) {
      const t = i / n, x = p.x + dx * t, y = p.y + dy * t - r, z = p.z + dz * t;
      if (y < land.height(x, z) || y < land.height(x + r, z) || y < land.height(x - r, z) || y < land.height(x, z + r) || y < land.height(x, z - r)) continue;
      if (i > 0) { p.set(x, y + r, z); boom = Math.max(0.05, long - i * 0.1); }
      return;
    }
  };
  const widen = (dt: number, to: number): void => {
    if (camera.fov !== ownFov) plainFov = camera.fov;
    wider += (to - wider) * damp(0.22, dt);
    if (to === 0 && wider < 0.02) wider = 0;
    const fov = plainFov + wider;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    ownFov = fov;
  };

  /** Find what stands between the character and the camera, and open it; let go of what no longer does. */
  const watchBlockers = (dt: number): void => {
    for (const s of slots) s.seen = false;
    const eye = camera.position;
    const dx = eye.x - pivot.x, dy = eye.y - pivot.y, dz = eye.z - pivot.z;
    const steps = !world || (airTarget > 0 && Math.min(pivot.y, eye.y) > world.height(pivot.x, pivot.z) + NOTHING_ABOVE_M) ? 0 : Math.min(PROBES, Math.ceil(Math.hypot(dx, dy, dz) / PROBE_STEP));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, x = pivot.x + dx * t, y = pivot.y + dy * t, z = pivot.z + dz * t;
      for (const c of world!.query(x, z, BLOCK_FAR)) {
        if (c.h < TALL_M || (c.tag !== undefined && WILD.has(c.tag)) || (room && isWall(c))) continue;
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
    if (steps > 0 && !room && !housed) {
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
    get faded() { return faded; },
    get closed() { return closed !== null; },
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
    setWorld(w) { if (world !== w) closed = room = null; world = w; },
    setClosed(who) { ask = who; },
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
      // Only somebody under a roof has to stay close.
      const round = world !== null && ask !== null && air === 0 ? ask(x, z) : null, under = round?.firm ? null : round, inside = under?.air ? under : null, ceiling = under?.ceiling ?? null;
      housed = ceiling !== null;
      firm = inside || round?.firm ? LATELY_S : air > 0 || ceiling ? 0 : Math.max(0, firm - dt);
      let reach = Math.min(under ? INDOOR_MOST : Infinity, zoomed + (wantedAir - zoomed) * air + pull + giant * GIANT_BACK + mourning * Math.max(0, MOURNING_DISTANCE - zoomed));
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
      camera.up.set(0, 1, 0);

      if (inside) {
        if (inside !== closed) enter(inside);
        indoors(dt, reach, pitch, near);
        place(eye, camera.position);
        watchBlockers(dt);
        place(aim, lookAt);
        camera.lookAt(lookAt);
        const t = Math.max(0, Math.min(1, (WIDE_FROM - boom) / (WIDE_FROM - WIDE_FULL)));
        widen(dt, WIDER * t * t * (3 - 2 * t));
        faded = Math.max(0, Math.min(1, (FADE_FROM - boom) / (FADE_FROM - FADE_FULL)));
      } else {
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const bx = -sy * cp, by = sp, bz = -cy * cp;
        const free = Math.min(freeLength(pitch, reach), ceiling ? roomBehind(ceiling, pitch, reach) : reach) / reach;
        // Come in at once so a slope never cuts the view, ease back out so a bump does not pump.
        clear = free < clear ? clear + (free - clear) * damp(0.02, dt) : clear + (free - clear) * damp(0.16, dt);
        let d = reach * clear;
        // In at a door and out of it again: the lens takes its time, however suddenly the room says something else.
        if (ceiling) paced = true;
        if (paced) { const to = d; d = Math.max(boom - LENS_SPEED * dt, Math.min(boom + BACK_SPEED * dt, to)); if (!ceiling && Math.abs(to - d) < 1e-3) paced = false; }
        boom = d;
        const side = near * 0.35;
        camera.position.set(pivot.x + bx * d - cy * side, pivot.y + by * d, pivot.z + bz * d + sy * side);
        // Aim past the character: what matters is in front of it, not on top of it.
        const lead = 1.1, over = 0.25 + 0.4 * (1 - near) * (1 - air) + Math.min(DIVE_TILT, slid);
        lookAt.set(pivot.x + sy * lead - cy * side, pivot.y + over + giant * GIANT_UP, pivot.z + cy * lead + sy * side);
        if (closed) { closed = room = null; restEye.set(eye.x - side, eye.y - by * d, eye.z - cp * d); restAim.set(aim.x - side, aim.y - over - giant * GIANT_UP, 0); }
        shoulder = side; faded = 0;
        eye.set(side, by * d, cp * d);
        if (restEye.lengthSq() + restAim.lengthSq() > 0) out(dt);
        if (firm > 0) keepOut();
        watchBlockers(dt);
        camera.lookAt(lookAt);
        widen(dt, 0);
      }

      if (trauma > 0) {
        if (settings.shake) {
          const s = trauma * trauma;
          // In a closed space the lens has a hand's breadth around it, and no more.
          const much = room ? 0.1 : 0.28;
          camera.position.x += wobble(time, 1) * s * much;
          camera.position.y += wobble(time, 7) * s * much;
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
      closed = room = null; paced = false; firm = shoulder = wider = faded = 0;
      eye.set(0, 0.6, 2.5); restEye.set(0, 0, 0); restAim.set(0, 0, 0);
    },
  };
  return self;
}

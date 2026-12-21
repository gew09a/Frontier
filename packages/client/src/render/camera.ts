import * as THREE from 'three';
import type { CollisionWorld } from '@frontier/shared';
import type { ClientSettings } from '../contracts.ts';

const MIN_DISTANCE = 2.2;
const MAX_DISTANCE = 17;
const DEFAULT_DISTANCE = 9;
const MOURNING_DISTANCE = 13;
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
/**
 * A rock at your back must not push the camera into your helmet. Props never pull it closer than
 * this; they are single-sided, so for the moment the camera is inside one it sees right through.
 */
const PROP_MIN_DISTANCE = 2.8;
/** Meanwhile the view rises to look over the obstacle, by at most this much. */
const MAX_LIFT = 0.75;
const LIFT_STEP = 0.15;

const damp = (halfLife: number, dt: number) => 1 - 0.5 ** (dt / halfLife);

export interface OrbitCamera {
  /** Direction the camera looks, same convention as character yaw. */
  yaw: number;
  pitch: number;
  readonly distance: number;
  look(dxPx: number, dyPx: number): void;
  zoom(steps: number): void;
  keyTurn(turn: number, pitch: number, dt: number): void;
  /** Add trauma 0..1. Shake is trauma squared, so small hits stay small. */
  shake(amount: number): void;
  setWorld(world: CollisionWorld | null): void;
  /** Place the camera behind the pivot. The follow itself is rigid: input must never feel elastic. */
  update(dt: number, x: number, y: number, z: number): void;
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
  /** Share of the boom that is free of walls, 0..1. */
  let clear = 1;
  /** Extra pitch that carries the view over an obstacle behind the player. */
  let lift = 0;
  let hitProp = false;
  let mourning = 0, mourningTarget = 0;
  let trauma = 0;
  let time = 0;
  const pivot = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  /** Longest unobstructed length of the boom from the pivot toward the camera. */
  const freeLength = (pitch: number, length: number): number => {
    hitProp = false;
    if (!world) return length;
    const dx = -Math.sin(self.yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = -Math.cos(self.yaw) * Math.cos(pitch);
    for (let d = PROBE_STEP; d <= length; d += PROBE_STEP) {
      const x = pivot.x + dx * d, y = pivot.y + dy * d, z = pivot.z + dz * d;
      if (y < world.height(x, z) + CLEARANCE) return Math.max(0.6, d - PROBE_STEP);
      for (const c of world.query(x, z, CLEARANCE)) {
        // Trunks are thin: popping the camera for them is worse than a moment of occlusion.
        if (c.tag === 'tree' || c.tag === 'deadtree') continue;
        // Rocks and roofs taper: skimming the top edge hides nothing and buys a lot of view.
        if (y > world.height(c.x, c.z) + c.h * 0.8 + CLEARANCE) continue;
        if (c.k === 'circle') {
          const r = c.r + CLEARANCE;
          hitProp = (x - c.x) ** 2 + (z - c.z) ** 2 < r * r;
        } else {
          const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
          const lx = (x - c.x) * co - (z - c.z) * s, lz = (x - c.x) * s + (z - c.z) * co;
          hitProp = Math.abs(lx) < c.hx + CLEARANCE && Math.abs(lz) < c.hz + CLEARANCE;
        }
        if (hitProp) return Math.max(Math.min(length, PROP_MIN_DISTANCE), d - PROBE_STEP);
      }
    }
    return length;
  };

  /** Smallest extra pitch that shows the character from a comfortable distance, 0 if none is needed. */
  const wantedLift = (length: number): number => {
    const enough = Math.min(length, PROP_MIN_DISTANCE + 0.4);
    if (freeLength(self.pitch, length) >= enough || !hitProp) return 0;
    for (let l = LIFT_STEP; l < MAX_LIFT; l += LIFT_STEP) if (freeLength(self.pitch + l, length) >= enough) return l;
    return MAX_LIFT;
  };

  const self: OrbitCamera = {
    yaw: 0,
    pitch: 0.37,
    get distance() { return boom; },
    look(dx, dy) {
      const k = RADIANS_PER_PX * settings.mouseSensitivity;
      self.yaw -= dx * k;
      self.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, self.pitch + dy * k));
    },
    zoom(steps) {
      // Proportional steps: fine control up close, quick travel far out.
      wanted = Math.max(MIN_DISTANCE, Math.min(MAX_DISTANCE, wanted + steps * ZOOM_STEP * (0.4 + wanted * 0.09)));
    },
    keyTurn(turn, pitch, dt) {
      if (turn) self.yaw -= turn * KEY_TURN_RATE * dt;
      if (pitch) self.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, self.pitch + pitch * KEY_PITCH_RATE * dt));
    },
    shake(amount) { trauma = Math.min(1, trauma + Math.max(0, amount)); },
    setWorld(w) { world = w; },
    setMourning(on) { mourningTarget = on ? 1 : 0; },
    update(dt, x, y, z) {
      time += dt;
      mourning += (mourningTarget - mourning) * damp(0.9, dt);
      zoomed += (wanted - zoomed) * damp(0.045, dt);
      const reach = zoomed + mourning * Math.max(0, MOURNING_DISTANCE - zoomed);
      const sy = Math.sin(self.yaw), cy = Math.cos(self.yaw);
      // Closing in, the pivot rises to the head and the view levels out over the shoulder.
      const near = 1 - Math.min(1, (zoomed - MIN_DISTANCE) / 6);
      pivot.set(x, y + PIVOT_HEIGHT + near * 0.15, z);

      const up = wantedLift(reach);
      lift += (up - lift) * damp(up > lift ? 0.1 : 0.2, dt);
      const pitch = Math.min(MAX_PITCH, self.pitch + lift + mourning * 0.28);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const bx = -sy * cp, by = sp, bz = -cy * cp;

      const free = freeLength(pitch, reach) / reach;
      // Come in at once so walls never cut the view, ease back out so passing a rock does not pump.
      clear = free < clear ? clear + (free - clear) * damp(0.02, dt) : clear + (free - clear) * damp(0.16, dt);
      const d = (boom = reach * clear);
      const side = near * 0.35;
      camera.position.set(pivot.x + bx * d - cy * side, pivot.y + by * d, pivot.z + bz * d + sy * side);

      // Aim past the character: what matters is in front of it, not on top of it.
      const lead = 1.1;
      lookAt.set(pivot.x + sy * lead - cy * side, pivot.y + 0.25, pivot.z + cy * lead + sy * side);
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
      lift = 0;
      mourning = mourningTarget = 0;
      trauma = 0;
    },
  };
  return self;
}

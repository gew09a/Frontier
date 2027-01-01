import { mulberry32, type Collider, type ZoneDef } from '@frontier/shared';
import type * as THREE from 'three';
import type { MeshBuilder } from '../materials/geo/index.ts';
import type { MoteField } from './motes.ts';
import { AUTUMN, boulder, deadTree, fence, ruinColumn, stamp, tree, wall } from './kit/index.ts';

/** What makes one zone look different from another. createEnvironment turns a Layout into meshes. */
export interface Layout {
  /** Visual height everywhere; equals zone.height inside the bounds. */
  height(x: number, z: number): number;
  tone(x: number, z: number, y: number, slope: number, out: THREE.Color): number;
  /** How much bare soil shows, 0..1. */
  bare(x: number, z: number): number;
  /** Grass probability and the ground colour it should blend with. */
  grass(x: number, z: number): number;
  flowers(x: number, z: number): number;
  /** Scenery. `near` casts shadows; `far` is skyline only. */
  dress(near: MeshBuilder, far: MeshBuilder): void;
  motes: readonly MoteField[];
  /** How far past the bounds grass and pebbles are scattered. */
  fringe: number;
  extent: number;
  /** Metres between two points of the ground; left out: 0.78. */
  cell?: number;
  grassCount: number; flowerCount: number; pebbleCount: number;
}

/** 0 = players' green country … 1 = scorched enemy ground. Drives boulder and tree variants. */
export type BurnFn = (x: number, z: number) => number;

/** Give every tagged collider a body that matches its position, radius and height. */
export function dressColliders(mb: MeshBuilder, colliders: readonly Collider[], height: ZoneDef['height'], burn: BurnFn): void {
  colliders.forEach((c, i) => {
    const y = height(c.x, c.z), seed = 101 + i * 17, b = burn(c.x, c.z), yaw = mulberry32(seed)() * 6;
    if (c.k === 'circle') {
      switch (c.tag) {
        case 'pillar': stamp(mb, ruinColumn(c.r, c.h, seed), { p: [c.x, y, c.z] }); break;
        case 'tree': stamp(mb, tree(c.h, seed, i % 2 ? AUTUMN : undefined), { p: [c.x, y, c.z], yaw }); break;
        case 'deadtree': stamp(mb, deadTree(c.h, seed), { p: [c.x, y, c.z], yaw }); break;
        default: stamp(mb, boulder(c.r, c.h, seed, b), { p: [c.x, y, c.z] });
      }
    } else if (c.tag === 'fence') stamp(mb, fence(c.hx, c.h, seed), { p: [c.x, y, c.z], yaw: c.yaw });
    else stamp(mb, wall(c.hx * 2, c.h, seed, 0.1, c.hz * 2), { p: [c.x, y, c.z], yaw: c.yaw });
  });
}

import * as THREE from 'three';
import type { GameContext } from '../../contracts.ts';
import type { Stage } from './core/stage.ts';
import { ArcStyle } from './core/arcs.ts';
import { RAMP_ID } from './core/ramps.ts';

const FLAT = new THREE.Quaternion();
const COLOUR = [RAMP_ID.brine, RAMP_ID.rage] as const;
const SEE_M = 60;

/**
 * The Proving Ground: a ring under everybody who takes part, in the colour of his side. They all wear the same classes' clothes,
 * and when three fight three the name over a head is too far from the body to say whom an arrow is for.
 */
export function createSideRings(ctx: GameContext, stage: Stage): { update(): void } {
  return {
    update() {
      const { proving, me } = ctx.state;
      if (!proving || !me) return;
      for (const p of proving.s.people) {
        const e = p.in && p.side !== null ? ctx.state.entities.get(p.id) : undefined;
        if (!e || e.state === 'dead' || Math.hypot(e.x - me.x, e.z - me.z) > SEE_M) continue;
        stage.arcs.put(e.x, ctx.groundHeight(e.x, e.z) + 0.07, e.z, FLAT, 0.68, 0.11, 0, Math.PI * 2, COLOUR[p.side!], 1.4, 0, 0, ArcStyle.ring, p.id % 7);
      }
    },
  };
}

import * as THREE from 'three';
import type { ZoneDef } from '@frontier/shared';
import { PIT_GATES } from '@frontier/shared/proving';
import type { EnvironmentView } from '../../../contracts.ts';
import type { Steps } from '../../../steps.ts';
import { environmentOf } from '../index.ts';
import { propGeometry } from '../kit/index.ts';
import { toonStructureMaterial } from '../../materials/index.ts';
import { gateProp, pitLayout } from './pit.ts';

/** How fast a gate sinks into the ground, and rises out of it, m/s. */
const GATE_MPS = 9;
const SUNK_M = 5.4;

/** The pit, with its two gates. They follow `shut`: whoever can walk through one sees it going down. */
export const pitSteps = (shut: () => boolean) => function* (zone: ZoneDef): Steps<EnvironmentView> {
  const env = environmentOf(zone, pitLayout(zone));
  yield 0.9;
  const gates = PIT_GATES.map((g, i) => {
    if (g.k !== 'box') throw new Error('a gate is a box');
    const m = new THREE.Mesh(propGeometry(gateProp(g.hx * 2, g.h, i as 0 | 1)), toonStructureMaterial());
    m.name = `gate_${i}`; m.position.set(g.x, 0, g.z); m.rotation.y = g.yaw; m.castShadow = m.receiveShadow = true;
    env.object.add(m);
    return m;
  });
  let y = shut() ? 0 : -SUNK_M;
  return {
    ...env,
    update(dt, timeSec, focus) {
      env.update(dt, timeSec, focus);
      const to = shut() ? 0 : -SUNK_M;
      if (y !== to) y = Math.abs(to - y) <= GATE_MPS * dt ? to : y + Math.sign(to - y) * GATE_MPS * dt;
      for (const g of gates) { g.position.y = y; g.visible = y > -SUNK_M; }
    },
    dispose() { for (const g of gates) g.geometry.dispose(); env.dispose(); },
  };
};

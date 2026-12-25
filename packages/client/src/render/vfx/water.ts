import * as THREE from 'three';
import { DIVING, SWIMMING, mulberry32, type MoveMode } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import type { GameEntity } from '../../game/State.ts';
import { bubble } from '../env/sunkLife.ts';
import type { Seq, Stage } from './core/stage.ts';

/** What people and beasts do to deep water: the hole they fall into, rings round whoever floats, the breath that rises from whoever dives. */
export interface Waters { update(dt: number): void; clear(): void; dispose(): void }

/** Nobody sees it from further away. */
const FAR_M = 45;
/** Whoever comes down faster than this makes a hole, m/s. */
const HARD = 3;
const BREATH_S = [2.6, 4.2] as const, RING_S = 1.5, RINGS = 40, RING_LIFE = 2.2;

const spray = (k: number): Seq => [
  { k: 'burst', shape: 'puff', n: Math.round(12 * k), ramp: 'brine', stage: [0.2, 2.6], glow: 0.3, life: [340, 720], size: [0.09, 0.24], from: { k: 'disc', r: 0.35 * k, y: 0.05 }, out: [1.2, 3.4], up: [2.4, 6 * k], gravity: 17, bounce: 0, align: 'tumble', spin: [3, 8] },
  { k: 'burst', shape: 'shard', n: Math.round(14 * k), ramp: 'brine', stage: [0, 2], glow: 0.5, life: [320, 700], size: [0.035, 0.075], long: 2.2, stretch: 0.18, from: { k: 'disc', r: 0.3 * k, y: 0.05 }, out: [1.6, 4.6], up: [3, 7 * k], gravity: 17, bounce: 0 },
];
const BIG = spray(1.4), SMALL = spray(0.55);

const VERT = /* glsl */`
attribute vec4 aAt; attribute float aAge;
varying vec2 vUv; varying float vAge;
void main() { vUv = uv * 2.0 - 1.0; vAge = aAge; vec3 p = aAt.xyz; p.xz += position.xz * aAt.w * ( 0.25 + 0.75 * sqrt( aAge ) ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`;
const FRAG = /* glsl */`
varying vec2 vUv; varying float vAge;
void main() {
  // Two rings, one behind the other, thinner and fainter the further they have run; a little torn, as if laid on with a dry brush.
  float r = length( vUv ), a = atan( vUv.x, vUv.y ), torn = 0.72 + 0.28 * sin( a * 5.0 + vAge * 3.0 ) * sin( a * 3.0 - 1.3 );
  float w = 0.05 + 0.06 * ( 1.0 - vAge ), one = 1.0 - smoothstep( 0.0, w, abs( r - 0.88 ) ), two = 1.0 - smoothstep( 0.0, w * 0.8, abs( r - 0.55 ) );
  float k = ( one + two * 0.6 ) * torn * ( 1.0 - vAge ) * smoothstep( 0.0, 0.08, vAge ) * 0.6;
  if ( k < 0.01 ) discard;
  gl_FragColor = vec4( vec3( 0.80, 0.88, 0.87 ), k );
}`;

interface Known { mode: MoveMode | undefined; vy: number; breath: number; ring: number }

export function createWaters(ctx: GameContext, stage: Stage): Waters {
  const { state, bus } = ctx, rng = mulberry32(4711), known = new Map<number, Known>(), head = new THREE.Vector3();
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4).setUsage(THREE.DynamicDrawUsage), age = new THREE.InstancedBufferAttribute(new Float32Array(RINGS), 1).setUsage(THREE.DynamicDrawUsage);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position!); g.setAttribute('uv', quad.attributes.uv!); g.setAttribute('aAt', at); g.setAttribute('aAge', age); g.instanceCount = 0;
  const rings = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'water-rings', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  rings.frustumCulled = false; rings.renderOrder = 2; rings.visible = false; ctx.scene.add(rings);
  const live: { x: number; y: number; z: number; r: number; t: number }[] = [];
  const ring = (x: number, y: number, z: number, r: number): void => { if (live.length >= RINGS) live.shift(); live.push({ x, y: y + 0.03, z, r, t: 0 }); };
  const levelAt = (e: ClientEntity): number | null => state.zoneDef?.under?.water(e.x, e.z)?.level ?? null;

  const off = bus.on('local:stroke', (ev) => {
    const e = state.entities.get(ev.id); if (!e) return;
    if (e.mode === DIVING) bubble(e.x - Math.sin(e.yaw) * 0.5, e.y + 0.9, e.z - Math.cos(e.yaw) * 0.5, 2, 0.2);
    else { const y = levelAt(e); if (y !== null) ring(e.x, y, e.z, 1.5); }
  });

  return {
    update(dt) {
      const me = state.me; if (!me) return;
      for (const e of state.entities.values() as Iterable<GameEntity>) {
        const k = known.get(e.id);
        if (!e.mode && !k?.mode) { if (k) k.vy = e.vy; continue; }
        if ((e.x - me.x) ** 2 + (e.z - me.z) ** 2 > FAR_M * FAR_M) { known.delete(e.id); continue; }
        // Whoever comes into sight already in the water does not fall into it.
        const q = k ?? { mode: e.mode, vy: 0, breath: 1 + rng() * 2, ring: rng() }; if (!k) known.set(e.id, q);
        const wet = e.mode === SWIMMING || e.mode === DIVING, was = q.mode === SWIMMING || q.mode === DIVING, y = wet || was ? levelAt(e) : null;
        if (y !== null && (e.mode !== q.mode)) {
          if (wet && !was) { const hard = Math.min(q.vy, e.vy) < -HARD; stage.play(hard ? BIG : SMALL, stage.aim(e.x, y, e.z)); ring(e.x, y, e.z, hard ? 3.4 : 1.8); if (hard) bubble(e.x, y - 1, e.z, 14, 0.5); bus.emit({ e: 'local:water', id: e.id, what: hard ? 'plunge' : 'stroke', x: e.x, y, z: e.z }); }
          else if (e.mode === DIVING) { stage.play(SMALL, stage.aim(e.x, y, e.z)); ring(e.x, y, e.z, 2.2); bubble(e.x, y - 0.8, e.z, 9, 0.4); bus.emit({ e: 'local:water', id: e.id, what: 'under', x: e.x, y, z: e.z }); }
          else if (q.mode === DIVING) { stage.play(SMALL, stage.aim(e.x, y, e.z)); ring(e.x, y, e.z, 2.4); bus.emit({ e: 'local:water', id: e.id, what: 'up', x: e.x, y, z: e.z }); }
        }
        q.mode = e.mode; q.vy = e.vy;
        if (e.state === 'dead' || !wet || y === null) continue;
        if (e.mode === SWIMMING) { if ((q.ring -= dt) <= 0) { q.ring = RING_S * (0.8 + rng() * 0.5); if (e.speed < 0.6) ring(e.x, y, e.z, 1.2); } continue; }
        if (e.kind !== 'player' || (q.breath -= dt) > 0 || !e.view) continue;
        q.breath = BREATH_S[0] + rng() * (BREATH_S[1] - BREATH_S[0]);
        e.view.getAnchor('head', head); bubble(head.x + Math.sin(e.yaw) * 0.2, head.y, head.z + Math.cos(e.yaw) * 0.2, 7, 0.09);
        bus.emit({ e: 'local:water', id: e.id, what: 'breath', x: head.x, y: head.y, z: head.z });
      }
      if (known.size > 60) for (const id of known.keys()) if (!state.entities.has(id)) known.delete(id);
      rings.visible = live.length > 0;
      if (live.length === 0) return;
      const a = at.array as Float32Array, b = age.array as Float32Array; let n = 0;
      for (let i = live.length - 1; i >= 0; i--) { const r = live[i]!; r.t += dt / RING_LIFE; if (r.t >= 1) { live.splice(i, 1); continue; } a[n * 4] = r.x; a[n * 4 + 1] = r.y; a[n * 4 + 2] = r.z; a[n * 4 + 3] = r.r; b[n++] = r.t; }
      g.instanceCount = n; at.needsUpdate = age.needsUpdate = true;
    },
    clear() { live.length = 0; known.clear(); },
    dispose() { off(); rings.removeFromParent(); g.dispose(); (rings.material as THREE.Material).dispose(); },
  };
}

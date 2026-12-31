import * as THREE from 'three';
import { ENEMIES, folkAt, folkIsThere, type DungeonDef, type DungeonGround, type EnemyId, type FolkDef, type FolkNow, type WireDungeon } from '@frontier/shared';
import { createCharacter, type FrontierCharacter } from '../../characters/index.ts';
import { PLAIN } from '../../graphics.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import { propGeometry } from '../kit/prop.ts';
import { PIECES } from './pieces/index.ts';
import { styleOf } from './styles.ts';

/**
 * People who are nobody's enemies (FolkDef): where each of them is follows from the time, so nobody is told and everybody sees the same. Only the nearest
 * have a body; what they carry is drawn as far as one can see, for a row of lamps on a causeway is worth more from the other end of a valley than from close by.
 */
const BODY_M = PLAIN ? 38 : 84, MOST = PLAIN ? 6 : 22, THING_M = 230, CALM_M = 34, HEARS_M = 2.8;
interface One { f: FolkDef; now: FolkNow; y: number; d: number; there: boolean; view: FrontierCharacter | null; doing: string | null; left: number; thing: THREE.Mesh | null; yaw: number; begun: boolean }
export interface Folk { readonly object: THREE.Group; /** What one of them has just said to himself, once. */ said(): string | null; update(dt: number, serverNow: number, state: WireDungeon | null, eye: THREE.Vector3, me: { x: number; y: number; z: number }): void; dispose(): void }

export function createFolk(def: DungeonDef, g: DungeonGround): Folk | null {
  if (!def.folk?.length) return null;
  const object = new THREE.Group(), geos = new Map<string, THREE.BufferGeometry>(), mat = createWorldMaterial({ key: 'folk-things' }), at = { style: styleOf('church'), tall: 6, s: 1 }; object.name = 'folk';
  const thingOf = (kind: string, v: number): THREE.Mesh | null => {
    const piece = PIECES[kind]; if (!piece) return null; const key = `${kind}:${v}`; let geo = geos.get(key); if (!geo) geos.set(key, (geo = propGeometry((piece.plain && PLAIN ? piece.plain : piece.build)(v, at))));
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.visible = false; object.add(m); return m;
  };
  const all = def.folk.map((f, i): One => ({ f, now: { x: f.x, z: f.z, yaw: f.yaw ?? 0, walks: false, doing: null } as FolkNow, y: 0, d: Infinity, there: false, view: null, doing: null, left: 0, thing: f.with ? thingOf(f.with.kind, (f.with.v ?? i) % (PIECES[f.with.kind]?.variants ?? 1)) : null, yaw: f.yaw ?? 0, begun: false }));
  const tierOf = (f: FolkDef): DungeonGround['tiers'][number] => g.tiers.find((t) => t.id === f.tier) ?? g.tiers[0]!, /** On his own floor, or on the way to it. */ heightOf = (f: FolkDef, x: number, z: number): number => { if (f.y !== undefined) return f.y; const y = tierOf(f).height(x, z); return Number.isFinite(y) && tierOf(f).inside(x, z) ? y : g.tiers[0]!.height(x, z); }, order = all.filter((o) => o.f.look !== 'none');
  const strip = (o: One): void => { if (!o.view) return; object.remove(o.view.object); o.view.dispose(); o.view = null; o.doing = null; };
  // A lamp is a point of light long before it is a lamp.
  const lights = all.filter((o) => o.f.with?.light || o.f.lamp), glow = new THREE.BufferGeometry(), spots = new Float32Array(Math.max(1, lights.length) * 3), halo = new THREE.Points(glow, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHigh: { value: 1 } },
    vertexShader: 'uniform float uHigh; varying float vFar; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * p; float d = -p.z; vFar = clamp( ( 240.0 - d ) / 60.0, 0.0, 1.0 ) * ( 0.35 + 0.65 * smoothstep( 6.0, 40.0, d ) ); gl_PointSize = max( 5.0, 1.5 * projectionMatrix[1][1] * uHigh / d ); }',
    fragmentShader: 'varying float vFar; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; float a = pow( max( 0.0, 1.0 - r ), 2.4 ); gl_FragColor = vec4( vec3( 1.0, 0.62, 0.26 ) * a * vFar, 1.0 ); }' }));
  glow.setAttribute('position', new THREE.BufferAttribute(spots, 3)); halo.frustumCulled = false; halo.visible = lights.length > 0; halo.renderOrder = 3;
  halo.onBeforeRender = (r): void => { (halo.material.uniforms.uHigh as { value: number }).value = r.getRenderTarget()?.height ?? r.domElement.height; }; object.add(halo);
  let turn = 0, word: string | null = null; const beside = new Map<One, { since: number; quiet: number }>();

  return {
    object,
    said() { const w = word; word = null; return w; },
    update(dt, serverNow, state, eye, me) {
      const since = serverNow - (state?.startedAt ?? 0), has = (e: string): boolean => (e.startsWith('boss:') ? state?.bosses[e.split(':')[1] as never] === 'down' : e.startsWith('use:') ? state?.used.includes(e.slice(4)) === true : false);
      for (const o of all) {
        o.there = folkIsThere(o.f, has); const own = o.f.clock ? state?.clocks?.[o.f.clock] : undefined; folkAt(o.f, o.f.clock ? (own && own.stands === undefined ? serverNow - own.from : 0) : since, o.now); const y = heightOf(o.f, o.now.x, o.now.z); if (Number.isFinite(y)) o.y = o.begun ? o.y + (y - o.y) * Math.min(1, dt * 9) : y;
        // Round a corner people turn, they do not snap.
        const d = o.now.yaw - o.yaw; o.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (o.begun ? Math.min(1, dt * 4.5) : 1); o.begun = true;
        o.d = Math.hypot(o.now.x - eye.x, o.y - eye.y, o.now.z - eye.z); if (!o.thing) continue;
        const w = o.f.with!, s = Math.sin(o.yaw), c = Math.cos(o.yaw), a = w.ahead ?? 0, b = w.side ?? 0; o.thing.visible = o.there && o.d < THING_M;
        o.thing.position.set(o.now.x + s * a + c * b, o.y + (w.up ?? 0) + (o.now.walks ? 0.025 * Math.sin(serverNow / 180 + o.f.x) : 0), o.now.z + c * a - s * b); o.thing.rotation.y = o.yaw;
      }
      for (const [i, o] of lights.entries()) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); if (o.f.lamp) { spots[i * 3] = o.now.x + s * 0.4 - c * 0.32; spots[i * 3 + 1] = o.there ? o.y + o.f.lamp : -999; spots[i * 3 + 2] = o.now.z + c * 0.4 + s * 0.32; continue; } const p = o.thing!.position; spots[i * 3] = p.x + s * 0.34; spots[i * 3 + 1] = o.there ? p.y + o.f.with!.light! : -999; spots[i * 3 + 2] = p.z + c * 0.34; }
      if (lights.length) glow.getAttribute('position').needsUpdate = true;
      // The nearest have a body: one more in each picture, so that nobody waits for a crowd to get dressed.
      order.sort((a, b) => (a.there ? a.d : 1e9) - (b.there ? b.d : 1e9)); let dressed = false; turn++;
      for (const [i, o] of order.entries()) {
        if (o.f.look === 'none') continue; if (!o.there || o.d > BODY_M + 8 || i >= MOST + 3 || /* a better body has come for him (render/models) */ o.view?.awaits?.(o.d)) strip(o);
        if (!o.view) {
          if (dressed || !o.there || o.d > BODY_M || i >= MOST) continue; dressed = true; const enemy = Object.hasOwn(ENEMIES, o.f.look);
          o.view = createCharacter({ kind: enemy ? 'enemy' : 'npc', def: o.f.look, seed: Math.round(o.f.x * 13 + o.f.z * 7), scale: (enemy ? ENEMIES[o.f.look as EnemyId].scale ?? 1 : 1) * (o.f.size ?? 1), level: 1, ...(o.f.tint ? { tint: o.f.tint } : {}) }); o.view.setCombat(false); o.view.setGhost(!o.f.solid); object.add(o.view.object);
        }
        const v = o.view; o.left += dt; v.object.position.set(o.now.x, o.y, o.now.z); v.object.rotation.y = o.yaw;
        const walks = o.now.walks && !o.f.carried, doing = walks ? null : o.f.carried ? o.f.doing ?? null : o.now.doing; if (doing !== o.doing) { o.doing = doing; v.setDoing(doing); }
        // Whoever stands beside him for a moment hears what he has been saying all the time.
        if (o.f.says?.length) { const near = Math.hypot(o.now.x - me.x, o.now.z - me.z) < HEARS_M && Math.abs(o.y - me.y) < 2.5, b = beside.get(o) ?? { since: 0, quiet: 0 }; b.since = near ? b.since + dt : 0; b.quiet = Math.max(0, b.quiet - dt); if (near && b.since > 0.7 && b.quiet <= 0) { word = o.f.says[Math.floor((serverNow / 997 + i) % o.f.says.length)]!; b.quiet = 45; } beside.set(o, b); }
        // Far off nobody counts their steps.
        if (o.d < CALM_M || (turn + i) % 3 === 0) { v.update(Math.min(0.2, o.left), { speed: walks ? o.f.round?.pace ?? 1.2 : 0, moveAngle: 0, grounded: true, vy: 0 }); o.left = 0; }
      }
    },
    dispose() { for (const o of all) strip(o); for (const q of geos.values()) q.dispose(); mat.dispose(); glow.dispose(); halo.material.dispose(); object.removeFromParent(); },
  };
}

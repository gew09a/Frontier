import * as THREE from 'three';
import { DUNGEONS, dungeonZone, groundOf, placed, resolveCollisions, type DungeonDef, type DungeonId } from '@frontier/shared';
import { createDungeonCollision } from '../game/party/dungeonCollision.ts';
import { createOrbitCamera } from '../render/camera.ts';
import { createDungeon } from '../render/env/dungeon/index.ts';
import { updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';

/**
 * Finds holes, for any dungeon: `?mode=holes&hall=<id>[&level=0]`, driven by holes.mjs.
 *
 * Somebody stands everywhere one can stand, looks into every direction with the game's own camera, and every point of the picture says what it is: the front of something
 * and how far off, the back of something that has only a front (one looks through it in the game), the sky or the water, or nothing at all. Nothing and backs are holes, whatever
 * lies behind them happens to look like; but not a back with something right behind it, and not what stands between the lens and him, for that is meant to be looked through. Of a hole one knows the place in the world where it begins, so that a thousand pictures of it are one line in a list.
 */
const W = 176, H = 99, FAR = 900, NEAR = 0.1, STEP = 3.2, VIEWS = 14;
/** Something this near behind a back closes it. */
const THIN = 0.8;
/** What a point of the picture is. */
const NOTHING = 0, FRONT = 50, WATER = 100, SKY = 150, BACK = 200;
const SKIES = /^(river|hung|evening|evening sky|lead|swallows)$/, WET = /^mere$/;
/** So far off is whoever one looks at, and: only fronts this time. */
const ASK = { hMe: { value: 0 }, hFronts: { value: 0 } };
const CODE = (what: number, both: boolean, turned: boolean): string => `
  { float hd = ${(NEAR * FAR).toFixed(3)} / ( ${FAR.toFixed(1)} - gl_FragCoord.z * ${(FAR - NEAR).toFixed(1)} ), hv = floor( hd * 60.0 );
  ${both ? 'bool front = true;' : `bool front = ${turned ? '!' : ''}gl_FrontFacing;`}
  if ( ! front && ( hFronts > 0.5 || hd < hMe - 0.3 ) ) discard;
  // The back of a thing with two skins lies a finger behind its front, or the two would fight.
  gl_FragDepth = gl_FragCoord.z + ( front ? 0.0 : ${(NEAR * 0.08).toFixed(5)} / ( hd * hd ) );
  gl_FragColor = vec4( ( front ? ${what.toFixed(1)} : ${BACK.toFixed(1)} ) / 255.0, floor( hv / 256.0 ) / 255.0, mod( hv, 256.0 ) / 255.0, 1.0 ); }
`;
const last = (src: string, add: string): string => { const i = src.lastIndexOf('}'); return `${src.slice(0, i)}${add}}`; };

export interface Hole { kind: 'nothing' | 'back' | 'open'; x: number; y: number; z: number; views: number; points: number; most: number; /** From where it is largest. */ at: { x: number; z: number; tier: string; yaw: number; pitch: number; back: number; room: string }; eye: [number, number, number] }

export function holesScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const id = (q.get('hall') ?? 'drowned_abbey') as DungeonId, def: DungeonDef = DUNGEONS[id], g = groundOf(id), env = createDungeon(dungeonZone(def)), level = Number(q.get('level') ?? 3);
  scene.add(env.object); scene.background = null; scene.fog = new THREE.Fog(0, 1, 2);
  const open = def.gates.filter((d) => d.open || q.has('doors')).map((d) => d.id), state = { id, size: 1, startedAt: 0, endedAt: null, open, used: [], bosses: {}, checkpoint: def.checkpoints[0]!.id, pools: {}, clocks: Object.fromEntries((def.clocks ?? []).map((c) => [c.id, { from: 0, ...(c.stopped ? { stands: 0 } : {}) }])) };
  let ms = 60_000, t = 60; env.setDungeon?.(state as never, () => ms); env.setDetail?.(level as never);
  (env.object.userData.whole as (() => void) | undefined)?.();
  const walls = createDungeonCollision(dungeonZone(def)); walls.apply(state as never);
  const orbit = createOrbitCamera(camera, { shake: false, mouseSensitivity: 1 } as Parameters<typeof createOrbitCamera>[1]); orbit.setWorld(walls.world); orbit.setClosed(env.closed ?? null);
  camera.fov = 58; camera.near = NEAR; camera.far = FAR; camera.aspect = W / H; camera.updateProjectionMatrix();

  // Everything says what it is. Whatever is only light, mist or glass says nothing.
  const done = new Set<THREE.Material>(), dress = (o: THREE.Object3D, sky: boolean, wet: boolean): void => {
    const s = sky || SKIES.test(o.name), w = wet || WET.test(o.name), m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (o.name === 'folk' || o.name === 'abbey-life' || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) { o.visible = false; o.onBeforeRender = () => {}; keep.add(o); return; }
    if (m && !Array.isArray(m)) {
      if (m.transparent && !s && !w) { keep.add(o); } else if (!done.has(m)) {
        done.add(m); const both = m.side === THREE.DoubleSide || s || w, code = CODE(s ? SKY : w ? WATER : FRONT, both, m.side === THREE.BackSide), head = 'uniform float hMe, hFronts;\n'; m.side = THREE.DoubleSide; m.transparent = false; m.blending = THREE.NoBlending; m.toneMapped = false;
        const sm = m as THREE.ShaderMaterial; if (sm.isShaderMaterial) { sm.fragmentShader = head + last(sm.fragmentShader, code); Object.assign(sm.uniforms, ASK); } else { const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = head + last(sh.fragmentShader, code); Object.assign(sh.uniforms, ASK); }; m.customProgramCacheKey = () => `${key()} holes ${s ? 1 : 0}${w ? 1 : 0}${both ? 1 : 0}${m.side}`; }
        m.needsUpdate = true;
      }
    }
    for (const c of o.children) dress(c, s, w);
  }, keep = new Set<THREE.Object3D>();
  // Let it dress first: some of it comes only with the first picture.
  const here = def.checkpoints[0]!; for (let i = 0; i < 20; i++) env.update(0.1, (t += 0.1), new THREE.Vector3(here.x, g.height(here.x, here.z), here.z), camera);
  dress(env.object, false, false);
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, colorSpace: THREE.NoColorSpace, depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Uint8Array(W * H * 4), behind = new Uint8Array(W * H * 4), label = new Int32Array(W * H), stack = new Int32Array(W * H);
  renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NoToneMapping;

  // Everywhere one can stand.
  const spots: { x: number; y: number; z: number; tier: string; room: string }[] = [];
  for (const tier of g.tiers) { const b = tier.bounds; for (let x = b.minX + 0.4; x < b.maxX; x += STEP) for (let z = b.minZ + 0.4; z < b.maxZ; z += STEP) { if (!tier.inside(x, z)) continue; const sx = placed(def, { x, ...(tier.id ? { tier: tier.id } : {}) }), p = { ...resolveCollisions(walls.world, sx, z, 0.42) }, nx = x + (p.x - sx), nz = p.z; const q = resolveCollisions(walls.world, p.x, p.z, 0.42); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02 || Math.hypot(p.x - sx, p.z - z) > 1.2 || !tier.inside(nx, nz) || Math.max(Math.abs(tier.height(nx + 0.4, nz) - tier.height(nx - 0.4, nz)), Math.abs(tier.height(nx, nz + 0.4) - tier.height(nx, nz - 0.4))) > 1.3) continue; spots.push({ x: nx, y: tier.height(nx, nz), z: nz, tier: tier.id ?? '', room: tier.at(nx, nz)?.room.id ?? '' }); } }
  const buried = new Set(def.rooms.filter((r) => r.storey < 1 && ['vault', 'barrel', 'timber', 'rock'].includes(r.roof)).map((r) => r.id)), focus = new THREE.Vector3(), way = new THREE.Vector3(), axis = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const extra = (list: readonly { x: number; y: number; z: number; room: string }[]): void => { for (const s of list) spots.push({ ...s, tier: 'top' }); };

  /** Looks about from the spots `from`, `from + by`, …; at most so many ms. */
  const look = (from: number, by: number, budget: number): { next: number; of: number; views: number; holes: Hole[] } => {
    const found = new Map<string, Hole>(), t0 = performance.now(); let i = from, views = 0;
    for (; i < spots.length && performance.now() - t0 < budget; i += by) {
      const s = spots[i]!; focus.set(s.x, s.y, s.z); ms += 400;
      for (let v = 0; v < VIEWS; v++) {
        // Eight directions as one plays, four looking up, and two close behind him.
        const near = v >= 12, pitch = v < 8 ? 0.24 : near ? 0.5 : -0.22;
        orbit.yaw = v < 8 ? (v / 8) * Math.PI * 2 + (i % 4) * 0.19 : near ? (v - 12) * Math.PI + i : ((v - 8) / 4) * Math.PI * 2 + (i % 5) * 0.31; orbit.pitch = pitch; if (v === 0 || near) for (let k = 0; k < 6; k++) orbit.zoom(near ? -1 : 1); if (v === 0) for (let k = 0; k < 6; k++) orbit.zoom(k < 3 ? -1 : 0);
        env.update(0.12, (t += 0.12), focus, camera);
        // What is put together only for whoever comes near (world/closeUp.ts) has to stand there now, and in the finder's own paint.
        if (v === 0 && env.object.userData.close) { (env.object.userData.close as () => void)(); dress(env.object, false, false); }
        for (let k = 0; k < 7; k++) orbit.update(0.12, s.x, s.y, s.z); env.update(0.12, (t += 0.12), focus, camera); updateSeeThrough(camera, s.x, s.y, s.z, 0);
        for (const o of keep) o.visible = false; camera.updateMatrixWorld();
        ASK.hMe.value = Math.hypot(camera.position.x - s.x, camera.position.y - s.y - 1.4, camera.position.z - s.z); ASK.hFronts.value = 0;
        renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, W, H, px); views++;
        let backs = 0; for (let k = 0; k < px.length; k += 4) if (px[k]! > 175) backs++;
        if (backs > 2) {
          // What one sees through it. Right behind it: it was the back of a slab that lies on something.
          ASK.hFronts.value = 1; renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, W, H, behind);
          for (let k = 0; k < px.length; k += 4) if (px[k]! > 175 && behind[k]! >= 25 && (behind[k + 1]! - px[k + 1]!) * 256 + behind[k + 2]! - px[k + 2]! < 60 * THIN) { px[k] = behind[k]!; px[k + 1] = behind[k + 1]!; px[k + 2] = behind[k + 2]!; }
        }
        renderer.setRenderTarget(null);
        camera.matrixWorld.extractBasis(axis[0], axis[1], axis[2]); const eye = camera.position, tan = Math.tan((camera.fov * Math.PI) / 360), aspect = W / H;
        const point = (k: number, d: number): [number, number, number] => { const u = (((k % W) + 0.5) / W) * 2 - 1, w = ((Math.floor(k / W) + 0.5) / H) * 2 - 1; way.copy(axis[2]).negate().addScaledVector(axis[0], u * tan * aspect).addScaledVector(axis[1], w * tan); return [eye.x + way.x * d, eye.y + way.y * d, eye.z + way.z * d]; };
        const deep = (k: number): number => (px[k * 4 + 1]! * 256 + px[k * 4 + 2]!) / 60, kindOf = (k: number): Hole['kind'] | null => { const c = px[k * 4]!; return c < 25 ? 'nothing' : c > 175 ? 'back' : c > 75 && buried.has(s.room) ? 'open' : null; };
        label.fill(0);
        for (let k0 = 0; k0 < W * H; k0++) {
          if (label[k0]) continue; const kind = kindOf(k0); if (!kind) continue; let n = 0, top = 0, best = Infinity, bk = k0; stack[top++] = k0; label[k0] = 1;
          while (top > 0) {
            const k = stack[--top]!, x = k % W, y = (k / W) | 0; n++; if (kind === 'back') { const d = deep(k); if (d < best) { best = d; bk = k; } }
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = x + a, w = y + b; if (u < 0 || w < 0 || u >= W || w >= H) continue; const j = w * W + u; if (label[j]) continue; const other = kindOf(j); if (other === kind) { label[j] = 1; stack[top++] = j; } else if (kind !== 'back' && px[j * 4]! >= 25) { const d = deep(j); if (d < best) { best = d; bk = j; } } }
          }
          if (n < 3) continue; const p = best < Infinity ? point(bk, best) : ([eye.x, eye.y, eye.z] as [number, number, number]), key = `${kind} ${p.map((c) => Math.round(c / 1.6)).join(' ')}`, was = found.get(key), at = { x: +s.x.toFixed(2), z: +s.z.toFixed(2), tier: s.tier, yaw: +orbit.yaw.toFixed(3), pitch, back: near ? 0 : 1, room: s.room };
          if (!was) found.set(key, { kind, x: +p[0].toFixed(1), y: +p[1].toFixed(1), z: +p[2].toFixed(1), views: 1, points: n, most: n, at, eye: [+eye.x.toFixed(2), +eye.y.toFixed(2), +eye.z.toFixed(2)] }); else { was.views++; was.points += n; if (n > was.most) { was.most = n; was.at = at; was.eye = [+eye.x.toFixed(2), +eye.y.toFixed(2), +eye.z.toFixed(2)]; was.x = +p[0].toFixed(1); was.y = +p[1].toFixed(1); was.z = +p[2].toFixed(1); } }
        }
      }
    }
    return { next: i, of: spots.length, views, holes: [...found.values()] };
  };
  /** Only from these rooms: to look at one again that has been mended. */
  const only = (rooms: readonly string[]): void => { const stay = spots.filter((s) => rooms.includes(s.room)); spots.length = 0; spots.push(...stay); };
  Object.assign(window, { __holes: look, __extra: extra, __only: only, __loud: () => { renderer.setRenderTarget(null); renderer.render(scene, camera); } });
}

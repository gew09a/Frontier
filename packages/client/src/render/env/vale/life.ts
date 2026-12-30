import * as THREE from 'three';
import { AREAS, BROOK, HORSES, areaAt, brookAt, FOOTPRINTS, LAKE, TOWN, VALE_STRUCTURES, WATER_Y, lakeAt, mulberry32, valeGround, valeHeight, valeRoadDistance, type AreaId } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createWorldMaterial } from '../../materials/index.ts';
import { hours } from './mood.ts';
import { bird, butterfly, cat, cow, deer, dog, duck, fish, frog, goose, hen, horse, rabbit, ripple, squirrel } from '../kit/vale/beasts.ts';
import { propGeometry, type Prop } from '../kit/prop.ts';
import { dist } from '../noise.ts';
import { QuickBatch } from '../quickBatch.ts';
import { COMPANY_SIZE, createCompany, type Species } from './company.ts';
import { CROWS } from './dressing.ts';
import { createHerd } from './herd.ts';
import { TROUT, createTrout } from './trout.ts';

/**
 * Hens, dogs, rabbits, deer, birds and butterflies: here for the eye only. The server knows nothing
 * of them and nothing can touch them; they mind the player, never the other way round. All of them
 * are one BatchedMesh, so the whole bestiary costs one draw call and its shadow.
 */
const PATCH = /* glsl */`
if ( aFx.z > 1.5 ) {
  // Wings beat about the body: the further out, the wider the arc.
  float ph = uTime * 15.0 + batchingMatrix[3].x * 1.3 + batchingMatrix[3].z * 2.1;
  transformed.y += abs( position.x ) * sin( ph ) * ( aFx.z - 1.0 );
  transformed.x *= 1.0 - 0.22 * abs( sin( ph ) );
} else if ( aFx.z < 0.0 ) {
  bool other = aFx.z < -9.9;
  float hip = -aFx.z - ( other ? 10.0 : 0.0 );
  transformed.z += max( 0.0, hip - position.y ) * sin( uTime * 13.0 + ( other ? 3.1416 : 0.0 ) ) * 0.75;
}
`;

export const MODELS = {
  hen: () => hen(false, false), henPeck: () => hen(false, true), henRed: () => hen(true, false), henRedPeck: () => hen(true, true),
  pigeon: () => bird('pigeon', false), pigeonFly: () => bird('pigeon', true), crow: () => bird('crow', false), crowFly: () => bird('crow', true), gull: () => bird('gull', false), gullFly: () => bird('gull', true),
  rabbit: () => rabbit(false), rabbitRun: () => rabbit(true), deer: () => deer(false, false), deerRun: () => deer(true, false), stag: () => deer(false, true), stagRun: () => deer(true, true),
  dog: () => dog('sit'), dogRun: () => dog('run'), duck: () => duck(false), drake: () => duck(true), white: () => butterfly('#fff4d8'), amber: () => butterfly('#f0a03c'), blue: () => butterfly('#8fb4f0'),
  sparrow: () => bird('sparrow', false), sparrowFly: () => bird('sparrow', true), jay: () => bird('jay', false), jayFly: () => bird('jay', true), frog: () => frog(false), frogLeap: () => frog(true),
  squirrel: () => squirrel(false), squirrelEat: () => squirrel(false, true), squirrelRun: () => squirrel(true), catSit: () => cat('sit', 'ginger'), catWalk: () => cat('walk', 'ginger'), catLoaf: () => cat('loaf', 'ginger'), greySit: () => cat('sit', 'grey'), greyWalk: () => cat('walk', 'grey'), greyLoaf: () => cat('loaf', 'grey'),
  fish: () => fish(), ripple: () => ripple(), goose: () => goose(false), gooseGraze: () => goose(true), cow: () => cow(false, false), cowGraze: () => cow(true, false), horse: () => horse(false, false), horseLow: () => horse(true, false), greyHorse: () => horse(false, true), greyHorseLow: () => horse(true, true),
} satisfies Record<string, () => Prop>;
type Model = keyof typeof MODELS;

type Kind = 'hen' | 'dog' | 'cat' | 'bird' | 'grazer' | 'duck' | 'butterfly';
interface Beast {
  kind: Kind; still: Model; moving: Model; low: Model;
  hx: number; hz: number; /** How far it strays from home. */ stray: number;
  x: number; y: number; z: number; yaw: number;
  tx: number; tz: number;
  /** Seconds until it thinks again. */
  t: number;
  state: 'idle' | 'low' | 'walk' | 'flee' | 'gone';
  speed: number; /** Someone this close is too close. */ shy: number;
  scale: number; seed: number; age: number;
  id: number; shown: Model | null;
}

/** Further than this from the player nothing here moves or is drawn. */
const SEEN = 85;

const solid = VALE_STRUCTURES.map((s) => { const f = FOOTPRINTS[s.kind]; return { x: s.x, z: s.z, r: f.k === 'none' ? 0 : f.k === 'circle' ? f.r * s.s : Math.hypot(f.hx, f.hz) * s.s }; }).filter((s) => s.r > 0);
export const clear = (x: number, z: number, r: number): boolean => { for (const s of solid) if ((s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + r) ** 2) return false; return true; };

export interface Life { readonly mesh: THREE.BatchedMesh; /** Those with bones; at the origin of the scene. */ readonly herd: THREE.Group; update(dt: number, time: number, x: number, z: number): void; dispose(): void }

function population(): Beast[] {
  const r = mulberry32(1206), out: Beast[] = [];
  const add = (kind: Kind, still: Model, moving: Model, low: Model, x: number, z: number, stray: number, speed: number, shy: number, scale = 1): void => {
    out.push({ kind, still, moving, low, hx: x, hz: z, stray, x, y: 0, z, yaw: r() * 6.283, tx: x, tz: z, t: r() * 4, state: 'idle', speed, shy, scale: scale * (0.92 + r() * 0.16), seed: r(), age: 0, id: -1, shown: null });
  };
  const around = (cx: number, cz: number, from: number, to: number, ok: (x: number, z: number) => boolean): [number, number] => {
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = from + r() * (to - from), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (ok(x, z)) return [x, z]; }
    return [cx, cz];
  };
  // Hens: behind the houses of the town, and all over the farmyard.
  for (const [cx, cz, n] of [[TOWN.x - 31, TOWN.z + 13, 5], [TOWN.x + 21, TOWN.z + 33, 4], [AREAS.goldmeadow.x + 7, AREAS.goldmeadow.z + 4, 6], [AREAS.goldmeadow.x - 5, AREAS.goldmeadow.z - 2, 4], [168, 74, 3]] as const) for (let i = 0; i < n; i++) {
    const [x, z] = around(cx, cz, 0, 4.5, (px, pz) => clear(px, pz, 0.6)), red = r() < 0.55;
    add('hen', red ? 'henRed' : 'hen', red ? 'henRed' : 'hen', red ? 'henRedPeck' : 'henPeck', x, z, 3.4, 0.9, 2.1, 1.12);
  }
  add('dog', 'dog', 'dogRun', 'dog', TOWN.x - 6, TOWN.z + 9, 13, 2.6, 0, 1.05); add('dog', 'dog', 'dogRun', 'dog', AREAS.goldmeadow.x + 3, AREAS.goldmeadow.z + 1, 11, 2.6, 0, 1.05);
  // Cats have places of their own, and look at everybody from there.
  for (const [i, [x, z]] of ([[TOWN.x + 18, TOWN.z - 14], [TOWN.x - 26, TOWN.z - 12], [TOWN.x + 4, TOWN.z + 30], [AREAS.goldmeadow.x - 8, AREAS.goldmeadow.z + 10], [AREAS.northwatch.x + 5, AREAS.northwatch.z + 6]] as const).entries()) { const [cx, cz] = around(x, z, 0, 6, (px, pz) => clear(px, pz, 0.5)), g = i % 2 === 1; add('cat', g ? 'greySit' : 'catSit', g ? 'greyWalk' : 'catWalk', g ? 'greyLoaf' : 'catLoaf', cx, cz, 9, 1.1, 0, 1.25); }
  // Birds sit about in flocks and all go up together.
  const flock = (cx: number, cz: number, n: number, spread: number, kind: 'pigeon' | 'crow' | 'gull', shy: number) => { for (let i = 0; i < n; i++) { const [x, z] = around(cx, cz, 0.3, spread, (px, pz) => clear(px, pz, 0.3)); add('bird', kind, `${kind}Fly`, kind, x, z, 1.2, 0.5, shy, 1.25); } };
  flock(TOWN.x + 7, TOWN.z - 4.5, 6, 2.6, 'pigeon', 3.2); flock(TOWN.x - 16, TOWN.z + 2, 5, 2.2, 'pigeon', 3.2); flock(CROWS.x, CROWS.z, 6, 4, 'crow', 7); flock(-60, 116, 5, 3, 'pigeon', 8); flock(60, 119, 5, 3, 'pigeon', 8);
  flock(AREAS.goldmeadow.x - 34, AREAS.goldmeadow.z + 8, 5, 4, 'crow', 9);
  for (const [dx, dz] of [[-14, 12], [8, -2], [2, 26], [-26, -8], [20, 8]] as const) flock(AREAS.barrowfield.x + dx, AREAS.barrowfield.z + dz, 5, 3.4, 'crow', 9);
  flock(AREAS.thornkeep.x + 4, AREAS.thornkeep.z + 44, 5, 3, 'crow', 10); flock(178, 78, 5, 3, 'gull', 6); flock(178, 34, 6, 4, 'gull', 9);
  const meadow = (x: number, z: number) => { const g = valeGround(x, z); return Math.max(g.town, g.farm * 0.6, g.forest, g.web, g.stone, g.grave, g.blight, g.shore) < 0.35 && valeRoadDistance(x, z) > 7 && clear(x, z, 2); };
  for (let i = 0; i < 6; i++) { const [x, z] = around(0, 60, 62, 190, meadow); add('grazer', 'rabbit', 'rabbitRun', 'rabbit', x, z, 3, 5.6, 9, 1.35); }
  for (const [cx, cz] of [[70, 178], [-70, 200], [80, 30], [-84, 20], [-60, -60], [92, 246]] as const) { const [x, z] = around(cx, cz, 0, 20, (px, pz) => valeRoadDistance(px, pz) > 9 && clear(px, pz, 3)); for (let i = 0; i < 3; i++) add('grazer', i ? 'deer' : 'stag', i ? 'deerRun' : 'stagRun', i ? 'deer' : 'stag', x + i * 2.1 - 2, z + (i % 2) * 2.4, 5, 8.2, 20); }
  for (let i = 0; i < 7; i++) { const [x, z] = around(LAKE.x - 26, LAKE.z + 6, 0, 26, (px, pz) => lakeAt(px, pz) < 0.76); add('duck', i % 2 ? 'drake' : 'duck', i % 2 ? 'drake' : 'duck', 'duck', x, z, 8, 0.6, 0, 1.4); }
  for (let i = 0; i < 16; i++) add('butterfly', (['white', 'amber', 'blue'] as const)[i % 3]!, (['white', 'amber', 'blue'] as const)[i % 3]!, 'white', TOWN.x, TOWN.z, 22, 1.4, 0, 1.5);
  // Hettie Strang has horses, and one can see that she has. They stay where they are, and look up when they have finished.
  if (HORSES) for (const [k, low, dx, dz, yaw] of [['horse', 'horseLow', 38.7, -9, 0.5], ['greyHorse', 'greyHorseLow', 42.6, -9.1, -0.7]] as const) { add('grazer', k, k, low, TOWN.x + dx, TOWN.z + dz, 0, 1, 0, 0.98); out.at(-1)!.yaw = yaw; }
  return out;
}

export function* lifeSteps(): Steps<Life> {
  const beasts = population(), geos: [Model, THREE.BufferGeometry][] = [], ids = {} as Record<Model, number>;
  yield 0.2;
  for (const k of Object.keys(MODELS) as Model[]) { geos.push([k, propGeometry(MODELS[k]())]); yield 0.2 + (0.7 * geos.length) / Object.keys(MODELS).length; }
  let verts = 0, idx = 0;
  for (const [, g] of geos) { verts += g.getAttribute('position').count; idx += g.index!.count; }
  const mat = createWorldMaterial({ key: 'life', patch: (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `${PATCH}\n#include <project_vertex>`);
    // Fur and feathers are the colour of leaves and earth, which is what they are for. Here somebody has to see them.
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = min( vec3( 1.0 ), diffuseColor.rgb * 1.38 + 0.045 );');
  } });
  const mesh = new QuickBatch(beasts.length + COMPANY_SIZE + FISH * 2 + TROUT, verts, idx, mat);
  // A shadow material of its own: the one three.js lends to everybody is the people's, and would be made ready for the other kind twice in every frame.
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial();
  mesh.name = 'life'; mesh.castShadow = mesh.receiveShadow = true;
  for (const [k, g] of geos) { ids[k] = mesh.addGeometry(g); g.dispose(); }
  // Whoever has been made by hand steps in for ours (herd.ts).
  const herd = createHerd(mesh);
  for (const b of beasts) { b.id = herd.addInstance(ids[b.still]); herd.setVisibleAt(b.id, false); b.y = valeHeight(b.x, b.z); }

  const company = createCompany(herd, ids, { height: valeHeight, who: (x, z) => whoLives(x, z, hours.night), clear: (x, z, r) => dryFor(x, z, r) && valeRoadDistance(x, z) > 2.5 }), leaps = createLeaps(mesh, ids.fish, ids.ripple), trout = createTrout(mesh, ids.fish);

  // Decoration may roll its own dice: nobody else ever sees these animals.
  const dice = mulberry32(77), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const show = (b: Beast, model: Model | null): void => {
    if (b.shown === model) return;
    if ((b.shown === null) !== (model === null)) herd.setVisibleAt(b.id, model !== null);
    if (model) herd.setGeometryIdAt(b.id, ids[model]);
    b.shown = model;
  };
  const turn = (b: Beast, to: number, k: number): void => { const d = to - b.yaw; b.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k); };
  const wander = (b: Beast): void => {
    for (let i = 0; i < 5; i++) {
      const a = dice() * 6.283, d = b.stray * Math.sqrt(dice()), x = b.hx + Math.sin(a) * d, z = b.hz + Math.cos(a) * d;
      // Not through a wall either: the middle of the way has to be free as well.
      if (!clear(x, z, 0.35) || !clear((x + b.x) / 2, (z + b.z) / 2, 0.35)) continue;
      b.tx = x; b.tz = z; b.state = 'walk'; b.t = 7;
      return;
    }
    b.t = 1;
  };
  /** One step towards the target; true on arrival. */
  const step = (b: Beast, speed: number, dt: number, agility: number): boolean => {
    const dx = b.tx - b.x, dz = b.tz - b.z, d = dist(dx, dz);
    if (d < 0.15) return true;
    turn(b, Math.atan2(dx, dz), dt * agility);
    const go = Math.min(d, speed * dt);
    b.x += (dx / d) * go; b.z += (dz / d) * go;
    return false;
  };

  return {
    mesh, herd: herd.object,
    update(dt, time, px, pz) {
      company.update(dt, time, px, pz); leaps(dt, px, pz); trout(dt, time, px, pz);
      for (let i = 0; i < beasts.length; i++) {
        const b = beasts[i]!, dx = b.x - px, dz = b.z - pz, near = dist(dx, dz), home = dist(b.hx - px, b.hz - pz);
        if (b.kind === 'butterfly') {
          // They keep company wherever flowers grow, instead of living in one place.
          b.age -= dt;
          if (near > 30 || b.age < 0) {
            const a = dice() * 6.283, d = 7 + dice() * 18; b.hx = px + Math.sin(a) * d; b.hz = pz + Math.cos(a) * d; b.x = b.hx; b.z = b.hz; b.age = 14 + dice() * 20;
            const g = valeGround(b.hx, b.hz); b.state = Math.max(g.town * 0.4, g.forest * 0.6, g.web, g.stone, g.grave, g.blight, g.shore * 0.6) < 0.5 ? 'idle' : 'gone';
          }
          if (b.state === 'gone') { show(b, null); continue; }
          const w = time * 0.55 + b.seed * 40; b.x = b.hx + Math.sin(w) * 2.4 + Math.sin(w * 2.3) * 0.9; b.z = b.hz + Math.cos(w * 0.8) * 2.4 + Math.cos(w * 2.9) * 0.7;
          b.y = valeHeight(b.x, b.z) + 0.9 + Math.sin(w * 3.1) * 0.35; b.yaw = w * 1.4;
        } else if (Math.min(near, home) > SEEN) { show(b, null); continue; } else {
          b.t -= dt;
          if (b.shy > 0 && near < b.shy && b.state !== 'flee' && b.state !== 'gone') {
            const a = Math.atan2(dx, dz) + (b.seed - 0.5) * 1.3, far = b.kind === 'hen' ? 3.2 : b.kind === 'bird' ? 60 : 34;
            b.tx = b.x + Math.sin(a) * far; b.tz = b.z + Math.cos(a) * far; b.state = 'flee'; b.age = b.kind === 'bird' ? -b.seed * 0.35 : 0;
          }
          if (b.state === 'idle' || b.state === 'low') {
            if (b.t <= 0) { const roll = dice(); if (roll < 0.45) { b.state = b.state === 'low' ? 'idle' : 'low'; b.t = b.kind === 'cat' ? 8 + dice() * 20 : 0.7 + dice() * 2; } else if (roll < 0.8 || b.kind === 'duck') wander(b); else b.t = 1 + dice() * 3; }
          } else if (b.state === 'walk') {
            if (step(b, b.speed * (b.kind === 'grazer' ? 0.16 : 1), dt, 5) || b.t <= 0) { b.state = 'idle'; b.t = 1 + dice() * (b.kind === 'dog' ? 9 : b.kind === 'cat' ? 24 : 4); }
          } else if (b.state === 'flee') {
            b.age += dt;
            if (b.age > 0 && (step(b, b.kind === 'bird' ? 9 : b.kind === 'hen' ? 3 : b.speed, dt, 9) || b.age > 9)) {
              if (b.kind === 'hen') { b.state = 'idle'; b.t = 1; } else { b.state = 'gone'; b.t = 16 + b.seed * 14; }
            }
          } else if (b.t <= 0 && home > (b.kind === 'bird' ? 24 : 46)) { b.x = b.hx; b.z = b.hz; b.age = 0; b.state = 'idle'; b.t = 2; }
          b.y = b.kind === 'duck' ? WATER_Y + 0.02 * Math.sin(time * 1.7 + b.seed * 9) : valeHeight(b.x, b.z);
        }
        if (b.state === 'gone' || Math.min(near, home) > SEEN) { show(b, null); continue; }
        const runs = b.state === 'flee' && b.age > 0, walks = b.state === 'walk';
        let lift = 0, pitch = 0, roll = 0; const own = herd.plays(b.still);
        if (b.kind === 'bird' && runs) { lift = Math.min(16, b.age * 3.6 + b.age * b.age * 0.35); pitch = -0.25; roll = Math.sin(b.age * 2 + b.seed * 6) * 0.25; }
        else if (own) { /* He knows how to walk. */ } else if (b.kind === 'grazer' && runs) { const h = b.age * (b.speed > 7 ? 7.5 : 11); lift = Math.abs(Math.sin(h)) * (b.speed > 7 ? 0.42 : 0.24); pitch = -Math.cos(h) * 0.22 * Math.sign(Math.sin(h)); }
        else if (b.kind === 'hen' && (walks || runs)) { const h = time * (runs ? 22 : 12) + b.seed * 9; lift = Math.abs(Math.sin(h)) * (runs ? 0.07 : 0.022); roll = Math.sin(h) * 0.09; }
        else if (b.kind === 'dog' && walks) lift = Math.abs(Math.sin(time * 13)) * 0.03;
        show(b, runs || (walks && b.kind !== 'hen' && !(b.kind === 'bird')) ? b.moving : b.state === 'low' ? b.low : b.still);
        herd.becomes(b.id, b.shown!, b.state === 'low');
        herd.setMatrixAt(b.id, M.compose(P.set(b.x, b.y + lift, b.z), Q.setFromEuler(E.set(pitch, b.yaw, roll)), S.setScalar(b.scale)));
      }
      herd.update(dt);
    },
    dispose() { herd.dispose(); mesh.dispose(); mat.dispose(); },
  };
}

/** Room for somebody small, and no brook: a squirrel swims if it has to, but it does not sit there. */
export const dryFor = (x: number, z: number, r: number): boolean => brookAt(x, z).d > 3.2 && clear(x, z, r);
/** Who might be met on this ground, the likeliest first. Not where it is burnt, nor right among the graves' mourners. After dark whatever has feathers sits in a tree with its head under them. */
export function whoLives(x: number, z: number, night = 0): readonly Species[] { const all = byDay(x, z); return night > 0.6 ? AWAKE.get(all) ?? NOBODY : all; }
function byDay(x: number, z: number): readonly Species[] {
  const g = valeGround(x, z), l = lakeAt(x, z), area = areaAt(x, z);
  if (l < 1.0) return NOBODY;
  if (l < 1.3) return SHORE;
  if (g.town > 0.4) return STREET;
  if (g.web > 0.5 || g.blight > 0.5 || g.grave > 0.4) return GRIM;
  if (g.stone > 0.5) return ROCK;
  const own = area && OWN[area]; if (own) return own;
  if (g.farm > 0.35) return FIELD;
  return g.forest > 0.4 ? WOOD : MEADOW;
}
const NOBODY: readonly Species[] = [], SHORE: readonly Species[] = ['frog', 'gull', 'sparrow'], STREET: readonly Species[] = ['pigeon', 'sparrow'], GRIM: readonly Species[] = ['crow'], ROCK: readonly Species[] = ['crow', 'rabbit'];
const FIELD: readonly Species[] = ['sparrow', 'crow', 'rabbit', 'hen'], WOOD: readonly Species[] = ['deer', 'jay', 'squirrel', 'rabbit', 'sparrow'], MEADOW: readonly Species[] = ['rabbit', 'sparrow', 'deer', 'jay'];

/** Whoever belongs to a place, and not only to the ground it stands on. */
const OWN: Readonly<Partial<Record<AreaId, readonly Species[]>>> = {
  goldmeadow: ['sparrow', 'hen', 'goose', 'crow'], orchard: ['sparrow', 'jay', 'hen', 'squirrel'], hives: ['sparrow', 'rabbit'], dawnroad: ['sparrow', 'goose', 'rabbit'],
  // Old oaks and no birdsong.
  southwood: ['deer', 'squirrel', 'rabbit'], sowhollow: ['crow', 'rabbit', 'sparrow'], smoulder: ['squirrel', 'crow', 'rabbit'], farshore: ['gull', 'frog'],
  tithepost: ['crow', 'rabbit'], northwatch: ['crow', 'rabbit'], lookout: ['crow', 'rabbit'], highfold: ['crow', 'rabbit'], wagonroad: ['crow'],
};
const FEATHERS: ReadonlySet<Species> = new Set(['sparrow', 'jay', 'crow', 'pigeon', 'gull', 'hen', 'goose'] as const);
const AWAKE = new Map([SHORE, STREET, GRIM, ROCK, FIELD, WOOD, MEADOW, ...Object.values(OWN)].map((l) => [l, l.filter((s) => !FEATHERS.has(s))] as const));

/** Fish that jump, each with a ring where it left the water and one where it comes back. */
const FISH = 3, LEAP_S = 0.75, RING_S = 2.6;
function createLeaps(mesh: THREE.BatchedMesh, fishId: number, ringId: number): (dt: number, px: number, pz: number) => void {
  const dice = mulberry32(5), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const all = Array.from({ length: FISH }, (_, i) => { const body = mesh.addInstance(fishId), ring = mesh.addInstance(ringId); mesh.setVisibleAt(body, false); mesh.setVisibleAt(ring, false); return { body, ring, x: 0, y: 0, z: 0, big: 1, yaw: 0, t: -1 - i * 1.7 }; });
  return (dt, px, pz) => {
    const close = dist(px - LAKE.x, pz - LAKE.z) < 130;
    const brook = !close && brookAt(px, pz).d < 24;
    for (const f of all) {
      const was = f.t; f.t += dt;
      if (was < 0 && f.t >= 0) {
        let ok = false;
        if (close) for (let i = 0; i < 6 && !ok; i++) { const a = dice() * 6.283, d = 8 + dice() * 34; f.x = px + Math.sin(a) * d; f.z = pz + Math.cos(a) * d; ok = lakeAt(f.x, f.z) < 0.82; }
        f.y = WATER_Y; f.big = 1;
        // In the brook the small ones, and seldom: one has to have stood there for a while.
        if (brook) for (let i = 0; i < 6 && !ok; i++) { const q = BROOK[Math.floor(dice() * BROOK.length)]!, d = dist(q.x - px, q.z - pz); if (d > 5 && d < 28) { f.x = q.x; f.z = q.z; f.y = q.y; f.big = 0.6; ok = true; } }
        if (!ok) { f.t = -1.5; continue; }
        f.yaw = dice() * 6.283; mesh.setVisibleAt(f.body, true); mesh.setVisibleAt(f.ring, true);
      }
      if (f.t < 0) continue;
      const u = f.t / LEAP_S, r = f.t / RING_S;
      if (u < 1) mesh.setMatrixAt(f.body, M.compose(P.set(f.x + Math.sin(f.yaw) * u * 1.3 * f.big, f.y - 0.15 + Math.sin(Math.PI * u) * 0.85 * f.big, f.z + Math.cos(f.yaw) * u * 1.3 * f.big), Q.setFromEuler(E.set(-1.1 + 2.2 * u, f.yaw, 0)), S.setScalar(1.5 * f.big)));
      else if (was / LEAP_S < 1) mesh.setVisibleAt(f.body, false);
      if (r < 1) mesh.setMatrixAt(f.ring, M.compose(P.set(f.x + (u < 1 ? 0 : Math.sin(f.yaw) * 1.3 * f.big), f.y + 0.03, f.z + (u < 1 ? 0 : Math.cos(f.yaw) * 1.3 * f.big)), Q.identity(), S.setScalar((0.2 + (u < 1 ? f.t : f.t - LEAP_S) * 0.95) * f.big)));
      else { mesh.setVisibleAt(f.ring, false); f.t = f.big < 1 ? -7 - dice() * 16 : -1.2 - dice() * 4; }
    }
  };
}

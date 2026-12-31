import { alike } from '@frontier/shared';
import * as THREE from 'three';
import { BOOKS, planOf, townIsLaid, townOf, type BiomeId, type HubPlan, type Land, type ScatterProp } from '@frontier/shared';
import { withinRim } from '@frontier/shared/town';
import { createWorldMaterial } from '../../materials/index.ts';
import { propGeometry } from '../kit/prop.ts';
import { QuickBatch } from '../quickBatch.ts';
import { isBleak } from './bleak.ts';
import { COMPANY_SIZE, SPECIES, createCompany, type Species } from '../vale/company.ts';
import { createHerd } from '../vale/herd.ts';
import { MODELS } from '../vale/life.ts';

/**
 * Rabbits, gulls, frogs: Briarvale's small animals (vale/company.ts), and what the big land answers when they ask who
 * lives here. For the eye only: the server knows nothing of them. A few dozen bodies at the most, one draw call.
 */
export interface Smalls { /** All of them, at the origin of the scene. */ readonly object: THREE.Group; update(dt: number, time: number, x: number, z: number): void; dispose(): void }

const FIELD: readonly Species[] = ['rabbit', 'sparrow', 'crow', 'deer'], WOOD: readonly Species[] = ['squirrel', 'jay', 'deer', 'rabbit', 'fox'], WET: readonly Species[] = ['frog', 'crow', 'jay'], SHORE: readonly Species[] = ['gull'], COLD: readonly Species[] = ['rabbit', 'crow', 'deer'], DRY: readonly Species[] = ['sparrow', 'rabbit', 'crow', 'deer'], BARE: readonly Species[] = ['crow'], GREEN: readonly Species[] = ['cow', 'sheep', 'goose', 'goat', 'hen'], FARM: readonly Species[] = ['hen', 'pig', 'goose', 'goat', 'sparrow'], TOWN: readonly Species[] = ['pigeon', 'hen', 'sparrow'], NONE: readonly Species[] = [], GRIM: readonly Species[] = ['crow', 'rat', 'vulture'];
/** The likeliest first. On lava, ice and stormy rock nothing small dares to be. */
const LIVES: Readonly<Record<BiomeId, readonly Species[]>> = alike({
  meadow: FIELD, downs: FIELD, broadleaf: WOOD, oldgrowth: WOOD, marsh: WET, mangrove: WET, beach: SHORE, seacliff: SHORE, heath: FIELD,
  alpine: COLD, conifer: WOOD, taiga: COLD, tundra: COLD, glacier: NONE, scree: BARE, snowpeak: NONE,
  steppe: DRY, scrub: DRY, savanna: DRY, dunes: BARE, mesa: BARE, saltflat: SHORE, oasis: ['frog', 'sparrow', 'jay'], jungle: ['jay', 'frog', 'squirrel'],
  gloam: BARE, blight: BARE, ashland: NONE, lavafield: NONE, stormrock: NONE, badlands: BARE, rift: NONE,
});
/** Wings and legs, as in vale/life.ts: how far out a corner is, and which leg it belongs to, stands in aFx. */
const LIMBS = /* glsl */`
if ( aFx.z > 1.5 ) {
  float ph = uTime * 15.0 + batchingMatrix[3].x * 1.3 + batchingMatrix[3].z * 2.1;
  transformed.y += abs( position.x ) * sin( ph ) * ( aFx.z - 1.0 );
  transformed.x *= 1.0 - 0.22 * abs( sin( ph ) );
} else if ( aFx.z < 0.0 ) {
  bool other = aFx.z < -9.9;
  float hip = -aFx.z - ( other ? 10.0 : 0.0 );
  transformed.z += max( 0.0, hip - position.y ) * sin( uTime * 13.0 + ( other ? 3.1416 : 0.0 ) ) * 0.75;
}
`;
const STEEP = 0.7, TREE = 0.5;

export function createSmalls(land: Pick<Land, 'height' | 'biome' | 'road' | 'water'>, trees: (cx: number, cz: number) => readonly ScatterProp[], free: (x: number, z: number, r: number) => boolean): Smalls {
  const names = [...new Set(Object.values(SPECIES).flatMap((k) => (k.made ? [] : [k.still, k.low, k.moving])))] as (keyof typeof MODELS)[], geos = names.map((n) => propGeometry(MODELS[n]())), ids: Record<string, number> = {};
  const mat = createWorldMaterial({ key: 'smalls', patch: (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `${LIMBS}\n#include <project_vertex>`); } });
  const mesh = new QuickBatch(COMPANY_SIZE, geos.reduce((n, g) => n + g.getAttribute('position').count, 0), geos.reduce((n, g) => n + g.index!.count, 0), mat);
  // A shadow material of its own: the one three.js lends to everybody is the people's, and would be made ready for the other kind twice in every frame.
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial();
  mesh.name = 'smalls'; mesh.castShadow = mesh.receiveShadow = true;
  geos.forEach((g, i) => { ids[names[i]!] = mesh.addGeometry(g); g.dispose(); });
  let hubs: HubPlan[] | null = null;
  /** In a town pigeons. In a village hens in the yards, and on the green whatever is too large for a yard. */
  const among = (x: number, z: number): readonly Species[] | null => {
    const h = (hubs ??= BOOKS.flatMap((b) => [...(planOf(b.id)?.places.values() ?? [])].flatMap((p) => (p.hub ? [p.hub] : [])))).find((o) => (o.square.x - x) ** 2 + (o.square.z - z) ** 2 < o.r * o.r); if (!h) return null;
    const t = h.town && h.town.stage <= 4 && townIsLaid(h) ? townOf(h) : null; return !t ? TOWN : t.market && withinRim(t.market.rim, x, z) ? GREEN : FARM;
  };
  const herd = createHerd(mesh), object = new THREE.Group(); object.name = 'small things'; object.add(mesh, herd.object);
  const company = createCompany(herd, ids, {
    height: land.height,
    who: (x, z) => (land.water(x, z) !== null ? NONE : isBleak(x, z) ? GRIM : among(x, z) ?? LIVES[land.biome(x, z)]),
    clear(x, z, r) {
      if (land.road(x, z) < 1.5 || !free(x, z, r) || land.water(x, z) !== null) return false;
      if (Math.hypot(land.height(x + 1.5, z) - land.height(x - 1.5, z), land.height(x, z + 1.5) - land.height(x, z - 1.5)) > STEEP * 3) return false;
      return trees(Math.floor(x / 64), Math.floor(z / 64)).every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + r + TREE) ** 2);
    },
  });
  return { object, update: (dt, time, x, z) => { company.update(dt, time, x, z); herd.update(dt); }, dispose() { herd.dispose(); mesh.dispose(); mat.dispose(); } };
}

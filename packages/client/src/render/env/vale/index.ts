import * as THREE from 'three';
import { FOOTPRINTS, TOWN, VALE_CELL, VALE_STRUCTURES, galleryDistance, mulberry32, onFloor, roomOf, leanAt, leanOf, SPREAD, standsOn, valeHeight, valeLand, valeScatter, valeSmall, valeStanding, valeVillages, type Room, type Stand, type Structure, type StructureKind, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { PLAIN } from '../../graphics.ts';
import { OTHER, PAINTED, viewFocus, worldUniforms } from '../../materials/index.ts';
import { feelGround, noSoil, setSoil } from '../../materials/contact.ts';
import { createFalling } from '../continent/weather.ts';
import { noRoof, noWeather, underRoof, weatherOver } from '../showers.ts';
import { kitSteps, worldBatchSteps, type Item } from '../frontier/batch.ts';
import { groundMeshSteps } from '../frontier/groundMesh.ts';
import { createPuffs } from '../frontier/puffs.ts';
import { ASIDE, BASE_ASIDE, KIT, OPENED as OPEN, structureScale, type KitId } from '../kit/structures.ts';
import type { Closed } from '../../../contracts.ts';
import { CANDLEPIT, closedHome, inMine, roundPit } from '../closed.ts';
import { createLightRig, WIDE_M, WIDE_SIZE } from '../lights.ts';
import { createFader } from '../kit/fade.ts';
import { footOf, leaning, lieOf } from '../lie.ts';
import { dist } from '../noise.ts';
import { createSky } from '../sky.ts';
import { styledWind } from '../styled.ts';
import { createAir } from './air.ts';
import { DRESSING, LITTER_KINDS, crops, litter } from './dressing.ts';
import { createValeFoliage, NO_FOLIAGE } from './foliage.ts';
import { DIM, LAMPLIGHT, lampSheet, landSteps, NIGHT, SHARE, SHARES } from './land.ts';
import { valeLanterns } from './lanterns.ts';
import { lifeSteps, type Life } from './life.ts';
import { createValeMood, hours } from './mood.ts';
import { createSunk } from '../sunk.ts';
import { hillSteps } from './skyline.ts';
import { bushes } from './undergrowth.ts';
import { createWater } from './water.ts';
import { probe } from '../probe.ts';
import { lookFrom } from '../sight.ts';
import { villageSteps } from '../continent/streets.ts';
import { spanOf } from '@frontier/shared/town';

/** Player movement that triggers a fresh near/far pass. */
const REFRESH_M = 6;

/** Gone from view long before the skyline is, and drawn in full only close by. */
const SMALL: ReadonlySet<StructureKind> = new Set(['campfire', 'tent', 'well', 'market', 'banner', 'statue', 'rubble', 'ruin_wall', 'ember_brazier', 'fountain', 'cart', 'haystack', 'scarecrow', 'fence', 'pelt_rack', 'log_pile', 'dock', 'rowboat', 'fish_rack', 'scaffold', 'ore_cart', 'burrow_hut', 'web_wall', 'bandit_tent', 'barricade', 'loot_pile', 'iron_fence', 'angel_statue', 'thorn_wall', 'hedge', 'lamp_post', 'signpost', 'garden', 'net_rack', 'boat', 'worksite', 'chimney_stack', 'tree_ring', 'low_wall', 'horse_line', 'cut_stones']);
const TINY: ReadonlySet<StructureKind> = new Set(['training_dummy', 'archery_butt', 'weapon_rack', 'notice_board', 'barrels', 'crates', 'flower_bed', 'candle_cluster', 'cocoon', 'bone_pile', 'gravestone', 'bench', 'tavern_table', 'f_hive']);

function* from<T>(a: number, b: number, steps: Steps<T>): Steps<T> {
  for (;;) { const s = steps.next(); if (s.done) return s.value; yield a + (b - a) * s.value; }
}

/** From how far one sees into a house through its door. */
const ROOM_M = 30;
/** How much sooner everything turns into its silhouette where the computer is slow; and how far small things are seen there. */
const PLAIN_LOD = PLAIN ? 0.4 : 0.62, PLAIN_HIDE = 0.85;
/** Benches, barrels and signs on a very weak machine: every single one is a call of its own for the card, and in the fog of a hundred metres nobody counts them. Trees and rocks stay. */
const BARE_HIDE = 0.6;
/** And how much further out where the card has room to spare; so many seconds from the one to the other. */
const RICH_LOD = 1.4, RICH_HIDE = 1.7, SLIDES_S = 3;
/** From one end of the vale one sees to the other. */
const VALE_M = 900;
export interface ValeEnvironment extends EnvironmentView { /** Triangles per model: [id:variant, near, far]. For budgets. */ kitStats(): [string, number, number][]; /** Everything that stands in it, as it stands there: for whoever checks that it makes sense (shared/sense). */ readonly standing: ReadonlySet<Item> }

/** What stands for a structure here. */
export const drawnAs = (s: Structure): KitId => (roomOf(s) ? OPEN[s.kind]![0] : s.kind === 'field' ? 'grain' : s.kind);
/** How it stands: at the lake as high as the water says, elsewhere as the ground lies. */
const footing = (s: Structure): Stand => { const y = standsOn(s); return y === valeLand(s.x, s.z) ? leanOf(s, valeLand, spanOf(s.kind)) : { y, right: 0, front: 0 }; };
/** What of the dressing lies on the ground, and does not hang on something. */
const LAID: ReadonlySet<KitId> = new Set<KitId>(['fresh_grave', 'rails', 'mossstones', 'stones', 'driftwood', 'papyrus']);
/** What of all that lies about goes along with the ground: rails, rows in a field, and what grows. The rest is turned as one piece. */
const FLAT: ReadonlySet<string> = new Set<KitId>(['rails', 'crop_row', 'papyrus', 'mushrooms', 'bush']);
/** What hangs on a house and would hang in the air without it, and how far it stands out from the room behind the wall. */
const HUNG: ReadonlySet<KitId> = new Set<KitId>(['shop_sign', 'ivy', 'boarded', 'hand_mark', 'shields']), HUNG_M = 1.8;
/** The same for what only lies about: as wide as it is long. */
const lying = (kind: string, x: number, z: number, yaw: number, s: number): Stand => { const r = (SPREAD[kind] ?? 0.8) * s * 0.7; return leanAt(x, z, yaw, -r, r, -r, r, 0.6, valeHeight); };
/** Everything Briarvale is built from, and nothing the frontier needs besides. */
export const valeKinds = (): KitId[] => [...new Set<KitId>(['crook_light', ...VALE_STRUCTURES.flatMap((s) => (roomOf(s) ? [...(OPEN[s.kind] as readonly KitId[]), ...(s.kind === 'mage_tower' ? (['mage_base'] as const) : [])] : [drawnAs(s)])), ...valeSmall().map((s) => drawnAs(s)), ...valeScatter().map((p) => p.kind), ...DRESSING.map((q) => q.kind), ...(PLAIN ? [] : [...LITTER_KINDS, 'bush' as const])])];

/** Briarvale, where every character begins. Built once, in pieces; nothing in it is ever rebuilt. */
export function* valeSteps(zone: ZoneDef): Steps<ValeEnvironment> {
  const cover = yield* from(0, 0.2, landSteps());
  const trees = valeScatter(), kinds = valeKinds();
  yield 0.24;
  yield* from(0.24, 0.55, kitSteps(kinds));
  const object = new THREE.Group();
  object.name = `env:${zone.id}`;
  const terrain = yield* from(0.55, 0.78, groundMeshSteps(cover, cover.land));
  // Grass, bushes, litter, crops and small animals are nothing one runs into or has to see: a very weak machine does without, and without building them.
  const foliage = PLAIN ? NO_FOLIAGE : createValeFoliage(cover);
  { const u = cover.uniforms, r = u.uRect.value; if (PAINTED) setSoil(u.uHeight.value, u.uGroundColor.value, new THREE.Vector4(r.x, r.y, 1 / r.z, 1 / r.w), VALE_CELL, false); }
  yield 0.8;
  const water = createWater(cover);
  yield 0.82;
  const hills = yield* from(0.82, 0.92, hillSteps());
  // One sheet for the lamplight on the stones of all three villages.
  const towns = valeVillages().map((v) => v.town), x0 = Math.min(...towns.map((t) => t.x)) - 110, z0 = Math.min(...towns.map((t) => t.z)) - 110, size = Math.max(...towns.map((t) => t.x + 110 - x0), ...towns.map((t) => t.z + 110 - z0)), sheet = yield* from(0.92, 0.9203, lampSheet(x0, z0, size));
  const ways = yield* from(0.9203, 0.921, villageSteps(towns, valeLand, { sheet: { value: sheet }, at: { value: new THREE.Vector4(x0, z0, size, 1 / size) }, night: NIGHT }));
  const low = PLAIN ? [] : bushes(cover); yield 0.9215;
  const about = PLAIN ? [] : [...yield* from(0.9215, 0.923, litter(cover)), ...yield* from(0.923, 0.925, crops(cover))];
  yield 0.925;
  const batch = yield* from(0.925, 0.95, worldBatchSteps(VALE_STRUCTURES.length * 2 + valeSmall().length + trees.length + DRESSING.length + valeLanterns().length + low.length + about.length, kinds));
  yield 0.95;

  const houses: { s: Structure; room: Room; shell: Item; inner: Item; y: number; /** What hangs on its walls, and how far each of them is seen while the walls are there. */ hung: { it: Item; hide: number }[]; bare: boolean; closed: Closed }[] = [];
  const scale = { x: 1, y: 1, z: 1 }, share = new Float32Array(SHARES);
  for (const s of valeStanding()) {
    structureScale(s, scale);
    // What stands on a slope follows it, so that nothing hangs in the air; houses have had their yard levelled.
    const seat = footing(s), y = seat.y, [lod, hide] = TINY.has(s.kind) ? [28, 110] : SMALL.has(s.kind) ? [40, 190] : [70, 620];
    const kind = drawnAs(s), look = s.seed % KIT[kind].variants, room = roomOf(s), [ox, oz] = room?.core ?? [0, 0], shell = batch.add(kind, look, s.x + ox * Math.cos(s.yaw) + oz * Math.sin(s.yaw), y, s.z - ox * Math.sin(s.yaw) + oz * Math.cos(s.yaw), s.yaw, scale.x, scale.y, scale.z, lod, hide);
    if (seat.right !== 0 || seat.front !== 0) batch.lean(shell, seat.right, seat.front, seat.stiff);
    if (s.kind === 'mage_tower') batch.add('mage_base', 0, s.x + BASE_ASIDE * Math.cos(s.yaw), y, s.z - BASE_ASIDE * Math.sin(s.yaw), s.yaw, 1, 1, 1, lod, hide);
    // The hall of Thornkeep has no roof to take off.
    if (room && s.kind === 'keep') batch.add('thorn_hall_in', 0, s.x - Math.cos(s.yaw) * ASIDE, y, s.z + Math.sin(s.yaw) * ASIDE, s.yaw, 1, 1, 1, 60, 130);
    else if (room && OPEN[s.kind]![1]) houses.push({ s, room, shell, inner: batch.add(OPEN[s.kind]![1]!, look, s.x - Math.cos(s.yaw) * ASIDE * scale.z, y, s.z + Math.sin(s.yaw) * ASIDE * scale.z, s.yaw, scale.x, scale.y, scale.z, 15, ROOM_M), y, hung: [], bare: false, closed: closedHome(s, room, y, s.kind === 'windmill' ? 2 : 1) });
  }
  [...DRESSING, ...valeLanterns()].forEach((q, i) => { const seat = LAID.has(q.kind) ? lying(q.kind, q.x, q.z, q.yaw, q.s) : null, it = batch.add(q.kind, (q.look ?? i) % KIT[q.kind].variants, q.x, seat?.y ?? valeHeight(q.x, q.z), q.z, q.yaw, q.s, q.s, q.s, q.kind === 'ivy' ? 24 : 40, 140); if (seat) batch.lean(it, seat.right, seat.front, !FLAT.has(q.kind)); if (HUNG.has(q.kind)) houses.find((h) => Math.abs(h.s.x - q.x) < 9 && Math.abs(h.s.z - q.z) < 9 && onFloor(h.s, h.room, q.x, q.z, HUNG_M))?.hung.push({ it, hide: it.hide }); });
  for (const q of about) { const seat = lying(q.kind, q.x, q.z, q.yaw, q.s); batch.lean(batch.add(q.kind, q.look! % KIT[q.kind].variants, q.x, seat.y - 0.04, q.z, q.yaw, q.s, q.s, q.s, 24, 78), seat.right, seat.front, !FLAT.has(q.kind)); }
  yield 0.96;
  /** Where a slow computer gets less than everybody else: how much. */
  const poor = new Map<Item, { lod: number; hide: number }>();
  for (const p of trees) {
    cover.shares(p.x, p.z, share);
    // A wood hides its own depths: trees in it may turn into silhouettes sooner than one that stands alone.
    const deep = Math.max(share[SHARE.forest]!, share[SHARE.pine]!, share[SHARE.web]!) > 0.5;
    // Trees stay as long as the hills do: all of them in their plain shape cost less than four in full. Only where there is no card what is no landmark ends sooner.
    // The bare land: the stair round the Old Oak is no hill.
    const lie = lieOf(valeLand, p.x, p.z, footOf(p.kind, p.s));
    poor.set(batch.add(p.kind, p.seed % KIT[p.kind].variants, p.x, lie.y - 0.05, p.z, p.yaw, p.s, p.s, p.s, deep ? 62 : 76, p.h > 2.5 ? VALE_M : 260, lie, leaning(lie, p.h > 5)), { lod: deep ? 36 : 52, hide: p.h > 10 ? 330 : 150 });
  }
  for (const u of low) { const lie = lieOf(valeLand, u.x, u.z, 0.9 * u.s); poor.set(batch.add('bush', u.look, u.x, lie.y - 0.08, u.z, u.yaw, u.s, u.s, u.s, 26, 170, lie), { lod: 26, hide: 95 }); }
  yield 0.97;
  const life: Life | null = PLAIN ? null : yield* from(0.97, 0.99, lifeSteps());

  const puffs = createPuffs(), lights = createLightRig(30), rnd = mulberry32(808), air = createAir(cover, rnd), rain = createFalling(mulberry32(4243));
  const sky = createSky({ zenith: '#5c6973', mid: '#8a969a', horizon: '#8f9893', smoke: '#495058', furnace: '#c98a58', cover: 1 });
  // Leaves are thin: under the trees it is dim, not dark.
  lights.sun.shadow.intensity = 0.7;
  sky.scale.setScalar(3.5);
  const sunk = createSunk(), over = [sky, air.object, puffs.mesh];
  object.add(terrain.object, ways.object, foliage.object, water.object, hills.object, batch.mesh, puffs.mesh, air.object, rain.mesh, sky, lights.group, sunk.object);
  if (life) object.add(life.mesh, life.herd); else { puffs.mesh.removeFromParent(); rain.mesh.removeFromParent(); }

  const eye = new THREE.Vector3(), mood: EnvironmentView['mood'] = { sky: new THREE.Color('#8a969a'), fog: new THREE.Color('#8f9893'), fogNear: 26, fogFar: 330, exposure: 1 };
  const weather = createValeMood(sky, lights, mood, water.sky);
  let lastX = Infinity, lastZ = Infinity, plain = false, home: (typeof houses)[number] | null = null;
  const full = new Map<Item, { lod: number; hide: number }>(), fader = createFader(() => { lastX = Infinity; });
  /** From one step of detail to the next nothing jumps: over some seconds everything goes from the distances it had to those it gets. */
  const sliding = new Map<Item, { from: { lod: number; hide: number }; to: { lod: number; hide: number } }>();
  let step = 2, slid = 1, begun = false;
  const slide = (): void => {
    for (const [it, { from, to }] of sliding) { it.lod = from.lod + (to.lod - from.lod) * slid; if (it.hide > 0) it.hide = from.hide > 0 ? from.hide + (to.hide - from.hide) * slid : to.hide; }
    batch.refresh(); if (slid === 1) sliding.clear();
  };
  /** Height of the floor of the mine, while one is in it; else nothing. */
  let below = 0;

  return {
    object, mood,
    sun: lights.sun,
    kitStats: () => batch.stats(), standing: batch.items,
    // Without real shadows the ground carries painted ones, and everything is a shade darker: light without shadow bleaches.
    setDetail(level) {
      if (level !== step) {
        const was = new Map([...batch.items].map((it) => [it, { lod: it.lod, hide: it.hide }]));
        for (const [it, o] of was) {
          const o0 = full.get(it) ?? o, less = poor.get(it) ?? o0; full.set(it, o0);
          const lod = level === 0 ? less.lod * PLAIN_LOD : level === 3 && o0.hide !== ROOM_M ? o0.lod * RICH_LOD : o0.lod;
          const small = (h: number): boolean => h < 200 && h !== ROOM_M, hide = level === 0 ? less.hide * (small(less.hide) ? (PLAIN && !poor.has(it) ? BARE_HIDE : PLAIN_HIDE) : 1) : o0.hide * (level === 3 && small(o0.hide) ? RICH_HIDE : 1);
          sliding.set(it, { from: o, to: { lod, hide } });
        }
        step = level; slid = begun ? 0 : 1; if (!begun) slide();
      }
      if (plain !== (level === 0)) { foliage.sparse(level === 0); lastX = Infinity; }
      foliage.beyond(level > 2 ? 1 : level > 1 ? 0.6 : 0); foliage.span(level > 2 ? 1.5 : 1);
      if (level > 0) lights.reach(level > 1 ? WIDE_M : 30, level > 1 ? WIDE_SIZE : undefined);
      // Shadows may be switched off where everything else is there.
      const bare = level === 0 || !lights.sun.castShadow; plain = level === 0; DIM.value.set(bare ? 0.62 : 0, level > 1 ? 48 : 28); mood.exposure = bare ? 0.88 : 1; },
    // Under somebody's roof and down in the mine the camera stays inside.
    closed: (x, z) => (home !== null ? home.closed : below ? CANDLEPIT : roundPit(x, z)),
    update(dt, timeSec, focus, camera) {
      const { x, z } = focus;
      begun = true; if (sliding.size) { slid = Math.min(1, slid + dt / SLIDES_S); slide(); }
      lookFrom(camera?.position ?? focus, dt); probe.after?.('things');
      // Whoever goes in takes the roof off for himself: the house gives way to its room, and comes back behind him.
      if (home !== null && !onFloor(home.s, home.room, x, z, 0.25)) { fader.back(home.shell); home = null; noRoof(); }
      below = inMine(below !== 0, x, z) ? valeHeight(x, z) : 0;
      if (home === null) for (const h of houses) if (Math.abs(h.s.x - x) < 8 && Math.abs(h.s.z - z) < 8 && onFloor(h.s, h.room, x, z, -0.35)) { home = h; underRoof(h.s, h.room, h.y, h.s.kind === 'windmill' ? 2 : 1); fader.away(h.shell); break; }
      // A house between the camera and whoever stands behind it opens up (seeThrough.ts). Then its room has to go as well, or one would look at the wallpaper.
      if (camera) for (const h of houses) {
        const dx = h.s.x - x, dz = h.s.z - z; if (dx * dx + dz * dz > 900) continue;
        let between = false; if (h !== home) for (let i = 1; i <= 8 && !between; i++) { const t = i / 8; between = onFloor(h.s, h.room, x + (camera.position.x - x) * t, z + (camera.position.z - z) * t, 0.5); }
        if (between === (h.inner.hide === ROOM_M)) { h.inner.hide = between ? -1 : ROOM_M; lastX = Infinity; }
        // With the wall goes what hangs on it.
        const bare = between || h === home; if (bare === h.bare) continue;
        h.bare = bare; for (const q of h.hung) { if (bare) q.hide = q.it.hide; q.it.hide = bare ? -1 : q.hide; } lastX = Infinity;
      }
      fader.update(dt); probe.after?.('houses');
      worldUniforms.uTime.value = timeSec;
      worldUniforms.uWind.value.z = 0.7 + 0.4 * Math.sin(timeSec * 0.31) + 0.2 * Math.sin(timeSec * 0.83);
      if (PAINTED) { styledWind(); feelGround(x, z, dt); }
      worldUniforms.uFogLift.value = 0.8;
      viewFocus.on = true; viewFocus.x = x; viewFocus.z = z;
      if (dist(x - lastX, z - lastZ) > REFRESH_M) {
        lastX = x; lastZ = z;
        batch.refresh(); probe.after?.('things');
        terrain.refresh(x, z, step > 1 ? 2.4 : 1); probe.after?.('land');
        foliage.survey(x, z); probe.after?.('grass');
        if (!PLAIN) puffs.assign(batch.items, x, z); probe.after?.('smoke');
      }
      // Inside the walls almost every tuft would fall on a street: do not submit them.
      if (!PLAIN) foliage.update(x, z, 0.4 + 0.6 * Math.max(0, Math.min(1, (dist(TOWN.x - x, TOWN.z - z) - 14) / 26)), camera);
      probe.after?.('grass');
      if (!PLAIN) puffs.update();
      // By night smoke is grey against the stars, not a white flag.
      (puffs.mesh.material as THREE.MeshLambertMaterial).color.setScalar(1 - 0.62 * hours.night);
      life?.update(dt, timeSec, x, z); probe.after?.('animals');
      sky.position.set(x, 0, z);
      lights.follow(focus);
      const w = weatherOver(dt, 'briarvale', home !== null || below !== 0);
      weather.update(dt, x, z, w);
      worldUniforms.uWind.value.z *= 1 + 0.5 * w.fall;
      // Down in the mine nothing falls but dust.
      eye.copy(camera ? camera.position : focus); mood.viewHigh = eye.y - valeHeight(eye.x, eye.z);
      sunk.update(dt, { eye, water: zone.under?.water(eye.x, eye.z) ?? null, day: 1 - hours.night, mood, sun: lights.sun, hemi: lights.hemi, over, ground: zone.under!, who: focus });
      if (!PLAIN) rain.set(eye, 0.8 + 0.5 * w.fall, below || sunk.on ? 0 : 0.9 * w.fall, 0, 0, 0, hours.night);
      LAMPLIGHT.value = OTHER ? 0.4 * hours.gold + 3.6 * hours.night : 0.45 + 0.8 * hours.gold + 4.2 * hours.night; NIGHT.value = hours.night;
      air.update(x, z, weather.lamps, mood.fog, hours.night); probe.after?.('light');
    },
    dispose() {
      sunk.dispose(); viewFocus.on = false; DIM.value.set(0, 48); noSoil(); noWeather(); rain.dispose(); fader.done();
      worldUniforms.uFogLift.value = 0;
      object.removeFromParent();
      terrain.dispose(); ways.dispose(); sheet.dispose(); foliage.dispose(); water.dispose(); hills.dispose(); batch.dispose(); life?.dispose(); puffs.dispose(); air.dispose(); cover.dispose(); lights.dispose();
      sky.geometry.dispose(); (sky.material as THREE.Material).dispose();
    },
  };
}
export const createVale = (zone: ZoneDef): ValeEnvironment => finish(valeSteps(zone));

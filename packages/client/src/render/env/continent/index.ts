import * as THREE from 'three';
import { createSunk } from '../sunk.ts';
import { createCaves } from '../caves/index.ts';
import { cellGround, theLand, type Land, type ScatterProp, type WaterAt, type ZoneDef } from '@frontier/shared';
import type { EnvironmentView } from '../../../contracts.ts';
import { finish, type Steps } from '../../../steps.ts';
import { toonSoughtMaterial, toonStructureMaterial, viewFocus, worldUniforms } from '../../materials/index.ts';
import { CARD_LAYER } from '../../materials/surfaces.ts';
import { columns } from '../frontier/columns.ts';
import { createPuffs } from '../frontier/puffs.ts';
import { createAtmosphere, type Atmosphere } from './atmosphere.ts';
import { createBridges } from './bridges.ts';
import { createBuiltView } from './built.ts';
import { createHomes } from './homes.ts';
import { createCells } from './cells.ts';
import { createCrags } from './crags.ts';
import { AT_HOME } from '@frontier/shared';
import { NEAR_ON } from '@frontier/shared';
import { crags as allCrags, onNear } from '@frontier/shared/frontline';
import { zoneFollows } from '../../materials/used.ts';
import { createCloudSea } from './cloudsea.ts';
import { expected, FINESSE, type Finesse, type FinesseLevel } from './detail.ts';
import { structureFeed } from './feed.ts';
import { ensureLand } from '../../../net/land.ts';
import { feelGround } from '../../materials/contact.ts';
import { createGroundCover } from './cover.ts';
import { landUniforms } from './ground.ts';
import { loadGrounds } from './groundPictures.ts';
import { createPortraits, type Portraits } from './impostor.ts';
import { createFoundry, type Foundry } from './foundry.ts';
import { createLabour, type Labour } from './labour.ts';
import { landLabour } from './shared-labour.ts';
import { createFarLight } from './farLight.ts';
import { createLamps } from './lamps.ts';
import { lightUniforms } from './light.ts';
import { createModels, type Models } from './models.ts';
import { createPatch } from './patch.ts';
import { PAINTED } from '../../materials/look.ts';
import { PLAIN } from '../../graphics.ts';
import { createFeetNear } from './feetNear.ts';
import { createWearNear } from './wearNear.ts';
import { paintSoil } from './grounds.ts';
import { heightFor } from './planting.ts';
import { showRealm } from './realm.ts';
import { showFinds } from './finds/index.ts';
import { createFindSigns } from './finds/signs.ts';
import { fallSteps } from './falls.ts';
import { lavaSteps } from './lava.ts';
import { createRivers } from './rivers.ts';
import { createTerrain, type Terrain } from './terrain.ts';
import { createSkyline } from './war/skyline.ts';
import { marvels } from './marvels.ts';
import { createSmalls } from './smalls.ts';
import { createSlices } from './slices.ts';
import { createStreets } from './streets.ts';
import { createGiants, giantMaterials, loadGiants } from '../giants/index.ts';
import { createSurveyor } from './surveyor.ts';
import { probe } from '../probe.ts';
import { lookAlong, lookFrom, sight } from '../sight.ts';
import { createWays } from './ways.ts';
import { createWeather } from './weather.ts';
import { createWoods, woodUniforms, type Woods } from './woods.ts';
import { createWorkshop } from './workshop.ts';

export { findBook } from './finds/index.ts';
export { structureFeed, type Built, type StructureSource } from './feed.ts';

/**
 * The Aldermark: ten kilometres square, drawn round the eye. Nothing is ever there as a whole; all of
 * it is worked out from the land's functions when somebody comes near, a little in every frame.
 */
export interface ContinentEnvironment extends EnvironmentView {
  readonly terrain: Terrain; readonly air: Atmosphere; readonly models: Models; readonly woods: Woods; readonly portraits: Portraits; readonly labour: Labour;
  /** Work until everything one sees from here is there, for pictures; or with `near`, until everything within so many metres is, for people. */
  settle(focus: THREE.Vector3, eye: THREE.Vector3, near?: number): Steps<void>;
}
/** So many times further out the grass at one's feet gets coarser where there is a card for it. */
const spanOf = (l: FinesseLevel): number => (l > 2 ? 1.6 : 1);
/** So many seconds it takes from one step of detail to another. */
const GLIDE_S = 3;
/** But not before what it needs has been fetched, unless that takes longer than this. */
const PATIENT_S = 8;
/** The eye may move this far before one looks what has to be fetched and what can go. */
const STIR_M = 5;
/** But not more often than this, seconds: on a griffon it would be every other picture. */
const STIR_S = 0.14;
/** Nobody walks or flies this far between two pictures. Whoever does was put there. */
const LEAP_M = 320;
/** Whoever arrives may look round when this much is there, metres. What comes up further out than that is as high as a finger's nail is broad. */
const ROUND_M = PLAIN ? 260 : 700;
/** What one sees with one's head under water, by what kind it is. */
/** What one frame may spend while a cover hides the picture: ms, or half of what a picture takes anyway where that is more. */
const HASTE_MS = 26, HASTE_MOST = 400;

/** The land that is drawn, and what grows on it. Left out: the one that is installed, with a worker's help. */
export interface ContinentSource { land: Land; trees(cx: number, cz: number): readonly ScatterProp[]; /** Who does the heavy work. Left out: this side does all of it. */ labour?: Labour; /** Who casts the models. Left out: this side. */ foundry?: Foundry }
const installed = (): ContinentSource => ({ land: theLand(), trees: (cx, cz) => cellGround(cx, cz).scatter, labour: landLabour(), foundry: createFoundry() });

export function* continentSteps(zone: ZoneDef, source: ContinentSource = installed()): Steps<ContinentEnvironment> {
  const object = new THREE.Group(), { land } = source, last = new THREE.Vector3(1e9, 0, 0);
  /** What holds now; where it comes from and goes to. The renderer changes its mind in the middle of a ride, and then nothing may jump. */
  /** Seconds since one has arrived. */
  let calm = 0;
  let level: FinesseLevel = expected.level, fine: Finesse = FINESSE[level]!, was: Finesse = fine, way = 1, held = 0, anew = false;
  /** What has to be fetched: as much as either of them wants. */
  const wanted = (): Pick<Finesse, 'dress' | 'trees' | 'strewn'> => { const to = FINESSE[level]!; return { dress: to.dress, trees: [1, Math.max(fine.trees[1], to.trees[1])], strewn: Math.max(fine.strewn, to.strewn) }; };
  const finely = (dt: number): void => {
    if (way >= 1) return;
    // First everything is fetched, or a card would go before its tree is there.
    if (dt < GLIDE_S && held < PATIENT_S && cells.waiting) { held += dt; return; }
    way = Math.min(1, way + dt / GLIDE_S); const to = FINESSE[level]!, on = (a: number, b: number): number => a + (b - a) * way;
    fine = way === 1 ? to : { reach: on(was.reach, to.reach), cover: on(was.cover, to.cover), dress: to.dress, green: on(was.green, to.green), edge: on(was.edge, to.edge), trees: [on(was.trees[0], to.trees[0]), on(was.trees[1], to.trees[1])], strewn: on(was.strewn, to.strewn), cards: on(was.cards, to.cards), groves: on(was.groves, to.groves), things: [on(was.things[0], to.things[0]), on(was.things[1], to.things[1])], large: on(was.large, to.large) };
    landUniforms.uReach.value = fine.reach; woodUniforms.uWoodEnd.value.set(fine.cards, fine.groves); woodUniforms.uWoodFrom.value = fine.trees[1]; models.finesse(fine); anew = true;
  };
  object.name = `env:${zone.id}`;
  paintSoil(PAINTED);
  const high = (x: number, z: number): number => heightFor(land, x, z);
  const labour = source.labour ?? createLabour(createWorkshop(land, source.trees), null), terrain = createTerrain(labour), rivers = createRivers(land.rivers), lava = yield* lavaSteps(land), falls = yield* fallSteps(land), bridges = createBridges(land.sites, land.roads, high);
  yield 0.02;
  const ways = createWays(land.roads, land.sites, !AT_HOME);
  yield 0.05;
  const caves = createCaves(land.height), air = createAtmosphere(() => homes.inside || caves.inside), foundry = source.foundry ?? createFoundry(null), models = createModels(foundry), portraits = createPortraits(CARD_LAYER - 0.5, foundry), homes = createHomes(models, () => { last.set(1e9, 0, 0); }), built = createBuiltView(models, high, homes), puffs = createPuffs();
  air.shadows(level > 1); landUniforms.uReach.value = fine.reach; woodUniforms.uWoodEnd.value.set(fine.cards, fine.groves); woodUniforms.uWoodFrom.value = fine.trees[1]; models.finesse(fine);
  const trees = (cx: number, cz: number): readonly ScatterProp[] => { const all = source.trees(cx, cz); return all.some((p) => !built.free(p.x, p.z, p.r)) ? all.filter((p) => built.free(p.x, p.z, p.r)) : all; };
  const crags = AT_HOME ? null : createCrags(models, allCrags);
  const cells = createCells(models, land, labour, trees, wanted, built.free, (p) => woods.since(p)), woods = createWoods(land, labour, portraits, built.free), patch = createPatch(land, terrain, trees), cover = createGroundCover(patch, foundry), feet = PAINTED && !PLAIN ? createFeetNear(trees, land.roads) : null, wear = PAINTED && !PLAIN ? createWearNear(labour) : null, weather = createWeather(), clouds = createCloudSea(land), lamps = createLamps(), far = createFarLight(), dropRealm = land === theLand() ? showRealm() : null, dropFinds = land === theLand() ? showFinds() : null, signs = createFindSigns(high), streets = land === theLand() ? createStreets() : null, surveyor = land === theLand() ? createSurveyor(labour) : null, skyline = createSkyline(high), giants = land === theLand() ? createGiants((x, z) => land.height(x, z)) : null;
  const steam = [...lava.vents, ...rivers.mists], sunk = createSunk(), over = [air.sky, clouds.object, weather.object, skyline.object, puffs.mesh];
  // All that is up there, to be left out by whoever is in a cave and sees no mouth. The light is not part of it.
  const above = new THREE.Group(); above.name = 'above';
  object.add(above, air.object, caves.object, sunk.object);
  above.add(terrain.object, rivers.object, falls.object, lava.object, bridges.object, cover.object, models.object, woods.object, puffs.mesh, weather.object, clouds.object, lamps.object, far.object, signs.object, skyline.object, marvels.object);
  // Drifting smoke, falling rain, clouds one looks down on and what stands on the horizon: nobody on a very weak machine sees any of it.
  if (PLAIN) for (const o of [puffs.mesh, weather.object, clouds.object, skyline.object]) above.remove(o);
  if (streets) above.add(streets.object);
  if (giants) above.add(giants.object);
  if (surveyor) surveyor.onLaid = () => built.complete();
  const smalls = createSmalls(land, trees, built.free);
  if (!PLAIN) above.add(smalls.object);
  // One of everything that may only turn up later, never drawn: whoever gets the shaders ready finds it here, and nobody waits for a shader at the first river.
  const samples = new THREE.Group(), speck = new THREE.BufferGeometry();
  speck.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); samples.visible = false; samples.name = 'samples';
  for (const m of new Set([terrain.water, toonStructureMaterial(), toonSoughtMaterial(), ...(giants ? giantMaterials() : [])])) samples.add(new THREE.Mesh(speck, m));
  object.add(samples, caves.samples);
  // Portraits need the renderer; the sky is drawn in every picture.
  // Cards have come: trees that waited for them may go over into them.
  woods.onReady = () => { anew = true; };
  cover.span(spanOf(level));
  air.sky.onBeforeRender = (gl) => { portraits.paint(gl, calm > 4); };
  const yards = (): void => { ways.setYards(...structureFeed.grounds()); };
  yards();
  built.onYards = yards;
  built.onDust = (x, y, z, size) => puffs.dust(x, y, z, size, 0.2);
  built.onClear = (cx, cz) => { feet?.stale(); wear?.stale(); cells.stir(cx, cz); woods.stir((cx + 0.5) * 64, (cz + 0.5) * 64); };

  // A neighbor's ground has come, or gone (game/nearLand.ts): whatever has been made of the land there is made again, and until then what was there stays.
  const deaf = onNear((there) => { terrain.renew(there); cells.renew((cx, cz) => there(cx * 64, cz * 64, cx * 64 + 64, cz * 64 + 64)); woods.renew(there); falls.renew(there); structureFeed.invalidate(); patch.stale(); feet?.stale(); wear?.stale(); last.set(1e9, 0, 0); });
  const eye = new THREE.Vector3(), stood = new THREE.Vector3();
  const slices = createSlices(); let busy = false;
  let smoke = -1, burning = 0, rested = 0, pool: WaterAt | null = null, coming: Steps<void> | null = null, arrived = 1;
  /** Models and cards go by the same eye, in every picture: a tree is the one in so far as it is not the other. */
  const from = (dt: number): void => { lookFrom(eye, dt); woodUniforms.uWoodEye.value.copy(eye); };
  const choose = (): void => { last.copy(eye); caves.look(eye.x, eye.z); pool = land.water(eye.x, eye.z); crags?.look(eye); built.look(eye, Math.max(fine.large, FINESSE[level]!.large)); rivers.look(eye); falls.look(eye); lava.look(eye); bridges.look(eye); streets?.look(eye); giants?.look(eye); surveyor?.look(eye); cells.look(eye); probe.after?.('arrivals'); woods.look(eye, Math.max(fine.cards, FINESSE[level]!.cards), Math.max(fine.groves, FINESSE[level]!.groves)); probe.after?.('cards'); models.refresh(); signs.look(eye); probe.after?.('things'); puffs.assign(built.bright, eye.x, eye.z, columns.list.length ? [...steam, ...columns.list] : steam); burning = columns.version; if (smoke !== built.version) { ways.setLamps(lamps.light(built.bright, eye)); feet?.stale(); wear?.stale(); } smoke = built.version; };
  /**
   * What cannot be handed on is done here, what is seen first comes first; the rest is ordered. `waiting`:
   * somebody looks at a loading screen, so this side lends a hand with the orders too. True while there is more to do.
   */
  const work = (until: number, waiting: boolean): boolean => {
    const ground = terrain.order(), near = cells.order(), wood = woods.order(), towns = surveyor?.order() ?? false;
    const here = caves.work(until) || ways.work(until, waiting) || patch.work(until) || (feet?.work(until) ?? false) || portraits.work(until, waiting) || models.work(until, waiting) || built.work(until) || (streets?.work(until) ?? false) || (giants?.work(until) ?? false) || bridges.work(until) || lava.work(until) || skyline.work(until);
    return labour.work(until, waiting) || here || ground || near || wood || towns;
  };
  const self: ContinentEnvironment = {
    object, terrain, air, models, woods, portraits, labour, sun: air.sun, mood: air.mood,
    get arrived() { return arrived; },
    closed: (x, z) => caves.closed(x, z) ?? homes.closed,
    setSheet(n) { caves.sheet = n; },
    sees: (_x, _z, sheet = 0) => !caves.shut || sheet > 0,
    standsWithin(x, z, r) { let n = 0; for (const t of models.items) if ((t.sort === 'built' || t.sort === 'large') && t.mesh !== null && Math.hypot(t.x - x, t.z - z) < r) n++; return n; },
    setDetail(l) {
      if (l === level) return;
      level = l; was = fine; way = 0; held = 0; air.shadows(l > 1); cover.span(spanOf(l)); giants?.detail(l);
      // Nobody has seen anything yet, or a cover hides it.
      if (last.x === 1e9 || coming) finely(GLIDE_S);
      last.set(1e9, 0, 0);
    },
    update(dt, timeSec, focus, camera) {
      worldUniforms.uTime.value = timeSec;
      viewFocus.on = true; viewFocus.x = focus.x; viewFocus.z = focus.z;
      if (camera) eye.copy(camera.position); else eye.set(focus.x, focus.y + 3, focus.z);
      if (camera) lookAlong(camera.matrixWorld.elements);
      if (NEAR_ON) zoneFollows(land.region(focus.x, focus.z), dt);
      finely(dt); from(dt); calm += dt; probe.after?.('things');
      terrain.look(eye); ways.update(focus.x, focus.z); probe.after?.('land');
      rested += dt;
      // Also when something has been put up. While a country is loading that is in every picture, and nobody needs his lamps counted so often.
      if (rested > STIR_S && (anew || smoke !== built.version || burning !== columns.version || eye.distanceToSquared(last) > STIR_M * STIR_M)) { rested = 0; anew = false; choose(); } else signs.look(eye);
      probe.after?.('smoke');
      // Grass is only worth it for somebody who is close to it.
      const up = eye.y - land.height(eye.x, eye.z), low = PLAIN ? 0 : 1 - Math.min(1, Math.max(0, (up - 26) / 22)); air.mood.viewHigh = up;
      if (low > 0) { patch.update(eye.x, eye.z); feet?.update(eye.x, eye.z); wear?.update(eye.x, eye.z); }
      marvels.update(dt, focus.x, focus.z);
      // From a griffon nobody sees a rabbit.
      smalls.object.visible = low > 0;
      if (low > 0) smalls.update(dt, timeSec, focus.x, focus.z);
      probe.after?.('animals');
      if (!PLAIN) cover.update(eye.x, eye.z, low * fine.cover, fine.green, camera ?? null, fine.edge);
      probe.after?.('grass');
      if (PAINTED) feelGround(focus.x, focus.z, dt);
      if (Math.hypot(focus.x - stood.x, focus.z - stood.z) > LEAP_M) { coming = self.settle(focus.clone(), eye.clone(), ROUND_M); arrived = 0; }
      stood.copy(focus);
      if (!coming) { const slice = slices.next(dt, busy), until = performance.now() + slice; work(until, false); busy = performance.now() >= until; }
      else for (const stop = performance.now() + Math.min(HASTE_MOST, Math.max(HASTE_MS, dt * 500)); performance.now() < stop;) {
        const s = coming.next();
        if (s.done) { coming = null; arrived = 1; break; }
        arrived = Math.min(0.99, s.value);
      }
      probe.after?.('arrivals');
      built.update(dt); homes.update(dt, focus, camera ? camera.position : null); if (!PLAIN) puffs.update();
      probe.after?.('houses');
      const ground = Math.max(0, land.height(focus.x, focus.z));
      air.update(dt, focus, eye, ground);
      far.update(eye, air.hour.day);
      giants?.update(eye, lightUniforms.uSunDir.value, { colour: air.sun.color, strength: air.hour.strength * (1 - air.mix.now.cover * 0.6), day: air.hour.day }, air.mood.fog);
      if (!PLAIN) weather.update(eye, air.mix.now, ground, air.hour.strength * (1 - air.mix.now.cover * 0.5));
      if (!PLAIN) clouds.update(eye, air.cloud, air.under, air.mood.fog);
      if (!PLAIN) skyline.update(dt, clouds.over, eye, air.cloud, air.under, air.mood.fog);
      // The lens moves on between two looks at the land, and a shore is where it matters.
      sunk.update(dt, { eye, water: caves.sheet > 0 ? null : pool || focus.y < 2 || eye.y < land.height(eye.x, eye.z) + 12 ? land.water(eye.x, eye.z) : null, day: air.hour.day, mood: air.mood, sun: air.sun, hemi: air.hemi, over, ground: land, who: focus });
      caves.update(dt, timeSec, focus, eye, air.hour.day, air);
      above.visible = !caves.shut; if (!sunk.on) air.sky.visible = !caves.shut;
      // In the middle of a cloud one sees one's own hand.
      if (clouds.within > 0 && !sunk.on) worldUniforms.uHaze.value.x += clouds.within * 0.035;
      probe.after?.('light');
    },
    *settle(focus, at, round = Infinity) {
      eye.copy(at); stood.copy(focus); from(0); models.hush(true); sight.covered = true; calm = 0;
      ways.update(focus.x, focus.z); terrain.look(eye); choose();
      if (!PLAIN && at.y - land.height(at.x, at.z) < 48) patch.update(at.x, at.z);
      let near = false;
      for (;;) {
        const all = work(0, true) || models.waiting || portraits.making, more = all && (round === Infinity || terrain.wants(round) || cells.waiting || woods.wants(round) || built.wants(round) || models.waiting || portraits.making || (streets?.wants() ?? false) || (giants?.wants(round) ?? false) || caves.wants(focus.x, focus.z));
        // The patch is copied from the ground around the player, so it waits for that.
        if (!more && !near) { near = true; patch.stale(); feet?.stale(); if (!PLAIN && at.y - land.height(at.x, at.z) < 48) { patch.update(at.x, at.z); feet?.update(at.x, at.z); wear?.stale(); wear?.order(at.x, at.z); } } else if (!more && !wear?.waiting) break;
        yield Math.min(0.99, terrain.ready);
      }
      models.refresh(); models.hush(false); sight.covered = false;
      if (!PLAIN) cover.ripen();
    },
    dispose() {
      deaf(); viewFocus.on = false; sunk.dispose(); caves.dispose();
      worldUniforms.uHaze.value.set(0, 0, 0, 0); worldUniforms.uHazeSun.value.set(0, 0, 0, 0); worldUniforms.uShade.value.x = 0; worldUniforms.uPall.value.set(0.86, 0.88, 0.92, 0.66);
      object.removeFromParent();
      if (!source.labour) labour.dispose();
      coming = null; self.setDetail!(2); finely(GLIDE_S);
      dropRealm?.(); dropFinds?.(); crags?.dispose(); smalls.dispose(); signs.dispose(); speck.dispose(); cover.dispose(); patch.dispose(); feet?.dispose(); wear?.dispose(); weather.dispose(); clouds.dispose(); lamps.dispose(); far.dispose(); giants?.dispose(); skyline.dispose(); rivers.dispose(); falls.dispose(); lava.dispose(); bridges.dispose(); homes.dispose(); built.dispose(); cells.dispose(); woods.dispose(); models.dispose(); portraits.dispose(); foundry.dispose(); terrain.dispose(); ways.dispose(); puffs.dispose(); air.dispose();
    },
  };
  const spawn = new THREE.Vector3(zone.spawn.x, land.height(zone.spawn.x, zone.spawn.z), zone.spawn.z), first = self.settle(spawn, spawn.clone().setY(spawn.y + 4), ROUND_M);
  for (let s = first.next(); !s.done; s = first.next()) yield 0.1 + 0.88 * s.value;
  return self;
}
export const createContinent = (zone: ZoneDef, source?: ContinentSource): ContinentEnvironment => finish(continentSteps(zone, source));

/** For the world loader: its own downloads first. */
export async function loadContinent(): Promise<(zone: ZoneDef) => Steps<EnvironmentView>> {
  await Promise.all([loadGrounds(), ensureLand(), loadGiants()]);
  return (zone) => continentSteps(zone);
}

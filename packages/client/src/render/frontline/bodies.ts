import type { Body, CharacterDefinition } from '../characters/body.ts';
import { cow } from '../characters/bodies/marchCow.ts';
import { HERO_RIG } from '../characters/bodies/warrior.ts';
import { stillAnims } from '../characters/clips/folk.ts';
import type { RigSpec } from '../characters/rig.ts';
import { xf } from '../materials/geo/index.ts';
import type { Prop } from '../env/kit/prop.ts';
import { cartTrim } from './nativeKit.ts';
import { JOB_BODIES } from './jobBodies.ts';
import { rollingWheel, WHEELS, wagonBody } from './wagon.ts';
import { drummer } from './wear/drummer.ts';

/** Bodies of the second world: draught oxen, and a wagon whose wheels turn as fast as it goes. `front_team_<load>` has its two oxen before it (team.ts). */
const stand = (b: Body, bone: string, prop: Prop): void => { for (const { poly, paint: { sway: _sway, ...paint } } of prop) b.part(bone, poly, paint); };
const RIG: RigSpec = { ...HERO_RIG, extras: WHEELS.map((w, i) => ({ name: `wheel${i}`, parent: 'root', pos: [w.x, w.r, w.z] as const, drive: { k: 'roll' as const, r: w.r } })) };
const wagon = (load: number, theirs = false): CharacterDefinition => ({ rig: RIG, anim: stillAnims(RIG), rim: '#ffe3b8', muzzle: { bone: 'root', at: [0, 1, 0] }, glows: [], height: load > 1 || theirs ? 2.8 : 2, radius: 1.5, build(b) { stand(b, 'root', wagonBody(load, 0, true)); if (theirs) stand(b, 'root', cartTrim(0)); WHEELS.forEach((w, i) => { for (const { poly, paint } of rollingWheel(w.r)) b.part(`wheel${i}`, xf(poly, {}), paint); }); } });
/** On its side, with a wheel off, and what nobody could carry spilt out of it. */
const wreck: CharacterDefinition = { rig: HERO_RIG, anim: stillAnims(HERO_RIG), rim: '#ffe3b8', muzzle: { bone: 'root', at: [0, 1, 0] }, glows: [], height: 1.8, radius: 1.5, build(b) {
  stand(b, 'root', wagonBody(1, 0).map((p) => ({ ...p, poly: xf(p.poly, { p: [0.55, -0.12, 0], r: [0.05, 0, -0.74] }) })));
  WHEELS.forEach((w, i) => { stand(b, 'root', rollingWheel(w.r).map((p) => ({ ...p, poly: i === 0 ? xf(p.poly, { p: [-1.9, 0.1, 0.8], r: [0, 0.4, 1.5] }) : xf(xf(p.poly, { p: [w.x, w.r, w.z] }), { p: [0.55, -0.12, 0], r: [0.05, 0, -0.74] }) }))); });
} };
const ox = (coat: string, under: string): CharacterDefinition => ({ ...cow(coat, under, [under, under]), size: 1.18 });
export const FRONT_BODIES: Readonly<Record<string, CharacterDefinition>> = { front_ox: ox('#7c5a3a', '#54402c'), front_ox_dark: ox('#4a3a30', '#33281f'), front_team_0: wagon(0), front_team_1: wagon(1), front_team_2: wagon(2), /** Of the Vhar. */ front_team_3: wagon(1, true), front_wreck: wreck, /** What holds a war gate open. */ war_drum: drummer, ...JOB_BODIES };

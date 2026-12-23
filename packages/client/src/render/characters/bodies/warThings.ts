import { mulberry32 } from '@frontier/shared';
import { rock, xf, type V3 } from '../../materials/geo/index.ts';
import { wagon } from '../../env/kit/host/camp.ts';
import type { Prop } from '../../env/kit/prop.ts';
import { flames } from '../../env/kit/wreck.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import type { RigSpec } from '../rig.ts';
import { HERO_RIG } from './warrior.ts';

/** What one puts one's hands on in the war: the fire in the middle of a hold, whose stones belong to the hold itself, and a wagon on the road. */
function stand(b: Body, bone: string, prop: Prop): void { for (const { poly, paint: { sway: _sway, ...paint } } of prop) b.part(bone, poly, paint); }
const STILL: RigSpec = { ...HERO_RIG, extras: [] }, FIRE: RigSpec = { ...HERO_RIG, extras: [{ name: 'fire', parent: 'root', pos: [0, 0.95, 0], drive: { k: 'fire' } }] };
const base = { rig: STILL, anim: stillAnims(STILL), rim: '#ffb27a', muzzle: { bone: 'root', at: [0, 0.6, 0] as V3 }, glows: [] as string[] };
export const warFire: CharacterDefinition = {
  ...base, rig: FIRE, anim: stillAnims(FIRE), height: 2.3, radius: 1.05,
  build(b) {
    stand(b, 'fire', flames([0, 0, 0], 1.15, 11, 0));
    for (let i = 0; i < 6; i++) { const a = i * 1.047, r = mulberry32(i + 3); b.part('root', xf(rock(r, 0.13, { detail: 0 }), { p: [Math.sin(a) * 0.42, 0.92, Math.cos(a) * 0.42] }), { c: '#ff7a2c', glow: 0.8, line: 0 }); }
  },
};
export const warWagon: CharacterDefinition = { ...base, height: 2, radius: 1.5, build(b) { stand(b, 'root', wagon(0, 0)); } };

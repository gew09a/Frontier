import type { AbilitySound } from './table.ts';

/** What the Host sounds like at work: by what is swung, thrown, poured or shut. */
const SETS: readonly (readonly [string, AbilitySound])[] = [
  ['shield_shove', { swing: 'swing_heavy', contact: 'shield_slam', material: true }], ['quarrel', { castOnce: 'bow_draw', release: 'bow_loose', hit: 'arrow_hit' }], ['ember', { castLoop: 'fire_cast', release: 'fire_release', hit: 'fire_hit' }],
  ['pike whip next', { land: 'pierce' }], ['shears two_banners axe_down', { castOnce: 'sabre_draw', land: 'sabre_rush' }], ['brand open_door shut_door noon first_fire last_fire bellows wing_shadow centre appraise', { castLoop: 'fire_cast', land: 'meteor_hit' }],
  ['fire_pot pot_rain broadside', { castLoop: 'fuse', land: 'keg_blast', incoming: ['fuse_air', 460] }], ['flue kiln_day', { castLoop: 'fire_cast', land: 'meteor_hit', incoming: ['meteor_air', 560] }], ['slag_pour tap', { castLoop: 'fire_cast', land: 'flame_breath' }],
  ['wet_clay silt wedge high_water', { castOnce: 'mud_gather', land: 'mudwave' }], ['press thumb grind course timber wheel tail stampede', { land: 'slam' }], ['boulders short_weight', { land: 'boulder_hit', incoming: ['boulder_air', 460] }],
  ['call_levies call_fired call_sparks', { release: 'whistle' }], ['call_hounds', { release: 'whistle', after: ['hound', 0.5] }], ['chain snap drive', { land: 'blade_sweep' }], ['lasso boarding', { release: 'lunge', land: 'pounce_land' }], ['dust splinters arrow_cloud requisition', { land: 'rock_hit' }],
  ['undertow low_water', { castLoop: 'brine_cast', land: 'geyser' }], ['long_winter', { castLoop: 'shadow_cast', land: 'ice_nova' }], ['sandglass sentence salt_line', { castLoop: 'heal_cast', land: 'thorns' }], ['glaze crackle green_breath', { castLoop: 'brine_cast', land: 'venom_spray' }],
  ['snuff dark_breath ration', { castLoop: 'grave_cast', land: 'grasp' }], ['strike ground_wire', { castLoop: 'shadow_cast', land: 'arcane_hit' }],
];
export const HOST_SOUNDS: Readonly<Record<string, AbilitySound>> = Object.fromEntries(SETS.flatMap(([ids, s]) => ids.split(' ').map((id) => [`h_${id}`, s])));

/**
 * What abilities, effects and things that roll through a room are called over here, by their ids in the old world. In one place, because an ability has one
 * name whoever uses it (data/enemies.ts keeps a single book of them). Whatever is not here keeps the name it has.
 */
export const NAMES: Readonly<Record<string, string>> = {
  // The Tally House and the Hammer House (the mill)
  e_mill_sweep: 'Sweeping Strike', e_mill_entry: 'Shadow Bolt', e_mill_let_go: 'Leaping Attack', e_mill_carry: 'Charge', e_mill_dust: 'Spark Burst', e_mill_dress: 'Hammer Slam', e_mill_furrow: 'Hammer Swing', e_mill_race: 'Trough Throw',
  e_short_measure: 'Siphon Supplies', e_drop_in: 'Drop Attack', e_grist_cough: 'Ash Breath', e_wheel_spout: 'Water Burst', paddle: 'Wheel Debris',
  // The Lamp House (the light)
  e_gale_hat: 'Lunge', e_gale_spark: 'Light Wave', e_gale_pea: 'Smoke Bomb', e_gale_stones: 'Heavy Swing', e_gale_husband: 'Shadow Whisper', e_gale_clap: 'Light Strike', e_gale_miles: 'Outer Blast',
  e_boat_hook: 'Hook Pull', e_uncorked: 'Light Burst', e_go_down: 'Sleep', e_south_west: 'Dark Blast', e_over_the_bar: 'Dark Wave', e_rowan_bolt: 'Seeking Bolt', great_beam: 'Light Beam', gust: 'Strong Wind',
};
export const EFFECTS: Readonly<Record<string, { name: string; desc: string }>> = {
  short_measure: { name: 'Siphon Supplies', desc: 'Regenerates health from the supplies.' }, on_the_rope: { name: 'On the Hoist', desc: 'Out of reach. Damage taken is reduced by 85% while the other one is on the ground.' },
  gale_damp: { name: 'Smoke', desc: 'Movement speed reduced by 30%.' }, gale_lull: { name: 'Weakened', desc: 'The boss is recovering.' },
};

/**
 * What abilities, effects and things that roll through a room are called over here, by their ids in the old world. In one place, because an ability has one
 * name whoever uses it (data/enemies.ts keeps a single book of them). Whatever is not here keeps the name it has.
 */
export const NAMES: Readonly<Record<string, string>> = {
  // The Tally House and the Hammer House (the mill)
  e_mill_sweep: 'Out of the Way', e_mill_entry: 'A Cold Word', e_mill_let_go: 'From Above', e_mill_carry: 'Coming Through', e_mill_dust: 'Sparks Fly', e_mill_dress: 'Struck Iron', e_mill_furrow: 'Wide Swing', e_mill_race: 'Into the Trough',
  e_short_measure: 'Kept Back', e_drop_in: 'Down With Me', e_grist_cough: 'A Lungful of Ash', e_wheel_spout: 'Up From Below', paddle: 'What the Wheel Throws',
  // The Lamp House (the light)
  e_gale_hat: 'At Your Throat', e_gale_spark: 'Along the Floor', e_gale_pea: 'Lamp Smoke', e_gale_stones: 'With Both Hands', e_gale_husband: 'A Voice You Know', e_gale_clap: 'Straight Down', e_gale_miles: 'Further Off',
  e_boat_hook: 'The Long Hook', e_uncorked: 'Spilled Light', e_go_down: 'Lie Down', e_south_west: 'Out of the Dark', e_over_the_bar: 'Over the Rail', e_rowan_bolt: 'It Is Looking for You', great_beam: 'The Beam', gust: 'The Draught',
};
export const EFFECTS: Readonly<Record<string, { name: string; desc: string }>> = {
  short_measure: { name: 'Kept Back', desc: 'Helping himself to what others were sent.' }, on_the_rope: { name: 'Up the Rope', desc: 'Out of reach. Damage taken reduced by 85% while the other one is down.' },
  gale_damp: { name: 'Lamp Smoke', desc: 'Movement slowed by 30%.' }, gale_lull: { name: 'Between Two Breaths', desc: 'It has to breathe in now and then. So can you.' },
};

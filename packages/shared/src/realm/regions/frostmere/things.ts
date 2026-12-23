import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  bare_frame: { name: 'Bare Door Frame', verb: 'Measure it', doing: 'Holding the rule straight', look: 'tally_post', area: 'draughts', ms: 2000 },
  cold_hearth: { name: 'Cold Hearth', verb: 'Light a fire', doing: 'Blowing on it', look: 'supply_crate', area: 'draughts', ms: 2200 },
  open_doorway: { name: 'Open Doorway', verb: 'Stand in it', doing: 'Taking up room', look: 'tally_post', area: 'draughts', n: 1, back: 90 },
  bare_block: { name: 'Bare Block', verb: 'Shovel sawdust over it', doing: 'Tucking it in', look: 'storehouse_chest', area: 'ice_sheds', n: 2, ms: 2200 },
  packing_tag: { name: 'Tagged Bundle', verb: 'Untie the tag', doing: 'Picking at the knot', look: 'seed_sack', area: 'stacks', ms: 2200 },
  harmonium: { name: 'Harmonium, in a Blanket', verb: 'Play something', doing: 'Playing something', look: 'storehouse_chest', area: 'stacks', n: 1, back: 90, ms: 2600 },
  dead_lamp: { name: 'Dead Lamp', verb: 'Ask it to burn', doing: 'Asking', look: 'moonpetal', area: 'neck', n: 8, apart: 30, ms: 2600 },
  drowned_lamp: { name: 'Lamp Under Water', verb: 'Fish it out', doing: 'Reaching down', look: 'moonpetal', area: 'roofless_shore', n: 10, want: 'shallows', apart: 14 },
  sledge_wreck: { name: 'Washed-Up Sledge', verb: 'Knock it apart', doing: 'Knocking out pegs', look: 'stolen_crate', area: 'roofless_shore', n: 8, want: 'shore', apart: 20, ms: 2400 },
  stranded_floe: { name: 'Stranded Floe', verb: 'Hold a light behind it', doing: 'Looking', look: 'restless_grave', area: 'roofless_shore', n: 8, want: 'shore', apart: 24, ms: 2600 },
  level_peg: { name: 'Iron Peg', verb: 'Read the level', doing: 'Counting hands', look: 'tally_post', area: 'roofless_shore', n: 8, want: 'shore', apart: 22 },
  knocking_post: { name: 'Hollow Post', verb: 'Knock three times', doing: 'Knocking', look: 'tally_post', area: 'roofless_shore', n: 1, want: 'shore', back: 90 },
  ice_stake: { name: 'Notary\'s Stake', verb: 'Pace it out', doing: 'Pacing it out', look: 'tally_post', area: 'leaning_ice', n: 8, apart: 26, ms: 2200 },
  long_saw: { name: 'Two-Man Saw', verb: 'Take it away', doing: 'Working it loose', look: 'wolf_snare', area: 'leaning_ice' },
  hut_woodpile: { name: 'Empty Wood Store', verb: 'Stack it', doing: 'Stacking wood', look: 'supply_crate', area: 'hut_line', ms: 2600 },
  laid_table: { name: 'Table by the Window', verb: 'Count the cups', doing: 'Counting twice', look: 'storehouse_chest', area: 'hut_line', ms: 2000 },
  third_chair: { name: 'An Empty Chair', verb: 'Sit down', doing: 'Waiting', look: 'seed_sack', area: 'hut_line', n: 3, apart: 60, ms: 3200 },
  hymn_board: { name: 'Hymn Board', verb: 'Read the number', doing: 'Rubbing off the rime', look: 'tally_post', area: 'stave_church', n: 3, apart: 26 },
  moot_mark: { name: 'Mark in the Stone', verb: 'Take a rubbing', doing: 'Rubbing charcoal', look: 'restless_grave', area: 'moot_stone', ms: 2600 },
  guest_cup: { name: 'The Flat of the Stone', verb: 'Set down the cup', doing: 'Filling it to the brim', look: 'supply_crate', area: 'moot_stone', n: 1, at: by('moot_stone', { want: 'flat', within: 30 }), back: 90, ms: 3000 },
  marked_tusk: { name: 'Marked Tusk', verb: 'Carry it off', doing: 'Getting it onto a shoulder', look: 'fishing_net', area: 'white_goods', n: 2, ms: 2400 },
  salt_lump: { name: 'Lump of Grey Salt', verb: 'Prise it off', doing: 'Prising it off', look: 'egg_sac', area: 'pantry', n: 4, apart: 30 },
  pot_cupboard: { name: 'Something\'s Larder', verb: 'Open it', doing: 'Lifting the latch', look: 'stolen_crate', area: 'kettle_rim', ms: 2800 },
  big_shoe: { name: 'Enormous Shoe', verb: 'Pull out the nails', doing: 'Pulling nails', look: 'stolen_crate', area: 'kettle_rim', n: 4, apart: 12, at: by('kettle_rim', { want: 'flat', within: 70 }), ms: 3000 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  pike_pie: { name: 'Pike Pie', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 420, worth: 70, minLevel: 30, effect: { t: 'eat', share: 0.8 } },
  frozen_stew: { name: 'Stew, Frozen, in a Slab', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 260, worth: 45, minLevel: 30, effect: { t: 'eat', share: 0.65 } },
  long_fur: { name: 'Long Winter Fur', kind: 'junk', desc: 'It is the colour of nothing at all.', worth: 104 },
  frozen_cut: { name: 'Cut of Meat, Frozen', kind: 'junk', desc: 'You could knock in a tent peg with it.', worth: 96 },
  lamp_hook: { name: 'Lamp Hook', kind: 'junk', desc: 'It hung from a ceiling that is water now.', worth: 100 },
  white_shell: { name: 'White Shell', kind: 'junk', desc: 'Never saw daylight. Does not think much of it.', worth: 118 },
  blue_chip: { name: 'Chip of Blue Ice', kind: 'junk', desc: 'It has been in your pocket for an hour and is no smaller.', worth: 122 },
  wage_slip: { name: 'Wage Slip', kind: 'junk', desc: '"Payable on Friday." It does not say which.', worth: 108 },
  ivory_comb: { name: 'Ivory Comb', kind: 'junk', desc: 'Half a name runs along the back of it.', worth: 130 },
  big_button: { name: 'Apron Button', kind: 'junk', desc: 'It would do for a stool.', worth: 134 },
  hymn_page: { name: 'Page of a Hymn', kind: 'junk', desc: 'Verse eleven of fourteen.', worth: 112 },
  weevil_wing: { name: 'Weevil\'s Wing Case', kind: 'junk', desc: 'They make trays of them, in houses that need trays.', worth: 60 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  winter_fur: { coins: 'none', goods: [['long_fur', 0.6], ['fang', 0.3]] }, winter_meat: { coins: 'none', goods: [['frozen_cut', 0.6], ['long_fur', 0.25]] },
  under: { coins: 'some', goods: [['lamp_hook', 0.4], ['white_shell', 0.35]] }, old_ice: { coins: 'none', goods: [['blue_chip', 0.55]] },
  company: { coins: 'more', goods: [['wage_slip', 0.5], ['frozen_stew', 0.08], ['potion', 0.05]] }, ivory: { coins: 'more', goods: [['ivory_comb', 0.45], ['dice', 0.15], ['potion', 0.05]] },
  house: { coins: 'some', goods: [['big_button', 0.55], ['frozen_cut', 0.3]] }, weevil: { coins: 'none', goods: [['weevil_wing', 0.5]] }, parish: { coins: 'some', goods: [['hymn_page', 0.5], ['bone', 0.3]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  saws: { title: 'Nill, Saws and Edges', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 30, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 33, rarity: 'common' }, { slots: ['weapon'], ilvl: 33, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 35, rarity: 'uncommon' }] },
  furs: { title: 'Marrow, Furs and Mail', goods: [], racks: [{ slots: BODY, ilvl: 30, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 32, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 34, rarity: 'uncommon' }] },
  quilts: { title: 'Crumm, Blankets and Oil', goods: ['bread', 'potion', 'swift', 'bark', 'might', 'frozen_stew'], racks: [{ slots: ['back', 'neck'], ilvl: 31, rarity: 'uncommon' }] },
  guests_chair: { title: 'The Guest\'s Chair', goods: ['bread', 'frozen_stew', 'pike_pie'] },
  carriers: { title: 'The Carriers\' Shelf', goods: ['potion', 'swift', 'bark', 'might', 'frozen_stew'], racks: [{ slots: ['shoulders', 'back', 'waist'], ilvl: 33, rarity: 'uncommon' }, { slots: BODY, ilvl: 33, rarity: 'common' }] },
  oil_and_line: { title: 'Oil and Line', goods: ['pike_pie', 'potion', 'bark'], racks: [{ slots: ['hands', 'feet'], ilvl: 34, rarity: 'uncommon' }, { slots: ['offhand'], ilvl: 34, rarity: 'uncommon' }] },
  stove: { title: 'Two\'s Stove', goods: ['pike_pie', 'frozen_stew', 'potion', 'swift'], racks: [{ slots: ['head', 'chest', 'legs'], ilvl: 35, rarity: 'uncommon' }] },
  felt: { title: 'Felt, Horn and Knots', goods: ['potion', 'might'], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 33, rarity: 'uncommon' }, { slots: ['ring', 'trinket'], ilvl: 36, rarity: 'rare' }] },
};

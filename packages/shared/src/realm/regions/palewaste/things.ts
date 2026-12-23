import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  the_stack: { name: 'The Kitchen Chimney', verb: 'Let the basket down', doing: 'Hand over hand', look: 'tally_post', area: 'low_town', n: 2, apart: 9, at: by('low_town', { want: 'flat', within: 60 }), back: 60, ms: 3000 },
  bed_label: { name: 'Bed Label', verb: 'Read it', doing: 'Scraping off the frost', look: 'tally_post', area: 'kitchen_garden', n: 3, apart: 30, ms: 2000 },
  cold_frame: { name: 'Cold Frame', verb: 'Lift the glass', doing: 'Lifting the glass', look: 'storehouse_chest', area: 'kitchen_garden', n: 3, apart: 30, ms: 2200 },
  chimney_pot: { name: 'Chimney Pot', verb: 'Listen at it', doing: 'Listening', look: 'restless_grave', area: 'low_town', n: 2, apart: 34, ms: 2600 },
  sentry_box: { name: 'Sentry Box', verb: 'Look at the slate inside', doing: 'Reading', look: 'stolen_crate', area: 'old_gate', n: 3, apart: 30, ms: 2200 },
  gate_bell: { name: 'The Gate Bell', verb: 'Ring it, one long, two short', doing: 'Ringing', look: 'tally_post', area: 'old_gate', n: 1, at: by('old_gate', { want: 'flat', within: 50 }), back: 90, ms: 2800 },
  road_shaft: { name: 'Shaft to the Road', verb: 'Look down', doing: 'Looking down', look: 'restless_grave', area: 'kings_road', n: 3, apart: 34 },
  open_shaft: { name: 'Open Shaft', verb: 'Fill it in', doing: 'Shovelling', look: 'restless_grave', area: 'shafts', n: 3, apart: 30, ms: 3000 },
  place_card: { name: 'Place Card', verb: 'Dig it out', doing: 'Digging it out', look: 'seed_sack', area: 'iced_hall', n: 4, apart: 28 },
  delivery_note: { name: 'Delivery Note', verb: 'Unpin it', doing: 'Unpinning it', look: 'tally_post', area: 'long_silence', n: 6, apart: 32 },
  old_layer: { name: 'The First Evening', verb: 'Cut a piece out', doing: 'Cutting, quite carefully', look: 'moonpetal', area: 'blue_wall', n: 4, apart: 30, ms: 2800 },
  pane: { name: 'Skylight', verb: 'Rub it clear', doing: 'Rubbing it clear', look: 'moonpetal', area: 'skylights', n: 2, apart: 30, ms: 2600 },
  the_window: { name: 'The Low Window', verb: 'Hold it up to the glass', doing: 'Holding it to the glass', look: 'moonpetal', area: 'skylights', n: 2, apart: 9, at: by('skylights', 'w', 90, { want: 'flat', within: 60 }), back: 60, ms: 3000 },
  great_chimney: { name: 'The Great Chimney', verb: 'Let the bowl down', doing: 'Very slowly', look: 'tally_post', area: 'skylights', n: 1, at: by('skylights', { want: 'flat', within: 50 }), back: 90, ms: 3400 },
  sea_chest: { name: 'Sea Chest', verb: 'Lever it open', doing: 'Levering', look: 'storehouse_chest', area: 'frozen_quay', n: 3, apart: 34, ms: 2400 },
  lifted_stone: { name: 'Lifted Stone', verb: 'Set it back, and say it', doing: 'Setting it back', look: 'restless_grave', area: 'the_rows', n: 3, apart: 28, ms: 2800 },
  borrowed_chair: { name: 'Somebody\'s Chair', verb: 'Look underneath', doing: 'Turning it over', look: 'seed_sack', area: 'other_table', n: 3, apart: 26, ms: 2200 },
  coach_door: { name: 'Coach, on Its Side', verb: 'Climb in', doing: 'Climbing in', look: 'stolen_crate', area: 'cold_miles', n: 1, ms: 2800 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  seal_pudding: { name: 'Seal Pudding', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 560, worth: 92, minLevel: 36, effect: { t: 'eat', share: 0.8 } },
  kitchen_broth: { name: 'Kitchen Broth, Hot', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 350, worth: 58, minLevel: 36, effect: { t: 'eat', share: 0.65 } },
  white_pelt: { name: 'White Pelt', kind: 'junk', desc: 'You put it down in the snow for a moment, and it takes some finding.', worth: 134 },
  lean_cut: { name: 'Lean Cut', kind: 'junk', desc: 'It is lean because there was nothing else.', worth: 122 },
  gold_dust: { name: 'Moth Dust, Gold', kind: 'junk', desc: 'Off a chandelier, by way of a moth.', worth: 84 },
  court_button: { name: 'Livery Button', kind: 'junk', desc: 'It has been polished this week.', worth: 146 },
  silver_fork: { name: 'Fish Fork', kind: 'junk', desc: 'It has never been used. They are waiting for the fish.', worth: 158 },
  snow_slip: { name: 'Delivery Slip', kind: 'junk', desc: '"Snow. One load. Received by:" and then nothing.', worth: 138 },
  floe_bead: { name: 'Walrus-Tooth Bead', kind: 'junk', desc: 'One for each winter. There were a lot of them on the string.', worth: 150 },
  glue_brush: { name: 'Glue Brush', kind: 'junk', desc: 'It will never do for anything else now.', worth: 132 },
  ration_book: { name: 'Ration Book', kind: 'junk', desc: 'Every page has been stamped "None required".', worth: 152 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  cold_fur: { coins: 'none', goods: [['white_pelt', 0.6], ['fang', 0.3]] }, cold_meat: { coins: 'none', goods: [['lean_cut', 0.6]] }, moth: { coins: 'none', goods: [['gold_dust', 0.55]] },
  court: { coins: 'some', goods: [['court_button', 0.45], ['silver_fork', 0.25]] }, snow: { coins: 'none', goods: [['snow_slip', 0.5]] }, floe: { coins: 'some', goods: [['floe_bead', 0.5], ['snow_slip', 0.25]] },
  glue: { coins: 'more', goods: [['glue_brush', 0.45], ['potion', 0.05], ['kitchen_broth', 0.06]] }, digger: { coins: 'some', goods: [['ration_book', 0.5], ['bone', 0.25]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  boots: { title: 'Boots and Blades', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 36, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 38, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 41, rarity: 'uncommon' }] },
  tickets: { title: 'Coats, With Tickets', goods: [], racks: [{ slots: BODY, ilvl: 36, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 38, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 40, rarity: 'uncommon' }] },
  parsley: { title: 'Eleven Kinds of Parsley', goods: ['potion', 'swift', 'bark', 'might', 'kitchen_broth'], racks: [{ slots: ['back', 'neck'], ilvl: 37, rarity: 'uncommon' }] },
  backsoon: { title: 'Backsoon, Pastry', goods: ['bread', 'kitchen_broth'] },
  dog_out: { title: 'The Dog Wants Out', goods: ['bread', 'kitchen_broth', 'seal_pudding'] },
  mess: { title: 'The Mess', goods: ['bread', 'kitchen_broth', 'seal_pudding'] },
  stores: { title: 'Stores. Sign Here', goods: ['potion', 'bark', 'might', 'kitchen_broth'], racks: [{ slots: BODY, ilvl: 38, rarity: 'common' }, { slots: ['shoulders', 'offhand'], ilvl: 39, rarity: 'uncommon' }] },
  last_orders: { title: 'Last Orders', goods: ['kitchen_broth', 'seal_pudding'] },
  secondhand: { title: 'One Careful Owner', goods: ['potion', 'swift', 'might'], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 39, rarity: 'uncommon' }, { slots: ['chest', 'back', 'wrists'], ilvl: 41, rarity: 'uncommon' }, { slots: ['ring', 'trinket'], ilvl: 41, rarity: 'rare' }] },
  overboard: { title: 'Overboard', goods: ['seal_pudding', 'potion', 'swift', 'bark'], racks: [{ slots: ['hands', 'feet', 'waist'], ilvl: 41, rarity: 'uncommon' }] },
};

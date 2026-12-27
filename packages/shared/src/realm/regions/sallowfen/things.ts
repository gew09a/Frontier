import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Reedwick and the bend ──
  driftwood: { name: 'Come to Rest', verb: 'Carry it up the bank', doing: 'Getting a grip on it', look: 'supply_crate', area: 'drift', n: 3, want: 'shore', ms: 2000 },
  reed_bundle: { name: 'Stook of Reed', verb: 'Shoulder the reed', doing: 'Tying it', look: 'moonpetal', area: 'longreed', n: 4 },
  folly_page: { name: 'Page Under a Stone', verb: 'Lift the stone', doing: 'Peeling it off', look: 'wolf_snare', area: 'folly', n: 2 },
  low_post: { name: 'Mooring Post', verb: 'Put your back to it', doing: 'Setting your feet', look: 'tally_post', area: 'drift', n: 1, want: 'shore', back: 90 },
  slide_mark: { name: 'Slide in the Mud', verb: 'Read the slide', doing: 'Measuring it in hands', look: 'restless_grave', area: 'drift', n: 7, want: 'shore', apart: 24 },
  // ── What people take the light for (tales/light.ts) ──
  riding_light: { name: 'Riding Light', verb: 'Turn it down', doing: 'Finding the little wheel', look: 'riding_light', area: 'drift', n: 7, want: 'shore', apart: 26 },
  false_light: { name: 'False Light', verb: 'Put it out', doing: 'Reaching for it', look: 'false_light', area: 'hurry_bend', n: 8, want: 'shore', apart: 30 },
  gas_flame: { name: 'Flame on the Peat', verb: 'Lay a turf on it', doing: 'Laying it on, wet side down', look: 'heath_fire', area: 'cuttings', n: 8, apart: 24 },
  good_sheet: { name: 'Bella\'s Good Sheet', verb: 'Hold it up', doing: 'Getting hold of the corners', look: 'good_sheet', area: 'give', n: 1, at: by('give', 's', 110, { want: ['flat', 'open'], within: 60 }), back: 60 },
  folly_pane: { name: 'Clean Pane', verb: 'Turn it over', doing: 'Turning it over by the edges', look: 'stolen_crate', area: 'folly', n: 6, at: by('sallowfen_ruin_3', { within: 60 }), apart: 14 },
  great_lamp: { name: 'The Lamp of the Folly', verb: 'Light it', doing: 'Turning up the wick', look: 'great_lamp', area: 'folly', n: 1, at: by('sallowfen_ruin_3', 's', 20, { want: ['flat', 'open'], within: 24 }), ms: 3200, back: 90 },
  grave_lamp: { name: 'Lamp by a New Post', verb: 'Pinch it out', doing: 'Licking your fingers', look: 'grave_lamp', area: 'posts', n: 8, apart: 30 },
  lost_shutter: { name: 'Green Shutter', verb: 'Pick it up', doing: 'Shaking the sand off', look: 'lost_shutter', area: 'standing_wood', n: 8, apart: 28 },
  lamp_shelf: { name: 'Shelf of Lamps', verb: 'Read the labels', doing: 'Reading along the shelf', look: 'lamp_shelf', area: 'keeping', n: 7, apart: 32, ms: 2400 },
  // ── The congregation ──
  empty_place: { name: 'Empty Place in a Row', verb: 'Sit down', doing: 'Looking where they look', look: 'seed_sack', area: 'lantern_island', n: 2, ms: 3200 },
  hung_bell: { name: 'The Third Bell', verb: 'Ring it', doing: 'Ringing', look: 'supply_crate', area: 'hurry_bend', n: 1, at: { by: 'waiting', toward: 'hurry_bend', share: 0.42, want: 'shore' }, back: 90 },
  // ── Those who cannot wait ──
  grapple: { name: 'Grapple on a Line', verb: 'Cut the line', doing: 'Sawing through it', look: 'fishing_net', area: 'hurry_bend' },
  hurry_chest: { name: 'Sea Chest', verb: 'Break it open', doing: 'Working the lid', look: 'storehouse_chest', area: 'hurry_bend', n: 2 },
  // ── Peat ──
  survey_peg: { name: 'Loose Survey Peg', verb: 'Drive it in again', doing: 'Hammering', look: 'tally_post', area: 'cuttings', n: 9, apart: 26, ms: 2200 },
  peat_face: { name: 'Face in the Bank', verb: 'Wash it', doing: 'Washing it with your sleeve', look: 'restless_grave', area: 'cuttings', ms: 2600 },
  face_post: { name: 'Carved Post', verb: 'Feel for the face', doing: 'Running a thumb down it', look: 'tally_post', area: 'posts', ms: 2200 },
  // ── Mudhaven and the beach ──
  cockle_bed: { name: 'Two Little Holes', verb: 'Rake them up', doing: 'Raking', look: 'seed_sack', area: 'give', n: 11, want: 'low', apart: 18 },
  line_stake: { name: 'Leveller\'s Stake', verb: 'Pull it up', doing: 'Rocking it loose', look: 'tally_post', area: 'stringtown', n: 3, ms: 1800 },
  bottle: { name: 'Bottle With a Letter in It', verb: 'Read the number', doing: 'Wiping the glass', look: 'fishing_net', area: 'stringtown', n: 11, want: 'shore', apart: 16 },
  sunk_shelf: { name: 'Shelf Above the Water', verb: 'Feel along the shelf', doing: 'Reaching in', look: 'stolen_crate', area: 'old_reedwick', n: 3 },
  // ── The Stilts and those who keep ──
  dry_timber: { name: 'Sound Oak', verb: 'Lever out a plank', doing: 'Levering', look: 'stolen_crate', area: 'standing_wood', n: 9, apart: 24, ms: 2200 },
  low_step: { name: 'Bottom Step', verb: 'Set down the basket', doing: 'Setting it down quietly', look: 'seed_sack', area: 'millpool', n: 8, apart: 34 },
  short_reed: { name: 'Reeds, Cut Even', verb: 'Pull one', doing: 'Choosing', look: 'moonpetal', area: 'standing_wood', n: 6, at: { by: 'stilts', toward: 'standing_wood', share: 0.5, within: 60 }, ms: 2400 },
  wicker_coop: { name: 'Wicker Coop', verb: 'Cut the withies', doing: 'Cutting them out', look: 'egg_sac', area: 'keeping', n: 2, ms: 2600 },
  // ── The Waiting, the mill and the mouths ──
  harness: { name: 'Something Brass', verb: 'Scrape off the mud', doing: 'Scraping', look: 'wolf_snare', area: 'millpool', n: 7, want: 'low', apart: 28 },
  silt_sack: { name: 'Sack of Meal', verb: 'Put your hand in', doing: 'Sifting it', look: 'seed_sack', area: 'millpool', n: 4 },
  hurdle_rope: { name: 'Hurdle Rope', verb: 'Cut it', doing: 'Cutting a very old rope', look: 'fishing_net', area: 'hundred_mouths', n: 3, ms: 2600 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  eel_pie: { name: 'Eel Pie', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 92, worth: 15, minLevel: 12, effect: { t: 'eat', share: 0.8 } },
  cockles: { name: 'Cup of Cockles', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 56, worth: 10, minLevel: 12, effect: { t: 'eat', share: 0.65 } },
  eelskin: { name: 'Eelskin', kind: 'junk', desc: 'Garters, purses, and one very quiet door hinge.', worth: 42 },
  quill: { name: 'Bittern Quill', kind: 'junk', desc: 'Writes well. Booms a little on the long strokes.', worth: 44 },
  toadstone: { name: 'Toadstone', kind: 'junk', desc: 'Out of a toad\'s head. Sovereign against toads, too late.', worth: 48 },
  timber_tag: { name: 'Brass Timber Tag', kind: 'junk', desc: '"Log, 1." With tooth marks.', worth: 50 },
  moth_dust: { name: 'Twist of Moth Dust', kind: 'junk', desc: 'For lamps. Do not sneeze.', worth: 40 },
  claw: { name: 'Crab Claw', kind: 'junk', desc: 'It goes on closing for an hour or so.', worth: 48 },
  wedding_spoon: { name: 'Silver Spoon', kind: 'junk', desc: 'Two names on it, worn thin.', worth: 64 },
  oak_heart: { name: 'Heart of Oak', kind: 'junk', desc: 'Warm on one side, always the south.', worth: 62 },
  still_drop: { name: 'Drop That Will Not Fall', kind: 'junk', desc: 'Turn your hand over. See.', worth: 70 },
  peat_button: { name: 'Bog Oak Button', kind: 'junk', desc: 'A hundred years in the ground, and still on.', worth: 46 },
  cold_wick: { name: 'Cold Wick', kind: 'junk', desc: 'It gives light. It will not give you anything else.', worth: 50 },
  ticket: { name: 'Ferry Ticket', kind: 'junk', desc: 'One way. It was never punched.', worth: 54 },
  shroud_pin: { name: 'Shroud Pin', kind: 'junk', desc: 'Polished. Somebody has been polishing it.', worth: 56 },
  meal: { name: 'Fistful of Grey Meal', kind: 'junk', desc: 'Buttons, teeth, letters. Fine as flour.', worth: 58 },
  label: { name: 'Label on a String', kind: 'junk', desc: '"Glove, left. Came Thursday. Kept."', worth: 58 },
  withy_hand: { name: 'Woven Hand', kind: 'junk', desc: 'Good work. It would hold an egg.', worth: 54 },
  company_scrip: { name: 'Dry Land Scrip', kind: 'junk', desc: 'Good for one acre, when there is one.', worth: 60 },
  grapnel: { name: 'Hand Grapnel', kind: 'junk', desc: 'For helping things to come to rest.', worth: 50 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  eel: { coins: 'none', goods: [['eelskin', 0.55]] }, bird: { coins: 'none', goods: [['quill', 0.6]] }, toad: { coins: 'none', goods: [['toadstone', 0.4], ['slime', 0.5]] }, jaw: { coins: 'none', goods: [['timber_tag', 0.3], ['wedding_spoon', 0.2]] },
  moth: { coins: 'none', goods: [['moth_dust', 0.6]] }, crab: { coins: 'none', goods: [['claw', 0.6], ['cockles', 0.1]] }, slub: { coins: 'some', goods: [['wedding_spoon', 0.4], ['trinket', 0.08]] }, root: { coins: 'none', goods: [['oak_heart', 0.7]] }, water: { coins: 'some', goods: [['still_drop', 0.5], ['wedding_spoon', 0.15]] },
  hurrier: { coins: 'more', goods: [['grapnel', 0.4], ['dice', 0.12], ['potion', 0.05], ['trinket', 0.07]] }, leveller: { coins: 'more', goods: [['company_scrip', 0.5], ['potion', 0.05]] },
  peat: { coins: 'some', goods: [['peat_button', 0.55]] }, light: { coins: 'none', goods: [['cold_wick', 0.6]] }, settled: { coins: 'some', goods: [['ticket', 0.4], ['shroud_pin', 0.3]] }, grist: { coins: 'some', goods: [['meal', 0.6]] },
  hag: { coins: 'some', goods: [['label', 0.6], ['shroud_pin', 0.2]] }, withy: { coins: 'none', goods: [['withy_hand', 0.55]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  anvil: { title: 'Anvil, Iron and Edges', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 12, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 14, rarity: 'common' }, { slots: ['weapon'], ilvl: 14, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 16, rarity: 'uncommon' }] },
  waders: { title: 'Boot and Wader', goods: [], racks: [{ slots: BODY, ilvl: 12, rarity: 'common' }, { slots: ['feet', 'legs', 'waist'], ilvl: 14, rarity: 'uncommon' }, { slots: ['chest', 'hands', 'head'], ilvl: 16, rarity: 'uncommon' }] },
  nothings: { title: 'Nothing\'s', goods: ['bread', 'potion', 'swift', 'bark', 'might', 'cockles'], racks: [{ slots: ['back', 'neck'], ilvl: 13, rarity: 'common' }] },
  year_and_day: { title: 'The Year and a Day', goods: ['bread', 'stew', 'eel_pie'] },
  company_cart: { title: 'Company Stores', goods: ['bread', 'potion', 'bark', 'might'] },
  half_price: { title: 'Half-Price Moll', goods: ['cockles', 'potion', 'swift'], racks: [{ slots: ['feet', 'hands', 'offhand'], ilvl: 15, rarity: 'uncommon' }, { slots: ['ring', 'neck'], ilvl: 14, rarity: 'uncommon' }] },
  low_tide: { title: 'The Low Tide', goods: ['bread', 'cockles', 'eel_pie'] },
  top_step: { title: 'The Top Step', goods: ['bread', 'eel_pie', 'cockles'] },
  chandlery: { title: 'Over the Side', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: BODY, ilvl: 16, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 16, rarity: 'common' }, { slots: ['shoulders', 'chest', 'legs'], ilvl: 17, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 18, rarity: 'uncommon' }] },
  sutler: { title: 'Out of the Tent', goods: ['bread', 'eel_pie', 'potion', 'might', 'bark'] },
  ducks: { title: 'Wooden Ducks', goods: ['swift'], racks: [{ slots: ['trinket', 'ring'], ilvl: 15, rarity: 'uncommon' }, { slots: ['trinket'], ilvl: 17, rarity: 'rare' }] },
};

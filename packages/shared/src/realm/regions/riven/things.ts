import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Edge and its ropes ──
  night_bell: { name: 'Lane Bell', verb: 'Ring until somebody swears', doing: 'Ringing', look: 'tally_post', area: 'edge', n: 8, at: { by: 'edge', within: 52 }, apart: 17, ms: 2200 },
  rope_post: { name: 'Rope Post', verb: 'Lay a hand on the rope', doing: 'Breathing out', look: 'tally_post', area: 'arches', n: 5, apart: 30, ms: 2800 },
  bread_line: { name: 'Basket Line', verb: 'Send the basket out', doing: 'Paying out line', look: 'supply_crate', area: 'arches', n: 2, at: { by: 'arches', dir: 'e', dist: 70, want: 'open' }, apart: 5, ms: 3200, back: 60 },
  slack_line: { name: 'Loose Line', verb: 'Take the end', doing: 'Putting it round your back', look: 'fishing_net', area: 'arches', n: 1, at: { by: 'arches', dir: 'sw', dist: 70, want: 'open' }, back: 90 },
  line_ring: { name: 'Lamp Ring, High Up', verb: 'Shoot a thread through', doing: 'Taking aim', look: 'tally_post', area: 'split_temple', n: 8, apart: 26, ms: 2400 },
  court_roll: { name: 'Court Roll', verb: 'Take the roll', doing: 'Blowing off the dust', look: 'seed_sack', area: 'hall_of_four', n: 4, apart: 30 },
  // ── Fourwinds ──
  windfall: { name: 'Windfall', verb: 'Pick it up', doing: 'Working it loose', look: 'stolen_crate', area: 'catch', n: 4, apart: 34 },
  kite_winch: { name: 'Kite Winch', verb: 'Crank the winch', doing: 'Cranking', look: 'powder_keg', area: 'catch', n: 1, at: { by: 'fourwinds', dir: 'n', dist: 95, want: ['flat', 'open'], within: 50 }, back: 90 },
  // ── Ballast ──
  sash_weight: { name: 'Sash Weight', verb: 'Pull it out by the cord', doing: 'Pulling the cord', look: 'supply_crate', area: 'slant', n: 2, apart: 30, ms: 2000 },
  ballast_heap: { name: 'Ballast Heap', verb: 'Take off the top stones', doing: 'Unstacking', look: 'restless_grave', area: 'loose_ground', n: 5, apart: 36, ms: 3200 },
  hawser_cleat: { name: 'Hawser Pin', verb: 'Drive the pin home', doing: 'Hammering', look: 'tally_post', area: 'hawsers', n: 4, apart: 34, ms: 2400 },
  // ── The clear ──
  clear_seam: { name: 'Seam of Clear', verb: 'Cut it at the root', doing: 'Not listening', look: 'moonpetal', area: 'faultworks', n: 3, apart: 30, ms: 2600 },
  high_boat: { name: 'Boat on the Grass', verb: 'Look under the stern bench', doing: 'Knocking on planks', look: 'storehouse_chest', area: 'tideline', n: 4, apart: 30, want: 'open', ms: 2400 },
  survey_peg: { name: 'Survey Peg', verb: 'Read the height', doing: 'Wiping the brass', look: 'tally_post', area: 'quay', n: 7, at: { by: 'quay', within: 44 }, apart: 14, ms: 1800 },
  // ── The end of the road ──
  taut_rope: { name: 'Taut Rope', verb: 'Put a hand on it', doing: 'Keeping still', look: 'tally_post', area: 'worlds_edge', n: 6, apart: 30, ms: 3400 },
  sisters_rope: { name: 'Rope With Three Knots', verb: 'Knock twice', doing: 'Knocking', look: 'tally_post', area: 'worlds_edge', n: 2, at: { by: 'worlds_edge', dir: 'e', dist: 60, want: 'open' }, apart: 5, ms: 3600 },
  windlass: { name: 'The Great Windlass', verb: 'Start the windlass', doing: 'Knocking out the pawl', look: 'supply_crate', area: 'worlds_edge', n: 1, at: { by: 'worlds_edge', dir: 'w', dist: 70, want: ['flat', 'open'] }, back: 90 },
  gate_ring: { name: 'Ring on the Gate', verb: 'Turn the ring', doing: 'Turning it', look: 'tally_post', area: 'gate_field', n: 1, at: { by: 'fourfold_gate', dir: 's', dist: 30, want: ['flat', 'open'] }, back: 120, ms: 3000 },
  bean_row: { name: 'Nessa\'s Beans', verb: 'Water the row', doing: 'At the roots, not the leaves', look: 'moonpetal', area: 'gate_field', n: 8, at: { by: 'gate_field', dir: 'sw', dist: 80, want: ['flat', 'open'], within: 50 }, apart: 7, ms: 1800 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  half_loaf: { name: 'Half a Loaf of Rye', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 420, worth: 66, minLevel: 45, effect: { t: 'eat', share: 0.8 } },
  ledge_cheese: { name: 'Ledge Cheese', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 260, worth: 40, minLevel: 45, effect: { t: 'eat', share: 0.65 } },
  grate_ash: { name: 'Warm Ash', kind: 'junk', desc: 'It mutters if you shake it.', worth: 150 },
  cup_of_tide: { name: 'Cupful of Tide', kind: 'junk', desc: 'It goes up and down twice a day.', worth: 156 },
  spare_breeze: { name: 'Corked Breeze', kind: 'junk', desc: 'Smells of somebody else\'s washing.', worth: 168 },
  field_stone: { name: 'Restless Stone', kind: 'junk', desc: 'You put it in the other pocket. It has gone back.', worth: 160 },
  clear_chip: { name: 'Chip of Clear', kind: 'junk', desc: 'Do not hold it to your ear.', worth: 230 },
  cut_end: { name: 'Length of Good Rope', kind: 'junk', desc: 'Three strands, tarred. Cut once.', worth: 150 },
  sealed_form: { name: 'Form, Unsigned', kind: 'junk', desc: 'Both parties agree to say no more.', worth: 172 },
  grapple: { name: 'Bent Grapple', kind: 'junk', desc: 'For fishing in places with no water.', worth: 160 },
  half_ticket: { name: 'Half a Dance Ticket', kind: 'junk', desc: 'Admits. The rest of it is across.', worth: 176 },
  juror_token: { name: 'Juror\'s Token', kind: 'junk', desc: 'Good for one dinner, during the sitting.', worth: 170 },
  goat_bell: { name: 'Goat Bell', kind: 'junk', desc: 'No clapper. They ate it.', worth: 148 },
  tarry_feather: { name: 'Tarry Feather', kind: 'junk', desc: 'It sat on a rope for years.', worth: 150 },
  glass_shell: { name: 'Glass Wing Case', kind: 'junk', desc: 'You can see your thumb through it, twice.', worth: 190 },
  moth_dust: { name: 'Pinch of Moth Dust', kind: 'junk', desc: 'Bright enough to read by, for a page.', worth: 180 },
  dry_claw: { name: 'Dry Claw', kind: 'junk', desc: 'It has not seen the sea since it was small.', worth: 164 },
  eel_skin: { name: 'Seam Eel Skin', kind: 'junk', desc: 'Polished by going through rock.', worth: 186 },
  drake_scale: { name: 'Rift Drake Scale', kind: 'junk', desc: 'A dinner plate, if you wash it.', worth: 340 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  fire: { coins: 'none', goods: [['grate_ash', 0.55]] }, water: { coins: 'none', goods: [['cup_of_tide', 0.55], ['pearl', 0.12]] }, air: { coins: 'some', goods: [['spare_breeze', 0.5], ['trinket', 0.12]] }, stone: { coins: 'none', goods: [['field_stone', 0.6], ['ore', 0.3]] },
  clear: { coins: 'none', goods: [['clear_chip', 0.55]] }, cutter: { coins: 'more', goods: [['cut_end', 0.45], ['dice', 0.15], ['trinket', 0.07], ['potion', 0.05]] }, assize: { coins: 'more', goods: [['sealed_form', 0.35], ['juror_token', 0.25], ['potion', 0.04]] },
  dredger: { coins: 'more', goods: [['grapple', 0.4], ['ledge_cheese', 0.1], ['trinket', 0.08], ['potion', 0.05]] }, hauled: { coins: 'some', goods: [['cut_end', 0.3], ['bone', 0.4]] }, sleeper: { coins: 'some', goods: [['half_ticket', 0.5]] },
  goat: { coins: 'none', goods: [['goat_bell', 0.5], ['ledge_cheese', 0.08]] }, bird: { coins: 'none', goods: [['tarry_feather', 0.55]] }, beetle: { coins: 'none', goods: [['glass_shell', 0.55], ['clear_chip', 0.15]] }, moth: { coins: 'none', goods: [['moth_dust', 0.55]] },
  crab: { coins: 'none', goods: [['dry_claw', 0.6], ['pearl', 0.15]] }, eel: { coins: 'none', goods: [['eel_skin', 0.55]] }, drake: { coins: 'none', goods: [['drake_scale', 0.7], ['cut_end', 0.5]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  arms: { title: 'Hild, Edges and Handles', goods: ['might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 47, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 48, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 50, rarity: 'uncommon' }] },
  armour: { title: 'Tamsel, Harness', goods: ['bark'], racks: [{ slots: BODY, ilvl: 47, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 48, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 50, rarity: 'uncommon' }] },
  sundries: { title: 'The Ropewalk Shop', goods: ['ledge_cheese', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['back', 'neck'], ilvl: 47, rarity: 'common' }] },
  better_half: { title: 'The Better Half', goods: ['half_loaf', 'ledge_cheese', 'stew'] },
  odd_shoes: { title: 'Lost and Found', goods: ['potion', 'swift'], racks: [{ slots: ['feet', 'hands', 'head'], ilvl: 49, rarity: 'uncommon' }, { slots: ['trinket'], ilvl: 50, rarity: 'uncommon' }] },
  heavy: { title: 'Things That Stay Put', goods: ['ledge_cheese', 'potion', 'bark'], racks: [{ slots: ['chest', 'shoulders', 'legs'], ilvl: 49, rarity: 'uncommon' }, { slots: ['offhand'], ilvl: 50, rarity: 'uncommon' }] },
  tallis: { title: 'Tallis and Tallis, Clear', goods: ['potion', 'might'], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 49, rarity: 'uncommon' }, { slots: ['ring', 'neck'], ilvl: 50, rarity: 'rare' }] },
  high_water: { title: 'The High Water', goods: ['half_loaf', 'ledge_cheese', 'trout'] },
};

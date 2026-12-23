import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Verdance ──
  ironwood: { name: 'Last Year\'s Floor Beam', verb: 'Work it loose', doing: 'Prising up the beam', look: 'stolen_crate', area: 'gardens', n: 4, ms: 2400 },
  stray_trunk: { name: 'Delivery for Averill\'s', verb: 'Fish it out', doing: 'Fishing it out', look: 'supply_crate', area: 'landing' },
  wedge: { name: 'Stone at the Back', verb: 'Look under it', doing: 'Lying down to look', look: 'restless_grave', area: 'leaning_house', n: 7, apart: 12, ms: 2400 },
  // ── Low Palms ──
  deed_post: { name: 'Leaning Post', verb: 'Dig under it', doing: 'Digging', look: 'tally_post', area: 'stilt_roots', n: 6, apart: 40, ms: 2800 },
  rain_jar: { name: 'Clay Jar, Brim Full', verb: 'Stop it with wax', doing: 'Pressing the wax down', look: 'seed_sack', area: 'stilt_roots', n: 6 },
  beacon: { name: 'The Low Palms Beacon', verb: 'Feed the fire', doing: 'Laying on driftwood', look: 'powder_keg', area: 'punctual_shore', n: 1, at: by('palms', 'nw', 190, { want: 'flat' }), back: 90 },
  company_bale: { name: 'Bale, Stamped S.S.C.', verb: 'Roll it above the tide', doing: 'Rolling it up the beach', look: 'stolen_crate', area: 'punctual_shore', n: 2, want: 'shore', ms: 2200 },
  mail_sack: { name: 'Tarred Mail Sack', verb: 'Cut it free', doing: 'Cutting the lashing', look: 'fishing_net', area: 'punctual_shore', n: 2, want: 'shore', ms: 2400 },
  // ── The divers ──
  dive_line: { name: 'Diver\'s Line', verb: 'Haul it in', doing: 'Hauling, hand over hand', look: 'fishing_net', area: 'courts', n: 2, want: 'shore', ms: 2800 },
  // ── The Knuckles ──
  instrument: { name: 'Something of Poll\'s', verb: 'Take it back', doing: 'Easing it out of the nest', look: 'lost_hen', area: 'knuckles', n: 2 },
  // ── The fever ──
  bitterbark: { name: 'Bitterbark', verb: 'Peel a strip', doing: 'Peeling', look: 'moonpetal', area: 'drowsing_wood', n: 5, ms: 2000 },
  fever_cross: { name: 'Neat Wooden Cross', verb: 'Read the name', doing: 'Rubbing off the moss', look: 'restless_grave', area: 'drowsing_wood', n: 8, at: by('drowsing_wood', 'n', 120, { want: 'flat', within: 70 }), apart: 5, ms: 2000 },
  dry_ground: { name: 'Dry Ground', verb: 'Scoop some up', doing: 'Holding the jar still', look: 'seed_sack', area: 'last_wet_stone', n: 7, at: by('last_wet_stone', 'e', 80, { within: 90 }), apart: 12 },
  // ── The Company ──
  sluice_board: { name: 'Sluice Board', verb: 'Knock it out', doing: 'Knocking it out', look: 'supply_crate', area: 'sluices', n: 2, want: 'shore', ms: 2400 },
  // ── The lizardfolk ──
  dark_lamp: { name: 'Lamp, Out', verb: 'Trim and light it', doing: 'Trimming the wick', look: 'egg_sac', area: 'terraces', n: 4, apart: 30, ms: 2200 },
  supper_basket: { name: 'Overturned Basket', verb: 'Pick it all up again', doing: 'Picking up supper', look: 'seed_sack', area: 'stair_mouth', n: 3 },
  top_step: { name: 'The Top Step', verb: 'Put down the basket', doing: 'Setting it down, very quietly', look: 'seed_sack', area: 'stair_mouth', n: 1, at: by('serpent_stair', { within: 40 }), back: 90 },
  first_water: { name: 'Water Out of the Stone', verb: 'Hold a cup to it', doing: 'Waiting for it to fill', look: 'moonpetal', area: 'falls', n: 6, want: 'shore', ms: 2600 },
  night_bell: { name: 'New Bronze Bell', verb: 'Take out the tongue', doing: 'Unhooking the clapper', look: 'powder_keg', area: 'loud_house', n: 4, ms: 2600 },
  water_stone: { name: 'Marked Stone', verb: 'Read both marks', doing: 'Feeling for the lower one', look: 'tally_post', area: 'temple_yard', n: 5, apart: 30, ms: 2600 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  leaf_crab: { name: 'Crab in Hot Leaves', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 260, worth: 42, minLevel: 26, effect: { t: 'eat', share: 0.8 } },
  eel_skewer: { name: 'Eel on a Stick', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 160, worth: 28, minLevel: 26, effect: { t: 'eat', share: 0.65 } },
  green_scale: { name: 'Mirejaw Plate', kind: 'junk', desc: 'Somebody has wiped their feet on it.', worth: 96 },
  crab_eye: { name: 'Crab\'s Eye on a Stalk', kind: 'junk', desc: 'It goes on looking.', worth: 88 },
  frog_throat: { name: 'Barking Bladder', kind: 'junk', desc: 'Squeeze it and next door\'s dog answers.', worth: 90 },
  brass_button: { name: 'Company Button', kind: 'junk', desc: 'S.S.C. One season\'s wear.', worth: 98 },
  note_of_hand: { name: 'Old Note of Hand', kind: 'junk', desc: 'Payable next season. It does not say which.', worth: 104 },
  ape_ring: { name: 'Bangle of Woven Vine', kind: 'junk', desc: 'Too big for your arm. Made with care.', worth: 102 },
  moth_dust: { name: 'Twist of Wing Dust', kind: 'junk', desc: 'Do not sniff it to find out.', worth: 104 },
  shed_skin: { name: 'Shed Skin, Rolled', kind: 'junk', desc: 'Belts, if one is not fussy about ghosts.', worth: 106 },
  jade_chip: { name: 'Chip of River Jade', kind: 'junk', desc: 'Green, with a pupil.', worth: 118 },
  bowl: { name: 'Small Clean Bowl', kind: 'junk', desc: 'Two hundred years old, and not a crumb.', worth: 100 },
  bell_cord: { name: 'Bell Cord', kind: 'junk', desc: 'New rope. The old ones used hair.', worth: 112 },
  still_drop: { name: 'Drop That Will Not Dry', kind: 'junk', desc: 'It runs uphill when you tilt your hand.', worth: 114 },
  heartwood: { name: 'Splinter of Somebody Else', kind: 'junk', desc: 'There was another tree inside the tree.', worth: 100 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  mirejaw: { coins: 'none', goods: [['green_scale', 0.55], ['trinket', 0.06]] }, crab: { coins: 'none', goods: [['crab_eye', 0.55]] }, frog: { coins: 'none', goods: [['frog_throat', 0.55]] },
  salvor: { coins: 'more', goods: [['brass_button', 0.35], ['dice', 0.15], ['eel_skewer', 0.08], ['potion', 0.05]] }, company: { coins: 'some', goods: [['note_of_hand', 0.5], ['brass_button', 0.3], ['potion', 0.05]] },
  ape: { coins: 'none', goods: [['ape_ring', 0.45], ['trinket', 0.06]] }, moth: { coins: 'none', goods: [['moth_dust', 0.6]] }, serpent: { coins: 'none', goods: [['shed_skin', 0.5], ['venom', 0.25]] }, wood: { coins: 'none', goods: [['heartwood', 0.5]] },
  ward: { coins: 'none', goods: [['jade_chip', 0.6]] }, stayer: { coins: 'some', goods: [['bowl', 0.5], ['coinage', 0.2]] }, bell: { coins: 'more', goods: [['bell_cord', 0.45], ['jade_chip', 0.15], ['potion', 0.05]] }, water: { coins: 'none', goods: [['still_drop', 0.55]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  dry_hat: { title: 'The Dry Hat', goods: ['leaf_crab', 'eel_skewer', 'potion'] },
  averills: { title: 'Averill\'s, Rope and Sundries', goods: ['potion', 'swift', 'bark', 'might', 'eel_skewer'], racks: [{ slots: ['back', 'neck'], ilvl: 27, rarity: 'common' }, { slots: ['trinket'], ilvl: 28, rarity: 'uncommon' }] },
  kettleby: { title: 'Kettleby, Arms', goods: ['might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 26, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 29, rarity: 'common' }, { slots: ['weapon'], ilvl: 28, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 31, rarity: 'uncommon' }] },
  ferrant: { title: 'Ferrant, Leather and Mail', goods: ['bark'], racks: [{ slots: BODY, ilvl: 26, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 28, rarity: 'uncommon' }, { slots: BODY, ilvl: 29, rarity: 'common' }] },
  guesthouse: { title: 'The Guesthouse Kitchen', goods: ['leaf_crab', 'eel_skewer', 'stew'] },
  nobodys: { title: 'Nobody\'s Feast, Dealer', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 32, rarity: 'common' }, { slots: ['chest', 'legs', 'shoulders', 'feet'], ilvl: 31, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 32, rarity: 'uncommon' }] },
  palm_wine: { title: 'Palm Wine by the Jug', goods: ['swift', 'might', 'potion'] },
  upturned: { title: 'The Upturned Boat', goods: ['leaf_crab', 'eel_skewer', 'potion'] },
  salt_cart: { title: 'Salt Cart', goods: ['potion', 'bark'], racks: [{ slots: ['hands', 'feet', 'waist'], ilvl: 28, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 29, rarity: 'uncommon' }] },
  crisp: { title: 'Crisp, Curios', goods: ['potion'], racks: [{ slots: ['ring', 'neck', 'trinket'], ilvl: 29, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 31, rarity: 'rare' }] },
};

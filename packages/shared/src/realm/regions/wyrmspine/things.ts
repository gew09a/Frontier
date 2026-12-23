import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Round the town ──
  soup_bone: { name: 'Good Long Bone', verb: 'Pull it out', doing: 'Working it loose', look: 'egg_sac', area: 'small_of_back', n: 10, apart: 24, ms: 2000 },
  marrow_seam: { name: 'Marrow Seam', verb: 'Push the rod in', doing: 'Reading the mark', look: 'tally_post', area: 'small_of_back', ms: 2600 },
  dragonthorn: { name: 'Dragonthorn', verb: 'Cut it low down', doing: 'Sawing', look: 'moonpetal', area: 'red_terraces', n: 11, apart: 24, ms: 2000 },
  furrow_stone: { name: 'Stone in the Furrow', verb: 'Roll it out', doing: 'Heaving', look: 'egg_sac', area: 'red_terraces', n: 11, apart: 22, ms: 2200 },
  old_skin: { name: 'Old Skin', verb: 'Pace it out', doing: 'Pacing', look: 'wolf_snare', area: 'the_molt', n: 2, apart: 30, ms: 2600 },
  bier: { name: 'Tom Shin, on Trestles', verb: 'Ring the little bell', doing: 'Ringing', look: 'restless_grave', area: 'the_ribs', n: 1, back: 90 },
  egg_basket: { name: 'Covered Basket', verb: 'Lift the cloth', doing: 'Feeling for warmth', look: 'seed_sack', area: 'hatchery_yard', n: 3, apart: 26, ms: 2200 },
  place_setting: { name: 'Gap in the Table', verb: 'Lay a place', doing: 'Laying a place', look: 'supply_crate', area: 'drakewatch', n: 10, at: by('drakewatch', { within: 58 }), apart: 12, ms: 1800 },
  // ── East ──
  tomb_lamp: { name: 'Tomb Lamp', verb: 'Light it', doing: 'Shielding the match', look: 'powder_keg', area: 'slayers_tomb', n: 9, apart: 24 },
  hunters_tag: { name: 'Something Brass', verb: 'Wipe the name', doing: 'Wiping it', look: 'restless_grave', area: 'scorched_tents', ms: 2200 },
  cradle: { name: 'Cradle', verb: 'Look inside', doing: 'Folding back the blanket', look: 'stolen_crate', area: 'burnt_watch', ms: 2200 },
  // ── North ──
  goat_bell: { name: 'Goat, Belled', verb: 'Stuff the bell', doing: 'Avoiding its eye', look: 'sheep', area: 'counterpane', n: 10, apart: 26, ms: 2200 },
  loose_scale: { name: 'Loose Scale', verb: 'Ease it off', doing: 'Breathing out', look: 'wolf_snare', area: 'counterpane', n: 9, apart: 28, ms: 3200 },
  drill: { name: 'Drill', verb: 'Lift it out', doing: 'Lifting, quietly', look: 'supply_crate', area: 'counterpane', ms: 2600 },
  promise_stone: { name: 'Stone With a Thumbprint', verb: 'Read the promise', doing: 'Reading', look: 'tally_post', area: 'waiting_room', ms: 2200 },
  tooth: { name: 'Tooth', verb: 'Brush it', doing: 'Round and round', look: 'restless_grave', area: 'long_jaw', n: 9, apart: 21, ms: 2800 },
  egg_stone: { name: 'Small Stone', verb: 'Write what is known', doing: 'Writing', look: 'restless_grave', area: 'egg_vault', n: 10, apart: 22, ms: 2600 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  pot_soup: { name: 'Bowl From the Pot', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 330, worth: 66, minLevel: 43, effect: { t: 'eat', share: 0.8 } },
  tooth_loaf: { name: 'Seeded Loaf, Lucky', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 200, worth: 40, minLevel: 43, effect: { t: 'eat', share: 0.65 } },
  marrow_jar: { name: 'Jar of Marrow', kind: 'junk', desc: 'There is a family\'s name on the lid. It isn\'t yours.', worth: 172 },
  bone_shell: { name: 'White Shell', kind: 'junk', desc: 'What a beetle is, when it has been well brought up.', worth: 134 },
  bone_ring: { name: 'Ring of White Worm', kind: 'junk', desc: 'Napkins go in it. Everybody has a drawer full.', worth: 196 },
  clean_tallow: { name: 'Tub of Tallow', kind: 'junk', desc: 'Strained twice. There is still a button.', worth: 160 },
  red_horn: { name: 'Red Horn', kind: 'junk', desc: 'It has been eating beans. It shows in the grain.', worth: 150 },
  long_quill: { name: 'Long Quill', kind: 'junk', desc: 'Clerks swear by them. So does anybody who sits on one.', worth: 162 },
  judge_collar: { name: 'Judge\'s Collar', kind: 'junk', desc: 'White, and it stands up by itself. It has seen a great many wills.', worth: 156 },
  bat_ear: { name: 'Rib Bat\'s Ear', kind: 'junk', desc: 'Hold it to yours. No, that\'s enough.', worth: 154 },
  red_stone: { name: 'Pebble of Red', kind: 'junk', desc: 'Out of a thing that was standing up. It would like to be put back.', worth: 188 },
  giants_thimble: { name: 'Giant\'s Thimble', kind: 'junk', desc: 'It is a bucket. She has been darning.', worth: 200 },
  warm_scale: { name: 'Dragon Scale, Shed', kind: 'junk', desc: 'They do not miss them. They do count them.', worth: 186 },
  white_glove: { name: 'White Glove, Three Fingers', kind: 'junk', desc: 'For opening doors in. Very clean on the inside of the thumb.', worth: 170 },
  leaflet: { name: 'Leaflet', kind: 'junk', desc: '"After Her: A Cheerful Prospect." It has a woodcut of a very small herd.', worth: 158 },
  gnawed_bone: { name: 'Gnawed Bone', kind: 'junk', desc: 'Somebody was polite, and left some.', worth: 210 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  marrow_man: { coins: 'more', goods: [['marrow_jar', 0.4], ['trinket', 0.08], ['potion', 0.05]] }, beetle: { coins: 'none', goods: [['bone_shell', 0.35]] }, worm: { coins: 'none', goods: [['bone_ring', 0.9]] },
  tallow: { coins: 'some', goods: [['clean_tallow', 0.5], ['trinket', 0.05]] }, bats: { coins: 'none', goods: [['bat_ear', 0.55]] }, ram: { coins: 'none', goods: [['red_horn', 0.6]] }, cat: { coins: 'none', goods: [['long_quill', 0.6]] },
  bird: { coins: 'none', goods: [['judge_collar', 0.55]] }, stone: { coins: 'none', goods: [['red_stone', 0.8]] }, giant: { coins: 'more', goods: [['giants_thimble', 0.7]] }, drake: { coins: 'none', goods: [['warm_scale', 0.7]] },
  leftover: { coins: 'none', goods: [['gnawed_bone', 0.8]] }, wyrmkin: { coins: 'some', goods: [['white_glove', 0.5], ['potion', 0.05]] }, provident: { coins: 'more', goods: [['leaflet', 0.4], ['dice', 0.12], ['potion', 0.06]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  pot: { title: 'The Everlasting Pot', goods: ['pot_soup', 'tooth_loaf', 'potion'] },
  bakery: { title: 'Oster, Bread', goods: ['bread', 'tooth_loaf'] },
  fatt: { title: 'Fatt, Everything From Her', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['back', 'neck'], ilvl: 46, rarity: 'uncommon' }] },
  shin: { title: 'Shin, Long Bone and Edge', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 46, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 47, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 49, rarity: 'uncommon' }] },
  weld: { title: 'Weld, Scale and Hide', goods: [], racks: [{ slots: BODY, ilvl: 46, rarity: 'common' }, { slots: ['chest', 'legs', 'head', 'shoulders'], ilvl: 47, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist', 'wrists'], ilvl: 49, rarity: 'uncommon' }] },
  short_rib: { title: 'The Short Rib', goods: ['stew', 'tooth_loaf', 'pot_soup', 'potion'] },
  brock: { title: 'Brock, Edges', goods: ['potion'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 45, rarity: 'common' }, { slots: ['chest', 'legs', 'feet'], ilvl: 45, rarity: 'common' }] },
  fife: { title: 'Fife, Bone and Better', goods: [], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 46, rarity: 'uncommon' }, { slots: ['ring', 'trinket'], ilvl: 48, rarity: 'rare' }] },
  feather_bed: { title: 'The Feather Bed', goods: ['pot_soup', 'tooth_loaf', 'potion'] },
  wisp: { title: 'Hanley, Felt and Scale', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['feet', 'hands', 'back'], ilvl: 48, rarity: 'uncommon' }, { slots: ['chest', 'shoulders'], ilvl: 50, rarity: 'uncommon' }] },
  skein: { title: 'Skein, Tried Out', goods: ['potion', 'bark', 'might', 'tooth_loaf'], racks: [{ slots: ['weapon'], ilvl: 48, rarity: 'uncommon' }, { slots: ['legs', 'waist', 'wrists'], ilvl: 48, rarity: 'uncommon' }] },
};

import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Iron and bells ──
  ground_spike: { name: 'Loose Earth Spike', verb: 'Knock it in', doing: 'Knocking it in, at arm\'s length', look: 'tally_post', area: 'iron_gate', n: 5, apart: 26, ms: 2200 },
  great_rod: { name: 'The End Rod', verb: 'Take the watch', doing: 'Holding it up', look: 'tally_post', area: 'rod_ridge', n: 1, at: { by: 'rod_camp', toward: 'rod_ridge', share: 0.5, want: 'flat' }, back: 90 },
  lost_bell: { name: 'Bell, With a Name In It', verb: 'Pick it up by the clapper', doing: 'Not letting it ring', look: 'stolen_crate', area: 'ledges', n: 4, apart: 28, ms: 2200 },
  // ── The queue ──
  petition: { name: 'Something Somebody Said', verb: 'Catch it', doing: 'Smoothing it out', look: 'seed_sack', area: 'hanging_floors', n: 10, apart: 22 },
  storm_label: { name: 'Hung Storm, Labelled', verb: 'Read the label', doing: 'Turning it to the light', look: 'egg_sac', area: 'hanging_floors', n: 4, apart: 28, ms: 2800 },
  // ── Washing, glass, singing ──
  washing: { name: 'Piece of Sky, Blown Off', verb: 'Take it in', doing: 'Folding it. It is heavier than it looks', look: 'fishing_net', area: 'widow_tarn', n: 5, apart: 26, ms: 2200 },
  lens: { name: 'Lens', verb: 'Clean it', doing: 'Breathing on it, and rubbing', look: 'moonpetal', area: 'observatory', n: 4, apart: 26, ms: 2400 },
  humming_stone: { name: 'Stone, Slightly Flat', verb: 'Turn it a little', doing: 'Turning it out of the wind', look: 'restless_grave', area: 'stone_choir', n: 5, apart: 30, ms: 2800 },
  // ── The beasts ──
  netted_calf: { name: 'Calf in a Net', verb: 'Cut her loose', doing: 'Cutting, and talking to her', look: 'fishing_net', area: 'dry_camp', n: 3, apart: 26, ms: 2600 },
  fallen_stone: { name: 'Course of Stones, Down', verb: 'Put it back up', doing: 'One over two, two over one', look: 'restless_grave', area: 'folds', n: 5, apart: 30, ms: 2800 },
  hollow_lick: { name: 'Salt Lick, Empty', verb: 'Put your hand in the hollow', doing: 'Feeling how smooth it is', look: 'storehouse_chest', area: 'near_cloud', n: 5, apart: 30, ms: 2400 },
  salt_lick: { name: 'Salt Lick', verb: 'Put out the salt', doing: 'Tipping it into the hollow', look: 'storehouse_chest', area: 'overdue', n: 8, apart: 32, ms: 2600 },
  the_rope: { name: 'The Rope', verb: 'Take hold', doing: 'Holding on', look: 'supply_crate', area: 'anvil_ground', n: 1, at: { by: 'anvil_ground', want: 'flat', within: 60 }, back: 90 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  watch_soup: { name: 'Four Hours\' Soup', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 420, worth: 70, minLevel: 42, effect: { t: 'eat', share: 0.8 } },
  cloud_cheese: { name: 'Cloud Cheese', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 280, worth: 47, minLevel: 41, effect: { t: 'eat', share: 0.65 } },
  sky_wool: { name: 'Handful of Sky', kind: 'junk', desc: 'It wants washing. It will always want washing.', worth: 150 },
  dry_thunder: { name: 'Clap of Thunder, Dried', kind: 'junk', desc: 'Do not drop it.', worth: 160 },
  moved_stone: { name: 'Stone That Has Been Places', kind: 'junk', desc: 'It is still a little warm on the side it walked on.', worth: 152 },
  high_feather: { name: 'Feather From High Up', kind: 'junk', desc: 'It takes a long time to fall. You get tired of waiting.', worth: 156 },
  small_flag: { name: 'Small Flag', kind: 'junk', desc: 'Brought up here to be put somewhere. It nearly was.', worth: 158 },
  empty_jar: { name: 'Empty Jar', kind: 'junk', desc: 'Carried up very carefully.', worth: 154 },
  drake_scale: { name: 'Scale, Charged', kind: 'junk', desc: 'Your hair stands up when you count your money.', worth: 240 },
  snowball: { name: 'Neighbour\'s Snowball', kind: 'junk', desc: 'As large as a cow. You are only taking a bit of it.', worth: 260 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  weather: { coins: 'none', goods: [['dry_thunder', 0.5], ['sky_wool', 0.35]] }, wool: { coins: 'none', goods: [['sky_wool', 0.6]] }, stone: { coins: 'none', goods: [['moved_stone', 0.55]] }, wing: { coins: 'none', goods: [['high_feather', 0.6]] },
  climber: { coins: 'some', goods: [['small_flag', 0.5]] }, dry: { coins: 'some', goods: [['empty_jar', 0.5], ['potion', 0.05]] }, drake: { coins: 'none', goods: [['drake_scale', 0.8]] }, giant: { coins: 'more', goods: [['snowball', 0.7]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  rook_blades: { title: 'Rook, Wooden Grips', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 42, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 45, rarity: 'common' }, { slots: ['weapon'], ilvl: 44, rarity: 'uncommon' }, { slots: ['weapon', 'offhand'], ilvl: 46, rarity: 'uncommon' }] },
  pitch_coats: { title: 'Pitch, Wooden Buttons', goods: [], racks: [{ slots: BODY, ilvl: 42, rarity: 'common' }, { slots: BODY, ilvl: 45, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 44, rarity: 'uncommon' }, { slots: ['shoulders', 'waist', 'wrists'], ilvl: 46, rarity: 'uncommon' }] },
  not_yet: { title: 'Tiller, Not Yet', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['ring', 'neck', 'back'], ilvl: 43, rarity: 'uncommon' }] },
  earth_wire: { title: 'The Earth Wire', goods: ['bread', 'stew', 'cloud_cheese', 'watch_soup'] },
  soup: { title: 'Soup', goods: ['watch_soup', 'potion', 'bark'], racks: [{ slots: ['hands', 'feet'], ilvl: 43, rarity: 'uncommon' }] },
  short_wait: { title: 'The Short Wait', goods: ['bread', 'stew', 'cloud_cheese', 'watch_soup'] },
  seventh: { title: 'Voss, Seventh', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['trinket', 'waist'], ilvl: 44, rarity: 'uncommon' }] },
  quiet_end: { title: 'The Quiet End', goods: ['bread', 'stew', 'cloud_cheese', 'watch_soup'] },
  left_early: { title: 'Amory, Left Early', goods: ['cloud_cheese', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['weapon', 'chest', 'legs'], ilvl: 46, rarity: 'uncommon' }, { slots: ['ring', 'neck', 'trinket'], ilvl: 47, rarity: 'rare' }] },
  last_hut: { title: 'The Last Hut', goods: ['watch_soup', 'cloud_cheese', 'potion', 'swift'], racks: [{ slots: ['back', 'hands', 'feet'], ilvl: 45, rarity: 'uncommon' }] },
};

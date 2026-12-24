import type { BiomeId } from '../continent/api.ts';
import type { FindKind, FindKindId } from './types.ts';

/** What the kinds of finds are, where they belong and how they behave. What a country makes of them stands in lore/. */

const FROZEN: readonly BiomeId[] = ['glacier', 'snowpeak', 'tundra'], BURNT: readonly BiomeId[] = ['ashland', 'lavafield'], BARE: readonly BiomeId[] = ['dunes', 'saltflat', 'mesa', 'badlands', 'scree', 'stormrock', 'rift'];
const WOODED: readonly BiomeId[] = ['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam', 'meadow', 'downs', 'heath', 'savanna', 'oasis', 'scrub', 'marsh', 'alpine', 'blight', 'steppe'];

const kind = (id: FindKindId, one: string, many: string, k: Omit<FindKind, 'id' | 'one' | 'many'>): FindKind => ({ id, one, many, ...k });
const list: readonly FindKind[] = [
  // ── Something to take ──
  kind('wagon', 'Broken wagon', 'Broken wagons', { sign: 'pennant', road: [3, 34], per5: 4, least: 2, most: 6, apart: 420, room: 5, near: 14, verb: 'Go through what is left', doing: 'Going through the load', ms: 2600 }),
  kind('wreck', 'Wreck', 'Wrecks', { sign: 'birds', want: ['shore', 'flat'], per5: 2, least: 0, most: 5, apart: 420, room: 4, near: 14, verb: 'Search the wreck', doing: 'Searching', ms: 2600 }),
  kind('courier', 'Dead courier', 'Dead couriers', { sign: 'birds', road: [6, 40], per5: 2.4, least: 1, most: 4, apart: 520, room: 3, near: 12, verb: 'See what they carried', doing: 'Opening the satchel', ms: 2200 }),
  kind('hollow', 'Hollow', 'Hollows', { sign: 'glint', want: ['low'], per5: 3, least: 1, most: 5, apart: 420, room: 3, near: 12, verb: 'Open what is down here', doing: 'Working it open', ms: 2800 }),
  kind('cellar', 'Burnt farm', 'Burnt farms', { sign: 'thin_smoke', want: ['flat'], not: [...FROZEN, ...BURNT, 'saltflat', 'dunes'], per5: 2, least: 1, most: 4, apart: 620, room: 8, near: 16, verb: 'Lift the trapdoor', doing: 'Lifting the trapdoor', ms: 2800 }),
  kind('cache', 'Buried cache', 'Buried caches', { sign: 'pennant', want: ['offroad'], per5: 3, least: 2, most: 5, apart: 420, room: 2, near: 9, verb: 'Dig where the paper says', doing: 'Digging', ms: 4200 }),
  kind('perch', 'High place', 'High places', { sign: 'pennant', want: ['high'], per5: 2.4, least: 1, most: 4, apart: 480, room: 2, near: 7, verb: 'Open the lookout\'s box', doing: 'Opening the box', ms: 1800 }),
  kind('raft', 'Moored raft', 'Moored rafts', { sign: 'pennant', want: ['shallows'], per5: 1, least: 0, most: 3, apart: 620, room: 0, near: 11, verb: 'Open the box on it', doing: 'Opening the box', ms: 2200 }),
  kind('bones', 'Great bones', 'Great bones', { sign: 'birds', want: ['open'], per5: 1.6, least: 1, most: 3, apart: 700, room: 5, near: 16, verb: 'Take something nobody will miss', doing: 'Working it loose', ms: 3000 }),
  // ── Something to read ──
  kind('page', 'Page', 'Pages', { sign: 'motes', per5: 8, least: 5, most: 8, apart: 260, room: 1.5, near: 8, verb: 'Take the page', doing: '', ms: 0 }),
  kind('stone', 'Carved stone', 'Carved stones', { sign: 'glint', want: ['open'], per5: 5, least: 4, most: 6, apart: 330, room: 2, near: 10, verb: 'Read the stone', doing: '', ms: 0 }),
  kind('grave', 'Lone grave', 'Lone graves', { sign: 'motes', per5: 3, least: 2, most: 4, apart: 520, room: 2.5, near: 9, verb: 'Read the marker', doing: '', ms: 0, calm: true }),
  kind('chart', 'Scrap of map', 'Scraps of map', { sign: 'glint', per5: 3, least: 2, most: 5, apart: 420, room: 2, near: 9, verb: 'Look what is in the bottle', doing: '', ms: 0 }),
  kind('notice', 'Post with a notice', 'Posts with notices', { sign: 'pennant', road: [1.5, 9], per5: 2.4, least: 1, most: 4, apart: 560, room: 1.5, near: 10, verb: 'Read the notice', doing: '', ms: 0 }),
  // ── Something that does one good ──
  kind('shrine', 'Wayside shrine', 'Wayside shrines', { sign: 'light', per5: 2.6, least: 2, most: 4, apart: 560, room: 3.5, near: 12, verb: 'Kneel for a moment', doing: 'Kneeling', ms: 2600, again: 45, calm: true }),
  kind('spring', 'Good water', 'Good waters', { sign: 'steam', want: ['low'], per5: 1, least: 1, most: 2, apart: 900, room: 3, near: 12, verb: 'Drink', doing: 'Drinking', ms: 2200, again: 20 }),
  kind('ribbons', 'Ribbon tree', 'Ribbon trees', { sign: 'pennant', want: ['open'], not: ['glacier', 'lavafield'], per5: 1, least: 1, most: 2, apart: 900, room: 3, near: 13, verb: 'Look at the ribbons', doing: '', ms: 0, calm: true }),
  kind('view', 'View', 'Views', { sign: 'pennant', want: ['high', 'open'], per5: 4, least: 2, most: 6, apart: 420, room: 2, near: 9, verb: 'Look round', doing: 'Looking round', ms: 1800 }),
  // ── Somebody ──
  kind('hermit', 'Somebody on their own', 'People on their own', { sign: 'smoke', want: ['offroad', 'flat'], per5: 2, least: 1, most: 3, apart: 700, room: 6, near: 12, verb: 'Talk', doing: '', ms: 0, calm: true, each: true }),
  kind('tinker', 'Pedlar', 'Pedlars', { sign: 'smoke', road: [3, 16], want: ['flat'], per5: 1, least: 1, most: 2, apart: 1000, room: 5, near: 12, verb: 'Talk', doing: '', ms: 0, calm: true, each: true }),
  kind('deserter', 'Deserter', 'Deserters', { sign: 'thin_smoke', want: ['offroad'], per5: 1.6, least: 1, most: 3, apart: 800, room: 4, near: 10, verb: 'Talk', doing: '', ms: 0, calm: true, each: true }),
  kind('dicer', 'Gambler', 'Gamblers', { sign: 'light', road: [3, 30], want: ['flat'], per5: 1, least: 1, most: 1, apart: 1400, room: 4, near: 12, verb: 'Talk', doing: '', ms: 0, calm: true, each: true }),
  kind('drover', 'Cart going somewhere', 'Carts going somewhere', { sign: 'pennant', road: [2, 9], per5: 1.2, least: 1, most: 2, apart: 1100, room: 4, near: 12, verb: 'Talk', doing: '', ms: 0, calm: true, each: true }),
  kind('runaway', 'Runaway', 'Runaways', { sign: 'tracks', want: ['low', 'offroad'], per5: 1.2, least: 1, most: 2, apart: 1000, room: 3, near: 8, verb: 'Talk', doing: '', ms: 0, calm: true }),
  /** Two of them on one line, over what nobody can climb. Laid by themselves, wherever the land has a hole in it (lay.ts). */
  kind('rope', 'Basket on a line', 'Baskets on a line', { sign: 'pennant', want: ['flat'], per5: 0, least: 0, most: 0, apart: 0, room: 2.5, near: 12, verb: 'Look at the basket', doing: '', ms: 0, calm: true, each: true }),
  // ── Something to decide or to risk ──
  kind('idol', 'Idol', 'Idols', { sign: 'light', per5: 1.2, least: 1, most: 2, apart: 900, room: 4, near: 12, verb: 'Look at the bowl', doing: '', ms: 0 }),
  kind('well', 'Dry well', 'Dry wells', { sign: 'birds', want: ['flat'], not: [...FROZEN, 'lavafield'], per5: 1, least: 1, most: 2, apart: 1000, room: 4, near: 12, verb: 'Look down', doing: '', ms: 0 }),
  kind('riddle', 'Asking stone', 'Asking stones', { sign: 'light', per5: 1, least: 1, most: 1, apart: 1400, room: 5, near: 13, verb: 'Hear the question', doing: '', ms: 0 }),
  kind('bell', 'Alarm bell', 'Alarm bells', { sign: 'pennant', want: ['open', 'flat'], per5: 1, least: 1, most: 2, apart: 1000, room: 5, near: 13, verb: 'Look at the bell', doing: '', ms: 0 }),
  kind('snare', 'Snare', 'Snares', { sign: 'tracks', in: WOODED, per5: 1.6, least: 0, most: 3, apart: 600, room: 2, near: 9, verb: 'Look at the snare', doing: '', ms: 0 }),
  kind('quarrel', 'Quarrel', 'Quarrels', { sign: 'smoke', road: [3, 40], want: ['flat'], per5: 1, least: 1, most: 1, apart: 1400, room: 5, near: 14, verb: 'Ask what it is about', doing: '', ms: 0, calm: true }),
  kind('mired', 'Wagon in the mud', 'Wagons in the mud', { sign: 'pennant', road: [1, 7], per5: 1.2, least: 1, most: 2, apart: 1000, room: 4, near: 13, verb: 'Put a shoulder to it', doing: 'Pushing', ms: 5200, calm: true }),
  kind('hunt', 'Hunt', 'Hunts', { sign: 'thin_smoke', want: ['offroad', 'flat'], per5: 1, least: 1, most: 1, apart: 1400, room: 5, near: 13, verb: 'Talk', doing: '', ms: 0, calm: true }),
  /** One in every place that has a heart (realm/hearts.ts), where the author of the ground has said. Not laid by luck. */
  kind('heart', 'Middle of a place', 'Middles of places', { sign: 'light', per5: 0, least: 0, most: 0, apart: 0, room: 0, near: 13, verb: 'Look closer', doing: '', ms: 0 }),
  // ── Something that bites ──
  kind('beast', 'Rare beast', 'Rare beasts', { sign: 'tracks', want: ['offroad', 'flat'], per5: 2, least: 1, most: 3, apart: 700, room: 5, near: 16, verb: '', doing: '', ms: 0 }),
  kind('den', 'Den', 'Dens', { sign: 'birds', want: ['offroad'], per5: 2.4, least: 1, most: 4, apart: 560, room: 5, near: 15, verb: 'Search the heap', doing: 'Searching', ms: 2600, guards: ['@beast', '@beast'] }),
  kind('bait', 'Load by the road', 'Loads by the road', { sign: 'pennant', road: [4, 26], per5: 1.6, least: 1, most: 3, apart: 760, room: 4, near: 13, verb: 'Open the chest', doing: 'Opening the chest', ms: 1800 }),
  kind('mound', 'Barrow', 'Barrows', { sign: 'motes', want: ['flat'], per5: 1.6, least: 1, most: 3, apart: 760, room: 6, near: 14, verb: 'Push the stone aside', doing: 'Pushing the stone aside', ms: 3400 }),
  kind('eyrie', 'Nest', 'Nests', { sign: 'birds', want: ['high', 'open'], per5: 1.6, least: 1, most: 3, apart: 700, room: 3, near: 11, verb: 'Reach into the nest', doing: 'Reaching in', ms: 2400 }),
  kind('captive', 'Captive', 'Captives', { sign: 'dark_smoke', want: ['flat'], per5: 1.2, least: 1, most: 2, apart: 1000, room: 6, near: 17, verb: 'Break the lock', doing: 'Breaking the lock', ms: 2800, guards: ['@host', '@host'] }),
  // ── Something that grows again ──
  kind('herb', 'Herbs', 'Herbs', { sign: 'motes', per5: 6, least: 3, most: 9, apart: 240, room: 1.5, near: 9, verb: 'Cut some', doing: 'Cutting', ms: 1800, again: 25 }),
  kind('ore', 'Vein', 'Veins', { sign: 'glint', want: ['high'], not: ['marsh', 'mangrove', 'beach'], per5: 4.4, least: 2, most: 7, apart: 260, room: 2, near: 10, verb: 'Break some out', doing: 'Breaking it out', ms: 2800, again: 30 }),
  kind('fishing', 'Fishing hole', 'Fishing holes', { sign: 'birds', want: ['shore'], per5: 4, least: 0, most: 6, apart: 260, room: 1, near: 10, verb: 'Cast a line', doing: 'Waiting for a bite', ms: 5600, again: 8 }),
  kind('bees', 'Bee tree', 'Bee trees', { sign: 'bees', in: WOODED, per5: 1.6, least: 0, most: 3, apart: 620, room: 2, near: 10, verb: 'Look at the bees', doing: '', ms: 0 }),
  kind('fruit', 'Something to eat', 'Things to eat', { sign: 'motes', not: ['glacier', 'lavafield'], per5: 2.6, least: 1, most: 4, apart: 420, room: 2, near: 10, verb: 'Pick some', doing: 'Picking', ms: 1800, again: 20 }),
];
export const FIND_KINDS = Object.fromEntries(list.map((k) => [k.id, k])) as Readonly<Record<FindKindId, FindKind>>;
export const FIND_KIND_IDS = list.map((k) => k.id);
/** What the empty ground of rock and sand has few of anyway: for whoever lays them out. */
export const BARREN: ReadonlySet<BiomeId> = new Set([...BARE, ...BURNT, 'glacier']);

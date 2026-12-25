import type { Doing } from '../data/pastimes.ts';
import type { TaleId } from '../realm/ids.ts';
import type { ValePersonId } from './people.ts';
import { AREAS, TOWN } from './terrain.ts';

/** What the people of Briarvale are about all day: who practises what at his post, where one goes on an errand, and what they say to each other about whoever walks past. */

/** At their posts, while nobody talks to them. Whoever is left out only stands there, and mostly has a reason. */
export const TRADES: Readonly<Partial<Record<ValePersonId, Doing>>> = {
  borin: 'hammer', greta: 'hammer', posy: 'sweep', nell: 'sweep', quillon: 'talk', wren: 'sweep', pip: 'play', tamsin: 'watch', ysolde: 'drill',
  odo: 'chop', marta: 'sweep', jory: 'watch', hesk: 'chop', dunn: 'chop', vane: 'watch', silas: 'talk', bram: 'hammer', dilys: 'chop', ambrose: 'talk', bet: 'chop', moll: 'fish',
};

export interface Errand { x: number; z: number; /** Which way one looks there. */ yaw: number; doing: Doing; /** When people like to be there: early, by day, late. */ early: number; day: number; late: number; /** After dark: only where there is a fire. */ night?: number; /** Through a door: a point before it, one behind it. */ via?: readonly { x: number; z: number }[]; /** Somebody lives here. */ home?: true }
const t = (dx: number, dz: number, yaw: number, doing: Doing, early: number, day: number, late: number): Errand => ({ x: TOWN.x + dx, z: TOWN.z + dz, yaw, doing, early, day, late });
/** Doors, stalls and corners of Larkwell. */
export const ERRANDS: readonly Errand[] = [
  // In twos and threes round the fountain and under the lime tree: that is where one sees everybody.
  // Not where the reeve stands with her ledger.
  t(6.6, 1, 2.2, 'talk', 2, 6, 5), t(7.9, 0, -0.9, 'talk', 2, 6, 5), t(-3.6, 2.6, 1.2, 'talk', 2, 6, 5), t(-4.8, 1.2, 0.6, 'talk', 2, 5, 4), t(3.2, -3.6, -0.7, 'talk', 2, 5, 4), t(4.6, -2.6, -2.4, 'talk', 2, 5, 4),
  t(12.2, 7.2, 0.8, 'sit', 1, 5, 6), t(17.2, 8, -1.1, 'sit', 1, 5, 6), t(13.4, 12.2, 2.8, 'sit', 1, 4, 6), t(17.4, 11.4, -2.2, 'sit', 1, 4, 5),
  // Market: whoever sells, and whoever says it is too dear.
  t(7.4, -7, 2.4, 'talk', 3, 6, 3), t(8.6, -5.6, 2.8, 'talk', 3, 6, 3), t(16.4, -2.8, 3.1, 'talk', 3, 6, 2), t(18.6, -3, -2.8, 'watch', 3, 5, 2), t(-7.4, 7, -0.8, 'talk', 3, 6, 2), t(-6.4, 9.2, -1.7, 'talk', 3, 5, 2), t(-18.2, 9.4, -1.6, 'talk', 3, 4, 0), t(4.2, -7.6, 2.6, 'watch', 4, 4, 2),
  // The tables before the inn.
  t(-19, -6.4, -2.4, 'talk', 0, 4, 7), t(-22.2, -5.8, 2.4, 'talk', 0, 3, 7), t(-12.8, -14.4, 2.4, 'talk', 0, 3, 7), t(-10, -14.6, -2.5, 'talk', 0, 3, 7),
  // Gate Street, Hammer Row, Cooper's Row, the Close.
  t(4.6, -29, 1.6, 'talk', 2, 3, 2), t(-4.6, -25, -1.6, 'sweep', 4, 2, 1), t(4.4, -38, 1.6, 'sweep', 3, 2, 1), t(-4.6, -33, -1.6, 'talk', 2, 3, 1), t(27.4, -4.4, 0.4, 'watch', 2, 3, 1), t(27, -18.6, 2.4, 'chop', 2, 4, 1), t(37, 5, 0, 'watch', 1, 4, 1),
  t(-28, 3.6, 1.4, 'talk', 3, 3, 1), t(-37.4, 1.4, 0.2, 'sweep', 3, 2, 1), t(-26.5, 14, -1.4, 'sweep', 4, 2, 1), t(-9, 34, 2.6, 'sweep', 3, 1, 1), t(8.4, 35, -2.6, 'sweep', 3, 2, 1), t(28, 34, 2.4, 'chop', 2, 3, 1), t(-16.4, 12.4, 0.4, 'watch', 3, 3, 1),
  t(-12.4, 7, 3.1, 'dig', 4, 2, 2),
];
/** Who goes about in town, by body; and those who only run. */
export const TOWNSPEOPLE: readonly string[] = ['folk_priestess', 'folk_peddler', 'villager', 'folk_farmer', 'folk_farmwife', 'folk_monk', 'folk_farmwife', 'villager', 'folk_carter', 'folk_grocer', 'folk_farmer', 'villager', 'folk_fisher', 'folk_farmwife', 'folk_miner', 'villager', 'folk_trapper', 'folk_farmwife', 'villager', 'folk_grocer', 'folk_farmer', 'folk_miner', 'folk_peddler', 'folk_farmwife'];
export const CHILDREN = 3;
/** The watch goes its rounds: inside the palisade, and from the north gate to where the ridges begin. */
export const WATCH_ROUNDS: readonly (readonly (readonly [x: number, z: number])[])[] = [
  // Past the notice board on the side of the fountain: Hobb stands on the other, and whoever talks to him.
  [[3, -38], [-2, -14], [-13, -3], [-36, 0.5], [-14, 4], [0, 16.5], [12, 5], [36, 0.6], [12, -4], [0, -7.5], [-1, -16]].map(([x, z]) => [TOWN.x + x!, TOWN.z + z!] as const),
  // Two of them see to the beacon: somebody has to be sitting there on the night it is needed.
  [[AREAS.northwatch.x + 8, AREAS.northwatch.z + 4], [36, -90], [38.5, -89], [36, -90], [AREAS.northwatch.x + 10, AREAS.northwatch.z + 1]],
  [[AREAS.northwatch.x + 2, AREAS.northwatch.z + 14], [AREAS.northwatch.x + 10, AREAS.northwatch.z + 2], [AREAS.northwatch.x - 2, AREAS.northwatch.z - 12], [AREAS.northwatch.x - 10, AREAS.northwatch.z + 3]],
];

/** They see to the lamps outside the walls, one on the road to the lake and one on the road to the farms: out when it gets dark, up the road and down it again until morning. */
export const LAMPLIGHTER = 'Lamplighter';
export const LAMPLIGHTERS: readonly string[] = [
  'Thirty-seven lamps. I count them out, and I count them in.', 'That one there went out by itself. I don\'t like it when they go out by themselves.', 'Walk on the lit side. They\'re both the lit side, if I\'ve done it right.',
  'Somebody blew one out once, up by the bend. We never found the breath.', 'Good evening. I say it first. That way I know who doesn\'t say it back.', 'It\'s not the dark I mind. It\'s when the dark\'s got a cough.',
];
/** To whoever comes past, now and then. */
export const GREETINGS: readonly string[] = [
  'Morning. If it is one.', 'Still alive? Good. Keep at it.', 'Mind the third cobble.', 'You\'re letting the wind in, standing there.', 'Lovely weather for something else.',
  'If you\'re going out, shut the gate. If you\'re coming in, shut it faster.', 'You\'ve got mud on you. The good sort.', 'Eyes on the road, hand on the purse.', 'We don\'t get many who come back twice.',
  'Buying, selling or bleeding?', 'My mother said never talk to anybody with a sword. She\'s fine. She\'s inside.', 'The stew\'s safe today. I asked.', 'Quiet, isn\'t it. I hate that.', 'Don\'t feed the crows. They remember.',
];
/** To somebody one takes a good look at: said when it is true, once a visit. `weapon`, `whole`: in rare things or better, in one hand or all over. */
export type Notice = 'hurt' | 'bare' | 'weapon' | 'whole' | 'far' | 'night' | 'mounted';
export const NOTICED: Readonly<Record<Notice, readonly string[]>> = {
  hurt: ['You\'re bleeding on the cobbles. Wren\'s by the chapel.', 'Sit down before you fall down.', 'Is that yours? The blood?'],
  bare: ['Greta has a coat with only one hole in it. Just saying.', 'You\'ll catch your death. Something will catch it for you.'],
  weapon: ['Mind where you point that. It\'s worth more than the inn.', 'Where does one get a thing like that? No, don\'t tell me.', 'Borin cried when he saw that. He\'ll say it was the smoke.'],
  whole: ['Look at the state of you. Lovely. You\'ll frighten the hens.', 'Somebody\'s done well. Somebody\'s buying, then.', 'My lord. My lady. Whichever pays.'],
  far: ['You\'ve been over the hills. It\'s in how you stand.', 'They say you\'ve seen the sea. Is it as wet as they say?'],
  night: ['Late to be out. The inn\'s that way, follow the singing.', 'You didn\'t hear footsteps behind you? No? Good. Good.', 'If it isn\'t carrying a lamp, don\'t say good evening to it.'],
  mounted: ['That thing eats? What does it eat?', 'Tie it up away from the washing.'],
};
/** At the inn after dark, to nobody in particular. */
export const INN_TALK: readonly (readonly [string, string])[] = [
  ['To the ones who aren\'t here.', 'That\'s most of them.'], ['Who\'s singing flat?', 'That\'s the tune.'], ['One more and I\'m going home.', 'You live here.'], ['Is that the wind?', 'It is if nobody looks.'],
  ['I had a farm once.', 'We know, Tam. We know about the farm.'], ['What\'s in the stew?', 'Spring, mostly.'],
];
/** Among themselves, by the fountain. The first half says it, somebody else answers. */
export const SMALL_TALK: readonly (readonly [string, string])[] = [
  ['They\'ve put the tithe up again.', 'They can put it up all they like. There\'s nothing under it.'], ['I heard digging last night.', 'Up or down?'], ['Did you sleep?', 'I lay there. Does that count?'],
  ['My turnips are gone.', 'Boar?'], ['He\'s mended the roof.', 'Which half?'], ['Somebody\'s been at the wax.', 'Somebody small, going by the prints.'], ['You\'re up early.', 'I\'m up late.'],
  ['They say the old king walks.', 'He might bring the rent down.'], ['Fish on Friday?', 'If one volunteers.'], ['Cold for the season.', 'It\'s been this season for a while.'],
];
/** What the town says about somebody who has done this; `$` is their name. The latest thing one has done is what one hears about. */
export const GOSSIP: readonly (readonly [tale: TaleId, line: string])[] = [
  ['tale:boars', 'That\'s $. Odo\'s wheat is standing because of that one.'], ['tale:seed', 'Marta\'s sowing again. Ask $ why.'], ['tale:hens', 'Pip says $ found the hens. Pip says a lot, but there are hens.'],
  ['tale:bees', '$ told the bees. Nobody tells the bees any more.'], ['tale:wolves', 'The salt cart came in last night. With the salt. Thank $.'], ['tale:greymaw', '$ killed Greymaw. I\'ve had that wolf in my dreams since I was six.'],
  ['tale:boglings', 'You can hear yourself think at the lake again. $ did that.'], ['tale:mudwallow', 'The lake\'s up a foot. $ killed what was drinking it.'], ['tale:burrowkin', '$ went down the quarry and came up again. In that order.'],
  ['tale:tallowick', 'Dunn\'s men are back at work. Look at $, not a hair singed. Some hair singed.'], ['tale:spinners', 'I found a cobweb this morning and I thought of $. Kindly.'], ['tale:silkmother', '$ burned the heart out of the Webwood. Walk softly near that one.'],
  ['tale:sashes', 'There\'s $. The Red Sash has a price on that head. I\'d never. It\'s not a good price.'], ['tale:rusk', 'Rusk\'s dead. $ did it. Hobb smiled, I saw it, it was horrible.'], ['tale:bones', 'My uncle\'s stopped walking about, thanks to $. He\'s been dead nine years.'],
  ['tale:half', '$\'s half way round the bounds. On foot! With the book!'],
  ['tale:king', '$ killed a king. Up at Thornkeep, on a weekday. Get out of the way and let them drink.'],
  ['tale:book', '$ went once round. All of it. My grandfather got as far as the orchard, and stayed for the cider.'],
];

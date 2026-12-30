import type { DungeonPiece } from '../../dungeons/list.ts';
import { GALE } from '../../dungeons/stormglass_light/index.ts';
import type { FixtureDef } from '../../dungeons/types.ts';
import { remake, type Remake } from './remake.ts';

/**
 * The Lamp House: the upper floors of a lighthouse that somebody built here before the Vhar. They have never found out what burns in the lamp. They have found
 * out that whoever lies under it gets up again, and have put beds in.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a', PALE = '#dfe8ec', NIGHT = '#5a6a8a';
const PART = { kitchen: 'The Lower Ward', hail_stair: 'The Crutch Stair', hail: 'Beds for Twenty', lamp_stair: 'The Last Stair but One', lamp: 'The Lamp', gallery_stair: 'The Last Stair', gallery: 'The Gallery' } as const;
const MORE: readonly FixtureDef[] = [{ id: 'exit', kind: 'exit', name: 'The Way Down', x: 67.2, z: 38.6, yaw: Math.PI / 2, verb: 'Go back outside', ms: 0, again: true }];
const THEIRS: Remake = {
  id: 'hall_lamp', name: 'The Lamp House', blurb: 'The beds are warm, and nobody in them is asleep.', ending: 'It is dark, and whoever lies down stays down', strength: [16, 18], rooms: PART, last: 'rowan_night', more: MORE,
  who: {
    gale_breeze: { id: 'front:lamp_hound', name: 'Stitched Hound', body: 'snow_wolf', tint: [BONE, 0.5], scale: 0.86, level: 16 },
    gale_squall: { id: 'front:lamp_guard', name: 'Lamp Guard', body: 'skirmisher', tint: [BONE, 0.4], scale: 1.14, level: 16 },
    gale_fog: { id: 'front:lamp_smoker', name: 'Smoke Singer', body: 'cultist', tint: [SOOT, 0.4], scale: 1.04, level: 16 },
    gale_hail: { id: 'front:lamp_mended', name: 'Stitched Soldier', title: 'It Is His Fourth Time', body: 'cutthroat', tint: [BONE, 0.55], scale: 1.12, level: 17 },
    gale_harpy: { id: 'front:lamp_singer', name: 'Lamp Singer', body: 'cultist', tint: [RED, 0.4], scale: 1.04, level: 16 },
    gale_thunder: { id: 'front:lamp_often', name: 'Stitched Champion', title: 'Has Stopped Counting', body: 'brute', tint: [BONE, 0.45], scale: 1.24, level: 17 },
    hollis: { id: 'front:orrun', name: 'Orrun Wick', title: 'Has Died Eleven Times', body: 'champion', tint: [BONE, 0.45], scale: 1.36, level: 17 },
    rowan_night: { id: 'front:the_light', name: 'The Living Flame', title: 'Nobody Has Ever Lit It', body: 'lantern_eater', scale: 1.5, level: 18 },
  },
  words: {
    Kitchen: 'The Lower Ward', 'The Lamp': 'The Lamp',
    'You cannot be up here. It is not safe. It is not safe with me in it.': 'Nobody comes up here who can still walk. We can see to that.', 'I only want to keep it in.': 'Look into it. Everybody gets up again who has looked into it.', 'What day is it? Please.': 'Eleven times. Ask me where it hurts.',
    '"Is there any dinner left? She does it with turnip." He goes down, holding on to the rail': 'He lies still, and seems surprised. The last stair is open',
    'Dead calm. Somewhere below a man is counting strokes, quite cheerfully': 'It draws breath. For a moment nothing hurts', 'The last window is open. The wind goes out past the Needles, and then there are stars': 'It is dark up here, and one can see the whole country. All over it people are lying down',
    'Not while they are at table.': 'Not while they stand round the beds.',
  },
  fixtures: {
    chest_dinner: { name: 'Under the Mattress', verb: 'Look under it' }, chest_glass: { name: 'What Was Left in the Glass', verb: 'Look among the pieces' }, way_out: { name: 'The Outside Ladder', verb: 'Climb down' },
    book_note: { name: 'Chalk Over a Bed', verb: 'Read it', text: 'Carried in: Thursday. Carried in: Friday. Carried in: Friday, evening. He says that he would like to lie down for once and have it be over. We have told him there is a war on.' },
    book_log: { name: 'Before the Vhar', verb: 'Read the wall', text: 'Scratched into the wall, by somebody who had other letters than they have, and other hands. One can only make out the last line, because it is there forty times. It says: do not feed it.' },
  },
};
/** The second life: with the lamp out, whatever it has kept off all these years comes in at the windows. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_lamp_after', blurb: 'The lamp is out. So that was what it was for.', ending: 'All windows shut',
  who: {
    gale_breeze: { id: 'front:night_draught', name: 'Air Wisp', body: 'storm_elemental', tint: [PALE, 0.5], scale: 0.42, level: 16 },
    gale_squall: { id: 'front:night_squall', name: 'Squall', body: 'storm_elemental', tint: ['#7d8a94', 0.4], scale: 0.68, level: 16 },
    gale_fog: { id: 'front:night_mist', name: 'Mist', body: 'water_elemental', tint: ['#7d8a94', 0.6], scale: 0.82, level: 16 },
    gale_hail: { id: 'front:night_hail', name: 'Hail', body: 'frost_elemental', tint: [PALE, 0.4], scale: 0.8, level: 17 },
    gale_harpy: { id: 'front:night_harpy', name: 'Storm Harpy', body: 'harpy', tint: [HIDE, 0.2], scale: 1, level: 16 },
    gale_thunder: { id: 'front:night_thunder', name: 'Thunder', title: 'Has Come Inside', body: 'storm_elemental', tint: [NIGHT, 0.5], scale: 1.15, level: 17 },
    hollis: { id: 'front:night_patient', name: 'Restless Patient', title: 'Nobody Has Told Him It Is Out', body: 'revenant', tint: [BONE, 0.45], scale: 1.3, level: 17 },
    rowan_night: { id: 'front:the_dark', name: 'Living Shadow', title: 'Was Waiting Outside', body: 'storm_elemental', tint: [NIGHT, 0.5], scale: 2.2, level: 18 },
  },
  words: {
    ...THEIRS.words, 'You cannot be up here. It is not safe. It is not safe with me in it.': 'Is it Friday? They come round on Fridays.', 'I only want to keep it in.': 'It will be lit again. They said so.', 'What day is it? Please.': 'Then who has been holding my hand?',
    '"Is there any dinner left? She does it with turnip." He goes down, holding on to the rail': 'He lies down at last. The last stair is open, and it blows down it',
    'Dead calm. Somewhere below a man is counting strokes, quite cheerfully': 'It holds its breath. For a moment nothing hurts', 'The last window is open. The wind goes out past the Needles, and then there are stars': 'The wind goes out over the sea, and there are stars behind it',
  },
  fixtures: { ...THEIRS.fixtures, book_note: { name: 'Chalk Over a Bed', verb: 'Read it', text: 'Carried in: Thursday. Then nothing. Then, in another hand and quite low down, as if somebody had written it lying: gone to look who left the window open.' } },
};
export const lampTheirs = (): DungeonPiece => remake(GALE, THEIRS), lampAfter = (): DungeonPiece => remake(GALE, AFTER);

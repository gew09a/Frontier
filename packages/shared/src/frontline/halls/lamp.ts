import type { DungeonPiece } from '../../dungeons/list.ts';
import { GALE } from '../../dungeons/stormglass_light/index.ts';
import type { FixtureDef } from '../../dungeons/types.ts';
import { remake, type Remake } from './remake.ts';

/**
 * The Lamp House: the upper floors of a lighthouse that somebody built here before the Vhar. They have never found out what burns in the lamp. They have found
 * out that whoever lies under it gets up again, and have put beds in.
 */
const HIDE = '#7a4f34', BONE = '#cfc4a8', RED = '#7d2a20', SOOT = '#2e2a2a', PALE = '#dfe8ec', NIGHT = '#5a6a8a';
const PART = { kitchen: 'The Lower Ward', hail_stair: 'The Ward Stairs', hail: 'The Main Ward', lamp_stair: 'The Upper Stairs', lamp: 'The Lamp Room', gallery_stair: 'The Gallery Stairs', gallery: 'The Gallery' } as const;
const MORE: readonly FixtureDef[] = [{ id: 'exit', kind: 'exit', name: 'Stairs Down', x: 67.2, z: 38.6, yaw: Math.PI / 2, verb: 'Go outside', ms: 0, again: true }];
const THEIRS: Remake = {
  id: 'hall_lamp', name: 'The Beacon Tower', blurb: 'The Vhar bring their wounded here to be healed by the light.', ending: 'The Beacon Tower has been cleared', strength: [16, 18], rooms: PART, last: 'rowan_night', more: MORE,
  who: {
    gale_breeze: { id: 'front:lamp_hound', name: 'Stitched Hound', body: 'snow_wolf', tint: [BONE, 0.5], scale: 0.86, level: 16 },
    gale_squall: { id: 'front:lamp_guard', name: 'Tower Guard', body: 'skirmisher', tint: [BONE, 0.4], scale: 1.14, level: 16 },
    gale_fog: { id: 'front:lamp_smoker', name: 'Vhar Smoke Shaman', body: 'cultist', tint: [SOOT, 0.4], scale: 1.04, level: 16 },
    gale_hail: { id: 'front:lamp_mended', name: 'Stitched Soldier', body: 'cutthroat', tint: [BONE, 0.55], scale: 1.12, level: 17 },
    gale_harpy: { id: 'front:lamp_singer', name: 'Vhar Light Shaman', body: 'cultist', tint: [RED, 0.4], scale: 1.04, level: 16 },
    gale_thunder: { id: 'front:lamp_often', name: 'Stitched Champion', body: 'brute', tint: [BONE, 0.45], scale: 1.24, level: 17 },
    hollis: { id: 'front:orrun', name: 'Orrun', body: 'champion', tint: [BONE, 0.45], scale: 1.36, level: 17 },
    rowan_night: { id: 'front:the_light', name: 'The Living Flame', body: 'lantern_eater', scale: 1.5, level: 18 },
  },
  words: {
    Kitchen: 'The Lower Ward', 'The Lamp': 'The Lamp Room',
    'You cannot be up here. It is not safe. It is not safe with me in it.': 'Nobody comes up here and lives!', 'I only want to keep it in.': 'Look into the light!', 'What day is it? Please.': 'You can\'t kill me! They always bring me back!',
    '"Is there any dinner left? She does it with turnip." He goes down, holding on to the rail': 'The stairs to the gallery are open',
    'Dead calm. Somewhere below a man is counting strokes, quite cheerfully': 'The flame is weak. Attack now!', 'The last window is open. The wind goes out past the Needles, and then there are stars': 'The light is out',
    'Not while they are at table.': 'You can\'t do that in combat.',
  },
  fixtures: {
    chest_dinner: { name: 'Under the Mattress', verb: 'Search the bed' }, chest_glass: { name: 'Broken Lamp Glass', verb: 'Search the glass' }, way_out: { name: 'Ladder', verb: 'Climb down' },
    book_note: { name: 'Patient Record', verb: 'Read it', text: 'Brought in on Thursday, healed and sent back to the front. Brought in again on Friday. The patient asks to be left to die. Request denied.' },
    book_log: { name: 'Old Carving', verb: 'Read the carving', text: 'The writing is older than the Vhar. Only the last line can still be read: do not feed the flame.' },
  },
};
/** The second life: with the lamp out, whatever it has kept off all these years comes in at the windows. */
const AFTER: Remake = {
  ...THEIRS, id: 'hall_lamp_after', blurb: 'The light is out, and dark spirits have taken over the tower.', ending: 'The Beacon Tower has been cleared',
  who: {
    gale_breeze: { id: 'front:night_draught', name: 'Air Wisp', body: 'storm_elemental', tint: [PALE, 0.5], scale: 0.42, level: 16 },
    gale_squall: { id: 'front:night_squall', name: 'Storm Spirit', body: 'storm_elemental', tint: ['#7d8a94', 0.4], scale: 0.68, level: 16 },
    gale_fog: { id: 'front:night_mist', name: 'Mist Spirit', body: 'water_elemental', tint: ['#7d8a94', 0.6], scale: 0.82, level: 16 },
    gale_hail: { id: 'front:night_hail', name: 'Ice Spirit', body: 'frost_elemental', tint: [PALE, 0.4], scale: 0.8, level: 17 },
    gale_harpy: { id: 'front:night_harpy', name: 'Storm Harpy', body: 'harpy', tint: [HIDE, 0.2], scale: 1, level: 16 },
    gale_thunder: { id: 'front:night_thunder', name: 'Thunder Spirit', body: 'storm_elemental', tint: [NIGHT, 0.5], scale: 1.15, level: 17 },
    hollis: { id: 'front:night_patient', name: 'Restless Patient', body: 'revenant', tint: [BONE, 0.45], scale: 1.3, level: 17 },
    rowan_night: { id: 'front:the_dark', name: 'Living Shadow', body: 'storm_elemental', tint: [NIGHT, 0.5], scale: 2.2, level: 18 },
  },
  words: {
    ...THEIRS.words, 'You cannot be up here. It is not safe. It is not safe with me in it.': 'Have they come for me?', 'I only want to keep it in.': 'The light will come back!', 'What day is it? Please.': 'Don\'t leave me here!',
    '"Is there any dinner left? She does it with turnip." He goes down, holding on to the rail': 'The stairs to the gallery are open',
    'Dead calm. Somewhere below a man is counting strokes, quite cheerfully': 'The shadow is weak. Attack now!', 'The last window is open. The wind goes out past the Needles, and then there are stars': 'The shadow is gone',
  },
  fixtures: { ...THEIRS.fixtures, book_note: { name: 'Patient Record', verb: 'Read it', text: 'Brought in on Thursday. After that there are no more entries.' } },
};
export const lampTheirs = (): DungeonPiece => remake(GALE, THEIRS), lampAfter = (): DungeonPiece => remake(GALE, AFTER);

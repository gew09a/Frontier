import { by, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Washing, glass, a chair at the top. People who are up here for a reason of their own. Levels 42 to 46. */
export const HIGH: Readonly<Record<string, TaleDraft>> = {
  lenses: {
    level: 42, name: 'Smuts on the Glass', giver: 'emeric', minLevel: 41,
    text: 'Kindly don\'t stand in the light. In eleven years I have written "cloud" eleven thousand times. A Miss Crane-Foot writes that clouds have ears.\n\nThe great lenses came down with the tower. Clean me five.',
    calls: 'With a soft cloth! In circles! Not with that! What IS that?',
    wait: 'With a soft cloth. In circles. Not with that. What IS that?',
    done: 'Better. Cloud, cloud. It\'s a good deal closer than I\'d thought. It blinked. There are three nicks. It has eyelashes.\n\nShe sent me nine letters. I had my secretary ask her if she was sleeping.',
    goals: [use('lens', 5, 'Lenses cleaned', 'observatory')], pay: { gear: ['head', 'trinket'] },
  },
  no_ash: {
    level: 43, name: 'Regarding Your Ash', giver: 'emeric', after: ['lenses'], minLevel: 41,
    text: 'A colleague in the Cinderlands writes that there has been no ash for eleven years. People hang out white shirts. Is it with us?\n\nWould you go and look at their sky? From the town, straight up.',
    calls: 'I don\'t trust anything I\'ve looked at from here! It may have looked back!',
    wait: 'Look straight up from their town. If it\'s black, I\'ve been a fool only once this week.',
    done: 'Clear. With a small white one, sitting over the crater, like a hen. On the warm.\n\nAnd somebody put her there, and nobody has ever thought to write to anybody about it. I\'ll put it in the book. I won\'t put "cloud".',
    goals: [explore('observatory', 'The sky over the Cinderlands', { at: by('cinderlands_town'), r: 60 })], pay: { gear: ['ring', 'neck'] },
  },
  washing: {
    level: 43, name: 'Whites on a Monday', giver: 'tirza', minLevel: 41,
    text: 'Hold that end. That\'s tomorrow, that is, between here and Highanvil. You think it comes up blue by itself?\n\nThe wind had five pieces off the line, round about the tarn. Bring them in?',
    calls: 'Fold them before you pick them up, or they\'ll have you off the ground!',
    wait: 'If there\'s a gap in it tonight and you can see right through, that\'ll be the piece you haven\'t brought me.',
    done: 'Four. Five. The old lady comes down, with her knee, and she says, "Tirza, you\'ve got that lovely." She\'s the only one that ever has.\n\nLook up tomorrow, about eleven. There\'s a darn in it. You won\'t see it.',
    goals: [use('washing', 5, 'Pieces of sky taken in', 'widow_tarn')], pay: { gear: ['chest', 'back'] },
  },
  aunt_hail: {
    level: 44, name: 'She Means Well', giver: 'tirza', after: ['washing'], minLevel: 42, weight: 1.3, hard: true,
    text: 'Quietly! She\'s just the other side of the tarn. Aunt Hail. She sees me rinsing, and she comes and rinses. With stones as big as your head!\n\nI can\'t tell her. She thinks I\'m thanking her. You do it.',
    calls: 'She\'ll come up to you all friendly! That\'s how it starts!',
    wait: 'She\'ll come up to you all friendly. That\'s how it starts.',
    done: 'She didn\'t understand it, did she. She\'d have thought that you were playing.\n\nThis sheet\'s full of holes. I\'ll put it up as it is, one night in August, when they\'re all lying out on the grass. They\'ll say, "Look at the stars."',
    goals: [kill('aunt_hail', 1, 'Aunt Hail thanked', 'widow_tarn')], pay: { gear: ['weapon', 'offhand', 'head'], rarity: 'rare' },
  },
  humming: {
    level: 44, name: 'Slightly Flat', giver: 'lucas', minLevel: 42,
    text: 'Would you mind breathing through your nose? The Stone Choir has been about to start for four thousand years. And now five of them hum, and they\'re flat.\n\nTurn them. I\'ve tried, and I hug them and cry.',
    calls: 'Towards you! Then stop, and listen, and a hair back!',
    wait: 'Towards you. Then stop, and listen, and then a hair back.',
    done: 'Don\'t speak. That\'s a chord, with nothing on top of it. They\'ve been standing there with the accompaniment, and nobody\'s come in!\n\nHave you got a pencil? Is that your map? You know the way down, it\'s down.',
    goals: [use('humming_stone', 5, 'Stones put in tune', 'stone_choir')], pay: { gear: ['neck', 'wrists'] },
  },
  basses: {
    level: 45, name: 'The Basses Have Left', giver: 'lucas', after: ['humming'], minLevel: 43, hard: true,
    text: 'It\'s nearly finished! Only it\'s got no bottom. The whole back row has gone for a walk. It\'s always basses.\n\nThree of them, lumbering about behind the choir. Be quite sharp with them.',
    calls: 'You\'ll feel them before you hear them! It comes up through your boots!',
    wait: 'You\'ll feel them before you hear them. It comes up through your boots.',
    done: 'They\'re much better lying down. "Who\'s it for, Thole?" my choirmaster used to ask. I never knew.\n\nAn old man goes by here at night, deaf as a post, and puts his hand on that stone. He\'ll get it through the hand.',
    goals: [kill('choir_stone', 3, 'Basses, spoken to', 'stone_choir')], pay: { gear: ['shoulders', 'legs'] },
  },
  arrived: {
    level: 44, name: 'Nearly There', giver: 'gundel', minLevel: 42,
    text: 'Wipe your feet. Next of kin there. Some of my guests are still at it, on the Last Pitch, frozen as a gate, and climbing.\n\nSix of them. Calm them down. Say, "This is it. You\'re there."',
    calls: 'Mean it! They\'ve come a long way, and they can tell!',
    wait: 'Mean it. They\'ve come a long way, and they can tell.',
    done: 'They just sit down, and they look at the view.\n\nI\'ve never known what to write in the other book. I can\'t put "came down". But I can put "arrived", can\'t I? Have some soup. It\'s a silver.',
    goals: [useOn('A Kind Word', 'Telling them that this is it', 'weak', 'nearly_there', 6, 'Climbers who have arrived', 'last_pitch')], pay: { gear: ['feet', 'hands', 'legs'] },
  },
  kettle: {
    level: 46, name: 'First to the Top', giver: 'ranulf', after: ['arrived'], minLevel: 44,
    text: 'Sir Ranulf Peake. "First to the Top". I\'ve written up to the night before. If a companion went ahead, south, above the Eyrie, I\'d still be first. In spirit.\n\nThere are giants, throwing snow. Stop two.',
    calls: 'I\'ve put "bare and terrible" in chapter one! Do look out for it!',
    wait: 'Bare and terrible. I\'ve put "bare and terrible" in chapter one, so do keep an eye out for it.',
    done: 'A chair. And a kettle? And a washing line, with a sock on it. I shall have to think about chapter one.\n\nSo somebody goes up there of an evening, and looks at every roof. That isn\'t conquering a mountain. It\'s looking in on somebody.',
    goals: [explore('crown', 'The top, and what is there', { at: by('crown', { want: 'flat', within: 60 }), r: 24 }), kill('mountain_giant', 2, 'Neighbours asked to keep it down', 'crown')], pay: { gear: ['chest', 'back', 'offhand'] },
  },
  her_upstairs: {
    level: 46, name: 'Her Upstairs', giver: 'gundel', after: ['arrived'], minLevel: 44, weight: 1.4, hard: true,
    text: 'Her Upstairs has had my book. The thin one. She lives above me, she drops things, and she keeps odd hours.\n\nThere\'s six names in it. She\'s on her Ledges, north-west, lining the nest with it.',
    calls: 'Keep something heavy on your back! She doesn\'t bend down for light!',
    wait: 'Keep something heavy on your back. She doesn\'t like to bend down for something light and find that it\'s work.',
    done: 'It\'s got egg on it. That\'s the page, though. That\'s all six.\n\nI went up there once with a broom. She\'d a wing over the little ones, in the hail. I came down and bought a stronger roof. I\'ll write her in as well. "Arrived."',
    goals: [kill('her_upstairs', 1, 'Her Upstairs, brought down', 'ledges')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
};

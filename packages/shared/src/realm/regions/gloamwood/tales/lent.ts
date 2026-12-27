import { by, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Lastlight, where one signs for a lamp, and the south road with its gaps. Levels 35 and 36. */
export const LENT: Readonly<Record<string, TaleDraft>> = {
  signed_for: {
    level: 35, name: 'Signed For', giver: 'corrie', weight: 0.5,
    text: 'Going in? Then you\'ll want a lamp. Sign here. This is Ellis. He\'s a good steady one.\n\nTake him up the slope, to the end of the benches and back. Keep him upright. I\'ve had people swing them.',
    calls: 'Arm out, elbow in! You\'re carrying him, he isn\'t carrying you!',
    wait: 'Arm out, elbow in. It\'s you carrying him, it isn\'t him carrying you.',
    done: 'He likes you. He does a sort of a hiccup now and again, three little ones and then he\'s steady. Take no notice.\n\nIt\'s four gold if you lose him. The last person who had him was very careful as well.',
    goals: [{ t: 'explore', area: 'noon_slope', at: by('noon_slope', { want: 'flat' }), r: 40, label: 'Ellis carried up the slope' }],
  },
  noon: {
    level: 35, name: 'Daily, One Hour', giver: 'hoskin', after: ['signed_for'],
    text: 'We get the grey, you know. An hour of it, at midday! People walk here and weep.\n\nOnly there\'s moth got into it, they lie on the slope and soak it up. Seven off, please. And wipe down the benches?',
    calls: 'Row B, mostly! Row A\'s got cushions!',
    wait: 'Row B, mostly. Row A\'s got cushions.',
    done: 'An hour and five minutes! A man in row B took his hat off.\n\nWhen I was a lad it was two hours. It\'s a good board, that. We\'ve only ever changed the one word, and there\'s room on it for "half".',
    goals: [kill('soot_moth', 7, 'Soot moths taken off the noon', 'noon_slope'), use('bench', 5, 'Benches wiped', 'noon_slope')], pay: { gear: ['hands', 'waist'] },
  },
  tallow: {
    level: 35, name: 'It Smells Like Sunday', giver: 'drusilla', after: ['signed_for'],
    text: 'Candlecross burns the good lamps. In here it\'s pig. It smokes, but nothing\'s ever come up to my window and stood there looking in.\n\nThey\'ve no eyes, the pigs on the slope. Seven lumps of tallow would do me.',
    calls: 'Don\'t whistle! And if it tilts its head, it\'s heard your stomach!',
    wait: 'If it stops and tilts its head, it\'s heard your stomach. Be somewhere else.',
    done: 'Lovely. Sit down, you\'ll have the crackling.\n\nMy sister\'s got two of the good lamps, in Candlecross. She won\'t have people round, though. She says you never quite feel you\'ve got the room to yourself.',
    goals: [collect('eyeless_boar', 7, 'Lumps of tallow', 'noon_slope', 0.6)], pay: { goods: { grey_bun: 4, potion: 3 } }, weight: 0.9,
  },
  real_fish: {
    level: 35, name: 'Is It Really Fish', giver: 'nell', after: ['tallow'], weight: 0.8,
    text: 'Up in Frostmere they pay each other in fish oil. Only I\'ve heard that before, off a man who wouldn\'t meet my eye.\n\nGo up to the town, and breathe in. Then tell me that it\'s fish.',
    calls: 'East road, then follow the cold! You\'ll want another jumper!',
    wait: 'East road, then follow the cold. You\'ll want another jumper.',
    done: 'And it was horrible? How horrible? Oh, that\'s wonderful. I\'ll have twenty gallons.\n\nYou\'ve no idea what it\'s like, to have a light in the room and be quite sure that it\'s only a fish.',
    goals: [{ t: 'explore', area: 'noon_slope', at: by('frostmere_town'), r: 90, label: 'Breathed in, up in Frostmere' }], pay: { gear: ['neck', 'back'] },
  },
  to_candlecross: {
    level: 35, name: 'Tell Them About Your Aunt', giver: 'corrie', ender: 'hesper', after: ['signed_for'], weight: 0.5,
    text: 'It\'s Hesper Quill you\'ll want, the Provost, Number Three, in Candlecross. West, over the bridge. Say who you are. It\'s rude to just stand there breathing.\n\nAnd talk the whole way. There\'s things that don\'t care for it.',
    calls: 'It doesn\'t matter what about! Tell them about your aunt!',
    wait: 'Over the bridge and up to the wall. You won\'t see a light. That\'s how you know it\'s them.',
    done: 'Who\'s that? Visitor. Lit? You say "lit". Good. Hesper Quill, Number Three.\n\nThere\'s a hundred and eighty-eight houses here with somebody in, and they tell me what they\'re up to. I don\'t hold with silence. There\'s generally somebody standing in it.',
    goals: [see('Speak with Provost Hesper Quill')],
  },
  round: {
    level: 36, name: 'Forty Posts and a Ladder', giver: 'bet', after: ['to_candlecross'],
    text: 'I walk the Round, forty posts on the south road. I\'ve worn out two husbands and a ladder at it.\n\nThe lamps are out. Pinched, with a wet finger! That\'s the tin-heads. Get me six going, and see those off.',
    calls: 'Hold him up to the wick! They come back slowly, like people do!',
    wait: 'Hold him up to the wick and give it a moment. They come back slowly, like people do.',
    done: 'I can see them from here. Dob! Come and look. He\'s looking.\n\nI went up there on my wedding night, with a can. He said, "Is it going to be like this?" and I said yes. He held the ladder.',
    goals: [use('road_post', 6, 'Posts lit again', 'the_round'), kill('snuffer', 6, 'Snuffers driven off the road', 'the_round')], pay: { gear: ['feet', 'legs'] },
  },
  swallow: {
    level: 36, name: 'Nineteen, All Lit', giver: 'bet', after: ['round'], hard: true, weight: 1.7,
    text: 'There\'s a beast on the Round, Dob\'s drawn it. It goes on its knuckles. And those, behind the ribs, that\'s lamps. It\'s swallowed nineteen, and they don\'t go out.\n\nGet them back if you can. They were all signed for.',
    calls: 'It throws things! Last time that was the other ladder!',
    wait: 'You\'ll see one shining when it opens its mouth. That\'ll be Hob. He was always the bright one.',
    done: 'Nineteen, and all of them still going. Look at him, he\'s wiping them with his sleeve, and he says good evening to every one.\n\nI said, Dob, they\'re lamps. And he looked at me as if I\'d said it about the ladder.',
    goals: [kill('old_swallow', 1, 'Old Swallow slain', 'the_round')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};

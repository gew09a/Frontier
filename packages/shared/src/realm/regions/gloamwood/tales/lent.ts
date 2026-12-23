import { by, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Lastlight, where one signs for a lamp, and the south road with its gaps. Levels 35 and 36. */
export const LENT: Readonly<Record<string, TaleDraft>> = {
  signed_for: {
    level: 35, name: 'Signed For', giver: 'corrie', weight: 0.5,
    text: 'Mind the step, there\'s a man asleep on it. Come to see the noon? No? Going in. Well, somebody has to.\n\nThen you\'ll want a lamp, and you\'ll want to sign for him. This is Ellis. He\'s a good steady one. That\'s his name on the base, so there\'s no mixing them up. Keep him upright, keep him out of the wind, and never, ever put him down outside and walk off.\n\nTake him up to the end of the benches and back, so I can see that you\'ve got the knack. I\'ve had people swing them.',
    wait: 'Arm out, elbow in. It\'s you carrying him, it isn\'t him carrying you.',
    done: 'He likes you. He\'s burning ever so straight. He does a sort of a hiccup now and again, three little ones and then he\'s off. Take no notice, it\'s how he is.\n\nIt\'s four gold if you lose him, and two if he comes back without his glass. You\'ll be wondering about the last person who had him. She was very careful as well.',
    goals: [{ t: 'explore', area: 'noon_slope', at: by('noon_slope', { want: 'flat' }), r: 40, label: 'Ellis carried up the slope' }],
  },
  noon: {
    level: 35, name: 'Daily, One Hour', giver: 'hoskin', after: ['signed_for'],
    text: 'We get the grey, you know. An hour of it, at midday. I don\'t say it to boast. There\'s people walk here from Candlecross with a packed lunch and weep. You can see your own feet! Row A\'s four ends, row C\'s two, and in A there\'s a bun.\n\nOnly there\'s moth got into it. Big soft sooty ones. They settle on the slope with their wings out and soak it up, and yesterday we were down to forty minutes. I had to give refunds! Take seven of them off it for me. And you might wipe the benches down as you go by. They get a film.',
    wait: 'Row B, mostly. Row A\'s got cushions.',
    done: 'An hour and five minutes! I timed it. There was a man in row B who took his hat off.\n\nI\'ll tell you a thing I don\'t tell the customers. When I was a lad it was two hours. My father had that board painted, and all we\'ve ever done is change the one word. It\'s a good board. I\'ve had a look at the plank, and there\'s room on it for "half".',
    goals: [kill('soot_moth', 7, 'Soot moths taken off the noon', 'noon_slope'), use('bench', 5, 'Benches wiped', 'noon_slope')], pay: { gear: ['hands', 'waist'] },
  },
  tallow: {
    level: 35, name: 'It Smells Like Sunday', giver: 'drusilla', after: ['signed_for'],
    text: 'Candlecross burns the good lamps. We can\'t run to it, not for nine tables. In here it\'s pig. It smokes and it spits, but I\'ll say this for it, I\'ve never once had anything come up to my window at night and stand there looking in.\n\nThey\'ve no eyes, the pigs round here. They gave up on them. They come at you by the noise. Seven good lumps would see us through to the weekend. Don\'t whistle.',
    wait: 'If it stops and tilts its head, it\'s heard your stomach. Be somewhere else.',
    done: 'Lovely. Sit down, you\'ll have the crackling.\n\nMy sister married into Candlecross. She\'s got two of the good ones, beautiful, you could thread a needle in her coal hole. She won\'t have people round, though. She says you never quite feel you\'ve got the room to yourself.',
    goals: [collect('eyeless_boar', 7, 'Lumps of tallow', 'noon_slope', 0.6)], pay: { goods: { grey_bun: 4, potion: 3 } }, weight: 0.9,
  },
  real_fish: {
    level: 35, name: 'Is It Really Fish', giver: 'nell', after: ['tallow'], weight: 0.8,
    text: 'Hoskin does the noon. I do the rest of the day, and it\'s a long day. I\'m sick of pig.\n\nThere\'s a lake up in Frostmere where they pay each other in oil. Fish oil! You could light a whole village on it, and it\'d smell of somewhere. Only I\'ve heard "fish oil" before, off a man with a very nice coat, and it was no such thing, and he wouldn\'t meet my eye. So I don\'t want to write to them. I want somebody to go up as far as the town, and stand there, and breathe in. Then come and tell me that it\'s fish.',
    wait: 'North road, then follow the cold. You\'ll want another jumper.',
    done: 'And it was horrible? How horrible? Oh, that\'s wonderful.\n\nI\'ll have twenty gallons. I\'ll put it out here on the counter and stand next to it. You\'ve no idea what it\'s like, to have a light in the room and be quite sure that it\'s only a fish.',
    goals: [{ t: 'explore', area: 'noon_slope', at: by('frostmere_town'), r: 90, label: 'Breathed in, up in Frostmere' }], pay: { gear: ['neck', 'back'] },
  },
  to_candlecross: {
    level: 35, name: 'Tell Them About Your Aunt', giver: 'corrie', ender: 'hesper', after: ['signed_for'], weight: 0.5,
    text: 'It\'s Hesper Quill you\'ll want, she\'s the Provost, Number Three. And when you go in say who you are and what number you live at. You don\'t live anywhere? Then say "visitor". Only don\'t just stand there breathing. It\'s the rudest thing you can do in Candlecross. They\'ve had people faint.\n\nIt\'s west, down the road and over the bridge, and you want to talk the whole way. It doesn\'t matter what about. There\'s things that\'ll come up to a light, but they don\'t much care to be told about your aunt.',
    wait: 'Over the bridge and up to the wall. You won\'t see a light. That\'s how you know it\'s them.',
    done: 'Who\'s that? Name and number. Visitor. Lit? You say "lit". Good.\n\nHesper Quill, Number Three. There\'s a hundred and eighty-eight houses here with somebody in, and I know what each of them is up to because they tell me. You\'ll do the same, if you please. I don\'t hold with silence. There\'s generally somebody standing in it.',
    goals: [see('Speak with Hesper Quill in Candlecross')],
  },
  round: {
    level: 36, name: 'Forty Posts and a Ladder', giver: 'bet', after: ['to_candlecross'],
    text: 'Bet Lorimer. I walk the Round. Forty posts on the south road, top up, trim, wipe, next, it\'s eleven mile there and back and I\'ve worn out two husbands and a ladder at it.\n\nThey\'re out. I don\'t mean burnt out, I know burnt out. Pinched! With a wet finger. That\'s the tin-heads. And there\'s some just gone, glass and all, and I don\'t care to think what takes a lit lamp away with it and doesn\'t drop it. Get me six going. Use yours. Is that Ellis? He\'s done the Round before, has Ellis. It doesn\'t take anything off him. It\'s only asking.',
    wait: 'Hold him up to the wick and give it a moment. They come back slowly, like people do.',
    done: 'I can see them from here. Dob! Dob, come and look. He\'s looking.\n\nI went up there on my own wedding night, with a can. Nineteen was guttering, you could see it from the bed. He said, "Is it going to be like this?" and I said yes. He was very good about it. He held the ladder.',
    goals: [use('road_post', 6, 'Posts lit again', 'the_round'), kill('snuffer', 6, 'Snuffers driven off the road', 'the_round')], pay: { gear: ['feet', 'legs'] },
  },
  swallow: {
    level: 36, name: 'Nineteen, All Lit', giver: 'bet', after: ['round'], hard: true, weight: 1.7,
    text: 'Dob\'s seen it. He doesn\'t say a lot, so I had to get it out of him with a pencil. That\'s him, there. And that\'s it. It goes along on its knuckles. And those, in behind the ribs, that isn\'t his drawing, that\'s lamps.\n\nWe\'ve lost nineteen. It swallows them whole, and they don\'t go out! He says that you could read by it. It comes down with both fists, and when it\'s cross it throws whatever\'s handy. Last time that was the other ladder.\n\nGet them back if you can. They were all signed for.',
    wait: 'You\'ll see one shining when it opens its mouth. That\'ll be Hob. He was always the bright one.',
    done: 'Nineteen, and all of them still going. After all that, in the wet and the dark. You\'d think they\'d want to.\n\nLook at him, he\'s wiping them with his sleeve. That\'s Hob, that\'s Maudlin, that\'s Little Peter, and he says good evening to every one. He\'s not said good evening to me since the spring.\n\nI said, Dob, they\'re lamps. And he looked at me as if I\'d said it about the ladder.',
    goals: [kill('old_swallow', 1, 'Old Swallow slain', 'the_round')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};

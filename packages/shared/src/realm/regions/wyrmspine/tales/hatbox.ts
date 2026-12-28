import { kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), where everybody belongs to somebody. The last country before the Gate. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 46, name: 'Unless It\'s Somebody\'s', giver: 'pockets', ender: 'gerda', minLevel: 45,
    text: 'Finders keepers. Unless it\'s somebody\'s. That\'s the whole rule, Magda made it, because of the boots.\n\nSo is it somebody\'s? You don\'t know who the next one is? Then you\'ve got to ask at Ribgate. Gerda Latchet asks everybody whose they are, and she won\'t let you through till you know. I was there an hour once. Go by the Rope-Walk, only it\'s got carrion judges in it, and they\'re finders keepers without the unless.',
    wait: 'The Rope-Walk, then Ribgate. Go through the middle. And think of an answer.',
    done: 'Whose are you? Not you. The box.\n\nIt doesn\'t say? Then who\'s it for? "The next one." The next what?\n\nD\'you know what I say, all day long? I say "Next!" That\'s all I say. And there\'s always been one, I never thought about it. If I said it, and I looked up, and there wasn\'t anybody. And I said it again. For twenty-six years. Go on, go through. Next! Oh, thank goodness.',
    goals: [kill(['carrion_judge', 'quill_cat'], 8, 'Finders, with no unless', 'rope_walk'), see('Ask Gerda Latchet at Ribgate')], pay: { gear: ['waist', 'feet'] },
  },
  hatbox_verse: {
    level: 47, name: 'The Fourth Verse', giver: 'gerda', ender: 'lull', after: ['hatbox'],
    text: 'There\'s another one who can\'t get up and go. Up at Scaler\'s Rest. Lull. She sings to the one under the village, so he stays asleep, and if she stops, well, I live here, I\'d sooner that she didn\'t.\n\nBut she does sleep. I\'ve seen her. So how\'s she do it? That\'s what I\'d ask. The way goes past the Molt, and they\'re all in their new skins and they can\'t bear to be looked at. Look at your feet. Take your boots off when you get there, and look at them some more.',
    wait: 'Past the Molt, and then don\'t breathe so loud. If there\'s humming, you\'re close.',
    done: 'Hm, hm. My sister does the nights. She comes in on the last line, while I\'m still on it. We sing it together, once. Then I stop, and he\'s never noticed.\n\nThat\'s how you do it. You don\'t come and say, "Off you go". You sit down by her, and do it with her, for one line. Hm.\n\nDid she have a sister? Your one? No. I see. Well, she\'s got you.',
    goals: [kill(['tender_drakeling', 'ridge_drake'], 8, 'Drakes, not looked at', 'the_molt'), see('Ask how Lull ever sleeps')], pay: { gear: ['legs', 'hands'] },
  },
  hatbox_nap: {
    level: 49, name: 'A Short Time, for Some', giver: 'lull', ender: 'spindle', after: ['hatbox_verse'], hard: true, weight: 1.6,
    text: 'There\'s his niece, Herself\'s daughter, on the Long Jaw. She\'s seven hundred and something. If you\'re frightened that it\'s too late, ask her. She thinks that nothing\'s late.\n\nOnly there\'s old drakes come up to sit there, and they\'re deaf, and you can\'t tell them to hush. You\'ll have to do it the other way. Do it far off. Not by yourself. And hum coming back, so he knows it\'s us.',
    wait: 'The Long Jaw. There\'s a tooth with a lamp in it. Don\'t stand in the light.',
    done: 'Twenty-six years. I have had colds that were longer.\n\nHow old was she? And how old does one of you get? Oh. Then it isn\'t the same thing at all. That is as if I had stood in a field for two hundred years, because somebody said "wait here", and nobody had looked round.\n\nWhy are you still talking to me? Go. It\'s south, till the ground stops. Run, I should.',
    goals: [kill(['old_drake', 'ridge_drake'], 6, 'Old drakes, hard of hearing', 'long_jaw'), see('Ask the Daughter if it is too late')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 49, name: 'Till the Ground Stops', giver: 'spindle', ender: 'riven:sill', after: ['hatbox_nap'], minLevel: 46, weight: 0.4,
    text: 'I have seen it from above, the Riven. It\'s a country with a crack in it, tied on with nine bits of string. At the first string there is a woman, and every day she looks at the knot. I have flown over her for years, and she has never once looked up. I thought that was very rude. Now I think that she\'s working.\n\nAsk her the way. She\'ll know what it is to mind a thing. And tell her it\'s a good knot. One can see it from a long way up.',
    wait: 'First Knot. She\'ll be looking at it. Say it to the knot, if she doesn\'t turn round.',
    done: 'Mind the rope. Who says it\'s a good knot?\n\nFrom above? Who\'s been above? Well. My mother tied the third turn. I\'ll tell her that. I\'ll tell the knot, I mean, it comes to the same.\n\nWhat\'s that you\'ve got? That\'s come a long way, that has. I know tired string when I see it.',
    goals: [see('Ask at the First Knot')], pay: { goods: { potion: 2, swift: 1 } },
  },
};

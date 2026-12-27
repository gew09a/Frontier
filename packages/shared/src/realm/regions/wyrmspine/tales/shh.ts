import { ask, by, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Scaler's Rest, which stands on somebody. Everybody whispers. Levels 47 to 49. */
export const SHH: Readonly<Record<string, TaleDraft>> = {
  boots_off: {
    level: 47, name: 'Boots Off', giver: 'marjory', ender: 'nora', after: ['seams'], weight: 0.4,
    text: 'There\'s a village up over the shoulder, Scaler\'s Rest. They\'re ever so quiet up there. They pay their share in scales, twice a year, and the lad who brings it writes everything down for me sooner than say it.\n\nThis is what he wrote yesterday. "Somebody is hammering." And he\'s underlined it so hard that the pencil broke.\n\nIt\'s a long way round by the road. Ask for Nora Soft. And take your boots off before you get there. I\'m not being polite, it\'s the law. They\'ve a man at the gate with a basket.',
    wait: 'And don\'t sneeze. I had a cousin who sneezed.',
    done: 'Shh.\n\nYou\'ve got them off? Good. Come in under the blanket.\n\nYou\'re standing on somebody. No, don\'t look down. They always look down, and then they breathe in. His name\'s Pillow. It\'s three hundred years now. We take what he doesn\'t need, and we don\'t wake him.\n\nThat\'s all. That\'s the whole of it. Please don\'t sneeze.',
    goals: [see('Find Nora Soft')],
  },
  bells: {
    level: 47, name: 'Seven Goats', giver: 'nora', after: ['boots_off'],
    text: 'Goats. From over the hill. They got loose. They\'ve got bells on.\n\nHe turns over once in ten years. He\'s turned over twice since harvest.\n\nHere\'s wool. You don\'t take the bell off, they shout. You get your hand round the tongue of it, so, and you stuff it. Seven goats. If one looks at you, look at something else. They can\'t bear being understood.',
    wait: 'Wool. In the bell. Not in the goat.',
    done: 'Listen.\n\nHear that? No. Isn\'t it lovely.\n\nMy mother said there\'s four kinds of quiet. There\'s nobody in. There\'s somebody asleep. There\'s somebody awake, and not saying. And there\'s snow.\n\nIt\'s been the second kind here, all my life. I\'d know it anywhere.\n\nOnly it isn\'t, tonight. Is it? I keep thinking that it\'s the third.',
    goals: [use('goat_bell', 7, 'Bells stuffed', 'counterpane')], pay: { gear: ['feet', 'waist'] },
  },
  loose_scales: {
    level: 47, name: 'What He Doesn\'t Need', giver: 'ebb', after: ['boots_off'],
    text: 'Give us your hands. No. Cold. Sit on them a bit.\n\nIt\'s on the Counterpane, that\'s his side. The dull ones, with the edge up, they\'re ready. Nail under. Breathe out. Ease. If you pull, he\'ll know it. My dad pulled one, in a hurry, and we found his hat.\n\nSix. We don\'t take more than six. And every time you say thanks, with your mouth shut, like that. Hm. I don\'t know why. He\'s asleep. It\'s only manners.',
    wait: 'Out breath. Always on the out breath. His, not yours.',
    done: 'That\'s a lovely one. Hold it up. You can see all our house in that.\n\nDid he do anything? When you did the hm?\n\nOnly he does with me. There\'s a place by the shoulder, and it lifts. Only so much. So it\'s easier to get at. I\'ve not told Nora.\n\nI\'m up there every day. We\'ve got five children, and it\'s no good telling the wife their news, she was there. So I tell him. Who\'s got a tooth. Who\'s in love with a goat. It\'s just something to do while your hands are busy.',
    goals: [use('loose_scale', 6, 'Scales eased off', 'counterpane')], pay: { gear: ['hands', 'chest'] },
  },
  drills: {
    level: 48, name: 'Somebody Is Hammering', giver: 'nora', after: ['bells', 'loose_scales'],
    text: 'It\'s the Provident. They come up over the back, at night, with socks on their picks. They think that if they can get down to him there\'s another seventy years in it.\n\nHe\'s alive. We told them. They wrote back that they\'d take it into account.\n\nThere\'s drills on the Counterpane. Five of them. Don\'t smash them, you can\'t smash things here. Lift them out, and lay them down on the grass, and put something soft in the hole. And the men, I suppose. As quietly as you can. Could you catch them, when they fall?',
    wait: 'By the handles. Up, and out, and hush.',
    done: 'I put my hand on the place. It\'s wet. We\'ve never hurt him, not in three hundred years. We\'ve got a law, and a song, and a man with a basket, and it never once came into our heads that somebody might just walk up the other side.\n\nI told him I was sorry. I said it out loud.\n\nI\'ve never said anything out loud before. It\'s quite low, isn\'t it? My voice. I hadn\'t known that it was low.',
    goals: [use('drill', 5, 'Drills lifted out', 'counterpane'), kill('night_borer', 6, 'Night borers laid down softly', 'counterpane')], pay: { gear: ['neck', 'legs'] },
  },
  night_foreman: {
    level: 48, name: 'All in One Go', giver: 'ebb', after: ['drills'], hard: true, weight: 1.6,
    text: 'They\'ve got a foreman. Candle on his hat. He can\'t hear a thing, he\'s been blown up too often. So he doesn\'t know how loud he is. He laughs.\n\nHe\'s got kegs. He\'s going to do it all in one go, on the big hill, by the shoulder. That\'s where I sit.\n\nHe slings them about, and he can\'t tell where they\'ve come down, so keep walking. And if there\'s any way you could have it out with him on the far side. And if you could get it to be more of a thud.',
    wait: 'I\'ve told him that you\'re coming. Not the foreman. Him.',
    done: 'Four bangs. We were all of us out in the street, and nobody\'d got anything on their feet. We just stood there and looked at the ground.\n\nAnd it went up. The whole street, houses and all, about so much. My youngest said, "Whee."\n\nAnd then it came down again, ever so slowly, and set us all back. And somebody went, "Hm." Underneath.\n\nThat\'s thanks. That\'s how we do it. That\'s how I do it.',
    goals: [kill('night_foreman', 1, 'The Night Foreman sent home', 'counterpane')], pay: { gear: ['shoulders', 'weapon', 'wrists'], rarity: 'rare' },
  },
  horn: {
    level: 49, name: 'Say It Into the Horn', giver: 'nora', after: ['night_foreman', 'teeth'], weight: 0.9,
    text: 'He\'s been awake. Hasn\'t he? All the time.\n\nThere\'s a horn by the board there, it goes right down to him. It\'s for wishes. You whisper into it, and you feel silly, and you go home. I\'ve told that horn things I\'d not tell a priest. The whole village has. For three hundred years.\n\nI can\'t go near it. But you\'ve got nothing to be ashamed of, you\'ve not been here a week. And there\'s this letter that everybody\'s in such a state about, and Herself. She\'d have been his sister. You ask him. You ask him what he knows.',
    wait: 'You just lean in. It\'s warm. It smells of sleep.',
    done: 'Bread.\n\nHe\'d heard her, then. He could have got up and gone. And if he\'d got up, he\'d have got up from under us, all the houses and the babies and all. So he didn\'t. He lay there and listened to that.\n\nWhat do you say to somebody, after that? I\'ve been stood here trying to think.\n\nEbb\'s going up to tell him about the twins\' first tooth. He says it\'s what he\'d want. I think that I might come too. I\'m going to wear my shoes.',
    goals: [ask('horn', 'Whisper into the Horn', 'It is warm, and for a long while nothing happens. Then, a great way down: "Hm. I wondered when."\n\n"She was my sister. I heard her ask for it. It was only a bit of bread. I would have gone. But there was a village on me by then, and it was washing day."')], pay: { gear: ['trinket', 'head', 'ring'] },
  },
  north_road: {
    level: 49, name: 'How Far a Whisper Goes', giver: 'pad', after: ['bells'], weight: 0.5,
    text: 'Road goes on. North. To the Pale Waste. It\'s all ice up there. I\'ve not been. The mare has.\n\nThere\'s people up there that don\'t sleep, they say. Dead ones. They ring a bell at night, and you\'d think that we\'d hear it. I\'d hate for him to hear it.\n\nWould you walk out as far as our last post, and stand there, and listen? Take your boots with you. You can put them on when it gets to be stones.',
    wait: 'The last post\'s got a sock on it.',
    done: 'Nothing? No bell?\n\nWhat, a sort of a hum? In a row? Several people?\n\nThat isn\'t a bell. That\'s somebody singing somebody under. That\'s what we do.\n\nWell. Fancy that. I thought it was only us. I\'ll put an extra sock on the post, so they\'ll know.',
    goals: [explore('counterpane', 'The last post, with a sock on it', { at: by('scalers_rest', 'nw', 150, { within: 100, want: 'road' }), r: 34 })], pay: { goods: { bark: 2, pot_soup: 3 } },
  },
};

import { ask, between, by, escort, explore, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The people of the steps: lamps, bells, knots, and somebody's supper. Levels 28 to 31. */
export const LANTERNS: Readonly<Record<string, TaleDraft>> = {
  late: {
    level: 28, name: 'Sorry I\'m Late', giver: 'dayafter',
    text: 'Sorry! Are you going up? I mean, would you be going up, if somebody asked? It\'s the lamps on the Upper Terraces. They\'re with me, they\'ve been with me since I was so high, and they\'ve been out for three weeks, because I can\'t get by the beetles. They drink the oil, and then they glow. So I count them from below, and I think, all lit, and I go home, and I\'m wrong.\n\nI\'d like to be on time once. It needn\'t be for a feast. Nobody need know.',
    wait: 'I\'ll be right behind you. Unless I\'m in front. Sorry, I walk fast when I\'m frightened.',
    done: 'I lit the very top one while you could still see your hand. And do you know what one\'s supposed to do then? Nothing! One sits down. There\'s a stone for it up there with a dip in, from all the others who had the lamps before me.\n\nI\'d always wondered about that stone. I thought somebody had dropped something on it.',
    goals: [escort('dayafter', 'terraces', [['lamp_beetle', 'lamp_beetle', 'lamp_beetle'], ['strangler'], ['hooded', 'hooded']], 28, 'Day After taken up the terraces', 'Is it still light? It is, it\'s still light! I have never seen this from up here with the light on. Sorry. I just want to look at it a moment.')], pay: { gear: ['feet', 'wrists'] },
  },
  uphill: {
    level: 28, name: 'A Slippery Hand', giver: 'half_fast', weight: 0.7,
    text: 'A stream comes down past my kitchen, out of the hill country, and all my life it has brought me something. A clog. A washing board. Once it was a whole cheese, in a cloth. I have never met them. But when the cheese came I thought, there are people up there, and one of them has a slippery hand.\n\nThis year there is nothing, and it tastes of smoke. The road goes on up to a place they call Craghollow. Would you go as far as the last bend, and see if there are chimneys? And whether anybody is on the road. I would feel foolish, sending a pie to nobody.',
    wait: 'North, up past the terraces. When your ears are cold you are nearly there.',
    done: 'Chimneys, and washing out? Then it is only that they have learned to hold on to things. I am glad for them. I shall miss the cheese.\n\nNo, I shall send the pie. One cannot put a pie in a stream, not uphill. If you are going that way, there is a road, and there are hills on the other end of it with people who drop things. Tell them I still have the clog.',
    goals: [explore('terraces', 'The last bend before Craghollow', { at: between('steps', 'craghollow', 0.38), r: 40 })], pay: { goods: { leaf_crab: 4, swift: 2 } },
  },
  with_her: {
    level: 29, name: 'Other Shelves', giver: 'vigil', after: ['late'], weight: 0.7,
    text: 'I am two hundred and six, by the feasts. I am not ill. But one likes to leave a house as one found it, and there are things with me that belong on other shelves.\n\nThis ladle came from the guesthouse for one supper, in the year of the long flood. This oil can is Day After\'s grandfather\'s. And that is for Nobody\'s Feast. It is a birthday present. It is late, but there was no way of knowing. Would you take them round? I would go myself, but they would ask me to sit down, and one gets into talk.',
    wait: 'If they say that there was no need, say that you know. That is all there is to say to it.',
    done: 'Did she ask whose it was? Then she has understood it perfectly.\n\nThere is one more thing on that shelf that is not from here. I cannot send you round with it, because I do not know the address, and it is not a thing one carries. You will have noticed it as you came in. It is still coming down.',
    goals: [ask('half_fast', 'Return the ladle', 'My mother\'s ladle. For eighty years we have been serving with a cup tied to a stick. I thought it was a tradition! I have taught it to people.'), ask('dayafter', 'Return the oil can', 'It\'s got his thumb on it. Look, where the paint\'s worn. Mine goes in the same place. Sorry, could you, I\'ll only be a minute. Sorry.'), ask('nofeast', 'Deliver the present', 'For me? What for? But there\'s no. It\'s a little bell. There is no feast on it. She has had it made with nothing on it at all.')], pay: { gear: ['neck', 'trinket'] },
  },
  present: {
    level: 30, name: 'From Before', giver: 'nofeast', ender: 'vigil', after: ['with_her'], weight: 0.9,
    text: 'I have had a present, and I do not know what one does next. The traders say that one gives something back, and it must be a little better, and after that there is trouble for years. It sounds wonderful!\n\nBut what? Everything that is with her is somebody else\'s. So listen. Up at Hest Falls there is a place where the water comes out of the rock, before any of it has been rained on anybody. I used to go there when I was small. I told them all that it was mine. Nobody argued, it was too far to walk. Would you fill four cups? I shall say that I went. No, I shall say that you went.',
    wait: 'Not the big fall, everybody looks at that. The small ones beside it, that come straight out of the stone.',
    done: 'It is so cold. It does not taste of roofs.\n\nTwo hundred years I have drunk what came down, and said thank you, and I have never once had it from before. And it is Nobody\'s Feast who gives it to me? She says that it is hers, and she gives it to me. She said hers?\n\nWell. It turns out that I do not mind the word in the least, when it is going in that direction.',
    goals: [use('first_water', 4, 'Cups filled at the rock', 'falls')], pay: { gear: ['hands', 'neck'] },
  },
  nine_and_one: {
    level: 30, name: 'Not Until It Is Written Down', giver: 'nets', after: ['with_her'],
    text: 'My brother is First of Bells. He tied the best knots of any of us, and he has stopped tying. He says, what is mine I do not need to write down.\n\nAt the Loud House they have cast new bells, small ones, for practice. They ring them all night long, and the guest never gets a wink. Would you take out the tongues? Five. Leave the bells, please, they are well made, and they have done nothing. There will be spears. Some of those are cousins. Whatever happens I will knot it, and I will put it next to my own name and not next to yours.',
    wait: 'Lift, and turn, and it comes away. Hold it tightly, or it will say something.',
    done: 'They are still warm from talking.\n\nNow I must put down what it cost. This was Eve of Oil\'s boy. This one used to carry the lamps up with Day After, he was sick on the steps once from eating wax. I am not reproaching you. I sent you. It is only that a knot is quite small, and I would like it to be bigger, and there is a rule about the size.',
    goals: [use('night_bell', 5, 'Bell tongues', 'loud_house'), kill(['bell_spear', 'bell_singer', 'bell_hauler'], 6, 'The Tenth Bell driven back', 'loud_house')], pay: { gear: ['chest', 'legs', 'head'] },
  },
  loose_water: {
    level: 30, name: 'Good Evening', giver: 'sixth',
    text: 'There are nine bells in a day. One for the guest\'s waking, and so on, down to her sleep. I rang the sixth. Then First said, if nine are good, let there be ten. So now she is rung for in the night as well, and she gets up and comes out, and there is nobody there to receive her. What would you do? You would wander about. You would become peculiar.\n\nThat is what it is, there in the Gutters. It is not wicked. It has been woken and not spoken to. Take these jars. When one of them is tired, hold it out to her and say good evening.',
    wait: 'Good evening. Not good night. She would take it quite wrongly.',
    done: 'Put your ear to it. It has stopped muttering.\n\nI left because of a word. The traders have it, it is very short. First brought it home with him, and tried it on things. My bell. My temple. We laughed. Then he said, my rain, and nobody laughed, and I looked down at my hand, and it was still holding the rope.\n\nMy hand. You did not cough.',
    goals: [useOn('Clay Jar', 'Saying good evening', 'weak', ['loose_water'], 6, 'Loose water asked in', 'gutters')], pay: { gear: ['shoulders', 'waist'] },
  },
  which_first: {
    level: 31, name: 'The Lower Mark', giver: 'nets', after: ['nine_and_one'],
    text: '"It has rained here since the temples sank." The traders embroider that on cushions. I keep the knots, so I was asked to tie in the year, and I cannot do it. There are two cords, and they do not agree.\n\nThe builders cut marks into the stones of the Temple Yard. One is how high the rain had stood. The other is how far the stone had gone down into the mud. They are under the moss, one has to feel for them. Read me six, and tell me which is the lower. I could have asked years ago. I think I was afraid that it would be a short answer.',
    wait: 'The rain mark is a wave. The mud mark is a foot with the toes spread.',
    done: 'The wave is the lower one. On all six.\n\nThen it rained first. It rained for thirty years, and after that the temples sank. The mud did not bring the rain, the rain made the mud. We have had it the wrong way round, and we were so proud of it.\n\nBut if it began, then it began on a day. Somebody stood here with a wet face and knew why.',
    goals: [use('water_stone', 6, 'Stones read', 'temple_yard')], pay: { gear: ['hands', 'back'] },
  },
  tenth: {
    level: 31, name: 'Nobody\'s Turn', giver: 'nets', after: ['nine_and_one'], hard: true, weight: 1.7,
    text: 'There was never a Tenth. There is no such feast. They took a very large and rather stupid young man, who had been eleventh for everything all his life, and they told him that he was a number. He wept. I was there. He has been ringing ever since, and he does not sleep, so she does not sleep.\n\nWhen he swings it, it is quiet close beside him, and it is quiet a long way off. It is the middle one must not stand in. I would ask you to talk to him first. I have done it. He rang.',
    wait: 'Before he was Tenth we called him Nobody\'s Turn. We were not kind either.',
    done: 'I sat up to hear it. There were nine, and then there was the place where the tenth goes, and it rained a little, and then a little less. And then she turned over. I do not know how else to say it. She turned over in her sleep.\n\nI have tied him in as Tenth of Bells. He ought to have that. There will not be another, so it will always be him.',
    goals: [kill('tenth_of_bells', 1, 'Tenth of Bells silenced', 'loud_house')], pay: { gear: ['weapon', 'offhand', 'shoulders'], rarity: 'rare' },
  },
  // ── Supper ──
  supper: {
    level: 29, name: 'Not Loudly', giver: 'short_vigil',
    text: 'At six bells I put the basket on the top step, and I say "supper", not loudly, and I go home. My father did it, and his father. No talking to her, and no looking down. Those were all the instructions.\n\nFor a month it has not arrived. I find the baskets on their side with the lid off, and eel all along the path. It is the young ones, they wait behind the stones. Would you pick up what is fit to be picked up? Four baskets. Then take it to the top step, and say it. Not loudly.',
    wait: 'If there are leaves on it, blow on it. She has never been particular. At least, we have never had a complaint.',
    done: 'And then you came away. Good.\n\nWhen I was small I asked my father, does she like it? And he said, the bowl comes back empty. I have been thinking about that for ninety years. It is not the same thing as yes, is it?',
    goals: [[use('supper_basket', 4, 'Suppers picked up', 'stair_mouth')], [explore('stair_mouth', 'Supper on the top step', { at: by('serpent_stair'), r: 18 })]], pay: { gear: ['legs', 'wrists'] },
  },
  washed: {
    level: 29, name: 'A Serpent Has No Hands', giver: 'short_vigil', after: ['supper'],
    text: 'I must ask you about the bowl. It goes down full, and in the morning it is back on the top step. I have told you that it is empty. That is not the whole of it. It is washed. It is dried. Once it had a chip in it, and it came back mended.\n\nA serpent has no hands. I have never said this to anybody. Would you go and sit for an hour by the top step, where one sees down? You will have to persuade the young ones to let you. And then tell me what it was. Or if it is bad, tell me that it was the rain.',
    wait: 'Sit to the left. The right-hand stone wobbles, and she would hear.',
    done: 'A sleeve. A grey wet sleeve, and a hand that set it down so that it did not clink.\n\nThey left us the feast days to keep, and the lamps, and her. We thought that they had all gone. Nobody told us somebody was staying behind to do the washing up.\n\nTwo hundred years, and I have never once sent down a cloth.',
    goals: [[kill(['hooded', 'spitter'], 7, 'Young ones persuaded', 'stair_mouth')], [explore('stair_mouth', 'An hour by the top step', { at: by('serpent_stair'), r: 18 })]], pay: { gear: ['head', 'chest'] },
  },
  early_supper: {
    level: 30, name: 'Out of My Hand', giver: 'short_vigil', after: ['washed'], hard: true, weight: 1.6,
    text: 'The one who tips the baskets over is called Early Supper. I named her. I ought not to have. She came up the stair in the year of the comet, no longer than my arm, and took a piece of eel out of my hand, so politely. I thought, where is the harm?\n\nShe is the eldest child, and she has grown, and now she will let nothing go down past her. So there is somebody at the bottom, sitting by an empty bowl. I cannot do it. She still comes when I call. That is how I know where she will be.',
    wait: 'She goes round you in a ring, and it closes. Be in the middle of it. It is quite roomy there.',
    done: 'Yes. I heard. She was not very loud about it, for her.\n\nThree times this morning I have put my hand in the basket and held out a piece, so, and then I have had to think what to do with it. I ate it. It wants salt. All those years, and nobody had ever sent up to say so.',
    goals: [kill('early_supper', 1, 'Early Supper laid down', 'stair_mouth')], pay: { gear: ['weapon', 'waist', 'ring'], rarity: 'rare' },
  },
};

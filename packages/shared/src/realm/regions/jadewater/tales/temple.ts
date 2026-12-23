import { explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Down the stair, in by the roof, and what it is like when it stops. Levels 30 to 32. */
export const TEMPLE: Readonly<Record<string, TaleDraft>> = {
  down_the_stair: {
    level: 30, name: 'A Cloth and a Bar of Soap', giver: 'short_vigil', after: ['early_supper'], hard: true, group: 3, weight: 1.6,
    text: 'I have packed a basket for the bottom. The young ones are thick on the stair now. And there is a kitchen on the way with a cook in it. My father told me once, when he had had something to drink, that the cook did not take it at all well when the others left.\n\nPut them to rest, him and the brood. Then there is the one who washes up. I have put in a cloth for her, and a bar of soap. If you can go by her without spilling anything, then go by her. She has had enough to do.',
    wait: 'Three hundred steps. Walk on the outside, it is where the serpents do not like to.',
    done: 'She took the cloth? She looked at both sides of it, and then what?\n\nShe hung it up. Yes. Of course she did. There would be a hook.',
    goals: [kill('brother_ladle', 1, 'The cook laid to rest', 'stair_mouth', { inside: 'serpent_stair' }), kill('too_many_mouths', 1, 'The brood put down', 'stair_mouth', { inside: 'serpent_stair' })], pay: { gear: ['hands', 'legs', 'offhand'], rarity: 'rare' },
  },
  last_supper: {
    level: 31, name: 'What She Lies On', giver: 'vigil', after: ['down_the_stair', 'with_her'], hard: true, group: 3, weight: 1.9,
    text: 'My brother will not ask you, so I do. She was not put there to guard anything. There was a hole and she was in it, and they built round her, as one would. Afterwards they had something to leave with us that must on no account be lost, and they put it under her, because nobody would ever look.\n\nShe is blind now. The children have had her supper for years, and I think she let them. When it rains she is in pain. Go down, and be quick with her if you can. Then bring me what she is lying on.',
    wait: 'At the sixth bell she stops, to feel if there is anything in the bowl. Let there be something in the bowl.',
    done: 'Half a stone. It was split, you see, so that only one other in the world will fit it.\n\nI was six. I stood behind my mother. He was thin, with a very good hat, and he said, we left the rain with you, I have come for it. And my mother said, with pleasure, and where is your half? He felt in his coat, and he went quite red. He said, I\'ll only be a moment.\n\nI have kept an eye on that road ever since.',
    goals: [kill('the_lodger', 1, 'The Lodger laid to rest', 'stair_mouth', { inside: 'serpent_stair' })], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 33 },
  },
  by_the_roof: {
    level: 31, name: 'In by the Roof', giver: 'sixth', after: ['loose_water', 'tenth'], hard: true, group: 3, weight: 1.6,
    text: 'One goes in by the lantern on the roof, and then down. It rains on the inside. You will think that it leaks. It does not leak, it is what the building is for.\n\nOn the first gallery there is a stone sweeper who has lost his eyes, and he opens the sluices by feel. Below him are Third and Fourth. For thirty years I slept between them. He is a beat early. He is a beat late. Each is certain that it is the other. Stop the one, and the other will have nobody to be right against.',
    wait: 'Where the moss is dry, stand there. The moss has had two hundred years to find out.',
    done: 'Then it is seven bells tonight, and nobody is early.\n\nI used to lie there with a pillow over my head and hate them, first the one side and then the other. I would give a good deal to be kept awake by it. I have been sitting here tapping it out, early, late, and I cannot do it. I have too good an ear.',
    goals: [kill('gutter_warden', 1, 'The Gutter Warden stopped', 'temple_yard', { inside: 'temple_of_rain' }), kill(['third_of_bells', 'fourth_of_bells'], 2, 'Third and Fourth silenced', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['shoulders', 'feet', 'offhand'], rarity: 'rare' },
  },
  ten_per_cent: {
    level: 31, name: 'Ten Per Cent of Rain', giver: 'linnet', after: ['received'], hard: true, group: 3, weight: 1.6,
    text: 'There was a gentleman who carried the purse. Cope. He came out on the same boat as I did, and he\'d a handshake like a warm fish. He went up to the temple to deliver, and sent word that he\'d stay on and supervise. He\'s on ten per cent.\n\nI\'ve worked out ten per cent of rain. I did it on the back of my resignation. It comes to about one house a week, downriver. He keeps a boat in there, the factor says, in case it ever goes wrong. Would you go and tell him that he has been discontinued?',
    wait: 'He\'ll try to give you money. It\'s ours. Don\'t stand on it.',
    done: 'A receipt book. Well, of course. "Received, for rain." Signed, dated, and in the corner of every one he\'s drawn a little umbrella.\n\nHe thought it was funny! He sat in there and it came down on all of us, and he sharpened his pencil and drew the handle.\n\nI shall file it. I\'ve no idea what under.',
    goals: [kill('mister_cope', 1, 'Mr. Cope discontinued', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['ring', 'neck', 'waist'], rarity: 'rare' },
  },
  mine: {
    level: 32, name: 'A Short Word', giver: 'vigil', after: ['last_supper', 'by_the_roof', 'good_night'], hard: true, group: 3, weight: 2.4,
    text: 'First of Bells was with me from the egg. He asked, how long does one keep a thing for somebody? I said, until he comes. And he asked, and if he does not come? And I gave him a lamp to polish, because I did not know.\n\nHe has found an answer by himself. It is a short word, and he is ringing it. Go down to the bell and stop him. And if there is a moment when he rings it wrongly, slower, going down where it should go up, then wait, and listen. I sang that to him once, when he was ill. I did not know what it was.',
    wait: 'He will tell you that it is his. Do not argue. He has thought about it for longer than you have.',
    done: 'He rang the second half. By himself. And then he let go of the rope.\n\nI should have said, I do not know. When he asked me. It is not such a hard thing to say. I was Keeper of the Steps, and I thought that it would frighten him, so I frightened him with a lamp.\n\nListen. No, that is what I mean. Listen to that.',
    goals: [kill('first_of_bells', 1, 'First of Bells brought down', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 34 },
  },
  one_hour: {
    level: 32, name: 'Weather, None', giver: 'vigil', ender: 'ottoline', after: ['mine'], weight: 0.8,
    text: 'It has stopped. I was told that it could, and I had pictured it louder.\n\nI do not think that it will last. Nobody has sent her away. But nobody is holding her either, and she has gone to the door to see what it is like out. Go down to Verdance. There are people there who were born in the rain and have children. Somebody ought to be standing with them. It is only the sky, but there is a great deal of it, and they will not have been expecting it.',
    wait: 'You need not say anything. Stand where they can see you, and look up.',
    done: 'An hour and ten minutes, by the office clock.\n\nNobody said a word. The shadows came out. Jossel\'s girl screamed, she\'d got one stuck to her foot. Then Mercy fetched a chair and sat down in the road, and then they all fetched chairs. You could hear the whole town drip.\n\nAnd then there was one drop, and we all looked at it, and somebody said, oh, good. I think it was me.',
    goals: [explore('landing', 'The Old Landing, dry', { r: 45 }), { t: 'talk', label: 'Stand with Ottoline Crewe' }], pay: { gear: ['head', 'back', 'feet'] },
  },
  keeping_him: {
    level: 32, name: 'What Is Keeping Him', giver: 'vigil', ender: 'oda', after: ['one_hour'], weight: 0.7,
    text: 'This is with me, and I am giving it to you, and I want you to notice that I said giving. I have been practising.\n\nHalf a stone. The other half is over the hills with a thin man in a good hat. He went to fetch it. It was two hundred years ago, and I do not say that he is dawdling. But somebody ought to go and see what is keeping him.\n\nThere is a woman from that side who comes to the last wet stone, and holds out her hand. Begin with her. She has at least come as far as the door.',
    wait: 'East, past the Fever House, until you are only wet on one side.',
    done: 'Put that away. Put it away! Do you know what it is? No more do I, but I know the shape of the hole it came out of. It\'s cut over the door of the Measure, in Saltgate. Half a stone, and under it, it says PAID.\n\nMy mother said the wet people stole it. The rain. Everybody\'s mother said so. It\'s the only thing we\'ve ever had off them.\n\nThey\'ve been keeping it for us?',
    goals: [see('Show the stone at the last wet stone')], pay: { goods: { potion: 3, swift: 2, leaf_crab: 3 } },
  },
};

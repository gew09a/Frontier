import { defend, explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What comes back up the stair, who is on the roof, and what it is like when it stops. Levels 30 to 32. */
export const TEMPLE: Readonly<Record<string, TaleDraft>> = {
  cloth: {
    level: 31, name: 'A Cloth and a Bar of Soap', giver: 'short_vigil', ender: 'vigil', after: ['early_supper', 'with_her'], weight: 1.3,
    text: 'I have packed the basket for tonight. Eel, and a cloth, and a bar of soap. I ironed the cloth.\n\nWould you stand by it until it has been taken? If there is something in the bowl, take it to Long Vigil.',
    calls: 'First there is the sleeve, and then the hand! I would nod!',
    wait: 'First there is the sleeve and then the hand. If she should look at you, nod. I would nod.',
    done: 'Half a stone. Only one other in the world will fit it. He said, we left our rain with you, I have come to fetch it. And my mother said, and where is your half?\n\nHe went quite red. He said, I\'ll only be a moment.',
    goals: [defend('top_step', [['hooded', 'hooded'], ['spitter', 'hooded'], ['stair_coil']], 31, 'Supper seen safely down', 'stair_mouth')], pay: { gear: ['legs', 'chest', 'ring'] },
  },
  mine: {
    page: 13, level: 31, name: 'A Short Word', giver: 'vigil', after: ['tenth'], hard: true, weight: 2,
    text: 'First of Bells was with me from the egg. He asked how long one minds a thing. I said, until somebody comes. And if nobody comes? I gave him a lamp to polish.\n\nHe is at the bell on the temple roof. Stop him.',
    calls: 'If he rings it slower, going down, wait! Listen!',
    wait: 'He will tell you that it is his. Do not argue. He has thought about it for longer than you have.',
    done: 'He rang it slower, going down? That is "good night". And then he let go of the rope.\n\nI should have said, I do not know. It is not such a hard thing to say. Listen. No, that is what I mean. Listen to that.',
    goals: [kill('first_of_bells', 1, 'First of Bells brought down', 'temple_yard')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 34 },
  },
  one_hour: {
    page: 14, level: 31, name: 'Weather, None', giver: 'vigil', ender: 'crewe', after: ['mine'], weight: 1.4,
    text: 'It has stopped. I had pictured it louder.\n\nShe has gone to the door, to see what it is like out. Go down to Verdance, with her ticket. There are people there who were born in the rain. Somebody ought to stand with them.',
    calls: 'It is only the sky! But there is a great deal of it!',
    wait: 'You need not say anything. Stand where they can see you, and look up.',
    done: 'Connie fetched a chair and sat down in the road, and then they all did. Then there was one drop, and somebody said, oh, good.\n\nThere\'s a boat north, to Frostmere, and a road east where it\'s dry. How long will you be? One season.',
    goals: [explore('landing', 'The Old Landing, dry', { r: 45 }), { t: 'talk', label: 'Stand with Philomena Crewe' }], pay: { named: { warrior: 'number_one_mail', mage: 'number_one_cloth', ranger: 'number_one_leather' } },
  },
  keeping_him: {
    level: 32, name: 'What Is Keeping Him', giver: 'vigil', ender: 'yssa', after: ['one_hour', 'cloth'], weight: 0.7,
    text: 'This is with me, and I am giving it to you. I have been practising.\n\nThe other half is over the hills, with a thin man in a good hat. Two hundred years now. Ask at the last wet stone what is keeping him.',
    calls: 'East, past the Fever House, until you are only wet on one side!',
    wait: 'East, past the Fever House, until you are only wet on one side.',
    done: 'Put it away! I know the shape of the hole it came out of. It\'s cut over a door in Saltgate, and under it, it says PAID.\n\nMy mother said the wet people stole it. The rain. And they\'ve been keeping it for us?',
    goals: [see('Show the stone to Yssa')], pay: { goods: { potion: 3, swift: 2, leaf_crab: 3 } },
  },
  bread_tin: {
    level: 32, name: 'There Isn\'t Any Bread', giver: 'yssa', ender: 'sunscar:orru', after: ['keeping_him'], weight: 0.6,
    text: 'It can\'t stop here with me. I get searched twice a week. They never find anything, only that I\'m damp.\n\nMy uncle Orru has the first well at Last Shade. Ask him for bread. He\'ll say there isn\'t any. Say you\'ll wait.',
    calls: 'Put your hand over the cup when he gives you one! Flat!',
    wait: 'And put your hand over the cup when he gives you one. Flat. You\'ll see everybody do it.',
    done: 'There isn\'t any bread.\n\nGive me that. Don\'t look at the door, we\'re having words about the price of flour. See? It goes into the tin like an egg.\n\nI\'ll send it up to my aunt Ume, in Saltgate. You haven\'t been here. Have you drunk?',
    goals: [see('Ask Orru for some bread')], pay: { goods: { potion: 2, swift: 2 } },
  },
  // ── For when the doors are open. Nothing above waits for these. ──
  down_the_stair: {
    level: 31, name: 'Go By Her, If You Can', giver: 'short_vigil', after: ['cloth'], hard: true, group: 3, weight: 1.7,
    text: 'There is a cook on the way down, who did not take it well when the others left. And at the bottom there is she. She is five hundred years old, and blind, and in pain when it rains.\n\nBe quick with her.',
    calls: 'The one who washes up, go by her, if you can! She has had enough to do!',
    wait: 'At the sixth bell she stops, to feel if there is anything in the bowl. Let there be something in the bowl.',
    done: 'It was quick? I sat on the step and heard nothing at all, so I had hoped. And she has hung up the cloth? Of course there would be a hook.\n\nI have the basket packed. I have no idea who to be, at six bells.',
    goals: [kill('brother_ladle', 1, 'The cook laid to rest', 'stair_mouth', { inside: 'serpent_stair' }), kill('her_downstairs', 1, 'Her pain ended', 'stair_mouth', { inside: 'serpent_stair' })], pay: { gear: ['hands', 'weapon', 'offhand'], rarity: 'rare' },
  },
  ten_per_cent: {
    level: 31, name: 'Ten Per Cent of Rain', giver: 'percy', after: ['received'], hard: true, group: 3, weight: 1.6,
    text: 'There was a gentleman who carried the purse. Cope. He\'d a handshake like a warm fish. He went up to the temple, and stayed on, for ten per cent.\n\nTen per cent of rain is about one house a week. Tell him he\'s discontinued?',
    calls: 'He\'ll try to give you money! It\'s ours! Don\'t stand on it!',
    wait: 'He\'ll try to give you money. It\'s ours. Don\'t stand on it.',
    done: 'A receipt book. "Received, for rain." And in the corner of every one he\'s drawn a little umbrella.\n\nHe thought it was funny! It came down on all of us, and he did the little handle. I shall file it. I\'ve no idea what under.',
    goals: [kill('mister_cope', 1, 'Mr. Cope discontinued', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['ring', 'neck', 'waist'], rarity: 'rare' },
  },
  her_coat: {
    level: 32, name: 'Her Coat', giver: 'vigil', after: ['one_hour'], hard: true, group: 3, weight: 2,
    text: 'She came back in. When a guest has said good night, and then sits down again, she has not got her coat.\n\nOne of the builders has it over his arm, below, in the ninth room. "Do stay," he says.',
    calls: 'He is charming! Do not let him take your things!',
    wait: 'He is charming. He was always charming. Do not let him take your things.',
    done: 'Grey, with a great many pockets, and dry on the inside. And on the loop there is a brass tag. Number one.\n\nI do not think that she will go tomorrow. But it is a different thing altogether, sitting with somebody who could leave.',
    goals: [kill('gutter_warden', 1, 'The Gutter Warden stopped', 'temple_yard', { inside: 'temple_of_rain' }), kill('the_host', 1, 'The Host relieved of her coat', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['weapon', 'back', 'trinket'], rarity: 'epic', ilvl: 34 },
  },
};

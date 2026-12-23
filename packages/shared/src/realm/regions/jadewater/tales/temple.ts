import { defend, explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What comes back up the stair, who is on the roof, and what it is like when it stops. Levels 30 to 32. */
export const TEMPLE: Readonly<Record<string, TaleDraft>> = {
  cloth: {
    level: 31, name: 'A Cloth and a Bar of Soap', giver: 'short_vigil', ender: 'vigil', after: ['early_supper', 'with_her'], weight: 1.3,
    text: 'I have packed the basket for tonight. There is eel in it, and a cloth, and a bar of soap. I ironed the cloth. I have never been so careful over anything.\n\nShe will come up for the bowl at six bells. But the young ones are all about the top step, they know that their sister is gone, and they are settling who is the eldest now. Would you put the basket down, and stand by it until it has been taken? And if there is something in the bowl when it comes back, then that is not for me. I bring supper. Take it to Long Vigil.',
    wait: 'First there is the sleeve and then the hand. If she should look at you, nod. I would nod.',
    done: 'In the bowl? Washed and dried, and wrapped in the old cloth. Then she has kept the new one.\n\nHalf a stone. Only one other in the world will fit it. I was six, I stood behind my mother. He was thin, with a very good hat. He said, we left our rain with you, I have come to fetch it. My mother said, with pleasure, and where is your half? He felt in his coat, and he went quite red. He said, I\'ll only be a moment.\n\nI have been listening for the gate ever since.',
    goals: [defend('top_step', [['hooded', 'hooded'], ['spitter', 'hooded'], ['stair_coil']], 31, 'Supper seen safely down', 'stair_mouth')], pay: { gear: ['legs', 'chest', 'ring'] },
  },
  mine: {
    level: 32, name: 'A Short Word', giver: 'vigil', after: ['cloth', 'tenth', 'good_night'], hard: true, group: 2, weight: 2.4,
    text: 'First of Bells was with me from the egg. He asked, how long does one keep a thing for somebody? I said, until he comes. And he asked, and if he does not come? And I gave him a lamp to polish, because I did not know.\n\nHe has found an answer by himself. It is a short word, and he is ringing it, up on the temple roof, where the great bell is. Go and stop him. And if there is a moment when he rings it wrongly, slower, going down where it should go up, then wait, and listen. I sang that to him once, when he was ill. I did not know what it was.',
    wait: 'He will tell you that it is his. Do not argue. He has thought about it for longer than you have.',
    done: 'He rang the second half. By himself. And then he let go of the rope.\n\nI should have said, I do not know. When he asked me. It is not such a hard thing to say. I was Keeper of the Steps, and I thought that it would frighten him, so I frightened him with a lamp.\n\nListen. No, that is what I mean. Listen to that.',
    goals: [kill('first_of_bells', 1, 'First of Bells brought down', 'temple_yard')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 34 },
  },
  one_hour: {
    level: 32, name: 'Weather, None', giver: 'vigil', ender: 'crewe', after: ['mine'], weight: 0.8,
    text: 'It has stopped. I was told that it could, and I had pictured it louder.\n\nI do not think that it will last. Nobody has sent her away. But nobody is holding her either, and she has gone to the door to see what it is like out. Go down to Verdance. There are people there who were born in the rain and have children. Somebody ought to be standing with them. It is only the sky, but there is a great deal of it, and they will not have been expecting it.',
    wait: 'You need not say anything. Stand where they can see you, and look up.',
    done: 'An hour and ten minutes, by the office clock.\n\nNobody said a word. The shadows came out. Jossel\'s girl screamed, she\'d got one stuck to her foot. Then Connie fetched a chair and sat down in the road, and then they all fetched chairs. You could hear the whole town drip.\n\nAnd then there was one drop, and we all looked at it, and somebody said, oh, good. I think it was me.',
    goals: [explore('landing', 'The Old Landing, dry', { r: 45 }), { t: 'talk', label: 'Stand with Philomena Crewe' }], pay: { gear: ['head', 'back', 'feet'] },
  },
  keeping_him: {
    level: 32, name: 'What Is Keeping Him', giver: 'vigil', ender: 'yssa', after: ['one_hour'], weight: 0.7,
    text: 'This is with me, and I am giving it to you, and I want you to notice that I said giving. I have been practising.\n\nHalf a stone. The other half is over the hills with a thin man in a good hat. He went to fetch it. It was two hundred years ago, and I do not say that he is dawdling. But somebody ought to go and see what is keeping him.\n\nThere is a woman from that side who comes to the last wet stone, and holds out her hand. Begin with her. She has at least come as far as the door.',
    wait: 'East, past the Fever House, until you are only wet on one side.',
    done: 'Put that away. Put it away! Do you know what it is? No more do I, but I know the shape of the hole it came out of. It\'s cut over the door of the Measure, in Saltgate. Half a stone, and under it, it says PAID.\n\nMy mother said the wet people stole it. The rain. Everybody\'s mother said so. It\'s the only thing we\'ve ever had off them.\n\nThey\'ve been keeping it for us?',
    goals: [see('Show the stone to Yssa')], pay: { goods: { potion: 3, swift: 2, leaf_crab: 3 } },
  },
  bread_tin: {
    level: 32, name: 'There Isn\'t Any Bread', giver: 'yssa', ender: 'sunscar:orru', after: ['keeping_him'], weight: 0.6,
    text: 'It can\'t stop here with me. I stand at the edge every night with my hand out, do you think that nobody has noticed? I get searched twice a week. They never find anything, only that I\'m damp.\n\nMy uncle Orru has the first well at Last Shade. He\'s a Nine-Fathom, he\'d sooner bite through his own tongue. It\'s down the road, on the dry side, an hour if you don\'t stop to look up. Put it inside your shirt, and ask him for some bread. He\'ll say that there isn\'t any. Say that you\'ll wait.',
    wait: 'And put your hand over the cup when he gives you one. Flat. You\'ll see everybody do it.',
    done: 'There isn\'t any bread.\n\nGive me that. Don\'t look at the door, look at me, we\'re having words about the price of flour. This tin has been in the family for as long as the name has. See? It goes in like an egg. I always thought that was a funny shape for a loaf.\n\nIt had better go to my aunt Ume in Saltgate, she washes sheets, and she\'s the only one of us who\'s mad enough. I\'ll send it up with the baker. You haven\'t been here. Have you drunk?',
    goals: [see('Ask Orru for some bread')], pay: { goods: { potion: 2, swift: 2 } },
  },
  // ── For when the doors are open. Nothing above waits for these. ──
  down_the_stair: {
    level: 31, name: 'Go By Her, If You Can', giver: 'short_vigil', after: ['cloth'], hard: true, group: 3, weight: 1.7,
    text: 'My father told me once, when he had had something to drink, that there is a kitchen on the way down, with a cook in it, who did not take it at all well when the others left. And at the bottom there is she.\n\nShe is five hundred years old, and she is blind. The children had her supper for years, and I think that she let them. When it rains she is in pain. I have thought about how to say this. Would you be quick with her? And the one who washes up, if you can go by her without spilling anything, then go by her. She has had enough to do.',
    wait: 'At the sixth bell she stops, to feel if there is anything in the bowl. Let there be something in the bowl.',
    done: 'It was quick? I sat on the step and I heard nothing at all, so I had hoped.\n\nAnd you saw the cloth? She has hung it up. Yes. Of course there would be a hook.\n\nI do not know what to do at six bells. I have the basket packed. I have no idea who to be, at six bells.',
    goals: [kill('brother_ladle', 1, 'The cook laid to rest', 'stair_mouth', { inside: 'serpent_stair' }), kill('her_downstairs', 1, 'Her pain ended', 'stair_mouth', { inside: 'serpent_stair' })], pay: { gear: ['hands', 'weapon', 'offhand'], rarity: 'rare' },
  },
  ten_per_cent: {
    level: 31, name: 'Ten Per Cent of Rain', giver: 'percy', after: ['received'], hard: true, group: 3, weight: 1.6,
    text: 'There was a gentleman who carried the purse. Cope. He came out on the same boat as I did, and he\'d a handshake like a warm fish. He went up to the temple to deliver, and sent word that he\'d stay on and supervise. He\'s on ten per cent.\n\nI\'ve worked out ten per cent of rain. I did it on the back of my resignation. It comes to about one house a week, downriver. He keeps a boat in there, the factor says, in case it ever goes wrong. Would you go and tell him that he has been discontinued?',
    wait: 'He\'ll try to give you money. It\'s ours. Don\'t stand on it.',
    done: 'A receipt book. Well, of course. "Received, for rain." Signed, dated, and in the corner of every one he\'s drawn a little umbrella.\n\nHe thought it was funny! He sat in there, and it came down on all of us, and he sharpened his pencil and did the handle.\n\nI shall file it. I\'ve no idea what under.',
    goals: [kill('mister_cope', 1, 'Mr. Cope discontinued', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['ring', 'neck', 'waist'], rarity: 'rare' },
  },
  her_coat: {
    level: 32, name: 'Her Coat', giver: 'vigil', after: ['one_hour'], hard: true, group: 3, weight: 2,
    text: 'She came back in. Everybody says that she must like it here, and I have said so too. But when a guest has said good night, and has gone to the door, and then comes back and sits down, what is the matter? She has not got her coat.\n\nOne of the builders stayed below, in the ninth room. You have met his wife, she keeps the table. He has it over his arm, and he will not give it up. "Do stay," he says. He used to say it to everybody. One goes in by the lantern on the roof. It rains inside. It does not leak, it is what the building is for.',
    wait: 'He is charming. He was always charming. Do not let him take your things.',
    done: 'Grey, with a great many pockets. And quite dry on the inside.\n\nI have hung it by the door, where she can see it. It is for her to say. I do not think that she will go tomorrow, or this year. But it is a different thing altogether, sitting with somebody who could leave.',
    goals: [kill('gutter_warden', 1, 'The Gutter Warden stopped', 'temple_yard', { inside: 'temple_of_rain' }), kill('the_host', 1, 'The Host relieved of her coat', 'temple_yard', { inside: 'temple_of_rain' })], pay: { gear: ['weapon', 'back', 'trinket'], rarity: 'epic', ilvl: 34 },
  },
};

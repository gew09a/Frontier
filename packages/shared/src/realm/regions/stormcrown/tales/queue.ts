import { by, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Thunder Steps, in order of arrival. They are not ones to make a fuss. Levels 42 to 45. */
export const QUEUE: Readonly<Record<string, TaleDraft>> = {
  pane_seventeen: {
    level: 42, name: 'Exhibit Seventeen', giver: 'osgood', minLevel: 41,
    text: 'Good afternoon. You\'ll be Forty-Fifth. I\'m Tilley, Forty-Third. It\'s a very decent class of person at this end.\n\nI\'m not one to make a fuss. It was a greenhouse. Tuesday the ninth of June, about ten past four. Forty-one panes. I swept up forty of them. The other one I have carried here in a flat box, with straw, because one has to be able to show something.\n\nAnd a fortnight ago wolves had the box. They were only after the sandwiches. I believe they\'re at the Foot of It, down to the south-east. I\'d go myself, but there is the question of my place.',
    wait: 'It says "This Way Up" on the box. I don\'t suppose that it helped.',
    done: 'Five pieces. If you hold it so, and I hold it so, there. You see the hole? That\'s round. That is a perfectly round hole.\n\nI\'ve been offered new glass, you know. My sister\'s husband is in glass. He said, "Osgood, I\'ll do you the lot by Friday." And I said to him, "That is not the point, Leonard."\n\nI\'ve had some years to think about what the point was. I\'ve very nearly got it.',
    goals: [collect('summit_wolf', 5, 'Pieces of Pane Seventeen', 'cloud_camp')], pay: { gear: ['hands', 'wrists'] },
  },
  nineteenth: {
    level: 42, name: 'Nineteenth and Twentieth', giver: 'mrs_peverell', minLevel: 41,
    text: 'He\'d come up to complain that it had rained on his hay. I\'d come up to complain that it hadn\'t rained on my beans. It was the same Saturday. It was the same road! There were two fields between us. Well, we didn\'t speak for a year.\n\nIt\'s thirty years on Thursday. Now, you\'ll have noticed the two houses. We can\'t share one, dear, or somebody\'s lost a place, and it isn\'t fair on Twenty-First. So he knocked a hole through the wall, at pillow height.\n\nI\'d like to do a quilt that goes through. It\'d have to be light. Those big moths at the Fallen Observatory, there\'s nothing lighter. Five good handfuls.',
    wait: 'Not a word to him. He thinks that I\'ve forgotten what day it is. He thinks it every year.',
    done: 'Oh, that\'s no weight at all. You\'d have to hold it down.\n\nHe\'s done me a present as well, he\'s hopeless, I can hear him sanding. He\'s making the hole bigger.\n\nIt\'s a funny thing. We came up here because we couldn\'t both have what we wanted. And I still say it should\'ve rained on my beans. But I don\'t say it as though I minded.',
    goals: [collect('cloud_moth', 5, 'Handfuls of moth down', 'observatory')], pay: { gear: ['back', 'neck'] },
  },
  forty_fourth: {
    level: 43, name: 'No Complaints', giver: 'perrock', minLevel: 41, weight: 0.9,
    text: 'Hello. I\'m after that gentleman. You\'re after me. It\'s all right, I\'ve only got the one thing to say, I shan\'t keep you.\n\nI don\'t mind waiting. Only it\'s the rams. They come up behind me in the night and they lick my bag. I say, "Get off," and they do, they go and stand over there and look at it. And then they come back. There\'s a hole coming.\n\nIt isn\'t mine, you see. I\'m only bringing it. I\'ve had it by me for such a long time, and it\'d be silly to lose it on the stairs. They come up from the Foot of It. If there were six or so less of them, I could have a sleep.',
    wait: 'That one\'s still there. By the fence. He\'s pretending to be a different one.',
    done: 'Oh, that\'s better. Listen to that. That\'s nobody licking.\n\nYou\'re very kind. Most people ask what I\'ve come to complain about, and I say, nothing, and then they go and sit somewhere else. That lady\'s got me in her book as "Forty-Fourth, will not say."\n\nWhat\'s in it? It\'s only salt. I was sent for some. Would you like a bit, for an egg?',
    goals: [kill('crown_ram', 6, 'Rams, licking, seen off', 'cloud_camp')], pay: { gear: ['waist', 'feet'] },
  },
  number_one: {
    level: 43, name: 'Apologies for Absence', giver: 'winifred', after: ['pane_seventeen'], minLevel: 42, weight: 1.3, hard: true,
    text: 'Miss Stamp. Twelfth. I take the minutes. One moment, I am at "Matters Arising".\n\nThere is a matter. This line has not moved for thirty years. We have never liked to say so. One supposes that the First is having a word, and that it is a long word. But he has now failed to answer to his number at one thousand, five hundred and sixty meetings. I have put "apologies for absence" each time, and I am not sure that he sent any.\n\nHe\'s up at the very front, a little way to the east. Would you see whether he is quite well? You are only Forty-Fifth. You have the least to lose.',
    wait: 'Do say "excuse me" as you go past. It is a very long line, and they will all have to stand up.',
    done: 'I see. I shall write it down as you say it.\n\n"That the First was found standing at the head of the path. That he had his hand up, to knock. That he had been frozen for some considerable time. That he took it very badly, being passed."\n\nOh dear. He was a Mr Harbottle. It was a marquee.\n\nAnd there was nothing in front of him? Not a guard? Not a notice? He had simply not liked to go first. I don\'t think that I shall read that part out until everybody has had their tea.',
    goals: [kill('number_one', 1, 'Number One relieved of his place', 'rod_ridge')], pay: { gear: ['weapon', 'offhand', 'shoulders'], rarity: 'rare' },
  },
  for_and_against: {
    level: 44, name: 'For and Against', giver: 'winifred', after: ['number_one'], minLevel: 42,
    text: 'It has been proposed that somebody go up. It was seconded very quickly, by everyone.\n\nOne can\'t go empty-handed. Now, everything that has ever been said about the weather comes up here in the end. It rises, I believe, being mostly hot. It catches on the Hanging Floors, by the big cave to the east. It ought to be collected, and numbered, and sorted into "for" and "against".\n\nEight would do for a sample. Do smooth them out. People will not finish their sentences.',
    wait: '"For" on the left. "Against" on the right. If it is only swearing there is a tray.',
    done: 'Let me see. "Please let it be fine for Saturday, it\'s our Annie\'s wedding." For. "Please let it rain by Saturday or we\'ll lose the barley." Against. Or is that for?\n\nThese are from the same street.\n\n"Please let the ferry not go out." "Please let the ferry go out." "Rain." "Not yet." I have done the minutes for thirty years, and I have never seen a motion like it. How would one even begin?\n\nI\'d always pictured somebody not listening. I had not pictured somebody who was.',
    goals: [use('petition', 8, 'Things said about the weather', 'hanging_floors')], pay: { gear: ['chest', 'legs'] },
  },
  door: {
    level: 44, name: 'The Door', giver: 'winifred', ender: 'talla', after: ['for_and_against'], minLevel: 42, weight: 0.8,
    text: 'Here is the box. Forty-three complaints, one "will not say", and a pane of glass. It has been put to the vote who is to go, and it was unanimous. You were out.\n\nOne follows the path past where Mr Harbottle stood, and then east, and up. It\'s only a thousand yards or so. One can see the chimney. We have all been looking at that chimney for thirty years.\n\nYou are to knock. If he throws something, please note what. If there is a bell, do ring it only once.',
    wait: 'A thousand yards, as the crow flies. It has since been pointed out that you are not one.',
    done: 'The gate? It\'s never locked, love, you\'ve got to lift it. Who are you, then? Is it people? HOW many? For thirty YEARS? In those little houses? We thought it was a village!\n\nOh, the poor loves. Why ever didn\'t they knock?\n\nHANNO! He can\'t hear you, he\'s in with the calves. What\'s this? "Hail, a Tuesday, ten past four, forty-one panes." Oh, I remember that. That was the little one. That was the one he couldn\'t hold.\n\nSit down. You look perished. Do you take cheese?',
    goals: [explore('near_cloud', 'Up as far as the gate', { at: by('eyrie'), r: 40 }), see('The complaints handed in')], pay: { gear: ['trinket', 'ring'] },
  },
};

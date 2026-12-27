import { by, collect, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Thunder Steps, in order of arrival. They are not ones to make a fuss. Levels 42 to 45. */
export const QUEUE: Readonly<Record<string, TaleDraft>> = {
  pane_seventeen: {
    level: 42, name: 'Exhibit Seventeen', giver: 'osgood', minLevel: 41,
    text: 'Tilley, Forty-Third. It was a greenhouse. Forty-one panes, and I have carried one of them here, in straw, to show.\n\nWolves had the box. They\'re south-east, at the Foot of It. I\'d go, but there\'s my place.',
    calls: 'It says "This Way Up"! I don\'t suppose that it helped!',
    wait: 'It says "This Way Up" on the box. I don\'t suppose that it helped.',
    done: 'You see the hole? That is a perfectly round hole. I\'ve been offered new glass, you know. I said, "That is not the point, Leonard."\n\nI\'ve had some years to think about what the point was. I\'ve very nearly got it.',
    goals: [collect('summit_wolf', 5, 'Pieces of Pane Seventeen', 'cloud_camp')], pay: { gear: ['hands', 'wrists'] },
  },
  nineteenth: {
    level: 42, name: 'Nineteenth and Twentieth', giver: 'mrs_peverell', minLevel: 41,
    text: 'My husband came up because rain spoilt his hay. I came because it hadn\'t rained on my beans. It\'s thirty years on Thursday!\n\nI\'d like to do a light quilt. Those big moths, at the Fallen Observatory. Five good handfuls?',
    calls: 'Not a word to him! He thinks that I\'ve forgotten what day it is!',
    wait: 'Not a word to him. He thinks that I\'ve forgotten what day it is. He thinks it every year.',
    done: 'Oh, that\'s no weight at all. He\'s knocked a hole through between the houses, at pillow height. I can hear him sanding.\n\nI still say it should\'ve rained on my beans. But I don\'t say it as though I minded.',
    goals: [collect('cloud_moth', 5, 'Handfuls of moth down', 'observatory')], pay: { gear: ['back', 'neck'] },
  },
  forty_fourth: {
    level: 43, name: 'No Complaints', giver: 'perrock', minLevel: 41, weight: 0.9,
    text: 'I don\'t mind waiting. Only the rams come up behind me, and they lick my bag.\n\nIt isn\'t mine, I\'m only bringing it. If there were six less of them, down at the Foot of It?',
    calls: 'That one\'s still there! He\'s pretending to be a different one!',
    wait: 'That one\'s still there. By the fence. He\'s pretending to be a different one.',
    done: 'That\'s nobody licking. Most people ask what I\'ve come to complain about, and I say, nothing, and they go and sit somewhere else.\n\nWhat\'s in it? It\'s only salt. I was sent for some. Would you like a bit, for an egg?',
    goals: [kill('crown_ram', 6, 'Rams, licking, seen off', 'cloud_camp')], pay: { gear: ['waist', 'feet'] },
  },
  number_one: {
    level: 43, name: 'Apologies for Absence', giver: 'winifred', after: ['pane_seventeen'], minLevel: 42, weight: 1.3, hard: true,
    text: 'Miss Stamp, Twelfth. I take the minutes. In thirty years the First has missed one thousand, five hundred and sixty meetings.\n\nHe\'s at the very front, to the east. Would you see if he is quite well?',
    calls: 'Say "excuse me" as you go past! They will all have to stand up!',
    wait: 'Do say "excuse me" as you go past. It is a very long line, and they will all have to stand up.',
    done: '"That the First was found with his hand up, to knock. That he had been frozen for some time." There was nobody in front of him? Not a notice?\n\nHe had not liked to go first. I shan\'t read that part out until after tea.',
    goals: [kill('number_one', 1, 'Number One relieved of his place', 'rod_ridge')], pay: { gear: ['weapon', 'offhand', 'shoulders'], rarity: 'rare' },
  },
  for_and_against: {
    level: 44, name: 'For and Against', giver: 'winifred', after: ['number_one'], minLevel: 42,
    text: 'Everything ever said about the weather comes up here in the end, and catches on the Hanging Floors, by the big cave.\n\nIt ought to be sorted, into "for" and "against". Bring me eight, as a sample.',
    calls: 'If it is only swearing, there is a tray!',
    wait: '"For" on the left. "Against" on the right. If it is only swearing there is a tray.',
    done: '"Please let it be fine for Saturday." "Please let it rain by Saturday." These are from the same street.\n\nHow would one even begin? I\'d always pictured somebody not listening. I had not pictured somebody who was.',
    goals: [use('petition', 8, 'Things said about the weather', 'hanging_floors')], pay: { gear: ['chest', 'legs'] },
  },
  door: {
    level: 44, name: 'The Door', giver: 'winifred', ender: 'talla', after: ['for_and_against'], minLevel: 42, weight: 0.8,
    text: 'Here is the box. Forty-three complaints, and a pane of glass. The vote on who is to take it was unanimous. You were out.\n\nFollow the path east, and up, to the chimney. You are to knock.',
    calls: 'If he throws something, please note what!',
    wait: 'A thousand yards, as the crow flies. It has since been pointed out that you are not one.',
    done: 'It\'s never locked, love, you\'ve got to lift it. HOW many? For thirty YEARS? We thought it was a village! Why ever didn\'t they knock?\n\n"Hail, forty-one panes." That was the little one. That was the one he couldn\'t hold. Do you take cheese?',
    goals: [explore('near_cloud', 'Up as far as the gate', { at: by('eyrie'), r: 40 }), see('The complaints handed in')], pay: { gear: ['trinket', 'ring'] },
  },
};

import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ledder's Bar, where the verses come from: what one costs, and what it costs not to have one. Levels 21 to 25. */
export const VERSES: Readonly<Record<string, TaleDraft>> = {
  two_sixty_fours: {
    level: 21, name: 'Two Sixty-Fours', giver: 'barto', after: ['hundredth'], minLevel: 20, weight: 1.2,
    text: 'Barto Ledder, Verses Made to Measure! One cow for a mention, two for a deed, and I throw in the weather.\n\nSomebody left a window open at the old Tower, and the sixties have gone over the hill. Catch me five?',
    calls: 'Corners only! And don\'t read them! They\'re not dry!',
    wait: 'Corners only, please. And if you catch yourself humming, bite on something.',
    done: 'You\'ve read them. Your lips are moving! Then you\'ll have noticed there are two sixty-fours. In Stanmoor\'s the villain limps, in Galehold\'s he squints.\n\nIt isn\'t lying, my dear friend. You wouldn\'t sell a man somebody else\'s trousers.',
    goals: [use('song_sheet', 5, 'Sheets caught, not read', 'tollgate_tower')], pay: { gear: ['ring', 'back'] },
  },
  good_excuse: {
    level: 21, name: 'Omitted, No Funds', giver: 'lisbet', after: ['two_sixty_fours'], minLevel: 20,
    text: 'You can pay to be in the song. And then the Chorus come round with a verse that isn\'t very nice, and you can pay not to be.\n\nThey carry them, up at the Tower. Get me five.',
    calls: 'If they start to hum in thirds, hit the one on the left!',
    wait: 'If they start to hum in thirds, hit the one on the left.',
    done: '"Ran from a dog, verse thirty-eight." That\'s the man who does our roof. And this one\'s only a name, with a line through it. "Skarn, Tam. Held a door. Omitted, no funds."\n\nI don\'t want to hold this pole any more.',
    goals: [collect(['chorus_man', 'prompter'], 5, 'Verses, unpaid', 'tollgate_tower', 0.8)], pay: { gear: ['neck', 'legs'] },
  },
  refrain: {
    level: 23, name: 'Everything Twice', giver: 'lisbet', after: ['good_excuse', 'what_they_bought'], minLevel: 23, hard: true, weight: 1.6,
    text: 'My uncle Refrain says everything twice. "You\'ll want to pay for that. You\'ll want to pay for that." And he breaks a finger.\n\nHe\'s up at the Tower. I told Dad I\'d say something. And then you came along.',
    calls: 'Don\'t let him start! He can\'t stop in the middle, he never could!',
    wait: 'Don\'t let him start. He can\'t stop in the middle, he never could, so you\'re there all night.',
    done: 'And he fell down once? Just the once? That\'ll be a first.\n\nI\'ve tied the pole up. Dad says I\'ll ruin us. But look, there\'s a cart, and a man with a pig, and they\'re all just going through.',
    goals: [kill('refrain', 1, 'Refrain stopped, once', 'tollgate_tower')], pay: { gear: ['weapon', 'head', 'waist'], rarity: 'rare' },
  },
  four_lines: {
    page: 8, level: 25, name: 'Did Not Sell', giver: 'lisbet', after: ['what_they_bought', 'held_door'], minLevel: 23,
    text: 'It says "going up"? The first Ledder was at that wedding. He\'ll have written it down as well, we can\'t help ourselves.\n\nThere\'s chests at the Tower, north-west, with what never sold. Turn some out. I\'ll bet you it\'s short.',
    calls: 'If it\'s got a goose in it, that\'s a different one!',
    wait: 'North-west, at the Tower. If it\'s got a goose in it, that\'s a different one.',
    done: '"They went up by the back of the falls, hand in hand, with the bull on a string. They\'d had about enough of the rest of us. There was a good deal of food left over."\n\nAnd on the back, "True. Not commercial."',
    goals: [use('stock_chest', 5, 'Chests turned out', 'tollgate_tower')], pay: { gear: ['trinket', 'ring'] },
  },
};

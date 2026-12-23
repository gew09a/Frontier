import { collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Ledder's Bar, where the verses come from: what one costs, and what it costs not to have one. Levels 21 to 25. */
export const VERSES: Readonly<Record<string, TaleDraft>> = {
  two_sixty_fours: {
    level: 21, name: 'Two Sixty-Fours', giver: 'barto', minLevel: 20,
    text: 'Good morning, good morning. What rhymes with you? Never mind, we\'ll work round it. Barto Ledder, Verses Made to Measure! One cow for a mention, two for a deed, three if you\'d like to die in it, and I throw in the weather. The whole of the Highmarch is in the song, my dear friend, because the whole of the Highmarch has paid.\n\nI\'ve had a small disaster. We keep the stock up at the old Tower, and somebody left a window open, and most of the sixties have gone over the hill. Seven sheets would do me. And you won\'t read them, will you? They\'re not dry.',
    wait: 'Corners only, please. And if you catch yourself humming, bite on something.',
    done: 'Sixty-one, sixty-four. You\'ve read them. You did, your lips are moving! Then you\'ll have noticed there are two sixty-fours. One\'s for Stanmoor and one\'s for Galehold. In the one the villain limps, and in the other he squints. It\'s a different villain altogether.\n\nIt isn\'t lying, my dear friend. It\'s service. You wouldn\'t sell a man somebody else\'s trousers.',
    goals: [use('song_sheet', 7, 'Sheets caught, not read', 'tollgate_tower')], pay: { gear: ['ring', 'back'] },
  },
  good_excuse: {
    level: 22, name: 'Omitted, No Funds', giver: 'lisbet', after: ['two_sixty_fours'], minLevel: 20,
    text: 'A silver, please, or a good excuse. That\'s the toll. I keep the excuses in a jar, I\'ve eleven hundred. It\'s the only honest work in the family and it\'s robbery.\n\nShall I tell you what Dad left out? You can pay to be in it. And then the Chorus come round, and they\'ve got one with your name on that they\'ve done already, and it isn\'t very nice. And you can pay not to be.\n\nI\'ve never seen those. He says that it\'s a filing matter. They\'ve got them on them, up at the Tower. Get me six, and don\'t let Dad see you coming back, he\'ll offer you a goose.',
    wait: 'If they start to hum in thirds, hit the one on the left.',
    done: '"Ran from a dog, verse thirty-eight." "Was not at the ford, whatever he says." These are just people. That\'s the man who does our roof.\n\nAnd there\'s a different sort at the back, look, these haven\'t got a verse at all, only the name, and a line through it. "Skarn, Tam. Held a door. Omitted, no funds."\n\nI don\'t want this jar any more. You can have your silver back.',
    goals: [collect(['chorus_man', 'prompter'], 6, 'Verses, unpaid', 'tollgate_tower', 0.5)], pay: { gear: ['neck', 'legs'] },
  },
  refrain: {
    level: 23, name: 'Everything Twice', giver: 'lisbet', after: ['good_excuse'], hard: true, weight: 1.6,
    text: 'There\'s my uncle. We call him Refrain, because he says everything twice. He goes in after the verse, so to speak. He goes in and says, "You\'ll want to pay for that. You\'ll want to pay for that." And he breaks a finger. And then, well. You can see how it goes.\n\nHe\'s got his tents up at the Tower. He\'ll swing wide, and he\'ll call the others in for the last bit, he\'s always been one for a big finish.\n\nI\'ve told Dad I\'m going to say something. Dad said, "To whom, my darling?" And I couldn\'t think of anybody. And then you came up the road.',
    wait: 'Don\'t let him start. He can\'t stop in the middle, he never could, so you\'re there all night.',
    done: 'And he fell down once? Just the once. That\'ll be the first thing that he ever did.\n\nI\'ve got the pole up, and I\'ve tied it. Dad says I\'ll ruin us. But look at that, will you, there\'s a cart, and there\'s a cart, there\'s a man with a pig, and they\'re all just going through. It\'s like watching a river when you\'ve only ever had a tap.',
    goals: [kill('refrain', 1, 'Refrain stopped, once', 'tollgate_tower')], pay: { gear: ['weapon', 'head', 'waist'], rarity: 'rare' },
  },
  four_lines: {
    level: 25, name: 'Did Not Sell', giver: 'lisbet', after: ['refrain', 'the_wall'], minLevel: 24,
    text: 'They\'re holding HANDS? With the bull on a string? And it\'s on the ogres\' wall, and the ogres can\'t.\n\nThen we\'ll have it. We\'re bound to. The first Ledder was at that wedding, he\'d been hired for the dancing. He\'ll have seen it. He\'ll have written it down, we can\'t help ourselves, my dad wrote a verse about his own appendix. There\'s a room at the Tower with the chests in that never sold. Turn some of them out. It\'ll be right at the bottom. And I\'ll bet you it\'s short.',
    wait: 'If it\'s got a goose in it, that\'s a different one.',
    done: 'It\'s four lines! It\'s got no chorus. Listen.\n\n"They went up by the back of the falls,\nHand in hand, with the bull on a string.\nThey\'d had about enough of the rest of us.\nThere was a good deal of food left over."\n\nAnd on the back in his own writing, "True. Not commercial."\n\nSeventy-two years it\'s been in that box. I could cry. It doesn\'t even scan.',
    goals: [use('stock_chest', 5, 'Chests turned out', 'tollgate_tower')], pay: { gear: ['trinket', 'ring'] },
  },
};

import { kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** "Snow. As much as you have." Nobody has cancelled it. Levels 38 to 41. */
export const ORDER: Readonly<Record<string, TaleDraft>> = {
  ought_to_melt: {
    level: 38, name: 'It Ought to Melt', giver: 'osmund', ender: 'sill', after: ['expected'], minLevel: 36, weight: 0.7,
    text: 'It ought to melt. I\'ve put out a tray for nine years. Four inches. Every night! That isn\'t weather. That\'s a delivery.\n\nIt comes from the Long Silence, northeast. There\'s somebody camped there. Take my card.',
    calls: 'I don\'t suppose they\'ve ever had a customer!',
    wait: 'I had a cup of tea out there once with the snow coming down, and it went round me. I felt that I was in the way.',
    done: 'Good day. You are the first who has come! We have a bell for it.\n\nI am called Up to the Sill. We deliver. Four inches, for nine hundred years. Nobody has once signed. I do not like to mention it.',
    goals: [see('Ask who is delivering')], pay: { gear: ['wrists', 'back'] },
  },
  please_sign: {
    level: 39, name: 'Received By', giver: 'sill', after: ['ought_to_melt'], minLevel: 37, weight: 1.5,
    text: 'With every load there goes a note. "Snow. One load. Received by." And there is nothing on the line. Bring me six, perhaps one has been signed.\n\nAnd some loads have waited too long, and got up. Settle eight, please.',
    calls: 'Do you find that it is good snow? You may say so! We get no letters!',
    wait: 'Do you find that it is good snow? You may say so. We get no letters.',
    done: 'Nothing. Somebody has drawn a face on this one. That was Nine Inches.\n\nHere is the order. It is the king\'s own hand. "Snow. As much as you have. It is for her birthday." And so we have sent it. Has she not had it yet?',
    goals: [use('delivery_note', 6, 'Notes looked at', 'long_silence'), kill(['late_delivery', 'small_delivery'], 8, 'Loads settled', 'long_silence')], pay: { gear: ['legs', 'chest', 'ring'] },
  },
  his_hand_closed: {
    level: 39, name: 'What He Has Got in His Hand', giver: 'tray', after: ['a_horse'], minLevel: 37, weight: 1.5,
    text: 'I have never looked. One doesn\'t. But there are skylights, a good way east.\n\nRub the glass clear in five places. Are the candles straight? And how does Himself look?',
    calls: 'I don\'t ask whether he\'s sitting! I know that he isn\'t sitting!',
    wait: 'I\'ve polished the big tureen. I\'ve done it three times since you left. One can see one\'s face, and I\'d rather not.',
    done: 'The candles are straight. Thank you. And he is looking at her chair. That\'s as it should be.\n\nHe\'s got something in his hand? Paper? One doesn\'t bring papers to the table. Whatever could he have to be ashamed of? It\'s his wife\'s birthday.',
    goals: [use('pane', 5, 'Glass rubbed clear', 'skylights'), kill(['footman', 'court_fiddle'], 6, 'Footmen told that one is', 'skylights')], pay: { gear: ['head', 'shoulders', 'trinket'] },
  },
  first_evening: {
    level: 40, name: 'The First Evening\'s', giver: 'sill', after: ['please_sign'], minLevel: 38, weight: 1.4,
    text: 'You say that they are under it. I do not think so. It was for a birthday.\n\nThe oldest is at the bottom of the Blue Wall, northeast, by the sea. Bring me four pieces. I will know our work.',
    calls: 'It should be light! You should see your hand through it!',
    wait: 'It should be light. You should be able to hold it up and see your hand.',
    done: 'That is my great-grandmother\'s. That is how she turned the edge.\n\nAnd there is a petal in it. So it came in at the window, and lay down on the flowers. And then we sent more. I must get out the books.',
    goals: [use('old_layer', 4, 'Pieces of the first evening', 'blue_wall'), kill(['snow_bearer', 'snow_caller', 'heavy_delivery'], 7, 'Carriers got past', 'blue_wall')], pay: { gear: ['offhand', 'neck', 'waist'] },
  },
  four_thousand: {
    level: 40, name: 'Please Sign Here', giver: 'sill', after: ['please_sign'], minLevel: 38, weight: 1.7, hard: true,
    text: 'For load four thousand my grandfather sent a month\'s all at once. Nobody came to look. Now it walks about on the Silence, and holds out the note.\n\nThe customers cannot sign. It is on top of them.',
    calls: 'It drops itself in lumps! Do not stand still to admire it!',
    wait: 'If it holds out the paper, you might just make a mark. No. Do not. Then there would be another.',
    done: 'It has lain down? Up to the knee, that is all that it was?\n\nI went out with a pencil. "Received, with thanks." It is quite against the rules. But it is a lovely one. Nobody had told it.',
    goals: [kill('consignment', 1, 'Consignment Four Thousand settled', 'long_silence')], pay: { gear: ['weapon', 'chest', 'wrists'], rarity: 'rare' },
  },
  it_adds_up: {
    level: 41, name: 'It Adds Up', giver: 'sill', after: ['first_evening', 'four_thousand'], minLevel: 39, weight: 1.7, hard: true,
    text: 'I said to my uncle, "We must stop." He said that there is interest.\n\nHe is at the Blue Wall, and the interest is growing on him. Stop him, please.',
    calls: 'He will say a number! Do not listen, he hits you in the middle!',
    wait: 'He will say a number. Do not listen to the number, it goes on for a long time, and he hits you in the middle.',
    done: 'He is asleep. I have put a coat over him. In his sleeve was paper. He used to cut me snowflakes, when I was ill. It is a cat.\n\nAn order can only be stopped by whoever has given it. And the king is at dinner.',
    goals: [kill('interest', 1, 'The interest written off', 'blue_wall')], pay: { gear: ['shoulders', 'legs', 'ring'], rarity: 'rare' },
  },
  enough: {
    level: 41, name: 'Held Up to the Glass', giver: 'sill', after: ['it_adds_up', 'his_hand_closed'], minLevel: 39, weight: 1.6,
    text: 'The king hides a paper in his hand. I have the other half. Then he has always known!\n\nI have written it out large. "Do you still want the snow?" Hold it up at the low window, west of the skylights.',
    calls: 'I will wait here! Tonight\'s does not know what to do with itself!',
    wait: 'I have a bowlful here that was to go tonight. It does not know what to do with itself.',
    done: '"Enough. Thank you. It was very beautiful. She saw it." It is the same hand. He has written it on the back of ours.\n\nOne word would have done. Nine Inches, ring the bell. We have had a customer.',
    goals: [use('the_window', 1, 'The question held up to the glass', 'skylights'), kill(['footman', 'court_fiddle', 'lady_in_waiting'], 7, 'Footmen and fiddles got past', 'skylights')], pay: { gear: ['trinket', 'head', 'feet'] },
  },
};

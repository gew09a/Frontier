import { collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Forty-one people had just stepped out, and have never been dismissed. Levels 36 and 37. */
export const SERVICE: Readonly<Record<string, TaleDraft>> = {
  expected: {
    level: 36, name: 'Are You Expected?', giver: 'tray', weight: 1,
    text: 'Are you expected? No. Then I shall put you down now. "And one." There. One likes to be able to say that it was foreseen.\n\nYou\'ll want the hours. Breakfast is when it\'s light. Dinner is at seven. Not ours. Theirs. There\'s a chimney outside the walls, north of here, it comes up out of the snow about as high as one\'s belt. We let down a basket, with bread in and four candles. We have done that every evening for nine hundred years, and it has never once come up with a crumb left in it.\n\nWick generally does it, but he has a cold. Would you be so very good? Hand over hand. One doesn\'t let it drop.',
    wait: 'One counts to forty. If one hears a plate, one may go on to fifty.',
    done: 'And the plates had been washed? They always are. One doesn\'t know by whom.\n\nI ought to explain. We aren\'t anybody, up here. There were forty-one who had just stepped out. For parsley. With the dog. And when they came back with the parsley there was nothing to come back to but a chimney.\n\nWe have never been dismissed, you see. So it\'s dinner at seven.\n\nWhat is that, at the bottom there? That isn\'t a plate.',
    goals: [use('the_stack', 1, 'The basket let down, and up', 'low_town')], pay: { gear: ['feet', 'back'] },
  },
  a_horse: {
    level: 36, name: 'It Has Five Legs', giver: 'tray', ender: 'wick', after: ['expected'], weight: 0.5,
    text: 'It\'s a drawing. It has been done on the back of a menu. I take that to be a horse. I\'ve counted the legs, and I have counted them again.\n\nNobody draws at the King\'s table. It isn\'t done. So it was put into the basket by somebody who had no business to be near a basket.\n\nI did ask. I put my head down the chimney, and I said, "Is anybody there?" And somebody said, "Shh."\n\nI\'m not good with small persons. I never know when they have finished. Would you take it to Wick? He\'s by the well. I showed it to him, and he went quite red, and he said that he\'d never seen that horse in his life.',
    wait: 'I have put the other plates away. It seemed best to go on.',
    done: 'You won\'t tell Mr. Tray?\n\nIt\'s the boy. There\'s a window, right out by the skylights, and if you lie on your front you can see in. You can\'t hear, so we do it on the glass. I do the breathing.\n\nHe\'s not at the big dinner. He had his at six, with an egg. So he\'s finished! So he\'s allowed to get down! That\'s why it\'s always him who does the plates. He says there\'s nobody else down there who isn\'t busy.\n\nI told him that it\'s four legs. He says that one\'s the tail.',
    goals: [see('Ask Wick whose horse it is')], pay: { gear: ['ring', 'neck'] },
  },
  labels: {
    level: 36, name: 'Sow in March', giver: 'mabyn', after: ['expected'], weight: 1.2,
    text: 'There\'s a garden, northwest, with nothing in it. It\'s under glass, and then it\'s under everything else. But we keep the labels up. "Sorrel. Sow in March." You\'ve got to be able to say what it is that\'s not coming up.\n\nMy lot went out there for parsley, and that\'s as far as they got, they were still looking for it when it started. I\'ve got eleven kinds now. Indoors. Nobody\'s going to say that we didn\'t get it.\n\nWould you go round and read me six, and I\'ll see if they want doing again? And there\'s wolves. They come and sit in the beds and they look down the wall to see if it\'s seven yet.',
    wait: 'If there\'s one that you can\'t read, lick your thumb. No, on second thoughts, don\'t.',
    done: '"Sorrel." "Chervil, the good one." "Beans, for the look of it." That\'s all as it should be.\n\nWhat\'s this? "Do not pick. For the sweet."\n\nI never wrote that. That\'s not a Parsley\'s writing. That\'s old, that is, that\'s been under there since it was put. Look at that loop on the k.\n\nThat\'s a Backsoon. Tansy does them just like that, on the pies. You\'d better let her see it. And you\'d better have something in your hand when you do, she\'ll want to hold on to somebody.',
    goals: [use('bed_label', 6, 'Labels read', 'kitchen_garden'), kill('table_wolf', 6, 'Table wolves off the beds', 'kitchen_garden')], pay: { gear: ['hands', 'wrists', 'waist'] },
  },
  one_empty_peg: {
    level: 37, name: 'Have You Got Your Ticket?', giver: 'linnet', after: ['expected'], weight: 1.3,
    text: 'I\'ve had a gentleman in with no coat on, and snow up to here, and he wanted his coat. I said, "Have you got your ticket?" and he had! It was one of ours! He\'s been under the ice for nine hundred years, and he\'d got it in his glove.\n\nOnly I can\'t give it to him. If I give it him he\'ll put it on and go. And one\'s not supposed to go. Not before the King. So I said that I was just looking for it, and I\'ve been looking for it since Tuesday.\n\nThere\'s more of them about, outside the walls, seeing people in at doors that aren\'t there. Get the tickets off them, would you? If nobody\'s got a ticket then nobody has to be told.',
    wait: 'I\'ve told him that it might be at the back. He says he\'ll wait. He\'s ever so good at it.',
    done: 'Six. Seventy-one, that\'s a beaver. Two hundred and four, that\'s the one with the moth.\n\nAnd that\'s number one. Look. "One white shawl. The lady is at her sister\'s, and will not be long."\n\nThat\'s the empty peg! She\'d left it here so as it\'d be warm when she came in.\n\nI\'ve been brushing round that peg my whole life. I\'ve just gone and hung it up. There was a white one, in the box, with no ticket on. We never knew whose it was.',
    goals: [collect('footman', 6, 'Cloakroom tickets', 'low_town', 0.55)], pay: { gear: ['back', 'head', 'shoulders'] },
  },
};

import { kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** "Snow. As much as you have." Nobody has cancelled it. Levels 38 to 41. */
export const ORDER: Readonly<Record<string, TaleDraft>> = {
  ought_to_melt: {
    level: 38, name: 'It Ought to Melt', giver: 'osmund', ender: 'sill', after: ['expected'], minLevel: 36, weight: 0.7,
    text: 'It ought to melt. I\'ve got the figures. We have eleven weeks above freezing. I\'ve sat out in it in my shirt. It simply doesn\'t take any notice.\n\nSo I asked myself, is it perhaps that it does melt? And there\'s always more? I\'ve put out a tray, every night for nine years. It\'s four inches. Every night! It\'s never been three. It\'s never been five. That isn\'t weather. Weather is careless.\n\nThat\'s a delivery.\n\nIt comes from the northeast, from a place they call the Long Silence. There\'s somebody camped there. Go and ask them who they are. Take my card. I don\'t suppose that they\'ve ever had a customer.',
    wait: 'I had a cup of tea out there once with the snow coming down, and it went round me. I felt that I was in the way.',
    done: 'Good day. You have come about the order.\n\nNo? But you are the first who has come! We have a bell for it. We have never had to ring it. Nine Inches, ring the bell.\n\nI am called Up to the Sill. We are named for what was falling. It is a small firm. We deliver. It is every night, four inches, it has been in my family for nine hundred years, and nobody has once complained.\n\nNobody has once signed, either. I do not like to mention it.',
    goals: [see('Ask who is delivering')], pay: { gear: ['wrists', 'back'] },
  },
  please_sign: {
    level: 39, name: 'Received By', giver: 'sill', after: ['ought_to_melt'], minLevel: 37, weight: 1.5,
    text: 'With every load there goes a note. "Snow. One load. Received by." And then there is a line, and there is nothing on the line. We put them on a pole, and somebody will come out to it. That is what my mother said. She was called Drifting.\n\nBring me six. I should like to see if one of them has been signed. You will think that I am foolish.\n\nAnd there are some of the loads that have not gone down. They have waited too long, and they have got up. They stand about. It is not good for the name of the firm. If you would settle eight of those I should be very obliged to you.',
    wait: 'Do you find that it is good snow? You may say so. We get no letters.',
    done: 'Nothing. Nothing. Somebody has drawn a face on this one. That was Nine Inches.\n\nI will show you the order. I do not show it to people. Here. It is the king\'s own hand. "Snow. As much as you have." And under that, "It is for her birthday."\n\nYou see that it is perfectly in order. As much as you have! My great-grandmother wept. We had never had such a customer.\n\nAnd so we have sent it. It is not that we have not got any more. We make more. Has she not had it yet?',
    goals: [use('delivery_note', 6, 'Notes looked at', 'long_silence'), kill(['late_delivery', 'small_delivery'], 8, 'Loads settled', 'long_silence')], pay: { gear: ['legs', 'chest', 'ring'] },
  },
  his_hand_closed: {
    level: 39, name: 'What He Has Got in His Hand', giver: 'tray', after: ['a_horse'], minLevel: 37, weight: 1.5,
    text: 'I have never looked. One doesn\'t. There are skylights, a good way east along the road, where one can see right down into it. My father looked, once, and he was never any good at napkins again.\n\nBut if there\'s a boy down there who has finished his egg, then one ought to know what else one hasn\'t been told.\n\nWould you rub the glass clear, in five places? I\'d like to know how the table looks. If the candles are straight. And I should like to know about Himself. I don\'t ask whether he\'s sitting. I know that he isn\'t sitting. Only how he looks. There are footmen about on the roof. They\'ll tell you that we are not at home.',
    wait: 'I\'ve polished the big tureen. I\'ve done it three times since you left. One can see one\'s face, and I\'d rather not.',
    done: 'The candles are straight. Thank you. That\'s a load off my mind.\n\nAnd they\'re all looking at him, and he is looking at her chair. Yes. That\'s as it should be.\n\nWhat do you mean, he\'s got something in his hand?\n\nPaper. Folded very small. And whenever somebody looks round he closes his hand on it.\n\nOne doesn\'t bring papers to the table. He\'d never. Unless it\'s something that he doesn\'t want anybody to see. But whatever could he have to be ashamed of? It\'s his wife\'s birthday.',
    goals: [use('pane', 5, 'Glass rubbed clear', 'skylights'), kill(['footman', 'court_fiddle'], 6, 'Footmen told that one is', 'skylights')], pay: { gear: ['head', 'shoulders', 'trinket'] },
  },
  first_evening: {
    level: 40, name: 'The First Evening\'s', giver: 'sill', after: ['please_sign'], minLevel: 38, weight: 1.4,
    text: 'You say that they are under it. All of them. With the lights on.\n\nI do not think so. It was for a birthday. One puts it on the table in a bowl, one says, look! And then it is gone, and one is a little sad. That is what snow is. That is why it is a good present. We would not have sent it to be under.\n\nThere is the Blue Wall, to the northeast, by the sea. The oldest is at the bottom. My people cut a piece there every year, for the look of it. Bring me four pieces of the first evening\'s. I know how my great-grandmother made it, there is a way that she turned the edge. I will tell you if it was ours.',
    wait: 'It should be light. You should be able to hold it up and see your hand.',
    done: 'That is hers. There, that is how she turned the edge.\n\nIt is so good. I have never made one that was as good as that. She was so happy, you can see it. She was making it for a queen.\n\nAnd there is something in it. What is that? That is a petal. That is off a table. So it came in at the window, and it lay down on the flowers.\n\nAnd then we sent some more.\n\nI must see how much we have sent. Nine Inches, bring me the book. No. Bring me all the books.',
    goals: [use('old_layer', 4, 'Pieces of the first evening', 'blue_wall'), kill(['snow_bearer', 'snow_caller', 'heavy_delivery'], 7, 'Carriers got past', 'blue_wall')], pay: { gear: ['offhand', 'neck', 'waist'] },
  },
  four_thousand: {
    level: 40, name: 'Please Sign Here', giver: 'sill', after: ['please_sign'], minLevel: 38, weight: 1.7, hard: true,
    text: 'There is one that I am ashamed of. It is Consignment Four Thousand. It is out there, on the Silence.\n\nIt was to be a special one. It was the four thousandth, and my grandfather wished to do something handsome, so he sent a month\'s all at once. And nobody came out to look. And it stood there, and it has gone on standing there, and more has been put on it, and now it goes to anybody it sees and it holds out the note. It wants to be signed for.\n\nThey cannot, you see. It is on top of them.\n\nIt drops itself in lumps, five at a time. Do not stand still to admire it. I am afraid that my grandfather would have wished you to.',
    wait: 'If it holds out the paper, you might just make a mark. No. Do not. Then there would be another.',
    done: 'It has lain down? How deep?\n\nUp to the knee. That is all that it was? It looked so much more, when it was standing.\n\nI went out to it with a pencil. I signed. I put, "Received, with thanks, Up to the Sill." It is quite against the rules. One may not sign for one\'s own goods.\n\nIt is a lovely one. Nobody had told it.',
    goals: [kill('consignment', 1, 'Consignment Four Thousand settled', 'long_silence')], pay: { gear: ['weapon', 'chest', 'wrists'], rarity: 'rare' },
  },
  it_adds_up: {
    level: 41, name: 'It Adds Up', giver: 'sill', after: ['first_evening', 'four_thousand'], minLevel: 39, weight: 1.7, hard: true,
    text: 'I have done the sum. It is nine hundred years, at four inches. I have done it twice. I had to lie down.\n\nI went to my uncle, he keeps the arrears. I said, "We must stop. I think that we have hurt somebody." And he said, "They have not paid." I said, "They cannot come to the door, uncle, we are in front of it." And he said that there is interest.\n\nHe is at the Blue Wall. He has nine hundred years\' interest there, and he has begun to wear it. He is not well. He will not stop unless there is a paper to say so, and he will not let anybody through who might bring one.\n\nHe used to do me snowflakes, when I was ill. He could do a cat.',
    wait: 'He will say a number. Do not listen to the number, it goes on for a long time, and he hits you in the middle.',
    done: 'He is asleep. I have put a coat over him. He talks. He says "carried forward".\n\nHe had this in his sleeve. It is a snowflake. It is a very old one, it has been folded and unfolded. It is a cat.\n\nSo now there is only the paper. An order can be stopped by whoever has given it. That is the only one who can.\n\nAnd he is at dinner.',
    goals: [kill('interest', 1, 'The interest written off', 'blue_wall')], pay: { gear: ['shoulders', 'legs', 'ring'], rarity: 'rare' },
  },
  enough: {
    level: 41, name: 'Held Up to the Glass', giver: 'sill', after: ['it_adds_up', 'his_hand_closed'], minLevel: 39, weight: 1.6,
    text: 'You say that he has a paper in his hand, and he hides it. I know what paper that is. I have the other half.\n\nThen he knows! He has always known. He has stood there for nine hundred years, and he has not told them that it was his.\n\nI have written it out large. "Do you still want the snow? Please say." I cannot take it to him. But you say that there is a child who has finished his supper. There is a low window, at the west end of the skylights. Hold this up against the glass. He can read? He is a boy with a collar, he can read.\n\nI will wait here. I have told them not to send tonight\'s until I hear.',
    wait: 'I have a bowlful here that was to go tonight. It does not know what to do with itself.',
    done: 'It was in the basket? With the plates?\n\n"Enough. Thank you. It was very beautiful. She saw it."\n\nThat is his hand. That is the same hand. He has written it on the back of ours, he has had to unfold it, look at the creases! And then he must have stood there with nothing in his hand.\n\n"She saw it."\n\nHe has said more than he needed to. One word would have done, for the firm. Nine Inches, ring the bell. Ring it. We have had a customer.',
    goals: [use('the_window', 1, 'The question held up to the glass', 'skylights'), kill(['footman', 'court_fiddle', 'lady_in_waiting'], 7, 'Footmen and fiddles got past', 'skylights')], pay: { gear: ['trinket', 'head', 'feet'] },
  },
};

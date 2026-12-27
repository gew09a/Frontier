import { explore, find, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of the Cinderlands that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  two_rounds_each: {
    level: 43, name: 'Two Rounds Each', giver: 'bethan', after: ['shoes'], minLevel: 40, weight: 1.5,
    text: 'I used to do the sandwiches for Waving Point. You can see a ship from there for an hour and ten minutes, so it was two rounds each, and one for the walk home.\n\nNobody\'s ordered any for years. They still go, people. But they don\'t get waved at. They pack at night and they creep off, as if they\'d stolen something. My sister went like that. I\'d got squash and dripping all done up in a cloth.\n\nThere\'s a ship at noon. I know that it\'s daft. But would you go and stand where they can see you, and wave? There\'s kites, and they\'re after the sandwiches. Here.',
    wait: 'East, past the Quay. The whole arm. Not just the hand.',
    done: 'Did they see you? Did anybody do it back?\n\nOne. At the end of the rail, with something white. How long for?\n\nRight round the headland. Yes.\n\nI\'m going to shut on Thursdays. I\'ll do a basket, and whoever likes can come, and we\'ll stand up there, and we\'ll wave at all of them. It doesn\'t have to be somebody you know. I\'d always thought that it did.',
    goals: [explore('waving_point', 'Somebody waved'), kill(['ash_kite', 'cinder_hound'], 6, 'Kites and dogs, off the food', 'waving_point')], pay: { gear: ['back', 'hands', 'neck'], goods: { acre_squash: 3 } },
  },
  back_soon: {
    level: 44, name: 'Please Water, Back Soon', giver: 'juniper', after: ['cards'], minLevel: 41, weight: 1.5,
    text: 'There\'s an allotment, dear. Out in all that! Beans, in rows, and a hat on a stick, and a card. "Please water. Back soon."\n\nI go by it with my windows twice a month, over to the northeast. So I water them. I\'ve done it for three years. I don\'t know who he is. I know that he likes his string tied double.\n\nAnd now I\'ve done my ankle. I\'ve got to sit here, and I can\'t stop thinking about those beans. Would you take the can? There\'s rams that get in. And if he should be there, don\'t say anything about the second row. I had to guess.',
    wait: 'At the root, dear. Not on the leaf. You\'d not like it on your leaf.',
    done: 'There\'s a new card? Read it to me, I haven\'t my glasses.\n\n"Thank you. The second row was better than mine."\n\nWell! Three years, and I\'ve never seen so much as the back of him. He\'ll have been standing behind something, then, too shy to come out.\n\nThat\'s his own hat on that stick, you know. He won\'t have another. I\'ll take him one, when I\'m up. I\'ll leave it on the fence, and I shan\'t look round.',
    goals: [explore('allotment', 'The beans, watered'), kill('soot_ram', 6, 'Rams, out of the beans', 'allotment')], pay: { gear: ['feet', 'waist', 'offhand'] },
  },
  is_that_strong: {
    level: 41, name: 'Is That Strong?', giver: 'ox', after: ['strongest'], minLevel: 40, weight: 1.5,
    text: 'There\'s a cart stuck! Up to the axle! It\'s out northwest, past where the road man is. Hamo said so. Ox could do it. Ox would put his shoulder just there, and go hnngh.\n\nOx isn\'t allowed past the gate. It\'s nothing to do with being strong. It\'s because of dinner.\n\nSo you\'ve got to be Ox. You\'ve got to bend your knees. And there\'s a man with no eyebrows, out west, who got out of the big place, all by himself. Out of the Kiln! Nobody gets out of there! Ask him how strong you\'ve got to be. Ox wants it for advice.',
    wait: 'Not with your back. With your legs. And you\'ve got to do the noise.',
    done: 'Hnngh! And it came out? What did it sound like? Like a KISS? Urgh!\n\nAnd the horse was asleep the whole time. Ox would\'ve noticed that. Ox would\'ve shouted.\n\nSo the man with no eyebrows didn\'t lift anything? He just walked? He went out with the slag, and nobody looked at him, and he kept on walking?\n\nIs that strong?\n\nOx is going to have to think about that. Ox thinks that it might be. But you couldn\'t put it on a poster.',
    goals: [find('mired_1', 'The cart, and hnngh'), find('deserter_1', 'The man with no eyebrows')], pay: { gear: ['legs', 'shoulders', 'waist'] },
  },
  was_right: {
    level: 43, name: 'Not Dead, Was Right', giver: 'ruta', after: ['captain'], minLevel: 40, weight: 1.6,
    text: 'There\'s a list of us, on a slab. Three hundred and twelve. I\'m not on it now. I did that myself, with a chisel. I\'d only been out for eggs.\n\nAnd I\'ve been down it again, every name. There\'s one that I can\'t make fit. Peter Lamb. He\'d a boat. He said for a month that she was going to come down, and everybody had a laugh, and he said, "Well, I\'m off on Thursday." It came down the Tuesday after.\n\nIf he went, he\'s not dead. There\'s a boat on her side, over on the coast, with the name off. And there\'s a nest up there that takes rings. He\'d a ring.',
    wait: 'He\'d big hands. He used to say, "You\'ll see." It got on people\'s nerves.',
    done: 'Scraped off. And not by a rock.\n\nSo he did get away. And then he turned round and came back for us. He got as far as that beach, and he looked up the road, and there wasn\'t anything there.\n\nAnd he\'d said so. He\'d told everybody. You\'d not want to be the one who was right.\n\nHe\'ll have gone somewhere, and told them that he\'s staying with friends.\n\nI\'m going up there with the chisel on Sunday. "Not dead. Was right." He can come and tell me off for the spelling.',
    goals: [find('wreck_1', 'The boat with its name off'), find('eyrie_2', 'The nest that takes rings')], pay: { gear: ['ring', 'wrists', 'neck'] },
  },
  thirty_nine: {
    level: 45, name: 'Thirty-Nine Chimneys', giver: 'gwenda', after: ['good_ash'], minLevel: 42, weight: 1.6,
    text: 'I count chimneys. It\'s only habit. There\'s forty over there, behind the wall, at the Kiln. They\'ve not gone out since they were lit. And on Monday there\'s thirty-nine!\n\nThey don\'t go out by themselves. I\'m a sweep, I ought to know. If a fire\'s looked after it goes on until somebody stops it. So somebody stopped it.\n\nThere\'s paper been blowing over, off the night shift, down to the southeast. And there\'s a stone out that way, for a forge man, and a great big set of ribs. I\'d like to know if it\'s all the same fellow. I\'d like to know his name! You can\'t say "well done" to a chimney.',
    wait: 'Look for a neat hand. They\'re neat, forge men. It\'s all rivets.',
    done: '"I asked what the four hundred are for. The foreman said, Small ones."\n\nRight.\n\nAnd then he got up, and he fetched a bucket.\n\nThere\'s no name on it? Nor on the stone? "He could make anything. He would not." So that\'s two of them, then. There\'s one who wouldn\'t, and there\'s one who did, and then he stopped.\n\nI\'ve told the lads. We had our hats off, all along the ridge, toward the gap. Nat says you can see a star through it.',
    goals: [find('page_1', 'The first report'), find('bones_1', 'The great big ribs'), find('grave_2', 'The forge man\'s stone'), find('page_5', 'The last sum he did')], pay: { gear: ['head', 'chest', 'offhand'] },
  },
  thursday_boat: {
    level: 44, name: 'The Thursday Boat', giver: 'edda', after: ['supper'], minLevel: 41, weight: 1.5,
    text: 'One up, two up. I\'ve a customer that I can\'t make out. She\'s got a hut, out on the northeast point, all by herself. And every spring she has forty foot of rope off me, and it\'s to tie herself on with. "So that I don\'t get carried away," she says. "When I wave."\n\nHer man\'s on the Thursday boat, she says. There\'s no Thursday boat! There\'s no water, out there! There\'s steam!\n\nIt\'s time for her rope, and I\'ve not seen her. Would you take it up? And there\'s a yellow vent on the way. Get me a bit of that, it keeps the moth out. I\'m not worried. It\'s only that it\'s a Friday.',
    wait: 'Mrs. Gullwright. She\'ll ask if you\'ve seen a flag. Just say that you weren\'t looking.',
    done: 'She\'s all right? And you stood there with her? On the edge?\n\nAnd something waved?\n\nYou\'re not having me on. From side to side, like that. In the steam. Like somebody who\'s been at it for years, and his arm\'s tired.\n\nI\'m not going to think about that. I\'ve got ladders to do.\n\nI\'ll take it up to her myself, next year. I\'ll take eighty foot. It comes cheaper by the eighty. And then there\'d be enough for two to tie on.',
    goals: [find('ore_1', 'A bit of the yellow vent'), find('hermit_2', 'Mrs. Gullwright\'s rope')], pay: { gear: ['waist', 'hands', 'ring'] },
  },
};

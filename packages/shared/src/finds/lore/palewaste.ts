import { aura, coins, foes, gear, heal, lore, may, reveal, text } from '../write.ts';

/** The Pale Waste: a kingdom under the ice which has not been told that it is over. The Host digs it up for the bone. */
export const PALEWASTE_FINDS = lore({
  region: 'palewaste',
  boons: ['blessed_long', 'barkskin', 'might'],
  sets: [
    {
      id: 'palewaste_etiquette', name: 'At Table With the King', kind: 'page',
      blurb: 'It is a book of manners, for young persons who were to be presented at court. The court is still sitting. The pages have come up through the ice one at a time.',
      parts: [
        '"One does not sit before the King sits. The King has not sat down since the snow began. One stands."',
        '"One does not remark that the soup is cold."',
        '"One does not begin before the King begins. If one\'s neighbour should fall forward, one does not notice. One passes the salt round him."',
        '"One does not ask what the time is. It is dinner."',
        '"One does not look at the empty chair. It is not empty. She is late."',
        '"If one should be the last still able to leave, one folds one\'s napkin, bows to the King, and goes out backwards, and does not run until one has shut the door."',
      ],
      whole: 'There is a napkin in the back of the cover. It has been folded into a small boat. Somebody did shut the door, then, and had the time to do that.',
      gives: [coins(1.8), gear('rare', 'chest')],
    },
    {
      id: 'palewaste_miles', name: 'Milestones of the King\'s Road', kind: 'stone',
      blurb: 'The road is forty feet down. The Host has had a shaft dug to every milestone, to see whether there was gold in it, and has thrown the stones out on the snow.',
      parts: [
        '"TO THE CITY, NINE MILES. Good cheer, traveller."',
        '"TO THE CITY, SEVEN MILES. Mind the ice."',
        '"TO THE CITY, FIVE MILES. The inn is shut. We are sorry about that."',
        '"TO THE CITY, THREE MILES. Turn round, if you still can. The mason."',
        '"TO THE CITY." There is no number. Somebody has scratched in the ice on it with a nail: "I live here. Where was I to turn round to?"',
      ],
      whole: 'It is quite still. A long way below your feet you can hear, very faintly, plates.',
      gives: [coins(1.4), gear('rare', 'feet')],
    },
  ],
  yields: {
    herb: [{ id: 'ghostlichen', name: 'Ghost Lichen', desc: 'It grows a finger\'s breadth in a hundred years. You have just had two centuries off it.', worth: 136 }, { id: 'coldrose', name: 'Rime Rose', desc: 'It is only frost. But it has a smell.', worth: 142 }],
    ore: [{ id: 'kingsglass', name: 'King\'s Glass', desc: 'Ice so old that it has forgotten how one melts.', worth: 162 }, { id: 'coffinsilver', name: 'Coffin Silver', desc: 'Handles, mostly.', worth: 170 }],
    fishing: [{ id: 'blindhalibut', name: 'Blind Halibut', desc: 'It has got no eyes. It has never been told that it is dark.', worth: 66, eat: 0.85 }],
    bees: { id: 'tombhoney', name: 'Tomb Honey', desc: 'Nine hundred years old, and not a thing wrong with it. The bees are in there too.', worth: 106, eat: 0.85 },
    fruit: [{ id: 'iceapple', name: 'Glass Apples', desc: 'They have been hanging on the tree since the evening it began. They taste of that afternoon.', worth: 54, eat: 0.75 }],
  },
  beasts: {
    lord_chamberlain: { name: 'The Lord Chamberlain', title: 'You Are Not on the List', kind: 'caster', level: 40, body: 'wight', scale: 1.3, tint: ['#a9c4d8', 0.45], abilities: ['e_dread_bolt', 'e_frost_ring', 'e_grave_grasp'], school: 'frost', trophy: { name: 'The Guest List', desc: 'Four hundred names, all of them crossed off as "present".' } },
    kings_hound: { name: 'The King\'s Best Hound', title: 'Still Fetching', kind: 'swift', level: 42, body: 'snow_wolf', scale: 1.5, tint: ['#8fb0c8', 0.55], abilities: ['e_pounce', 'e_frost_ring', 'e_rend'], school: 'frost', trophy: { name: 'A Ball, Very Old', desc: 'He had kept it in his mouth the whole time. He put it down in front of you at the end.' } },
  },
  texts: {
    wagon: [
      text('Bone Wagon', { says: 'It is stacked as one stacks firewood: long ones, short ones, round ones on top. There is an invoice. "Bone, sorted, for glue." You unload it. It takes the rest of the light. Nobody pays you, and there is money under the seat.' }),
      text('Wagon of Shovels', { says: 'They had sent four hundred shovels, and forty men. They thought that the men would last longer. There is a shovel standing upright in the snow for each of them, in a very straight row, and one more, a little apart, for whoever it was that put up the others.' }),
    ],
    courier: [text('Courier Who Was Received', { says: 'He had come with a letter for the commander, and took a wrong door in the ice. He is sitting very upright. Somebody has put a napkin round his neck. The letter has been opened, and there is an answer on the back, in an old-fashioned hand: "His Majesty regrets."', gives: [coins(0.65), reveal(3, 1300)] })],
    hollow: [text('Ballroom Ceiling', { says: 'You have come down through a crack, and are standing on a chandelier. Under the ice below you they are all still there, with one arm up. You move along it very quietly, and take what has been hung on the candle arms: gloves, a fan, a purse.', gives: [coins(0.6), gear('uncommon')] })],
    cellar: [text('The Baker\'s', { says: 'It was a shop. The bread is in the window and it is as hard as the window. Under the counter is the slate, with who owed what. The King is on it, for eleven buns. Somebody has been down since, and has paid for the buns.', gives: [coins(0.8)] })],
    perch: [text('Top of the Bell Tower', { says: 'It comes up to your knee. The rest of it is down there. One can put one\'s hand in at the window and touch the bell, and somebody has used it as a cupboard, because nobody rings it. You take out what is in there without a sound.', gives: [gear('uncommon'), coins(0.45)] })],
    view: [
      text('Over the Shelf', { says: 'Out there it stops, and there is a green line, and then the sea, quite black. A piece the size of a town comes off as you are watching. It is about as loud as somebody shutting a book in the next room.' }),
      text('Streets Under the Ice', { says: 'When the sun is low you can see them from here: a square, a fountain, two rows of trees, and people. You find yourself looking for a street with somewhere to stay in it. You mark it down instead.' }),
    ],
    shrine: [
      text('The Late Queen\'s Lamp', { says: 'She was late, they say, on the evening when it began. She was out on the road. There is a lamp in the snow here, and it is burning, with nobody near it. It is standing where one would put it for somebody who was late.' }),
      text('A Hand, Held Out', { says: 'It comes up out of the ice as far as the wrist. It is of marble, one is nearly sure of that. People shake it as they go by. It has become quite warm.' }),
    ],
    spring: [text('The One Warm Place', { says: 'Nobody knows why. It is as big as a room, and there is grass in it, and a chair. You sit down. You hear somebody humming, in the next room, as people do when they are laying a table.' })],
    notice: [text('Invitation', {
      text: '"The pleasure of your company is requested. Dinner. Tonight." It has been nailed to a post, by the feel of it about nine hundred years ago, and the ink is wet.',
      choices: [
        may('Decline, with thanks', 'You write it underneath, as nicely as you can. The ink goes in. After a moment there comes up, in the other hand: "Another time, then." There is something behind the board, for your trouble.', [coins(0.6), aura('blessed_long')]),
        may('Accept', 'You have barely written it. They come up out of the snow, four footmen, one at each corner, with their gloves on, to show you to your place.', [foes(['@dead', '@dead', '@dead'], [coins(0.8), gear('uncommon')], 'Under the last of them there is a card, with your name on it, and a number: four hundred and one.')]),
      ],
    })],
    hermit: [
      text('She Was Late', {
        text: '"I had stopped to look at the snow," she says. "I had never seen any. I thought, they will not start without me." She has good shoes on, for dancing. You can see the ice through her, but only if you are rude. "Is there a light on, down there?"',
        who: { name: 'A Lady', title: 'Expected at Dinner', look: 'folk_scholar' },
        choices: [may('Say that there is one', '"Then I am not very late," she says. She gives you her other glove, because her hands are quite warm now. You see her go, across the ice, not fast, putting her hair up.', [gear('uncommon'), aura('blessed_long')]), may('Stay and look at the snow with her', '"It is lovely, is it not?" she says. "One forgets everything else." You look at it. It is. When you turn round, there is just a pair of footprints, and they are quite small, and there is something in the left one.', [coins(0.6)])],
      }),
      text('The Man Who Reads to Them', {
        text: '"They have only the one book down there," he says, "and it is about forks." He is lying on his stomach on the ice with a lamp, reading aloud, straight down. He has got to chapter nine. "They like the sailor. When I stop, they knock."',
        who: { name: 'Wendell Oaks', title: 'He Has Got to Chapter Nine', look: 'folk_monk' },
        choices: [may('Read for a while', 'You do the sailor. You do him with a voice. When you have come to the end of the chapter there is a pause, and then, from below, all together, four hundred pairs of gloves.', [aura('blessed_long'), heal], { again: 30, open: true }), may('Ask what they say', 'He puts his ear down. "They say, mind the third step," he says. "And there is a purse behind the clock. And they would like to know how it ends." He knows how it ends. He does not want to tell them.', [coins(0.7)])],
      }),
    ],
    deserter: [text('Digger Who Stopped', {
      text: '"I got down to a window," he says. "I rubbed it with my sleeve. There was a boy on the other side, about so high, with his nose on the glass. He had been looking out." He has thrown his shovel a long way off. "I breathed on it," he says, "and he drew a horse."',
      who: { name: 'Digger Sorrel', title: 'It Was a Good Horse', look: 'folk_miner' },
      choices: [may('Buy what he had dug up before that', '"Take it," he says. "Give me something for it, so that it is a sale. I cannot take it back down, I would have to look at him."', [gear('uncommon')], { costs: { coins: 0.6 } }), may('Ask him to draw you the horse', 'He draws it on the back of a pay slip. It has five legs. On the other side, he says, is where the other shafts are. He fills them in, at night. There are a lot of them, and he has only got his hands.', [reveal(5, 1500), aura('blessed_long')])],
    })],
    quarrel: [text('Precedence', {
      text: 'There are two of them, and one hole in the ice with a ladder in it, and they have been standing in front of it since the kingdom ended. "After you," says the Duke. "After YOU," says the other Duke. There is a goat with them. It has been dead as long as they have and is just as bored.',
      who: { name: 'The Elder Duke', title: 'By Eleven Minutes', look: 'folk_reeve' },
      choices: [
        may('By age', '"Eleven minutes," says the Elder Duke, and bows, and goes down. "He never could wait," says the Younger to you, wiping his eye. He gives you what he had meant to tip the footman.', [coins(0.6)]),
        may('Both together', 'It is not a wide ladder. You hear them all the way down: "Your elbow." "YOUR elbow." You have not often heard two people so happy. The hat that has been left up here is full of money.', [coins(0.7)]),
        may('The goat first', 'They look at each other. "It does have a title," says the Elder. "From our grandfather," says the Younger. It goes down like a bishop.', [coins(0.55), aura('blessed_long')]),
      ],
      after: 'There is nobody at the ladder now. From below there comes the sound of a chair being pulled out.',
    })],
    riddle: [text('The Footman', {
      text: 'He is standing by a door, and there is no wall. He has frost on his eyebrows. "One must ask," he says, "I am so sorry. It is only a form."\n\n"Everybody comes to me in the end, and nobody hurries. I set a place for kings, and for their cooks, and I have never sent a bill."',
      choices: [
        may('Death', '"Not tonight, though," he says at once, and he looks you over, and I would say that he is relieved. He gives you back your coat. You had not been wearing one. There is something in the pocket.', [coins(0.75), gear('uncommon')]),
        may('The King', '"He sends bills," says the footman.', [coins(0.2)]),
        may('Dinner', 'He consults his list. "So it is," he says, "but they do hurry for that."', [coins(0.2)]),
      ],
      after: '"We have your name," he says. "There is no hurry whatever."',
    })],
    grave: [text('Digger, Twentieth Company', { text: 'It is a shovel, and a bit of board. "HE ASKED IF WE COULD GO HOME. HE WAS TOLD: PRESENTLY." The date is six years ago.', kin: { who: 'gloamwood:elke', word: 'Presently. Yes. That is what they always said, and he used to do it for us, at table, with the voice. "Presently!" The children fell off their chairs.\n\nI plant things in the dark, and they tell me that they will not come up. I say: presently. I did not know that I had that from him until you stood there and said it.\n\nTake this. And if you go by there again, put a turnip on it. He could not bear flowers.' } })],
    idol: [text('A Throne, Out of Doors', {
      text: 'It has come up through the ice all by itself, and it is quite empty, and round it in the snow there are knee prints. There is a cushion on it, and on the cushion a plate, and on the plate there is money.',
      choices: [
        may('Kneel, and add to it', 'You hear, right by your ear, somebody say something pleasant about you to somebody else.', [aura('blessed_long')], { costs: { coins: 0.25 }, again: 60 }),
        may('Sit down on it', 'It fits rather well. For as long as you sit there you know the name of every single person under the ice. Then you get up, very quickly, and you have only kept the one.', [gear('uncommon'), aura('shaken')]),
        may('Take the plate', '"One does not," says somebody. You hear chairs.', [coins(1), foes(['@dead', '@dead'], [coins(0.4)], 'You have got the plate. It is a very fine one. It has always just been washed.')]),
      ],
    })],
    beast: [text('The Lord Chamberlain', { foe: 'palewaste:f_lord_chamberlain', says: 'He strikes the ice three times with his staff, and announces himself, and goes. He had been turning people away from that door for nine hundred years. The coats that they left with him are all here.', gives: [gear('rare'), coins(0.55)] }), text('The King\'s Best Hound', { foe: 'palewaste:f_kings_hound', says: 'He puts something down at your feet, and looks at you, and then at it, and then at you. You throw it. He goes after it, over the ice, a long way, until you cannot see him any more. In the snow where he had been lying is everything else that he had fetched.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Grave Keeper in a Cage', { who: { name: 'Grave Keeper', title: 'In a Cage', look: 'folk_monk' }, says: '"They had no idea whom they were digging up," he says. "I told them the names. All of them, every time, one after another, until they put me in here." He is hoarse. He has got one more in his hand, on a brass plate, and says it to you, and then he can stop.', gives: [coins(0.7), reveal(3, 1200)] })],
    bones: [text('Whale, on Dry Land', { says: 'The sea must have been here, or else the whale had wished to be presented. There is a sash round it, blue, with a star. You take a tooth, and you straighten the sash.', gives: [coins(0.6)] })],
  },
});

import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** Jadewater: it rains, and everything belongs to whoever is minding it. The Host has sent eleven inspectors to have that stopped. */
export const JADEWATER_FINDS = lore({
  region: 'jadewater',
  boons: ['swiftness', 'barkskin', 'blessed_long', 'rested'],
  sets: [
    {
      id: 'jadewater_shop', name: 'While You Were Out', kind: 'page',
      blurb: 'Somebody in Verdance was asked to mind a shop for ten minutes. These were on the counter, for the owner, held down with a stone. The rain got them, one after the other.',
      parts: [
        'Dear Mr. Pell, a lady came for string. I said that you would be back in ten minutes. She has taken the string and left a fish. I have put the fish in the drawer for string.',
        'Dear Mr. Pell, it is Thursday. I have sold a hat. I did not know what they cost, so I asked him what he would like to pay for it, and he cried a little, and told me about his wife. I hope that is all right.',
        'Dear Mr. Pell, the ground floor has gone under. I have moved you up a floor. There was a tenant there, and he says that he does not mind, and could he have some string.',
        'Dear Mr. Pell, I have had to order more hats. I signed for you. I have been getting rather good at your signature. I think that it leans more to the left since you have been away.',
        'Dear Mr. Pell, a man came today and asked for the owner, and I said, "Speaking." It was out before I knew. I have gone hot and cold about it all afternoon. He only wanted string.',
        'Dear Mr. Pell, somebody has been standing across the street, in the rain, for an hour, with a bag, looking at the sign. I know who it is. He has seen the hats. He has just taken off his own, and put it on again, and gone away. He was smiling. I have left the lamp on, all the same.',
      ],
      whole: 'There is no shop in Verdance called Pell\'s. There is one called Ten Minutes. They have very good hats, and one can pay in fish.',
      gives: [coins(1.5), gear('rare', 'head')],
    },
    {
      id: 'jadewater_rainstones', name: 'Rain, Lent', kind: 'stone',
      blurb: 'Two countries had one rain between them. These stones say who had it, and for how long, and where somebody forgot to bring it back.',
      parts: [
        '"FROM THE DRY SIDE, ONE SEASON OF RAIN, ON LOAN. In good condition. To be watered daily. (That is a joke.)"',
        '"RECEIVED WITH THANKS. It is very wet. We had not known that it would be so wet."',
        '"THEY HAVE NOT COME FOR IT. It is getting into the beans. We have written."',
        '"NO ANSWER. We have grown rather fond of it. The children have a name for every kind. There are forty kinds."',
        '"IF THEY COME: say that we have taken good care of it. Say that it is not here. Say that it was like this when we found it."',
      ],
      whole: 'It is raining on all five of them. You stand there with your hat in your hand and it runs down your neck. Kind number seventeen, by the feel of it.',
      gives: [coins(1.2), gear('rare', 'back')],
    },
  ],
  yields: {
    herb: [{ id: 'sleepleaf', name: 'Sleepleaf', desc: 'Eleven people have found out what it does. They are doing well, thank you, and have not woken up.', worth: 100 }, { id: 'rainorchid', name: 'Rain Orchid', desc: 'It holds exactly one cup. Somebody drinks it at night.', worth: 108 }],
    ore: [{ id: 'jade', name: 'River Jade', desc: 'Green, cool, and a little bit warm on the side that was looking at you.', worth: 126 }, { id: 'bellbronze', name: 'Bell Bronze', desc: 'If one drops it, somebody two valleys away looks up.', worth: 114 }],
    fishing: [{ id: 'lungfish', name: 'Walking Fish', desc: 'It was on its way somewhere. It had a very determined look.', worth: 50, eat: 0.75 }, { id: 'lanternfish', name: 'Lampfish', desc: 'One can read by it. One feels bad about eating it, but not very.', worth: 54, eat: 0.8 }],
    bees: { id: 'fighoney', name: 'Fig Honey', desc: 'It does not set. Nothing does, here.', worth: 78, eat: 0.8 },
    fruit: [{ id: 'mango', name: 'Wild Mango', desc: 'There is no way of eating one with dignity. That is why people here go off by themselves.', worth: 40, eat: 0.7 }, { id: 'breadnut', name: 'Breadnuts', desc: 'It is not bread and it is not a nut. It means well.', worth: 36, eat: 0.65 }],
  },
  beasts: {
    second_uncle: { name: 'Second Uncle', title: 'He Has Views', kind: 'brute', level: 29, body: 'giant_ape', scale: 1.35, tint: ['#c96f35', 0.4], abilities: ['e_hurl_rock', 'e_ground_slam', 'e_rally'], trophy: { name: 'Second Uncle\'s Umbrella', desc: 'One large leaf, neatly trimmed. He had been keeping it folded.' } },
    the_hem: { name: 'The Hem', title: 'It Goes All the Way Round', kind: 'swift', level: 31, body: 'serpent_giant', scale: 1.6, tint: ['#2f9a7a', 0.4], abilities: ['e_venom_spray', 'e_sweep_round', 'e_lunge'], school: 'nature', trophy: { name: 'A Yard of the Hem', desc: 'Green, with gold, and not one seam. Somebody will want it for a wedding.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Umbrellas', { says: 'The Host has sent nine hundred umbrellas, black, for the use of inspectors. Every one has been opened, by the wind, and has got away. They are in the trees, from here to the river, like bats. What did not get away is the cash box.' }),
      text('Inspector\'s Wagon', { says: 'He was sent to find out who owns what. There is a very long form. On the first page he has got as far as "Wagon", and under "Owner" there are nine names, in nine different inks, and all of them say that they are only minding it.' }),
    ],
    courier: [text('Courier, Softened', { says: 'It says "Keep Dry" on his satchel. He has done what he could: he has put it on his head, and then his hat over it, and then his coat. Inside, it is quite dry. It is an order to report on the weather.', gives: [coins(0.5), reveal(3, 1200)] })],
    wreck: [text('Half a Ferry', { says: 'She used to go across. The river moved, and now there is nothing on the one side to go to, and there is no water on the other. The fare box is full. People went on paying, for some time, just to sit in her.', gives: [coins(0.7)] })],
    hollow: [text('A Drain With Steps', { says: 'The people who built it thought of everything, including where one would put down one\'s things while one was seeing to the drain. There is a shelf. On the shelf are somebody\'s things.', gives: [coins(0.35), gear('uncommon')] })],
    bones: [text('Somebody\'s Great-Grandmother', { says: 'A serpent as long as a street, or what is left when two hundred years of rain have been through her. Orchids grow in her in the right order, large to small. You take a scale. It comes off as if it had been waiting for you to ask.', gives: [coins(0.5)] })],
    view: [
      text('Above the Leaves', { says: 'There is a top to it. One had stopped believing that. The jungle steams away to the sea in every kind of green, and eleven black umbrellas are going round over it, slowly, in the warm air.' }),
      text('The Dry Spot', { says: 'By some accident of the rock there is one place, the size of a chair, where it does not rain. People come a long way to sit in it. One is asked not to stay for more than ten minutes, and to leave it dry.' }),
    ],
    shrine: [
      text('The Lent Lamp', { says: 'There is a label tied to it: "Belongs to the Temple. Being looked after." The label has been written anew by eleven different people. You fill it up, and tie a better knot.' }),
      text('The Ape\'s Chapel', { says: 'Somebody with large hands has arranged the stones, and put a mango in front. It is a different mango every day. Whoever it is for has not been seen to complain.' }),
    ],
    spring: [text('The Dry Water', { says: 'It comes out of the rock, and people here say that it is the only water in all the country that did not fall on anybody first. It tastes of nothing at all. You had forgotten what that is like.' })],
    notice: [text('Declaration of Ownership', {
      text: '"BY ORDER. Everything has an owner. Persons in possession of things that belong to somebody else are to hand them in." Under it, in a heap, is all that has been handed in so far: nine orders like this one.',
      choices: [
        may('Hand this one in as well', 'You put it with the others. Somebody has been putting a coin with each, for storage. You are only minding it, but you take over the storage.', [coins(0.45)]),
        may('Mind the post for ten minutes', 'It turns out that that is all it takes. Two men come and ask you, very respectfully, whether you would let them put up another one. You are the owner. You say no.', [foes(['@man', '@man'], [coins(0.55)], 'You are still the owner. It is not much of a post, but one gets attached.')]),
      ],
    })],
    hermit: [
      text('She Is Holding a Rope', {
        text: '"Would you hold this for a moment?" she says, and then she looks at the rope, and at you, and does not give it to you after all. "No," she says. "Somebody said that to me." The rope goes up into the leaves. "I have never dared to look what is on the other end."',
        who: { name: 'Fifth of Ropes', title: 'Only for a Moment', look: 'folk_farmwife' },
        choices: [may('Hold it, while she eats', 'She has not had both hands free for nine years. She eats two bowls and does her hair. Then she takes it back, quite firmly. "It is mine, you know," she says, surprised. She pays you for the time.', [coins(0.6)], { costs: { goods: { stew: 1 } }, note: 'A stew' }), may('Follow the rope, and look', 'You climb up for a good while. On the other end there is a man, holding a rope. "Is she still there?" he says. When you come down you tell her that it is tied to something solid.', [gear('uncommon'), aura('rested')])],
      }),
      text('The Sleeper\'s Brother', {
        text: 'He is sitting next to somebody who is asleep in the moss, with a bell in his hand. "If I nod off, I am to ring it," he says. "I have been thinking about that. There is something the matter with it." He yawns, and you yawn.',
        who: { name: 'Amos Wake', title: 'Wide Awake', look: 'folk_trapper' },
        choices: [may('Take a watch', 'He is asleep before he has finished thanking you. You ring the bell at sunset, and he sits up, and is a new man. "I dreamt where everything was," he says.', [reveal(6, 1400)]), may('Leave him your strongest draught', '"She will be so pleased," he says, "when she can tell me to go to bed." He gives you what they had with them. "We were going to a wedding," he says.', [gear('uncommon')], { costs: { goods: { potion: 2 } }, note: 'Two draughts' })],
      }),
    ],
    deserter: [text('Inspector, Eleventh', {
      text: '"I am the eleventh," he says. "I was sent to find out what had become of the ten." There is a hammock, and nine more behind it. "They are all quite well. We have worked out that if one does not report, they send somebody with fresh coffee."',
      who: { name: 'Inspector Lumm', title: 'Eleventh of Eleven', look: 'folk_corporal' },
      choices: [may('Buy something out of the baggage', '"Ten sets of everything," he says, "and one shirt between us."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('A bag of coffee', '"There is always another inspector," he says.', [aura('swiftness')], { costs: { copper: 120 }, again: 25, open: true }), may('Read the reports', 'There are ten of them, and they have not been sent. They are by a long way the best thing that has been written about this country.', [reveal(6, 1500)])],
    })],
    quarrel: [text('Who Is Minding the Goat', {
      text: 'He was asked to mind the goat. He asked her to mind it for a moment. She asked a boy, and the boy has gone home. That was in spring. "She is not mine," says the one. "She is certainly not mine," says the other. The goat has had two kids since then. Nobody has mentioned the kids.',
      who: { name: 'Third of Baskets', title: 'It Is Not Her Goat', look: 'folk_farmwife' },
      choices: [
        may('Then it is his goat', '"Oh no," he says. But his hand is on her neck, and it has been there for some time. He pays you, and says that he will only keep her until somebody comes.', [coins(0.45)]),
        may('Then it is her goat', '"I would have to have a fence," she says at once, and looks at the ground, and you can see that she has had the fence worked out since the summer.', [coins(0.45)]),
        may('Take the goat', 'You put your hand out. They are both in front of her before you have finished. It is quiet for a bit. "A kid each," he says. "And her on alternate days," she says.', [coins(0.4), reveal(3, 1000)]),
      ],
      after: 'There is a fence with two gates in it.',
    })],
    riddle: [text('The Face in the Fig', {
      text: 'The tree has eaten the temple, and has left the face for last. It opens its mouth, and rain runs out, and after the rain:\n\n"I am given to you and everybody else uses me more than you do. You cannot leave me at home. You will be known by me when you are gone. What am I?"',
      choices: [
        may('Your name', '"And may I have it?" says the face. You tell it. It says it over, twice, to be sure, and gives you something in return, for safe keeping.', [coins(0.75), gear('uncommon')]),
        may('Your umbrella', '"One can leave that anywhere," says the face. "One always does."', [coins(0.15)]),
        may('Your debts', '"Not here," says the face. "Here one is only minding them."', [coins(0.15)]),
      ],
      after: 'It says your name again as you go by. It has got it right.',
    })],
    snare: [text('Pit With Spikes', {
      text: 'Somebody has dug it for tigers. There are no tigers here. There is an inspector in it, between the spikes, standing very upright, with his umbrella up.',
      choices: [
        may('Pull him out by the umbrella', '"I shall have to put this in my report," he says. Then he looks round at it all, the leaves, the light, the rain, you. "No," he says. "I shan\'t." He leaves you the umbrella money.', [coins(0.5)]),
        may('Ask who owns the pit', 'He looks down at the form. He looks up at you. It dawns on him. "I do," he says slowly. "I am in possession of it." You have never seen anybody so pleased. He tells you where the others are.', [coins(0.35), reveal(3, 1000)]),
      ],
    })],
    grave: [
      text('Diver\'s Stone', { text: '"SHE WENT DOWN FOR THE NINTH." There are nine pearls set into it, badly. Nobody has touched them, and there is an ape sitting next to it with a stick to see to that.', kin: { who: 'jadewater:lew', word: 'Did the ape let you read it? Then you are all right. He bit me.\n\nShe always said, one more. I was in the boat with the rope. She gave it two pulls, and that means, I have got something. Not three. Three is, pull me up. So I waited. I have gone over that a good deal.\n\nThere were nine in her hand. Here. She would have had a word for you, for coming all this way in the wet.' } }),
      text('The Late Tenant', { text: '"GROUND FLOOR." That is all it says, and there is a foot of water over it. One reads it by leaning over the side of the bank.', kin: { who: 'jadewater:jossel', word: 'You have been to see old Birch! He would not move up. I raise houses, that is all I do, I said to him, Birch, let me give you a floor. He said, I have paid for this one.\n\nI put the stone there myself. I thought, he would not want to be on higher ground than he had paid for. Every year I go and move it up a bit, and I tell him it is subsidence. Take this, it was in his attic. He never knew he had one.' } }),
    ],
    idol: [text('The Lost Property', {
      text: 'It is a serpent, coiled, in green stone. In the middle of the coils is a dry place, and that is where people here put whatever they have found. It is full. Nobody has ever come to ask for any of it.',
      choices: [
        may('Put in something you have found', 'You have found a good deal lately. The coils are warm. Afterwards the rain falls next to you.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Ask for something back', 'You say that it was yours. You describe it. You even have a story to go with it.', [luck([1, 'Nothing objects. It fits. You very nearly believe it yourself.', gear('uncommon')], [1, 'The coils have closed a little. You leave your story there, and some of your sleeve.', hurt(0.35), coins(0.3)])], { note: 'It is listening' }),
      ],
    })],
    beast: [text('Second Uncle', { foe: 'jadewater:f_second_uncle', says: 'From the trees all round comes a long, low hoot, and it does not sound sad. It sounds like people who have had to listen to him at dinner. He had a cupboard, or anyway a hole. Everything in it was somebody else\'s.', gives: [gear('rare'), coins(0.5)] }), text('The Hem', { foe: 'jadewater:f_the_hem', says: 'You follow it for a long time to find out where it stops. Where it stops there is a hollow, and in the hollow is what was too shiny to be swallowed.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('A Lamplighter in a Cage', { who: { name: 'Lamplighter', title: 'In a Cage', look: 'folk_monk' }, says: '"They asked me whose lamps they were," she says. "I said, I only light them." It has got dark while she was in there, and she is out and off up the steps before you have got the door open properly. She throws you her purse over her shoulder, so as to have both hands free.', gives: [coins(0.7), reveal(2, 1000)] })],
  },
});

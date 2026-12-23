import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Elderwood: nothing here belongs to anybody, it is only lent. The Host has come to measure it for planks. */
export const ELDERWOOD_FINDS = lore({
  region: 'elderwood',
  boons: ['barkskin', 'rested', 'might', 'blessed_long'],
  sets: [
    {
      id: 'elderwood_survey', name: 'A Survey of Standing Timber', kind: 'page',
      blurb: 'The Host sent a man to count the trees. He was good at it, and he had a little hammer. He sent a report every day, to begin with.',
      parts: [
        'To the Quartermaster. I have the honour to report that I have counted the first acre. 41 trees, all sound. I have marked them with the hammer. A squirrel followed me all day, and made what I can only call remarks.',
        'To the Quartermaster. Second acre, 38. When I went back to the first to check my figure there were 42. I will put it down to the light.',
        'To the Quartermaster. I have to report 44 in the first acre. None of them is a young tree. The new ones have my mark on already. I have asked my assistant whether this is a joke. He says that he thought it was mine.',
        'To the Quartermaster. My assistant has gone home. He left a note to say that he had seen a tree take its hat off. I did not know that he drank. There are 51, and they stand rather closer round the tent.',
        'To the Quartermaster. I would like to be sent another hammer. I know where mine is. I would rather not say how high up.',
        'To whoever reads these. I had a long talk with one last night, about boards. I said, it is nothing personal. It asked me what I was made of. I told it. It said that it could use some of that too, and it was nothing personal.',
        'I do not count any more. They count. I am one, they tell me. It is very restful to be a small number.',
        'To the Quartermaster, from the assistant. I went back for him after all. I found the tent, and his boots in it, side by side. There are 52.',
      ],
      whole: 'Eight reports. You look round. The tree you have been leaning on to read them has a mark on it, about as high as a man would reach with a little hammer. It is on the inside of the bark.',
      gives: [coins(1.5), gear('rare', 'back')],
    },
    {
      id: 'elderwood_roots', name: 'Names Under the Moss', kind: 'stone',
      blurb: 'People here take the name of the tree they live in. Before that they had stones. If you scratch the moss off, they will tell you who asked whom to dinner first.',
      parts: [
        '"We came in out of the rain. The tree said nothing. We took that for a yes."',
        '"The rain has stopped. We have not gone. We have begun to feel that we ought to do something about the washing up."',
        '"Today it dropped a branch on Uncle. The branch was exactly as long as the hole in the roof. We have talked about it, and we think that it was a present."',
        '"We asked, what do we owe you? It took eleven years to answer. It said: company."',
        '"Uncle has died, and the tree has put out one yellow leaf, on his side. It is June."',
        '"Whoever comes after: say good morning. That is all the rent there is. If anybody tells you that there is more, he is not from the tree."',
      ],
      whole: 'You say good morning, aloud, feeling something of a fool. Nothing happens for a while, and then a leaf comes down and settles on your shoulder like a hand.',
      gives: [coins(1.2), gear('rare', 'trinket')],
    },
  ],
  yields: {
    herb: [{ id: 'lungmoss', name: 'Lungmoss', desc: 'It breathes. One gets used to that, they say in Thornglade.', worth: 58 }, { id: 'nightbell', name: 'Nightbell', desc: 'It only opens for people who are lost, so you must have been, a little.', worth: 62 }],
    ore: [{ id: 'amber', name: 'Tree Amber', desc: 'There is a fly in it who had plans for the afternoon.', worth: 76 }, { id: 'greenstone', name: 'Greenstone', desc: 'The roots bring it up in the spring, and look the other way.', worth: 66 }],
    fishing: [{ id: 'brownie', name: 'Shade Trout', desc: 'It has never seen the sun, and does not feel that it has missed anything.', worth: 30, eat: 0.7 }, { id: 'gudgeon', name: 'Leaf Fish', desc: 'It looks like a leaf until it is in the pan.', worth: 26, eat: 0.65 }],
    bees: { id: 'limehoney', name: 'Lime Honey', desc: 'From seventy feet up. The bees bring it down to about here, and then they cannot be bothered.', worth: 44, eat: 0.75 },
    fruit: [{ id: 'cob', name: 'Cobnuts', desc: 'You and the squirrels have an understanding. You understand that these were theirs.', worth: 20, eat: 0.55 }, { id: 'chanterelle', name: 'Yellow Caps', desc: 'These are the good ones. There is another sort that looks the same for the first hour.', worth: 24, eat: 0.6 }],
  },
  beasts: {
    old_mossback: { name: 'Mossback', title: 'Has Been Asleep', kind: 'brute', level: 17, body: 'bear', scale: 1.7, tint: ['#5f7a45', 0.5], abilities: ['e_ground_slam', 'e_maul_swipe', 'e_rend'], trophy: { name: 'A Piece of Mossback', desc: 'There are two kinds of fern growing on it, and a very small tree.' } },
    the_seamstress: { name: 'The Seamstress', title: 'Everything in Its Place', kind: 'swift', level: 19, body: 'silkmother', scale: 1.15, tint: ['#c9c2d8', 0.35], abilities: ['e_net', 'e_venom_spray', 'e_web_shot'], school: 'nature', trophy: { name: 'Unfinished Coat', desc: 'All silk, beautifully cut, with six arms. It is nearly your size.' } },
  },
  texts: {
    wagon: [
      text('Saw Wagon', { says: 'Forty two-handed saws in greased paper. The horses have been unhitched and are eating ferns nearby. As for the men, there are forty new saplings round the wagon, in two rows, standing up very straight.' }),
      text('Lamp Oil Wagon', { says: 'By some accident every barrel has been drilled, from below, by something with small teeth and a grudge. The strongbox was under the driver. He has taken the seat with him.' }),
    ],
    courier: [text('Courier, Wrapped', { says: 'He hangs at about head height, done up like a parcel, with his boots sticking out. Whoever lives here does not eat paper. His last order is to find out what happened to the last courier. You look a bit further along the branch.', gives: [coins(0.45), reveal(3, 1100)] })],
    hollow: [
      text('Between Two Roots', { says: 'The tree has grown round it, as one closes a hand. You wait. You say please. It would be a lie to say that the root moves, but you do get the box out.', gives: [coins(0.35), gear('uncommon')] }),
      text('Rabbit Hole, Large', { says: 'It goes down further than any rabbit has business to. There is a small table, laid for four, and a biscuit tin. You take the tin. You put the lid back on the jam.', gives: [coins(0.65)] }),
    ],
    view: [
      text('A Hole in the Leaves', { says: 'There are not many places where one can see out. People from Rootholm come here once a year, look at the sky, say that it is very big, and go home.' }),
      text('Leaning Trunk', { says: 'It fell against its neighbour two hundred years ago and has been leaning there ever since, like a man at a bar. You walk up it. The whole wood goes past underneath, breathing.' }),
    ],
    shrine: [
      text('The Lamp in the Bole', { says: 'Somebody has cut a small door in the bark and put a lamp behind it. They asked first. You can tell, because it has not healed over.' }),
      text('The Good Morning Stone', { says: 'One says good morning to it. That is the whole of it. It is worn quite hollow with good mornings, and yours goes in with the rest.' }),
    ],
    spring: [text('Root Water', { says: 'It drips out of the end of a root, a drop at a time, into a stone somebody has hollowed. One has to wait until there is enough. By then one has generally stopped being thirsty, and in a better mood.' })],
    notice: [text('Felling Notice', {
      text: '"BY ORDER. All trees marked with a white hand are to be felled. All persons living in trees marked with a white hand are to be out by Tuesday." The post is a sapling. It has been told to hold this up, and it has started to grow leaves over it.',
      choices: [
        may('Help the leaves along', 'You fold a few of them over it. By next week it will only be a tree. Something above you says "Hm," a long way up, and drops you a present, rather hard.', [coins(0.3), gear('common')]),
        may('Wash the white hands off the trees', 'It takes an hour, a hatful of water and a sleeve. At the ninth tree you hear them coming back with the pot.', [foes(['@man', '@man'], [coins(0.5)], 'You use up what was left in their pot on their own wagon. It is a small thing, and they will be days explaining it.')]),
      ],
    })],
    hermit: [
      text('The Man in the Wrong Tree', {
        text: '"I got the letter on a Monday," he says. "It said, come home, we have kept your tree. So I came home. This is not my tree. I have been here for a year, and it has been so nice about it that I do not know how to say it."',
        who: { name: 'Linden, Properly Ash', title: 'In the Wrong Tree', look: 'folk_carter' },
        choices: [may('Tell him that the tree knows', 'You both look at it. It drops a nut on his head, quite gently. "Oh," he says. He gives you what he had packed for the journey.', [gear('uncommon')]), may('Sit under it for a while', 'It is not your tree either. It does not seem to mind at all.', [aura('rested')], { again: 30, open: true })],
      }),
      text('Grandmother Quiet', {
        text: 'She puts a finger to her lips. After some time she takes it away again, and says, "It was going to say something. It has been going to since Thursday. You have to be here, or it will think that nobody wants to know."',
        who: { name: 'Grandmother Quiet', title: 'Listening to an Oak', look: 'folk_huntress' },
        choices: [may('Listen with her', 'It takes until the light goes green. What it says is not a word. But you do know, afterwards, where one or two things are.', [reveal(5, 1200)]), may('Bring her nuts, so that she can stay', '"Cobs," she says, "how lovely," and does not look away from the oak. She pushes something towards you with her foot. It was somebody\'s who could not wait.', [gear('uncommon')], { costs: { goods: { 'elderwood:f_cob': 4 } }, note: 'Four Cobnuts' })],
      }),
    ],
    tinker: [text('Nothing Made of Wood', {
      text: '"I had a chair on the cart the first time I came here," she says, "and they all stood round it with their hats off. So now it is tin. Tin, glass, wool, and whatever this is." She holds it up. Nobody knows.',
      who: { name: 'Fenella Tin', title: 'Tin, Glass, Wool', look: 'folk_peddler' },
      choices: [
        may('A draught in a tin flask', '"Do not leave it in the sun," she says, and you both look up, and laugh.', [goods('potion', 2)], { costs: { copper: 80 }, again: 20, open: true }),
        may('Something with no wood in it', '"The handle is bone," she says. "Bone they do not mind. They say it is honest."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Whatever this is', 'It hums when you point it at certain things, and it stops when you point it at others. You go round once with it, and give it back.', [reveal(5, 1300)], { costs: { copper: 30 } }),
      ],
    })],
    deserter: [text('Axeman, Retired', {
      text: '"One of them looked at me," he says. "You will say that a tree cannot look. I would have said so too. I put down the axe, and I said, right, that is me." He has built a hut entirely out of what had already fallen down, and he tells you so twice.',
      who: { name: 'Bram Two-Strokes', title: 'He Only Got as Far as Two', look: 'folk_miner' },
      choices: [
        may('Buy the axe money\'s worth', '"They gave us the best of everything," he says, "so that we would not think." It is indeed very good.', [gear('uncommon')], { costs: { coins: 0.65 } }),
        may('Ask where the others are felling', 'He tells you where, and then, quickly, "But some of them have got children."', [reveal(4, 1300)]),
      ],
    })],
    runaway: [text('A Girl up a Tree', {
      text: '"I am not here," says somebody, fairly high up. "I am from the third house in Thornglade, and they are measuring it. They measured my bed. I bit one of them. Is he dead?"',
      who: { name: 'Girl Up a Tree', title: 'Not Here', look: 'folk_child' },
      choices: [
        may('Tell her that he will live', '"Oh," she says. You cannot make out whether that is a good or a bad oh. She throws you down what she got out of his pocket when she was at it.', [coins(0.5)]),
        may('Throw her up some bread', 'You are not a good thrower. The tree is, it turns out, a good catcher. From up there she can see everything, and she tells you, chewing.', [reveal(5, 1200)], { costs: { goods: { bread: 1 } }, note: 'A loaf' }),
      ],
      after: 'There is nobody up there, says somebody, fairly high up.',
    })],
    quarrel: [text('Neighbours', {
      text: 'His tree has put a branch in at her window. Her goat has eaten his tree. "He did it on purpose," she says, and she means the tree. "It was a bite," he says, "it has got forty thousand leaves." The goat chews.',
      who: { name: 'Hazel of the Third Beech', title: 'It Came In at Her Window', look: 'folk_farmwife' },
      choices: [
        may('The branch may stay', 'She thinks about it. "It does keep the draught out," she says. He has to give you something for the goat. You do not see why, but it is evidently how it is done.', [coins(0.4)]),
        may('The goat was right', 'The goat looks as though this had never been in any doubt. He pays. The tree draws in its branch by about an inch, over the next year or so.', [coins(0.4)]),
        may('Ask the tree', 'All four of you wait. It takes about an hour. Then something pats her on the head, through the window, very shyly. "Well," she says. "It could have said."', [coins(0.3), aura('barkskin')]),
      ],
      after: 'She has hung a lamp on the branch. The goat is on the roof.',
    })],
    riddle: [text('The Door in the Oak', {
      text: 'There is a face in the bark, with its eyes shut. Without opening them it says, very slowly:\n\n"The older I get, the more of these I have, and nobody can count them until I am dead. What are they?"',
      choices: [
        may('Rings', '"That," says the oak, "was quick." It is not used to quick. A piece of bark swings open on a hinge that nobody made.', [coins(0.7), gear('uncommon')]),
        may('Regrets', 'The oak thinks it over. "No," it says at last. "Those are the woodpeckers." It is asleep before you have thought of a second answer.', [coins(0.15)]),
        may('Leaves', '"One can count leaves," says the oak. "One only has to be patient. I have a hundred and nine thousand, and you are standing on one."', [coins(0.15)]),
      ],
      after: 'It is asleep. It snores in the bass, about once a minute.',
    })],
    snare: [text('Net in the Fern', {
      text: 'It went up when it was trodden on, as nets do, and now it hangs in a beech, and it says "Excuse me." Inside is a large, polite man with a very small bow.',
      choices: [
        may('Cut him down', 'He lands on the fern. "I set it for the Host," he says, "and then I heard somebody coming, and I hid." He shows you two others, so that you do not hide in them.', [coins(0.35), reveal(3, 900)]),
        may('Leave him up there, and wait for the Host', '"That is rather a good idea," he says. You are both very quiet. It works at the first go.', [foes(['@man', '@man'], [coins(0.5), gear('uncommon')], '"I have never been bait before," he says from above, delighted. "Is it always like that?"')]),
      ],
    })],
    grave: [
      text('Under the Smallest Tree', { text: 'It is an ash, no higher than your knee, with a collar of white stones round it, and on a strip of tin: "RUEBEN. He will be big in about eighty years."', kin: { who: 'elderwood:petra', word: 'How high is it? Show me. That much? In four years?\n\nHe was never tall. He used to stand on a crate to shave. Tanners do not get a tree, you know, they said that it was the smell. So I took one, and I planted it at night where nobody goes. To your knee. Well. He would be so pleased with himself. Here.' } }),
      text('Lamp and Boots', { text: 'A pair of boots side by side, and a lamp between them, out. "HAKE THE YOUNGER. Went north to see what had become of the last one who went north."', kin: { who: 'elderwood:jorun', word: 'You found the boots. He must have taken them off, then. He always took them off when he was going to sit down for a good long time.\n\nWas there any oil left in the lamp? None. Then he sat up with it to the end. That is all I wanted to know. That is how I brought him up. Take this, I have two of them, and there is only me.' } }),
    ],
    idol: [text('The Green Man\'s Hat', {
      text: 'Somebody has hung a hat on a stump, a long time ago, and the stump has become the sort of person who would wear it. The hat is on the ground now, with the hollow side up. People have put things in.',
      choices: [
        may('Put something in the hat', 'The stump does not nod, exactly.', [aura('barkskin')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take what is in the hat', 'It is mostly acorns. It is not all acorns.', [coins(0.75), luck([1, 'All round you the wood stops, the way a room does.', aura('shaken')], [1, 'A root has you by the ankle. It lets you think about it for a while.', hurt(0.25)])], { note: 'He is only a stump' }),
        may('Put the hat back on him', 'It fits as if it had never been off. Something large and green goes through the leaves above you, that might be the wind, and might be relief.', [heal, aura('might')]),
      ],
    })],
    beast: [text('Mossback', { foe: 'elderwood:f_old_mossback', says: 'He had been lying there for so long that there was a path over him. In the hollow where he slept is all that people had dropped while they were stepping over the big green rock.', gives: [gear('rare'), coins(0.5)] }), text('The Seamstress', { foe: 'elderwood:f_the_seamstress', says: 'She had taken their measurements first. She kept the buttons in one jar, the rings in another, and the wedding rings in a third.', gives: [gear('rare'), coins(0.55)] })],
    captive: [text('An Old Man in a Cage', { who: { name: 'Old Man of the Yew', title: 'In a Cage', look: 'folk_monk' }, says: '"The cage is oak," he says. "I have been talking to it since yesterday. It would have let me out by about Friday." He pats the bars when he goes. He gives you what he has in his beard, and it is a surprising amount.', gives: [coins(0.6), reveal(2, 1000)] })],
    cellar: [text('House Without a Tree', { says: 'They cut it down with the family still upstairs. You can see where the kitchen was, it is a ring on the ground. Under the flat stone by the stove is what they were going to pay the Host with, if the Host had asked.', gives: [coins(0.4), gear('uncommon')] })],
  },
});

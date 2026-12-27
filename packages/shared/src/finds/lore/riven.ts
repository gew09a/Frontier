import { aura, coins, foes, gear, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Riven: fire, water, stone and air had it out here, and are not done. The Host is trying to screw it together again. */
export const RIVEN_FINDS = lore({
  region: 'riven',
  boons: ['might', 'swiftness', 'barkskin', 'blessed_long'],
  sets: [
    {
      id: 'riven_survey', name: 'Survey of the Riven, Abandoned', kind: 'page',
      blurb: 'Four surveyors were sent to make a map of it. It would not hold still. They went on for longer than one would think.',
      parts: [
        '"Point A to Point B: 400 yards. Checked: 412. Checked: 380. Hodge says that the chain is all right. Hodge has begun to look at the ground in a funny way."',
        '"Point B has gone. We have put down a new Point B."',
        '"Today it rained upwards for a quarter of an hour. We all agreed not to put it in the report. It is not in the report. This is only a note."',
        '"Hodge has gone across to the other side, to hold the rod. He was twelve yards away. He is about forty yards away now. He waves. We throw him his dinner."',
        '"Hodge: 90 yards. He has built a hut. He can still hear us, if the wind is asleep. We sing him the one about the miller."',
        '"Map finished. It is a drawing of Hodge. He is the only thing here that was where we had left it."',
      ],
      whole: 'On the back there is a measurement, in another hand, quite new: "Hodge: 38 yards. It is coming back. We have got the rope out."',
      gives: [coins(2), gear('rare', 'trinket')],
    },
    {
      id: 'riven_sides', name: 'What the Four Had to Say', kind: 'stone',
      blurb: 'Somebody has gone and asked them, one at a time, what it had all been about, and has written down the answers.',
      parts: [
        '"FIRE SAYS: they started it."',
        '"WATER SAYS: it all comes out in the end."',
        '"STONE SAYS: I was here first. STONE SAYS: I was here first. STONE SAYS"',
        '"AIR SAYS that it had only passed on what the others were saying."',
        '"I SAID: and what about the people who lived here? NOBODY SAID ANYTHING. It is the only time they were ever all quiet at once."',
      ],
      whole: 'It is not quiet now. But where you are standing, with your hand on the last one, it does go a little more softly, as it does in a house when somebody has remembered that there are children in it.',
      gives: [coins(1.6), gear('rare', 'weapon')],
    },
  ],
  yields: {
    herb: [{ id: 'fourleaf', name: 'Fourwort', desc: 'One leaf is hot, one is wet, one is hard, and the last one has blown away.', worth: 176 }, { id: 'riftmint', name: 'Rift Mint', desc: 'It is still falling when you have picked it.', worth: 172 }],
    ore: [{ id: 'riftopal', name: 'Quarrel Opal', desc: 'All four are in it, and in there, they get on.', worth: 226 }, { id: 'floatstone', name: 'Floatstone', desc: 'It goes up. Selling it by the pound has been a problem.', worth: 210 }],
    fishing: [{ id: 'skyherring', name: 'Air Herring', desc: 'You do not need a hook for it. You need a hat.', worth: 88, eat: 0.85 }],
    bees: { id: 'stormhoney', name: 'Quarrel Honey', desc: 'It is sweet, sour, hot and cold, in that order, and then it says sorry.', worth: 140, eat: 0.85 },
    fruit: [{ id: 'splitpear', name: 'Split Pears', desc: 'One half of it is ripe. The other half is on the other side.', worth: 68, eat: 0.75 }],
  },
  beasts: {
    the_misunderstanding: { name: 'The Misunderstanding', title: 'All Four at Once', kind: 'caster', level: 49, body: 'rift_warden', scale: 0.85, abilities: ['e_eruption', 'e_thunderclap', 'e_frost_ring'], school: 'arcane', hide: 'stone', trophy: { name: 'What Was Left of It', desc: 'It is quite small, when one looks at it calmly.' } },
    undertenant: { name: 'The Undertenant', title: 'It Moved In When It Split', kind: 'brute', level: 50, body: 'stone_elemental', scale: 1.4, tint: ['#5a4a6a', 0.4], abilities: ['e_ground_slam', 'e_rockfall', 'e_hurl_rock'], hide: 'stone', trophy: { name: 'A Doorstep', desc: 'It had been carrying it about with it. It had wanted one so much.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Very Long Screws', { says: 'They are as long as a man, and as thick as an arm. "For the fixing of the Riven," says the bill. "Quantity: 9. If not enough, apply for more." One of them is in the ground. Somebody has turned it, and then has turned it back, very quickly.' }),
      text('Half a Wagon', { says: 'It was a whole one. It had been driven across at the wrong moment. The other half is over there, and one can see that the driver is getting on quite well: he has a fire going, and he is waving at you to help yourself.' }),
    ],
    courier: [text('Courier, Still Falling', { says: 'He goes by, and after a while he goes by again. It is a kind of loop, there are places like that here. "If you would not mind," he says, and next time round he holds out the satchel. The top letter is for the Keeper of the Gate. You have the feeling that he quite likes it.', gives: [coins(0.65), reveal(4, 1400)] })],
    hollow: [text('Where It Did Not Reach', { says: 'It has cracked all round this, on every side, and left it alone: twelve feet of grass, a bench, and a washing line. It is quite quiet in here. There is a box under the bench, and the lid is embroidered.', gives: [coins(0.6), gear('uncommon')] }), text('A Drawer in the Rock', { says: 'The land has opened like a chest of drawers, and in the third one down are somebody\'s things, folded, with lavender. You know that it was a cellar. All the same, you shut it after you.', gives: [coins(0.6), gear('uncommon')] })],
    cellar: [text('House in Two Halves', { says: 'The kitchen is on this side, and the bedroom is on that. They have put up a plank. Then they have put up a longer plank. Then there is a letter, on the kitchen table, with a stone on it: "I have gone round. If you have gone round too, one of us must stay where he is."', gives: [coins(0.7), gear('uncommon')] })],
    perch: [text('A Rock That Stays Up', { says: 'It has no reason to. One gets on to it from the side, with a jump, and it dips a little, like a boat, and then it takes you a yard higher, to be friendly. Somebody has moored a box to it.', gives: [gear('uncommon'), coins(0.45)] })],
    view: [
      text('Over the Crack', { says: 'One can see down through four colours, and in the last one there is something that moves. You do not lean over. You mark what is on this side. It moves, so you mark it again, a little farther to the left.' }),
      text('The End of the Road', { says: 'It comes up from the west, over the whole continent, past every inn and every toll, and here it stops, with quite a clean edge. Somebody has put a chair there. It is a very long way to have come. You sit down for a bit.' }),
    ],
    shrine: [
      text('Four Bowls', { says: 'One has a flame in it, one water, one a stone. The fourth is empty, and that is the one that you must not touch, because it is not really empty. One bows to each of them for the same length of time. They do notice.' }),
      text('The Plumb Line', { says: 'It is a string, with a lead on it, and it hangs straight. It is the only thing in the Riven that does. People come and stand next to it, until they do too.' }),
    ],
    spring: [text('Where Two of Them Get On', { says: 'Fire and water have a place where they meet, out of sight of the others. It steams a little. When one side gets too hot, the other nudges it. One is very welcome, as long as one does not say anything about it afterwards.' })],
    notice: [text('Work Order', {
      text: '"ITEM: the Riven. DAMAGE: split. REMEDY: to be closed. DATE OF COMPLETION:" and there follow eleven dates, all of them crossed out. The last entry reads: "Has anybody asked it?"',
      choices: [
        may('Ask it', 'You lie down, and put your mouth to the crack. You have not got to the end of the question when it has given you something: up it comes, on a breath of warm air, slowly turning.', [gear('uncommon')]),
        may('Sign it off as done', 'You put "Done" and a scrawl. You had not seen the inspectors. They have brought a ruler.', [foes(['@host', '@host', '@host'], [coins(0.9), gear('uncommon')], 'You measure it for them, with the ruler. It is not done.')]),
      ],
    })],
    hermit: [
      text('Hodge', {
        text: '"I hold the rod," he says. He is still holding it. "They will want it when they come back across. It has been forty yards, and it has been ninety." He has a hut, a hen and a rope. "It is thirty-eight today," he says. "I have shaved."',
        who: { name: 'Hodge', title: 'Point B', look: 'folk_miner' },
        choices: [may('Hold the rod for a while', 'He walks round his hut. He walks round it the other way. He lies down flat on his back and looks at the sky, with his arms out. "Right," he says. "Thank you." You find that you stand very firmly now.', [aura('barkskin')], { again: 30, open: true }), may('Sing him the one about the miller', 'You only know two verses. From across the gap, quite faint, three voices come in on the third. He turns away, to see to his hen. The hen brings you something.', [gear('uncommon'), aura('blessed_long')])],
      }),
      text('The Mediator', {
        text: '"I have got Fire and Water to sit down," she says. "Separate rooms, naturally. Stone has agreed to think about it. That was in my grandmother\'s day." She has a table with four chairs. One is scorched, one is wet, one is flat, and one keeps moving about.',
        who: { name: 'Ingrith Vale', title: 'There Is a Table', look: 'folk_priestess' },
        choices: [may('Take the minutes for her', 'You write down what they say. It is a lot of hissing, and one long rumble. When you read it out, there is a pause, and then something is said very quietly. "Oh," she says. "Oh, write that down."', [aura('might'), coins(0.4)], { again: 45, open: true }), may('Ask what it was about', '"It was about whose turn it was," she says. She looks out over it all, the whole country. "That is all it ever was," she says. She shows you how one gets round it.', [reveal(6, 1600)])],
      }),
    ],
    deserter: [text('The Man With the Big Spanner', {
      text: '"They gave me this," he says. It is as tall as he is. "They said: close it. I went down on a rope, I looked at it, and I came up again, and I handed in my papers." He considers. "It is not broken, you know," he says. "It is open."',
      who: { name: 'Fitter Bram', title: 'It Is Not Broken', look: 'folk_miner' },
      choices: [may('Buy what he had brought to fix it with', '"It is all good stuff," he says. "It is only that it was for the wrong job."', [gear('uncommon')], { costs: { coins: 0.8 } }), may('Ask to be let down on the rope', 'He lets you down. You hang there, over the fourth colour, and turn slowly, and it looks at you. When he has pulled you up again you have got your hat full of something, and you are both very cheerful.', [coins(0.9), aura('swiftness')])],
    })],
    quarrel: [text('Which Side of the Goat', {
      text: 'The goat had been standing across the crack when it opened. It is a very long one now, and it is not in the least put out. The front end is hers. The back end belongs to the man opposite. The milk, says the one. The feeding, says the other. It has bitten both of them, in the same week.',
      who: { name: 'Agathe Thole', title: 'The Front End', look: 'folk_farmwife' },
      choices: [
        may('It belongs to the front', '"Come on, then," she says, and it comes. The back comes too, with a noise like a cork. It is quite an ordinary goat. He is so astonished that he pays you.', [coins(0.65)]),
        may('It belongs to the back', 'He takes hold of the tail. It looks round. That had been all it was waiting for, that one of them should be there where it could see him. It hops over. She pays you, she is laughing so.', [coins(0.65)]),
        may('Let them each jump half', 'They look at each other across it. They have not done that since it opened. She holds out her hand. They have both landed on the goat, and it has borne it very well.', [coins(0.55), aura('blessed_long')]),
      ],
      after: 'They have put up a bench, on her side. It is for his side as well. The goat is lying under it, at its usual length.',
    })],
    riddle: [text('Four Mouths', {
      text: 'There are four of them in the one rock, and they take turns, and none of them will let another finish:\n\n"You can make me" "in a moment and" "it takes a lifetime to" "mend me. It needs two."',
      choices: [
        may('A quarrel', 'Nobody says anything. Then they all begin at once, and stop, and one of them says: "No, you go on." It is about the rarest thing that you could hear in this country. Something falls out of the third mouth.', [coins(0.9), gear('uncommon')]),
        may('A crack', '"That needs only one," says the first. "It was you," says the second. And off they go.', [coins(0.3)]),
        may('A child', 'There is a shocked silence. "It does need two," says the fourth.', [coins(0.35)]),
      ],
      after: '"After you," says the first. "Not at all," says the third. It might take.',
    })],
    grave: [text('Edge of the Garden', { text: '"SHE WENT OUT FOR THE WASHING." There is a pole here with half a line on it. The rest of the garden begins on the other side, and one can see the other pole. There is a sheet on it. It is still quite white.', kin: { who: 'sunscar:merle', word: 'And the sheet, is it still up?\n\nI had put it up. She said, leave it, Merle, I will take it in, it is going to rain. I went on shelling peas. It made no noise, you know. I had thought that there would be a noise.\n\nPeople ask me what I fish for. I tell them, nothing. I live by the water, because water closes. You put your hand in, and you take it out, and there is nothing to see. I like that about it. Here. You have come a long way with that.' } })],
    idol: [text('Balance', {
      text: 'It is one stone upon another, and another on that one, nine of them, right on the edge, and the top one is no bigger than an egg. There is a dish beside it. You find that you are holding your breath.',
      choices: [
        may('Leave something, and go on tiptoe', 'It has not moved. You have not moved it. You are, on the whole, rather pleased about that.', [aura('swiftness')], { costs: { coins: 0.25 }, again: 60 }),
        may('Put a stone on top', 'There are ten now. It sways. You sway. All round about it has gone quiet: fire, water, the lot. It stands. Somebody lets out a breath, and it was not only you.', [gear('uncommon'), aura('blessed_long')]),
        may('Take the dish', 'It was only the dish that had been holding it up.', [coins(1), hurt(0.35), luck([1, 'You hear it going down for a very long time.'], [1, 'Somebody had been fond of that.', foes(['@beast', '@beast'], [coins(0.5)], 'You build it up again. It takes you until evening. You can only find eight.')])]),
      ],
    })],
    beast: [text('The Misunderstanding', { foe: 'riven:f_the_misunderstanding', says: 'It comes apart: a flame, a puddle, a pebble, a breath of wind. They stay there for a moment, side by side. Then they go off, in four directions, and each of them looks back once. They have left what they had been fighting over.', gives: [gear('rare'), coins(0.6)] }), text('The Undertenant', { foe: 'riven:f_undertenant', says: 'Under it is everything that ever fell down there: ladders, lanterns, a plough, a cradle with a chest in it. It had arranged them. It had put a chair by the lantern.', gives: [gear('rare'), coins(0.65)] })],
    eyrie: [text('Nest on the Other Side', { says: 'It is a jump. Then one is there, and there are five chicks, who have never seen anybody arrive from that direction before. They open their beaks. There is a purse in the nest. You put a fish in every beak, that seems only fair.', gives: [coins(0.7), gear('uncommon')] })],
    captive: [text('A Rope Walker in a Cage', { who: { name: 'Rope Walker', title: 'In a Cage', look: 'folk_huntress' }, says: '"I take the post across," she says. "They wanted a bridge. I said, I am the bridge. They thought that I was being clever." She walks along the top of the cage, once, for the pleasure of it. There is a letter for you as well, she says, it is only a bit of money, and nobody has put who it is from.', gives: [coins(0.8), reveal(3, 1200)] })],
    bones: [text('It Fell Up', { says: 'The ribs are hanging there, twelve feet above you, quite in order, and turning a little. You throw up a rope, and shake it. What comes down, comes down slowly.', gives: [coins(0.7)] })],
  },
});

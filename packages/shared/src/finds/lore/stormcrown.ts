import { aura, coins, foes, gear, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** Stormcrown: the Host wanted the mountain because it is the highest. It has had iron helmets struck, with their owners in them, ever since. */
export const STORMCROWN_FINDS = lore({
  region: 'stormcrown',
  boons: ['swiftness', 'might', 'blessed_long'],
  sets: [
    {
      id: 'stormcrown_summit', name: 'Notes From the Third Expedition', kind: 'page',
      blurb: 'The first Sir Ranulf, grandfather of this one, had a man along to write down his third expedition. The first two had come back without one, and people had been free to ask questions.',
      parts: [
        'First day. Sir Ranulf has made a speech. There are nine of us, and two mules, and a crate marked GLORY, which holds the sandwiches.',
        'Third day. We are above the clouds. Sir Ranulf calls it "conquering". The mules look over the edge, and one of them has been sick.',
        'Fifth day. We have been overtaken by an old woman with a basket. She said good morning. Sir Ranulf has asked me to leave that out.',
        'Seventh day. The crate marked GLORY is empty. Sir Ranulf made another speech. One could hear that he was hungry, he kept saying "ripe".',
        'Ninth day. We are at the top. We have planted the flag. There was a chair there already. The old woman was just folding up her washing.',
      ],
      whole: 'There is a sixth page, but it is only a drawing. It is of an old woman in a chair, asleep, with a flag stuck in the ground beside her, and somebody has hung a sock on it.',
      gives: [coins(1.5), gear('rare', 'feet')],
    },
    {
      id: 'stormcrown_struck', name: 'Struck Here', kind: 'stone',
      blurb: 'In Highanvil it is a matter of politeness to put up a stone where one was hit, with the date, and any remarks.',
      parts: [
        '"STRUCK HERE, on a Monday. I was only going for milk."',
        '"STRUCK HERE, on the Tuesday. I had come to see where it was he had been struck."',
        '"STRUCK HERE. I had just said, it never hits the same place twice."',
        '"NOT STRUCK HERE. I waited for nine hours. One hears so much about it."',
        '"STRUCK HERE, together. We were holding hands. We had been going to say something, and now we did not have to."',
      ],
      whole: 'You put your hand on the last one. It is warm, and all your hair stands up, and for a moment you have the feeling that somebody was just about to say something to you too.',
      gives: [coins(1.2), gear('rare', 'ring')],
    },
  ],
  yields: {
    herb: [{ id: 'cloudwort', name: 'Cloudwort', desc: 'It has its roots in the air. It has to be tied down in the bag.', worth: 158 }, { id: 'edelgrass', name: 'White Edelgrass', desc: 'People have died to bring it home to somebody. The goats have it for breakfast.', worth: 164 }],
    ore: [{ id: 'sparkquartz', name: 'Spark Quartz', desc: 'If you rub two together, you find out why nobody does.', worth: 188 }, { id: 'skyiron', name: 'Sky Iron', desc: 'It came down from further up. That is saying something.', worth: 200 }],
    fishing: [{ id: 'tarnling', name: 'Rain Trout', desc: 'It falls in the spring. Do not look up with your mouth open.', worth: 80, eat: 0.85 }],
    bees: { id: 'skyhoney', name: 'Summit Honey', desc: 'There is a bee up here. There is one.', worth: 126, eat: 0.85 },
    fruit: [{ id: 'crowberry', name: 'Crowberries', desc: 'Black, sour, and all there is.', worth: 62, eat: 0.75 }],
  },
  beasts: {
    eldest: { name: 'The Eldest Lamb', title: 'She Never Came Down', kind: 'caster', level: 44, body: 'storm_elemental', scale: 1.35, tint: ['#8fa6d8', 0.4], abilities: ['e_thunderclap', 'e_spark', 'e_eruption'], school: 'arcane', hide: 'bare', trophy: { name: 'A Fleece of the Eldest', desc: 'It rains a little if you shake it. Children would like it, and laundresses would not.' } },
    miss_rook: { name: 'Miss Rook', title: 'She Collects', kind: 'swift', level: 46, body: 'roc', scale: 0.95, tint: ['#3a4668', 0.45], abilities: ['e_dive', 'e_screech', 'e_rend'], trophy: { name: 'Miss Rook\'s Spectacles', desc: 'They are a professor\'s. She had been wearing them.' } },
  },
  texts: {
    wagon: [text('Wagon of Iron Helmets', { says: 'Four hundred iron helmets for the mountain, with a spike on top, for the look of it. The driver had one on. It is a good-looking scorch, all the way down him, and out at the boots. The cash box is of wood, and is quite well.' })],
    courier: [text('Courier, Out of Breath', { says: 'He was told that it was at the top. It was at the next top. He has lain down at the fourth one with his head on the bag, and there is a small brown cloud asleep on his chest. It is raining on him, very gently. The bag is dry.', gives: [coins(0.6), reveal(3, 1200)] })],
    hollow: [text('Snow Hole', { says: 'They have dug it properly: a bench, a shelf, a hole for the smoke. "Here for the night," is scratched in the wall, forty-one times. The last time they had only got as far as "Here". What they had been carrying is on the shelf.', gives: [coins(0.45), gear('uncommon')] })],
    perch: [text('As Far as One Gets', { says: 'It is not the top. One finds that out when one gets here. There is a box for those who have to sit down for a bit, at that point, and look at something that they can manage.', gives: [gear('uncommon'), coins(0.35)] })],
    bones: [text('Something That Fell a Long Way', { says: 'Ribs, and a great deal of sky in between. It must have flown over, once, and thought that it would just stop here for a moment. Nobody has moved a thing. They hang their washing on it.', gives: [coins(0.6)] })],
    view: [
      text('Over the Clouds', { says: 'It is a sea, and it is white, and there is a man walking about on it with a crook. You rub your eyes. He is still there, and he has just counted something, and is not happy with it.' }),
      text('The Whole Continent', { says: 'There it all is. It would fit on a table. In the north-east forty threads of smoke are standing up, quite straight, side by side, as if somebody had planted them. You had not thought that one could see it from everywhere.' }),
    ],
    shrine: [
      text('Lightning Bell', { says: 'It has no clapper, it is rung from above. One stands under it for a moment, and thinks about whatever one has put off. Then one generally goes and does it.' }),
      text('The Shepherd\'s Stool', { says: 'It has one leg, so that he should not go to sleep. He has not been for a long time. Somebody has knitted it a sock.' }),
    ],
    notice: [text('Rules of the Mountain', {
      text: '"BY ORDER. Lightning is to be reported to the officer on duty." The rest of it is ash. So is the officer on duty, there are his boots.',
      choices: [
        may('Finish the notice for him', '"In person," you write. You empty out his boots, and set them side by side. The money was in the left one.', [coins(0.5)]),
        may('Stand where he stood', 'You stand there. The hair on your arms stands as well. Somebody below shouts: "He is doing it wrong!"', [foes(['@beast', '@beast'], [coins(0.6), gear('uncommon')], 'They go out like lamps. From below comes a scatter of applause, and a number, held up on a board. It is an eight.')]),
      ],
    })],
    hermit: [
      text('He Teaches a Cloud to Sit', {
        text: '"Sit," he says. It is a small one, about as big as a cow. It rains on his boots. "Good boy," he says. "We are at the very beginning," he tells you. "I have been here for six years."',
        who: { name: 'Absalom Peat', title: 'At the Very Beginning', look: 'folk_monk' },
        choices: [may('Say "sit"', 'It sits. The two of you look at each other. "It has never," he says, and his voice goes. He gives you what he had been going to give to the cloud, for when it had passed.', [gear('uncommon')]), may('Let it rain on you for a bit', 'It is warm. You had had no idea how much of the way here you had still had on you.', [heal, aura('rested')], { again: 30, open: true })],
      }),
      text('The Other Climber', {
        text: '"Everybody asks me when I got to the top," she says. She is knitting. "I got as far as this. It has a wall behind it, and the sun in the morning. I thought, what is the matter with this?" It is a very long scarf.',
        who: { name: 'Lettice Moor', title: 'What Is the Matter With This?', look: 'folk_huntress' },
        choices: [may('Sit down next to her', 'There is nothing the matter with it.', [aura('blessed_long')], { again: 30, open: true }), may('Ask who has been past', 'She has their names, all of them, and when they went up, and in nine cases when they came down. "One waves," she says. She knows where they left their things.', [reveal(5, 1300), coins(0.2)])],
      }),
    ],
    deserter: [text('The One Without a Helmet', {
      text: '"There were forty of us," he says, "and I had lost mine. I was to be flogged for it on the Friday. On the Thursday there was a bit of weather." He looks at his hands. "They are all still standing up there," he says. "I went round and closed their eyes."',
      who: { name: 'Private Ambler', title: 'He Had Lost His', look: 'folk_corporal' },
      choices: [may('Buy something that is not iron', '"It is all leather," he says, "and bone, and wood. I have gone right off the other."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Give him your hat', 'He turns it round and round. It has not got a spike. He puts it on, and shuts his eyes, and nothing happens. It goes on not happening. He tells you where all of the rest is lying.', [reveal(5, 1300), coins(0.3)])],
    })],
    quarrel: [text('Whose Weather', {
      text: '"It is over my roof," says the one. "It came out of my field," says the other. It is a cloud, a small one, quite black, and they have each got a rope on it. The goat has got a rope on it as well. No, the goat has eaten one of the ropes.',
      who: { name: 'Jory Tray', title: 'Over His Roof', look: 'folk_farmer' },
      choices: [
        may('It is his', 'He leads it off, talking to it. It goes along on its string, and looks back. He pays you. Her beans, she says, had been a nuisance anyway.', [coins(0.55)]),
        may('It is hers', 'She takes the string off it. "It knows where it lives," she says. It goes and rains on him, thoroughly, for about a minute. Then it goes home. You are paid for the minute.', [coins(0.6)]),
        may('Give it some salt', 'It comes down to you, and takes it out of your hand. It weighs nothing at all, and it is trembling. When you look round, they have both let go. "We had been shouting," she says. "They do not like that."', [coins(0.45), aura('swiftness')]),
      ],
      after: 'It is lying down between the two houses. They walk round it on tiptoe.',
    })],
    riddle: [text('The Choir Stone', {
      text: 'It has got its mouth open. It has had it open for four thousand years, and is still waiting for the others. You are close enough to hear what it is going to be:\n\n"I speak all languages and I never learned one. I have the last word, always, and I have never once had the first."',
      choices: [
        may('An echo', '"An echo," says the stone, and "an echo," says the next one, and it goes off along the ridge from one to the other, until you can only just hear it. It is what they had been waiting for. Something is handed down to you.', [coins(0.8), gear('uncommon')]),
        may('Thunder', '"It does have the first," says the stone. "You have not been here long."', [coins(0.15)]),
        may('My mother', 'There is a pause. "Mine too," says the stone.', [coins(0.25)]),
      ],
      after: 'It takes a breath. It is about to begin.',
    })],
    grave: [text('Lightning, Aged Nine', { text: '"SHE RAN AHEAD." It is a flat piece of iron, and it has melted at the one corner, and set, like the corner of a page that somebody has turned down.', kin: { who: 'stormcrown:marten', word: 'Twelve times, and I have never minded it. People think that is brave. Everybody has a good laugh about it, Marten Sole, struck twelve times.\n\nThe first was hers. I was holding her hand. It went through her and into me, and it left me here. So I go back and stand in it. I think, one of these days it will remember that it has forgotten something.\n\nTurned down, you say? The corner? Then she has only stopped reading for a moment. Here. Take it. She would have run after you with it.' } })],
    idol: [text('The Rod', {
      text: 'It is a rod of iron as high as a mast. People put a coin in the bowl, and lay a hand on the rod, and count to nine. Nobody will tell you what happens at ten. They say that nobody has ever told them.',
      choices: [
        may('Pay, and count to nine', 'At seven your teeth begin to hum. At nine you let go. The world has gone very sharp round the edges.', [aura('might')], { costs: { coins: 0.25 }, again: 60 }),
        may('Pay, and count to ten', 'Eight. Nine.', [luck([1, 'Ten. "Well," says somebody, "it is about time." There is nobody there. You have got something in your hand.', gear('uncommon'), hurt(0.5)], [1, 'Ten. You are lying down. You have been lying down for some time. You can remember every single birthday you ever had.', hurt(0.5), aura('blessed_long')])], { costs: { coins: 0.25 } }),
        may('Take the money', 'The bowl is of iron as well. You had not thought of that.', [coins(0.9), hurt(0.4)]),
      ],
    })],
    beast: [text('The Eldest Lamb', { foe: 'stormcrown:f_eldest', says: 'She ought to have been in the valleys sixty years ago. She goes now, all at once, and somewhere far down there a field gets wet that had given up on it. What she had been carrying about in her comes down here: hats, mostly, and one good thing.', gives: [gear('rare'), coins(0.55)] }), text('Miss Rook', { foe: 'stormcrown:f_miss_rook', says: 'The ledge is as neat as a parlour. Watches on the left, medals on the right, and a row of small flags that say "First". There are nineteen of them.', gives: [gear('rare'), coins(0.6)] })],
    eyrie: [text('Nest Made of Flags', { says: 'They are all the same flag. Every expedition had brought one, and somebody had need of something soft. There are three eggs in it, and somebody\'s chronometer, still going, being sat on.', gives: [coins(0.6), luck([2, 'Nobody is at home.'], [1, 'Somebody comes home, and she has seen what you are doing from a long way off.', foes(['@beast'], [coins(0.4)], 'You wind the chronometer, and put it back under the eggs.')])] })],
  },
});

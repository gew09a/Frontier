import { aura, coins, foes, gear, goods, heal, lore, luck, may, reveal, text } from '../write.ts';

/** The Highmarch: everything here is a verse in somebody's song. The Host has asked to be in it, and been told how it ends. */
export const HIGHMARCH_FINDS = lore({
  region: 'highmarch',
  boons: ['might', 'barkskin', 'rested', 'swiftness'],
  sets: [
    {
      id: 'highmarch_hundredth', name: 'The Hundredth Verse', kind: 'page',
      blurb: 'The song has ninety-nine verses, and both clans will tell you that it is finished. Somebody has written another one, a line at a time, and then lost her nerve and thrown it off a hill.',
      parts: [
        '"And who washed up?" That is how I would start. Ninety-nine verses about one wedding, and not one of them says who washed up.',
        '"The table was for two hundred, and three got up to clear." I was one of the three. I was nine. Nobody has ever asked me what I saw, because I was carrying plates.',
        '"The Varrick threw the first cup and the Tolm threw the first cup." It is true. It was the same cup. They both had hold of the handle.',
        '"The bride had gone by then." She went out through the kitchen. She gave me her shoes to hold. She said, if they ask, you have not seen me. They never asked.',
        '"The ogre was the only one who cried." He was sitting on the step, he was too big to come in. He had brought a present, and it was a cow, and he had put a bow on her.',
        '"She lives in the south, and she keeps bees, and she is happy. And that is the end of the song." I shall not sing it. They would have to stop fighting, and then what would they do in the evenings?',
      ],
      whole: 'It scans, all of it. You hum it to yourself on the way down, and then you stop, because somebody at the next fire has lifted his head and is listening.',
      gives: [coins(1.5), gear('rare', 'shoulders')],
    },
    {
      id: 'highmarch_boasts', name: 'The Modest Stones', kind: 'stone',
      blurb: 'Every great deed has a stone in the Highmarch. A few of them were put up by people who were there.',
      parts: [
        '"HERE BRAM VARRICK HELD THE PASS AGAINST FORTY. It was foggy. There may have been four."',
        '"HERE ULF TOLM LIFTED THIS STONE. Then he put it down again, on his foot, and that is why it is here."',
        '"HERE THEY MADE PEACE. It lasted until lunch."',
        '"HERE GRETE SKARN KILLED A BEAR WITH A SPOON. It is quite true, I am Grete Skarn. It was a big spoon."',
        '"HERE NOTHING EVER HAPPENED. We came up here with the children on Sundays. It was the best place in all the world."',
      ],
      whole: 'You sit for a while by the one where nothing ever happened. It is a very good place. You can see that.',
      gives: [coins(1.2), gear('rare', 'wrists')],
    },
  ],
  yields: {
    herb: [{ id: 'arnica', name: 'Hill Arnica', desc: 'For bruises. In the Highmarch they plant it by the door.', worth: 80 }, { id: 'gentian', name: 'Blue Gentian', desc: 'They make a spirit of the root. It is why nobody can remember verse sixty.', worth: 84 }],
    ore: [{ id: 'hornstone', name: 'Griffon Quartz', desc: 'It has been under a nest for a hundred years, and it has taken on an expression.', worth: 96 }, { id: 'spoiliron', name: 'Spoil Iron', desc: 'What the shaft threw out before iron was dear.', worth: 88 }],
    fishing: [{ id: 'char', name: 'Tarn Char', desc: 'It is as cold as the water, and it goes on being cold in the pan for longer than is natural.', worth: 40, eat: 0.75 }],
    bees: { id: 'cloverhoney', name: 'Summer Grass Honey', desc: 'There are nine cows in it, somewhere.', worth: 62, eat: 0.8 },
    fruit: [{ id: 'bilberry', name: 'Bilberries', desc: 'You will have a blue mouth for two days, and everybody will know where you have been.', worth: 30, eat: 0.6 }],
  },
  beasts: {
    tenth_cow: { name: 'The Tenth Cow', title: 'Nobody Owns Up to Her', kind: 'brute', level: 23, body: 'ram', scale: 2, tint: ['#7a4632', 0.5], abilities: ['e_boar_charge', 'e_ground_slam', 'e_trample'], trophy: { name: 'Cow Bell, Dented', desc: 'It has a V on it, scratched out, and a T, scratched out, and then a V.' } },
    old_draught: { name: 'Old Draught', title: 'It Comes In Under the Door', kind: 'caster', level: 25, body: 'storm_elemental', scale: 1.15, tint: ['#dfeaf4', 0.5], abilities: ['e_thunderclap', 'e_frost_shard', 'e_spark'], school: 'frost', hide: 'bare', trophy: { name: 'A Jar With a Draught in It', desc: 'Leave the lid on. Your grandmother was right about draughts.' } },
  },
  texts: {
    wagon: [text('Wagon of Lowland Songbooks', { says: 'The Host had heard that people up here will do anything for a song, and sent four hundred, printed, in praise of the Host. Every page has been used. It must have been a cold night. The box they came in has a second bottom.' })],
    courier: [text('Courier, Sung At', { says: 'He asked the way of a Varrick and then of a Tolm. It took him nine days, and he has heard all of it, twice, in two versions. There is not a mark on him. In his bag is an order to find out what the song is about.', gives: [coins(0.5), reveal(3, 1200)] })],
    hollow: [text('Sheep Bield', { says: 'Four dry walls in a cross, so that there is always one corner out of the wind. In the fourth corner, under the sheep, there is a stone, and under the stone somebody has hidden what the Tolm did not get. Or the Varrick.', gives: [coins(0.35), gear('uncommon')] })],
    perch: [text('Pit Boy\'s Dare', { says: 'One climbs up here to prove something, and then there is nobody up here to prove it to. So they have started a box. Everybody puts in the best thing they have, and takes nothing, and signs. You take something, and you sign.', gives: [gear('uncommon'), coins(0.3)] })],
    view: [
      text('Piper\'s Stone', { says: 'He would play here in the evenings, and both halls would open a window, and each of them would think it was for them. You can see both windows. They are open.' }),
      text('The Whole of It', { says: 'Grass, stone, wind, and a road that goes up as if it had been told to. Two smokes to the north are having an argument.' }),
    ],
    shrine: [
      text('Saint of the Second Helping', { says: 'She is stout, and she has a ladle. One tells her how it went. She does not say that it could have been worse. She only looks as if there were more in the pot.' }),
      text('The Winter Lamp', { says: 'It stands where the path does. When the snow comes, this will be the only thing one can see. Someone has knitted it a cover, against the frost.' }),
    ],
    notice: [text('An Offer to Both Clans', {
      text: '"The Host proposes to settle the dispute between the Varrick and the Tolm by taking the Long Valley off both of them." It is the only paper in the Highmarch that both clans have ever signed. They have signed it with an axe.',
      choices: [
        may('Leave it up, it does them good', 'You straighten it. Behind it, wedged into the crack, is what each of them had put there for the other to find: two purses. They are exactly as heavy as each other. Each of them will be furious.', [coins(0.5)]),
        may('Sit down, and see who comes to read it', 'It is four men with a white hand on their sleeve, and a new one, on thicker paper.', [foes(['@man', '@man', '@man'], [coins(0.6), gear('uncommon')], 'From the ridge on the left there is applause. After a moment, from the ridge on the right as well, but louder.')]),
      ],
    })],
    hermit: [
      text('He Knows How It Really Went', {
        text: '"I was the priest," he says. "At the wedding. I have been up here for thirty years, because every time I go down somebody buys me a drink and says, \'Go on, then.\'" He looks at your hands. You have not got a drink with you.',
        who: { name: 'Father Osk', title: 'He Was There', look: 'folk_monk' },
        choices: [may('Do not ask', 'You talk about the weather. He gets quite tearful about it. "The weather," he says. "How lovely." When you go, he gives you something he was once paid to keep his mouth shut.', [gear('uncommon')]), may('Ask him the way instead', '"To where?" he says, delighted. "Ask me the way to anywhere."', [reveal(5, 1300)])],
      }),
      text('The Goat\'s Lawyer', {
        text: '"She has been stolen nineteen times," she says, "by both sides, and in all that time nobody has asked her. I am taking it to court." There is a large goat next to her, reading over her shoulder, or at any rate eating something with writing on it.',
        who: { name: 'Ragna Quill', title: 'She Acts for the Goat', look: 'folk_magister' },
        choices: [may('Sign as a witness', 'You have not seen anything. That, she says, will make you the best one she has. The goat gives you a look, and she gives you a fee, which is not how it usually goes.', [coins(0.5)]), may('Give the goat a handful of herbs', '"She accepts," says her lawyer. The goat gets up, goes behind the rock, and comes back with something she has evidently been keeping as evidence.', [gear('uncommon')], { costs: { goods: { 'highmarch:f_arnica': 4 } }, note: 'Four Hill Arnica' })],
      }),
    ],
    deserter: [text('Went for a Smoke', {
      text: '"I went out for a smoke," he says, "and there was this view." He makes a movement with his pipe. "I thought, I will go back in when it stops." That was in the spring. He has a small tent and a very large map case.',
      who: { name: 'Surveyor Finch', title: 'Waiting for It to Stop', look: 'folk_corporal' },
      choices: [may('Buy the officer\'s things', '"He had two of everything," he says. "In case he met himself."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Look at the maps', 'They are very beautiful. There is not one fort on any of them. "I must have forgotten," he says. But he can show you all the places where the light is good.', [reveal(6, 1500)])],
    })],
    quarrel: [text('Point Four Hundred and Twelve', {
      text: 'It is about the score. A Varrick has taken a Tolm\'s goat, but while he was doing it the Tolm fell over, laughing. "One point to us," says the Varrick. "It does not count if I am laughing," says the Tolm. They have been here since Tuesday.',
      who: { name: 'Isa Varrick', title: 'One Point Up', look: 'folk_huntress' },
      choices: [
        may('It counts', '"HA," says the Varrick, and it comes back from four different hills. The Tolm pays you, and says that he would do it again, it was worth it, you should have seen her face.', [coins(0.45)]),
        may('It does not count', '"Again, then," says the Varrick at once. She gives the goat back, and goes off thirty yards, and turns round. You are paid to count to a hundred.', [coins(0.45)]),
        may('Two points to the goat', 'There is a long silence. Then they both begin to laugh, and it takes them some time, and when they have finished he has given her the goat and she has given it back. "Do not tell anybody," they say.', [coins(0.4), aura('rested')]),
      ],
      after: 'The chalk on the stone says: Varrick 206, Tolm 206, Goat 2.',
    })],
    riddle: [text('The Stone Bard', {
      text: 'It was a menhir until somebody sang to it for a hundred years. Now it will not stop, but it is well brought up, and it lets one join in:\n\n"I am broken if you say my name. The clans have never met me. The snow brings me, and a baby takes me away."',
      choices: [
        may('Silence', 'The stone does not answer, and it is beautiful. Something slides out from under it, very gently, so as not to spoil it.', [coins(0.7), gear('uncommon')]),
        may('Peace', '"That too," says the stone. "But that would not have scanned."', [coins(0.2)]),
        may('Sleep', '"With a baby in the house," says the stone, "yes. But no."', [coins(0.15)]),
      ],
      after: 'It hums. If you listen for long enough it is verse forty-one.',
    })],
    grave: [
      text('The Man Who Let Go', { text: '"HE HELD THE ROPE AS LONG AS HE COULD." Someone else has cut underneath, much later, and very deep: "IT WAS LONG ENOUGH."', kin: { who: 'highmarch:kit', word: 'You read the second line? That was me.\n\nThey let me down for eggs, and the bird came, and he held on, with his hands like that, till I was over the ledge. Then he let go of his end. It was the wrong end to let go of. I fell four feet. I have told everybody that I flew.\n\nHere. He was wearing it. I never knew what to do with it, and it is too warm to be kept in a drawer.' } }),
      text('Verse Seventy-Three', { text: '"SHE IS IN THE SONG. She would have liked that. She would have said that they got the nose wrong."', kin: { who: 'highmarch:hedda', word: 'Verse seventy-three! "With a nose like a prow and an arm like a plough." That was my mother. She heard it once, at this table, and got up, and I thought, now somebody dies.\n\nAnd she sang the second half. She had a voice like a door.\n\nHere, drink this. And take that with you, it was hers. If anybody asks, the nose was perfectly ordinary.' } }),
    ],
    idol: [text('The Cairn of Luck', {
      text: 'Every man who goes over the pass puts on a stone, and every man who comes back takes one off. It is a good deal taller than a house by now. At the bottom there is a bowl, for those who had no stone.',
      choices: [
        may('Put something in', 'The whole heap gives a kind of a sigh, and settles. You feel as if you had already come back.', [aura('might')], { costs: { coins: 0.2 }, again: 60 }),
        may('Take a stone off the top', 'It is not yours. You find that out at once.', [luck([1, 'The next one down moves as well, and the next. You get out from under it, mostly.', { t: 'hurt', share: 0.4 }, coins(0.4)], [1, 'Underneath it is what somebody had with him who did not have time for a stone. You put yours back on.', gear('uncommon')])], { note: 'You did not go over any pass' }),
      ],
    })],
    beast: [text('The Tenth Cow', { foe: 'highmarch:f_tenth_cow', says: 'Everybody in the Highmarch says that there are nine, and they look at their boots when they say it. In the place where she stood is all that has been left on nineteen battlefields by people who saw her coming.', gives: [gear('rare'), coins(0.5)] }), text('Old Draught', { foe: 'highmarch:f_old_draught', says: 'It goes out like a candle, and for the first time since your grandfather\'s day it is quite still up here. In the grass lies what it had blown off people, sorted by weight.', gives: [gear('rare'), coins(0.5)] })],
    captive: [text('A Bard in a Cage', { who: { name: 'Bard', title: 'In a Cage', look: 'folk_peddler' }, says: '"They asked me to sing something about them," he says. "So I did." He sings it for you. It has eleven verses, and he had got as far as the third before they put him in here. You give him the key to keep. He gives you what the last people paid him to stop.', gives: [coins(0.7), reveal(2, 1000)] })],
  },
});

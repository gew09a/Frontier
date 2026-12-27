import { ask, by, explore, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in Jadewater, and to whom. It is only looking after things, and it gives a receipt for each. In a country
 * where everybody is minding something for somebody, that sounded quite natural; and on the Steps, where they have had a guest
 * for two hundred years, they thought that it was the host. Levels 28 to 32.
 */
export const CUSTODY: Readonly<Record<string, TaleDraft>> = {
  good_house: {
    level: 29, name: 'We Thought He Had Come Home', giver: 'vigil', after: ['late'], minLevel: 27, weight: 1.4,
    text: 'There were soldiers at the gate, in the rain. They said, "We are the Host."\n\nWe have had a guest for two hundred years, and here, at last, was the host. I gave them the good house. They are still in it.',
    calls: 'They wash their feet in the bowls!',
    wait: 'They call it Rustwater Camp. It was the Good House. You will know it by the bowls. They wash their feet in them.',
    done: 'They have gone? And did not say good night. No. They would not know that there is somebody to say it to.\n\nI had thought that he would be sorry to be late. I have washed the bowls twice. The third time was only temper.',
    goals: [hold('rustwater_camp', 'Rustwater Camp cleared')], pay: { gear: ['chest', 'feet', 'back'] },
  },
  aunts: {
    level: 29, name: 'One Does Not Touch an Aunt', giver: 'oil', after: ['late'], minLevel: 27, weight: 1.2,
    text: 'West of here there are big trees that we call the aunts. One does not touch an aunt. The soldiers have cut a mouth in every one, for the sap.\n\nI cannot go in there and be quiet. You are not quiet.',
    calls: 'Step where it is wet! Not where it is sticky!',
    wait: 'Step where it is wet. Not where it is sticky. You would be there until my feast day.',
    done: 'I went along behind you with clay. One puts it in with two fingers. I have done sixty.\n\nThey will have scars. I told them that I had seen worse. That is what my aunt said to me.',
    goals: [hold('bleeding_trees', 'The Bleeding Trees left in peace')], pay: { gear: ['hands', 'legs', 'waist'] },
  },
  which_lark: {
    level: 29, name: 'Which Lark', giver: 'wim', after: ['off_what', 'with_her'], minLevel: 27, weight: 1.2,
    text: 'There\'s a toll up the north road, and they ask what ship you\'re off. Off the Lark, that\'s tuppence. Off the Second Lark, that\'s a shilling. "Doubtful provenance."\n\nThe first lot told them that! One of them lifted her hat to me.',
    calls: 'She hasn\'t got a hat! She\'d borrowed it!',
    wait: 'Don\'t say who sent you. Or say it was the first lot. Say that they were very rude about it.',
    done: 'It just says "Lark, 41 persons". All of us, with the same tick. They were only taking a shilling off anybody who looked cross.\n\nI\'ll have to say something to the first lot now. I\'ve never had to say anything to them but the one thing.',
    goals: [hold('orchid_toll', 'The Orchid Toll lifted')], pay: { gear: ['wrists', 'back', 'ring'] },
  },
  tar: {
    level: 29, name: 'There Has Been a Complaint', giver: 'short_vigil', after: ['listen'], minLevel: 27, weight: 1.2,
    text: 'There were never any complaints. It is the one thing that we say about ourselves. This morning I tasted the eels. They taste of roof.\n\nThe soldiers in the hills boil sap, and tip it into the stream. What had I expected, they said?',
    calls: 'I had expected eels!',
    wait: 'Northwest, uphill. If your boots stay behind, you have found it.',
    done: 'I have thrown back nineteen. The twentieth I ate on the top step, with the skin. It was only fair.\n\nI sent a note down with the basket. I have never before had to say that I was sorry about supper.',
    goals: [hold('sticky_yard', 'Sticky Yard shut')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  bittern: {
    level: 29, name: 'The Second Half of a Bittern', giver: 'poll', after: ['songbook'], minLevel: 27, weight: 1.6, hard: true,
    text: 'Do you know what a bittern does? He goes "oomp". Then he waits, and he goes "oomp" again, only lower. Eleven springs I\'ve sat there for the second!\n\nThey have built a fort on him. There\'s a trumpet. It does do two notes.',
    calls: 'They\'re both dreadful!',
    wait: 'East, in the reeds. If you hear an "oomp", stand absolutely still, whatever is hitting you.',
    done: 'I sat until my feet went. And about four in the morning he did it. It was so much lower than I thought! It\'s a sort of a chair being moved.\n\nI had to blow my nose, and of course that finished it.',
    goals: [hold('bittern_fort', 'Bittern Fort taken')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
  no_rest: {
    level: 30, name: 'Two, and Two, and Two, and Two', giver: 'old_measure', after: ['listen'], minLevel: 28, weight: 1.6, hard: true,
    text: 'He has his hand in the air. It does not come down.\n\nThere is a drum to the north, behind a wall, and there is no rest in it. The old one is waiting for the rest. He looks at your sword.',
    wait: 'His hand is still up. He is holding it there with the other one.',
    done: 'It has stopped. He lets it go on for much longer than you would have. Then the hand comes down on his knee, quite softly.\n\nHe pushes something across the moss to you with one finger. It is a drumstick, bitten through.',
    goals: [hold('fort_mildew', 'The drum in Fort Mildew silenced')], pay: { gear: ['chest', 'shoulders', 'ring'], rarity: 'rare' },
  },
  cabbages: {
    level: 29, name: 'Three Blinks Is Cabbages', giver: 'otho', after: ['bitterbark'], minLevel: 27, weight: 1.2,
    text: 'There\'s a star come down on the hill by the sea! I put my hat on my lamp and off it, three times, and it did three back. And next day I got forty cabbages!\n\nDoctor Blount says it\'s soldiers.',
    calls: 'Don\'t blink at it! You could get anything!',
    wait: 'It\'s called Heron Lamp, the cart man said. Don\'t blink at it! You could get anything.',
    done: 'It\'s gone out. And there were three boats in, and one of them had oranges. It\'s a ball, and there\'s another one inside!\n\nI did three with the lamp, to say sorry. Nobody came. I still think it was a bit of a star.',
    goals: [hold('heron_lamp', 'The Heron Lamp put out')], pay: { gear: ['head', 'feet', 'trinket'], goods: { eel_skewer: 3 } },
  },
  roll: {
    level: 30, name: 'Absent From Roll', giver: 'blount', after: ['moth_dust'], minLevel: 28, weight: 1.4,
    text: 'There are fourteen boys in that camp to the east, with water coming through on them, and every one is asleep. It\'s the fever. Whoever doesn\'t answer the roll gets no rations.\n\n"They\'ve been told," the sergeant said. They\'re ASLEEP!',
    calls: 'Don\'t step on anybody! They\'ll be the ones who aren\'t shouting!',
    wait: 'Don\'t step on anybody. They\'ll be the ones who aren\'t shouting.',
    done: 'Fourteen. We\'ve put them head to foot, and two in the kitchen. Small Otho reads them the list, every night. He says that if somebody says yes, he gets a cabbage.\n\nOne did. "Here," he said. He was quite cross about it.',
    goals: [hold('leaking_tents', 'Leaking Tents turned over')], pay: { gear: ['chest', 'legs', 'offhand'], goods: { potion: 3 } },
  },
  six_bell: {
    level: 30, name: 'Would You Please Cough', giver: 'sixth', after: ['loose_water'], minLevel: 28, weight: 1.2,
    text: 'You hear it? They strike a bell at the gate on the road. Twice for a cart with a cow.\n\nThat is the six. One rings it for the lamps. And I think, that is m\n\nThank you. That was a good cough.',
    calls: 'It has a chip in the rim! I do not say how I know!',
    wait: 'Southwest. It has a chip in the rim. I do not say how I know about the chip.',
    done: 'It is here. I shall take it back up the steps when I have learned what one says at the door.\n\nI rang it once, tonight. Down on the road, a man with a cow looked up, and took off his hat, and went home.',
    goals: [hold('frog_gate', 'The Frog Gate down')], pay: { gear: ['wrists', 'neck', 'waist'] },
  },
  extra_lamp: {
    level: 30, name: 'Nine Hundred and One', giver: 'dayafter', after: ['late'], minLevel: 28, weight: 1.2,
    text: 'Sorry. It\'s only that there are nine hundred and one. Some soldiers light a fire on the hill, before I\'ve got to the first landing.\n\nAnd the old ones look out, and say, "There, he is early!" They\'re so pleased. I haven\'t said.',
    calls: 'Could you put it out from the top down? That\'s how I\'d do it! Sorry!',
    wait: 'If it\'s lit, it\'s lit. Could you put it out from the top down? That\'s how I\'d do it. Sorry.',
    done: 'Nine hundred. I went up twice, and touched each one.\n\nIt was dark for a bit, and I could hear them not saying anything. And then I lit the first one, and somebody said, "There he is." Not late. Sorry. It\'s the oil. In my eye.',
    goals: [hold('dry_season_beacon', 'The Dry Season Beacon put out')], pay: { gear: ['back', 'ring', 'trinket'] },
  },
  dry_ground: {
    level: 30, name: 'They Tip It Out', giver: 'yssa', after: ['at_home'], minLevel: 28, weight: 1.3,
    text: 'There\'s a camp north of here on the last dry hill, with a ditch to keep the water off. It fills, and they tip it out. On the ground. On purpose.\n\nAnd if they see somebody with a jar, they take the jar.',
    calls: 'If there\'s a full bucket, put your hand over it!',
    wait: 'I\'ll not tell you what to do with them. If there\'s a full bucket, though, put a hand over it.',
    done: 'Nine jars. One\'s mine, and I know who four of the others are. So I\'m not the only one who comes here at night.\n\nI left them by the stone, and in the morning they\'d all gone, and they were full. Don\'t tell Orru.',
    goals: [[hold('last_dry_camp', 'Last Dry Camp broken up')], [explore('last_wet_stone', 'The jars set down by the wet stone', { at: by('last_wet_stone'), r: 45 })]], pay: { gear: ['feet', 'hands', 'neck'] },
  },
  one_wood: {
    level: 31, name: 'Received: One Wood', giver: 'nets', after: ['with_her'], minLevel: 29, weight: 1.6, hard: true,
    text: 'I have been given a paper. "Received, one wood, into care. To be returned as found." I have tried to tie this. There is no cord for it.\n\nThey have a fort to the east, called Billhook. They burn the wood, under soup.',
    calls: 'I do not ask you to bring it back as found!',
    wait: 'I do not ask you to bring it back as found. I ask you to go and find who has it.',
    done: 'I have untied it. It was a very poor knot, I was angry when I made it.\n\nI read the paper to the children, and one asked whether the trees will be angry when they come home. I have sent her out to plant some.',
    goals: [hold('fort_billhook', 'Fort Billhook taken')], pay: { gear: ['weapon', 'legs', 'head'], rarity: 'rare' },
  },
  one_coast: {
    level: 31, name: 'Item: One Coast, Wet', giver: 'percy', ender: 'crewe', after: ['resigned', 'roll', 'six_bell'], minLevel: 29, weight: 0.9,
    text: 'People bring me papers. The Host\'s receipts, one for a bell, one for a wood. They\'re numbered. It\'s a stock list! The last one says, "Verdance, harbour of. One. With contents."\n\nShow it to the Factor? And then the Harbourmaster, quickly!',
    calls: 'Contents! That\'s Miss Voss! I\'d run, only I\'ve got my slippers on!',
    wait: 'I\'d run, only I\'ve got my slippers on. I resigned in them.',
    done: '"The harbour will be taken into care, for one season." They\'d filled that in themselves.\n\nI\'ve put that stamp on nine hundred people. There is nobody in this town who doesn\'t know what one season is. Sit down. No. Don\'t. We had better both stand.',
    goals: [[ask('factor', 'The Factor reads it', 'Six hundred and four entries, no crossings out. Admirable. And a column for "wastage in transit". That is people, you know. One always puts it under W. I should go at a run, if I were you.')], [see('Take the list to Philomena Crewe')]], pay: { gear: ['ring', 'trinket'], goods: { potion: 3 } },
  },
  one_season: {
    level: 32, name: 'For One Season', giver: 'crewe', after: ['one_coast', 'one_wood'], minLevel: 30, weight: 2.2, hard: true, group: 3,
    text: 'Fourteen years I\'ve told everybody that I was keeping this chair warm. He\'s not coming, the real one. So whoever wants to take my harbour into care will have to talk to me.\n\nThey\'re at the Green Stockade, east. Take people with you.',
    calls: 'I\'ve got to be here, in case anybody asks who\'s in charge!',
    wait: 'Name, business, length of stay. Put "until it\'s done".',
    done: 'It\'s down? All of it? They were all out there, on the roofs, with their buckets. And then Connie Hatch called out, "Is that it, then, Harbourmaster?"\n\nI said, "That\'s it. Go to bed." I\'ve thrown the stamp in the harbour. It floated.',
    goals: [hold('green_stockade', 'The Green Stockade taken')], pay: { gear: ['weapon', 'chest', 'neck'], rarity: 'epic', ilvl: 33 },
  },
  off_nothing: {
    level: 32, name: 'Off Nothing', giver: 'marjory', after: ['off_what', 'which_lark'], minLevel: 30, weight: 2.2, hard: true, group: 3,
    text: 'Forty of them stood on the beach, dripping. "We\'re off nothing," one said. "We walked." So we gave them soup, and the old keep to dry out in.\n\nIt\'s six hundred now, and they take our people up to scrub. I let them in.',
    calls: 'I\'ll have the pot on! For whoever comes down!',
    wait: 'Fetch some others to go with you. I\'ll have the pot on. For whoever comes down.',
    done: 'Eleven of ours came down. And nine of theirs, with no coats on. Boys. And I thought, no. Not again.\n\nAnd one of them said, "Please, missus, we\'re off the Keep." So we\'re off to cut them a notch. They\'re doing the washing-up.',
    goals: [hold('mouldering_keep', 'The Mouldering Keep taken')], pay: { gear: ['weapon', 'shoulders', 'offhand'], rarity: 'epic', ilvl: 33 },
  },
};

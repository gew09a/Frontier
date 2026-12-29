import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontMaterial } from '../../gear/materials.ts';
import type { NodeId } from '../../types.ts';
import type { PersonRow } from '../people.ts';
import { OURS, place, type Pen } from '../write.ts';
import type { NodeWords } from '../words.ts';
import { COUNTRY, DEAF, DRUMS, PITS, STEPS, TEETH } from './nodes.ts';

/** The five places that came to be known later, with whoever lives there afterwards: Salt Teeth, The Tan Pits, Drumfield, Stepfield, Deafwater. Their lords stand in ../../foes.ts. */
export const FIVE_PEOPLE: readonly PersonRow[] = [
  // ── Salt Teeth ──
  { id: 'shore:cass', name: 'Cass Merriday', title: 'Has Read the Tide Wrong Once', look: 'folk_huntress', node: TEETH, at: 'banner', scout: true,
    lines: ['It comes in from behind. Everybody looks at the sea, and it comes in from behind.', 'I have got one dry sock. I am not telling anybody which.'] },
  { id: 'shore:jory', name: 'Jory Wick', title: 'Salts Everything', look: 'folk_innkeeper', node: TEETH, at: 'board', leads: true,
    lines: ['With salt one can keep a thing. I have kept the same herring since we got here. We have become quite close.', 'They scraped it off with their knives. I have got a rake. That is what is called progress.'] },
  { id: 'shore:abel', name: 'Abel Crane', title: 'Ran Once, and Is Proud of It', look: 'folk_miner', node: TEETH, at: 'workshop',
    lines: ['When the bell goes, run. Do not ask how far it is. The last one asked how far it is.', 'It is white all over, as if it had snowed. Then you lick your lips, and then you know.'] },
  // ── The Tan Pits ──
  { id: 'shore:ferrin', name: 'Ferrin Dole', title: 'Has Stopped Smelling It', look: 'folk_trapper', node: PITS, at: 'banner', scout: true,
    lines: ['Their dogs do not notice me any more. I have mixed feelings about that.', 'I went home for a night. They made me sleep outside, and I was already outside.'] },
  { id: 'shore:hesper', name: 'Hesper Coyle', title: 'Nessa\'s Sister. She Does Not Say So', look: 'folk_farmwife', node: PITS, at: 'board', leads: true,
    lines: ['My sister has got the one with the ribs and the sunset. I have got forty pits.', 'That one is lime, and that one is bark, and that one we do not know. It was full when we came.'] },
  { id: 'shore:bart', name: 'Little Bart', title: 'Fell In', look: 'folk_child', node: PITS, at: 'yard',
    lines: ['I fell in. Only up to here. Now nothing bites me. Nothing!', 'She has washed me four times. She says the fifth time she will just start again with a new one.'] },
  // ── Drumfield ──
  { id: 'shore:rill', name: 'Rill Hathaway', title: 'Walks on Her Toes', look: 'folk_huntress', node: DRUMS, at: 'banner', scout: true,
    lines: ['Step where I step. It is hollow. Whatever you do up here, somebody hears it through his feet.', 'I sneezed on Tuesday. They stood to arms for three hours.'] },
  { id: 'shore:oxley', name: 'Bram Oxley', title: 'Wakes Them at Six', look: 'folk_sergeant', node: DRUMS, at: 'board', leads: true,
    lines: ['Everybody sleeps badly here. One hears oneself turn over, and then one hears everybody else.', 'We have forbidden dancing. Two of them danced, and a tent fell down in the next row.'] },
  { id: 'shore:wren', name: 'Sister Wren', title: 'Plants Flowers in Drums', look: 'folk_priestess', node: DRUMS, at: 'shrine',
    lines: ['There were nine of them. I have put marigolds into eight. The ninth one hums, so I leave it.', 'It is good earth, and it has a skin round it. One could say that of most of us.'] },
  // ── Stepfield ──
  { id: 'shore:tilda', name: 'Tilda Rusk', title: 'Counts Steps', look: 'folk_warden', node: STEPS, at: 'banner', scout: true,
    lines: ['Four hundred and twelve. I have been up twice. I am not telling you what my knees call me.', 'They carry the soil up in baskets, every spring, because every winter it goes down by itself.'] },
  { id: 'shore:lorne', name: 'Gaffer Lorne', title: 'Had Flat Land, Once', look: 'folk_farmer', node: STEPS, at: 'board', leads: true,
    lines: ['Forty fields, and I cannot get the ox into any of them. We look at each other, he and I.', 'If you drop a turnip up here, you say goodbye to it.'] },
  { id: 'shore:wenna', name: 'Wenna Tate', title: 'Has Carried Up One Stone', look: 'folk_grocer', node: STEPS, at: 'workshop',
    lines: ['Somebody carried up every stone in that wall. I have carried up one. I have shown it to everybody.', 'It rains, and the top field comes down to visit the one below. In the evening we take it home.'] },
  // ── Deafwater ──
  { id: 'shore:noll', name: 'Noll Speke', title: 'Says It with His Hands', look: 'folk_monk', node: DEAF, at: 'banner', scout: true,
    lines: ['WHAT? No. Watch my hands. This is them. This is run. This is only cramp.', 'I have been shouting for two days, and I have just noticed that nobody asked me anything.'] },
  { id: 'shore:quill', name: 'Martha Quill', title: 'Writes It on a Slate', look: 'folk_reeve', node: DEAF, at: 'board', leads: true,
    lines: ['One does not hear the horn here, nor the dogs, nor one\'s husband. I have had worse postings.', 'It says here: PLEASE WIPE YOUR FEET. I hold it up, and they all wave back.'] },
  { id: 'shore:perkin', name: 'Old Perkin', title: 'Was Deaf Before. Feels at Home', look: 'folk_carter', node: DEAF, at: 'workshop',
    lines: ['They all shout at each other the whole day long. I have had forty years of practice. I just nod.', 'It is like wind, they say, only it never stops. I put my hand on the table, and then I know what they mean.'] },
];

export const FIVE_WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [TEETH]: {
    go: {
      name: 'Teeth, Seen from Inside', calls: 'And if you hear a bell, that isn\'t supper!',
      text: 'South there\'s black rock with the sea between it, and white all over. Salt. Without it everything we shoot is gone by Thursday.\n\nCass is down there watching how they do it. Find her. If the water\'s where she said she\'d be, wait.',
      wait: 'The south road. She\'s on the highest rock. She\'s learnt that.',
      done: 'You\'re dry! Stay there, don\'t move, I want to look at you.\n\nRight. They work when it\'s out, and they run when it\'s in. We\'re going in when it\'s in.',
    },
    picket: {
      name: 'The Ones Who Watch the Tide', calls: 'Two at a time! And watch your feet, it\'s slippery!',
      text: 'There\'s a picket on the south road, about twenty of them, round three fires. They watch the water for the others, and ring if it comes.\n\nNobody\'d ring for them. Take them in twos and threes. That\'s work for one, or for three.',
      wait: 'From the outside in. Whoever sits by the bell last has nobody left to ring for.',
      done: 'I heard the bell. Once. I thought, that\'s either them or you.\n\nI\'ve taken it down. It\'s a nice bell. I\'m going to be buried with it.',
    },
    camps: {
      name: 'At High Water', calls: 'Now! No, not now! Now!',
      text: 'When the sea\'s in they all sit up on the dry bits, close together, and tell each other how nearly it got them. {n} camps of that.\n\nThat\'s when we go. Five of us, one dry bit after the other.',
      wait: 'All {n} camps. If your feet get wet, you\'re in the wrong place, or it\'s the wrong time.',
      done: 'It\'s coming in, and nobody\'s running. That\'s the first time I\'ve seen it look puzzled.',
    },
    captain: {
      name: 'To the Minute', calls: 'She counts under her breath! Talk to her! Put her off!',
      text: '{captain} knows to the minute when it comes back. That\'s why they follow her. She stays out longest, and she\'s never had wet hair.\n\nBring her down. Then our banner, and hold it. They\'ll come with the tide, all at once.',
      wait: 'First her, then the banner. Put it above the white line. Everything below that belongs to somebody else.',
      done: 'She looked at the water at the end. She\'d have had another six minutes.\n\nIt\'s ours. It\'s wet, it\'s sharp, and I\'d not swap it.',
    },
    wagon: {
      name: 'Four Hundred Sacks, Empty', calls: 'Lick nothing! I mean it! They\'ll dare you!',
      text: 'Now we need people with rakes. They\'re loading, they\'ve got four hundred empty sacks with them, and somebody\'s told them it\'s the seaside.\n\nHelp them, and walk with them. And don\'t tell them about the bell before they\'re here.',
      wait: 'In the yard, then along the south road. The oxen will want to lick everything. That\'s how you know you\'re close.',
      done: 'It\'s WHITE. It\'s all just lying there! At home that was a month\'s wages!\n\nJory Wick. What\'s the bell for? Why\'s everybody looking at the bell?',
    },
    build: {
      name: 'Something That Stays Dry', cheers: 'Higher! I\'ve seen where the seaweed is!',
      text: 'I put up a shed on the first day. It was a good shed. On the second day a crab was living in it, and on the third day it was the crab\'s.\n\nEight pieces of wood. This time I\'ve asked Cass where the water stops.',
      wait: 'Wood. The sea brings some too, but it wants it back.',
      done: 'It\'s stood through two tides. The crab came and looked. I told him, full up.',
    },
    after: {
      name: 'What the Tide Leaves', cheers: 'And if it\'s got my shed on, leave it be!',
      text: 'The Vhar are gone from the old camps, and now the sea puts things there. They walk about on the dry bits as if they\'d been asked.\n\nEight fewer. I can\'t dry herring next to something that wants to eat it.',
      wait: 'Where the camps were, above the white line. It\'s not all from the sea. Some of it has only got hungry.',
      done: 'Three rows of herring, and nothing missing. I\'ve named the herring. That was a mistake.',
    },
  },
  [PITS]: {
    go: {
      name: 'Follow Your Nose', calls: 'If you stop smelling it, turn back! Then it\'s too late!',
      text: 'I needn\'t tell you the way. Go south-east until you\'d rather not, and then go on. They tan there, for the whole country, in forty pits.\n\nFerrin\'s lying in front of it. He\'s been there a week. Be kind to him. From upwind.',
      wait: 'An hour before you see it, you\'ll know.',
      done: 'You\'ve gone green. That passes. After three days you only think that something\'s the matter with the bread.\n\nCome and lie down. I\'ve kept you the good end.',
    },
    camps: {
      name: 'Nobody Eats Outside', calls: 'Don\'t breathe in! Don\'t breathe in until I say!',
      text: 'There are {n} camps round it, and they\'ve all pitched on the side the wind comes from. So we know where they are, and they don\'t notice who\'s coming. They can\'t smell anything any more.\n\nBreak all {n} of them.',
      wait: 'All {n}. If you can\'t find the next one, go where the air\'s best.',
      done: 'All of them. And nobody\'s dog barked. I could have come in with a brass band.',
    },
    captain: {
      name: 'His Boots Were Somebody', calls: 'Not into the pits! Whatever happens, not backwards!',
      text: 'That\'s {captain}. Everything he\'s got on has been in one of those pits, and he can tell you what it was called.\n\nBring him down, and don\'t fall into anything. Then the banner. The wind will tell the whole valley that it\'s ours.',
      wait: 'Keep to the planks. If there\'s a skin on it, it isn\'t ground.',
      done: 'He\'s in number nine. He\'d have wanted that. I don\'t know that he\'d have wanted that.\n\nWell. He\'ll keep.',
    },
    wagon: {
      name: 'People Who Know Their Trade', calls: 'Tell them it\'s bracing!',
      text: 'The tanners are loading. They\'ve asked what the air\'s like. I\'ve told them it\'s got body.\n\nLend a hand, and bring them here. If they stop at the last hill and look at you, that\'s normal. Push.',
      wait: 'They\'re packing lime, bark, and flowers. The flowers won\'t help.',
      done: 'Forty. Look at that! Forty pits, and stone-lined! My sister\'s got ONE!\n\nHesper Coyle. You may go now, you\'re dripping. I\'ll shout if I need anybody. You\'ll smell it if I shout.',
    },
    build: {
      name: 'A Rail round Each of Them', cheers: 'That\'s one! Thirty-nine to go! Mind that one!',
      text: 'We\'ve lost a dog, a bucket, and nearly Bart. He was only in up to here, and his mother won\'t take him back until I\'ve shown her a rail.\n\nEight pieces of wood. I\'ll start with number nine.',
      wait: 'Wood. Not the planks. We walk on the planks.',
      done: 'It holds. I\'ve leaned on it. I\'ve had Bart lean on it.\n\nThe dog came back, by the way. He\'s bald. He seems very pleased about it.',
    },
    after: {
      name: 'They Want Them Back', cheers: 'And bring me the skins! No, really! Bring me the skins!',
      text: 'I\'ve got four hundred hides hanging out there, and in the evening their relatives come. They sit in the old camps and look at the washing line.\n\nEight fewer. I\'ve no objection to a visit. It\'s the way they look at me.',
      wait: 'In the old camps, on the side where the air\'s good. They\'re not stupid.',
      done: 'It\'s quiet at the line. I\'ve taken down the one with the face. I think that was the one that mattered.',
    },
  },
  [DRUMS]: {
    go: {
      name: 'On Tiptoe', calls: 'Take your boots off! I\'m not joking!',
      text: 'Everybody they\'ve got left sleeps at Drumfield, in turns. And the ground there is hollow, so if one of us puts his foot down, all of them turn over.\n\nRill\'s in front of it. She hasn\'t put her heels down since Sunday.',
      wait: 'Quietly. When you think you\'re being quiet, be quieter than that.',
      done: 'Shh. You breathe like a horse.\n\nIt\'s all right. I\'ve told them it\'s a horse. I went clop, with two stones.',
    },
    camps: {
      name: 'Between Two Beats', calls: 'On the beat! Step on the beat!',
      text: 'There are {n} camps before it, and a drum that never stops, day and night, so that the others can sleep. If it stops, they wake up.\n\nSo break all {n}, and leave the drummer till last.',
      wait: 'All {n} camps. If it suddenly gets quiet, run.',
      done: 'He went on drumming the whole time. There was nobody left, and he drummed.\n\nI let him finish the piece.',
    },
    captain: {
      name: 'Nobody Sleeps When He Does Not', calls: 'When he lifts both arms, that isn\'t for you! That\'s for the others!',
      text: '{captain}. He\'s got nine drums, and he knows by the sound of each who\'s walking on the other side of the field. He\'s known about us since we were born.\n\nThen let him hear it. Bring him down, and hold what you\'ve got.',
      wait: 'Street by street, and then him. He\'ll drum them up. Get to the drums before they get to you.',
      done: 'The last one\'s still humming. I\'ve put my hand on it. It doesn\'t stop, it only gets friendlier.\n\nI\'m going to put my heels down now. Look. Both of them.',
    },
    wagon: {
      name: 'Tell the Oxen', calls: 'Straw round the wheels! And round the goat!',
      text: 'They want to come here with wagons. Over that ground! I\'ve sent them forty sacks of straw, for the wheels, and a note for the oxen.\n\nHelp them load, and walk beside it. One can hear it from the High Seat, so be polite.',
      wait: 'Straw, then sacks, then people. In that order round the axle.',
      done: 'Right! Everybody down! QUIETLY!\n\nWho\'s that shouting? Oh. That was me. Bram Oxley. It comes back at one from below, doesn\'t it?',
    },
    build: {
      name: 'Every Nail Twice', cheers: 'Lovely! Now once more, and softer!',
      text: 'Whenever we knock in a nail, somebody knocks back. Underneath. We\'ve stopped, and it hasn\'t.\n\nEight pieces of wood, and I\'ll have pegs made. One can push a peg. One can push it and hold one\'s breath.',
      wait: 'Wood. Put it down. Don\'t drop it. PUT it down.',
      done: 'It\'s up, and nobody\'s knocked. We\'re all standing round it, being proud, and nobody dares clap.',
    },
    after: {
      name: 'They Never Got Up', cheers: 'And wipe your feet! It echoes!',
      text: 'Some of them went to bed here before our time and haven\'t been told that it\'s over. At night they get up for their watch.\n\nThey\'re in the old camps. Eight of them, and the relief needn\'t come any more.',
      wait: 'They\'re punctual. If nobody\'s there, wait until six.',
      done: 'I went round at six, and there was nobody to wake. So I woke our lot. One has to wake somebody.',
    },
  },
  [STEPS]: {
    go: {
      name: 'Up, and Then Up', calls: 'Don\'t count them! It only makes it more!',
      text: 'There\'s a valley that isn\'t on anything. Forty fields, one above the other, and every handful of soil carried up in a basket. Stepfield. It feeds half of them.\n\nTilda\'s found it. She\'s at the bottom. She says she\'s staying at the bottom.',
      wait: 'Behind the great trees, and then up. If it\'s flat, you\'re not there.',
      done: 'Look at it. I\'ve got a brother who says he\'s a farmer. He\'s got one field, and it lies down.\n\nI don\'t like this one. I don\'t like taking it off anybody. But we\'re hungry, and so are they.',
    },
    camps: {
      name: 'From the Top Down', calls: 'What rolls is ours!',
      text: '{n} camps, and each of them has a heap of stones and a slope under it. You see the difficulty.\n\nSo don\'t go up. Go round, and come down. And don\'t trample the beans, whoever they belong to in the end.',
      wait: 'All {n}. If a stone\'s coming, step aside. If a wall\'s coming, you\'re below the wrong field.',
      done: 'And the beans are standing. I was more worried about the beans than about you. I\'m sorry. I\'ve said it now.',
    },
    captain: {
      name: 'She Carried Half of It Herself', calls: 'Duck! And then duck again! She never throws just one!',
      text: '{captain}. They say she carried half this valley up here herself, on her back, before she was twenty. Now she throws pots.\n\nI wish it were somebody else. Bring her down. Then the banner, and don\'t put it in the lettuce.',
      wait: 'The yards first, then her. She aims at where you\'re going to be. Be somewhere else.',
      done: 'She\'s sitting with her back to the wall of the top field. We\'ve left her there. One can see all of it from there.\n\nI\'ll water it. Somebody has to water it.',
    },
    wagon: {
      name: 'As Far as the Wheels Go', calls: 'And bring baskets! Lots of baskets!',
      text: 'The farmers are loading. They\'ve packed ploughs. I wrote to them: no ploughs. I wrote: baskets. So they\'ve packed the ploughs in baskets.\n\nHelp them, and come up with them as far as the wheels go. After that it\'s backs.',
      wait: 'In the yard, looking for somewhere to put an ox. There isn\'t anywhere to put an ox.',
      done: 'Where are the fields? No, I mean, where do they lie?\n\nThey don\'t. Oh. Lorne. They call me Gaffer. I\'m going to have to think about the ox.',
    },
    build: {
      name: 'The Third Wall from the Top', cheers: 'Lean on it! Everybody lean on it!',
      text: 'It rained, and field three came down to visit field four. Then they went on together to see field five.\n\nEight pieces of wood, to hold it until we\'ve learnt how they lay the stones. It can\'t be hard. It\'s only four hundred years of practice.',
      wait: 'Wood, up here. I know. I know it\'s up here.',
      done: 'It\'s holding. Field three\'s home again. A bit of it is still field five, but one can\'t have everything.',
    },
    after: {
      name: 'Scarecrows Would Not Help', cheers: 'Shut the gate! All forty of them!',
      text: 'We put up a scarecrow, and in the morning it was wearing its hat the other way round, and the beans were gone. It comes out of the old camps.\n\nEight fewer of whatever it is. And if one\'s got a hat on, that\'s ours.',
      wait: 'In the old camps, below the beans. It\'s always whatever is just below the beans.',
      done: 'Beans tonight! And tomorrow. I\'d forgotten what it\'s like when it\'s the same thing twice.',
    },
  },
  [DEAF]: {
    go: {
      name: 'Nobody Will Hear You Coming', calls: 'I said, NOBODY WILL! Oh, never mind!',
      text: 'At the head of the valley a whole river falls off the mountain. After an hour there you hear nothing else, and after two you don\'t hear that. The Vhar talk with their hands.\n\nNoll\'s up there. Wave, and he\'ll wave back. I don\'t know what it means.',
      wait: 'Up the valley, until you can\'t hear me any more. Then look for somebody waving.',
      done: 'WHAT? Did you bring anything? ANYTHING! No, not bring, WAS THERE A LETTER?\n\nNever mind. Look at my hands.',
    },
    camps: {
      name: 'They Would Have to Look Up', calls: 'Nobody can hear me say this, so I\'ll say it! Good luck!',
      text: '{n} camps, and you could drop an anvil behind any of them. They don\'t listen. They look. So don\'t be where they\'re looking.\n\nBreak all {n}. Don\'t bother shouting to each other.',
      wait: 'All {n}. They put one man on a rock to look round for the rest. Begin with him.',
      done: 'The last lot were playing dice. They never even looked up. I\'ve got the dice. I\'ve got them here. They only have fives on them.',
    },
    captain: {
      name: 'He Never Says Anything', calls: 'Watch his hands! It\'s the only warning there is!',
      text: 'That\'s {captain}. I\'ve watched him for a week, and he\'s told one joke. All of them laughed. I nearly did.\n\nHe talks with both hands, and there\'s an axe in each. Bring him down, and hold the banner. You won\'t hear them coming for it.',
      wait: 'Look round every now and then. I mean that. Look round now.',
      done: 'He said something at the end. With one hand. I\'ve asked, and nobody can tell me what it was.\n\nI\'ve written it down. I\'ve drawn it, I mean.',
    },
    wagon: {
      name: 'Write It on the Side', calls: 'Wave when you\'re there! Both arms!',
      text: 'They\'re loading for up here. I\'ve told them it\'s peaceful. I couldn\'t think of another word for it.\n\nLend a hand, and come up with them. And if they ask you something on the last mile, just nod.',
      wait: 'In the yard. Say what you\'ve got to say while you\'re down there.',
      done: 'It says on her slate: ARE WE THERE. And under it: IS IT ALWAYS LIKE THIS.\n\nYou nod. She writes: MARTHA QUILL. I WILL TAKE IT.',
    },
    build: {
      name: 'One Has to See Them Come', cheers: 'She holds up a slate: STRAIGHTER!',
      text: 'It says on her slate: I LEANED ON THE FENCE AND THERE WAS A VHAR ON THE OTHER SIDE LEANING ON IT TOO.\n\nShe turns it over. EIGHT PIECES OF WOOD. SOMETHING ONE CAN SEE THROUGH.',
      wait: 'She taps the slate. It still says EIGHT.',
      done: 'She writes for quite some time. Then she wipes it off again, and writes: GOOD.',
    },
    after: {
      name: 'Behind Her Back', cheers: 'She holds up a slate: DO NOT WAKE THEM!',
      text: 'Her slate says: THERE WAS SOMETHING IN THE KITCHEN. IT HAD BEEN THERE FOR A WHILE. She has drawn it. It has too many teeth, or she can\'t draw.\n\nEIGHT FEWER. OLD CAMPS.',
      wait: 'She points behind you. Then she laughs. Then she really points behind you.',
      done: 'She writes: I TURNED ROUND ELEVEN TIMES TODAY. NOTHING.\n\nAnd very small, in the corner: THANK YOU.',
    },
  },
};

const wild = (...ids: string[]): readonly EnemyId[] => ids.map((id) => `front:wild_${id}` as EnemyId), stuff = (family: 'metal' | 'timber' | 'fibre' | 'hide', step: number, at: NodeId): string => frontMaterial(family, step, COUNTRY[at]).id;
/** What those who live there want: what lives round about, and what stood there before anybody. */
export const fiveLife = ({ quest }: Pen): readonly TaleDef[] => [
  quest(TEETH, 'licked', {
    name: 'They Have Got a Taste for It', giver: 'shore:jory', open: OURS, keep: OURS, deeds: 60, goods: { [stuff('hide', 0, TEETH)]: 6 },
    text: 'I spread it out to dry, and in the morning it\'s been licked. In rows. Very thorough. Goats.\n\nI don\'t grudge them a lick. But they\'ve told the others, and now I\'ve got goats queueing. Six fewer, please. Then the rest can have the edge.',
    wait: 'White ones, with a white beard. If the beard\'s clean, it hasn\'t started yet.',
    done: 'Two sacks full since yesterday, and only one wet corner. That\'s the old one. I\'ve let him have that corner.',
    goals: [{ t: 'kill', enemies: wild('lick_goat'), count: 6, label: 'Lick Goats', area: place(TEETH) }],
  }),
  quest(TEETH, 'needle', {
    name: 'How High It Was', giver: 'shore:abel', open: OURS, keep: OURS, deeds: 40, goods: { stew: 3 },
    text: 'There\'s a needle of rock out there with notches in it. How high the sea came, I think, year by year. I got in up to my knees, and then I heard the bell.\n\nGo and look where the top one is. I\'d sleep better.',
    wait: 'The thin one, that leans. Look for the highest notch, and then look for a higher one.',
    done: 'Above your head? How far above your head?\n\nI see. No, that\'s good to know. I\'m going to go and sleep on the roof.',
    goals: [{ t: 'explore', area: place(TEETH, '_mark'), r: 14, label: 'Look for the highest notch' }],
  }),
  quest(PITS, 'line_thieves', {
    name: 'Off the Washing Line', giver: 'shore:hesper', open: OURS, keep: OURS, deeds: 90, goods: { [stuff('hide', 1, PITS)]: 5 },
    text: 'Hounds. They come out of the reeds, four or five together, and each of them takes a hide off the line and walks away with it. Not running. Walking.\n\nFive of them. And if they\'ve got one of mine, I want it back, chewed or not.',
    wait: 'In the reeds. You\'ll see the hide first, and then you\'ll see that there\'s something under it.',
    done: 'That\'s the good calf. That was the good calf. Never mind. It\'s got ventilation now.',
    goals: [{ t: 'kill', enemies: wild('sump_hound'), count: 5, label: 'Sump Hounds', area: place(PITS) }],
  }),
  quest(PITS, 'number_forty_one', {
    name: 'I Counted Forty', giver: 'shore:bart', open: OURS, keep: OURS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'There are forty. Everybody says there are forty. But there\'s one over there that\'s tipped over, and it\'s much bigger, and that\'s forty-one.\n\nWhat did they put in THAT? Can you go and look? I\'m not allowed near anything that\'s round.',
    wait: 'The big one that\'s fallen over. Look inside. Is there a leg?',
    done: 'Only rain? And a frog?\n\nWas it a big frog? How big? Then maybe that\'s what it was for.',
    goals: [{ t: 'explore', area: place(PITS, '_mark'), r: 14, label: 'Look into the tipped vat' }],
  }),
  quest(DRUMS, 'taps_back', {
    name: 'Somebody Taps Back', giver: 'shore:wren', open: OURS, keep: OURS, deeds: 90, goods: { potion: 4 },
    text: 'There are two feet out there, of stone, and nothing above the ankles. When I water the marigolds, something taps. From over there. I tapped back, out of politeness.\n\nWould you go and say that I\'m only watering?',
    wait: 'By the great feet. Tap three times. It likes three.',
    done: 'It did the first half of a song? I know that one. My mother used to sing the second half.\n\nI think I\'ll go over there this evening.',
    goals: [{ t: 'explore', area: place(DRUMS, '_mark'), r: 14, label: 'Go to the great feet, and tap' }],
  }),
  quest(DRUMS, 'underneath', {
    name: 'It Goes Round Underneath', giver: 'shore:oxley', open: OURS, keep: OURS, deeds: 130, goods: { [stuff('metal', 2, DRUMS)]: 4 },
    text: 'I do my round up here at night, and somebody does his round down there. We meet at the third row of tents. I say good evening. It says nothing, but the pegs come out.\n\nThree of those, before it\'s learnt to answer.',
    wait: 'Where the ground\'s been turned over and nobody\'s got a spade. Stamp. They come up to see who it is.',
    done: 'I did my round last night, all by myself. Nobody met me.\n\nI said good evening at the third row anyhow. One gets used to people.',
    goals: [{ t: 'kill', enemies: wild('furrow'), count: 3, label: 'Furrows', area: place(DRUMS) }],
  }),
  quest(STEPS, 'snouts', {
    name: 'Forty Fields and a Snout', giver: 'shore:lorne', open: OURS, keep: OURS, deeds: 110, goods: { stew: 6 },
    text: 'I can\'t get an ox up here. I can\'t get a cart up here. But a hog, a hog gets up here, and brings his cousins.\n\nFive of them. Start at the top, then they roll down to the kitchen by themselves.',
    wait: 'In whichever field we\'ve just sown. They can read a calendar, those beasts.',
    done: 'You did start at the top. There\'s a hole in the kitchen wall, and a very surprised cook.\n\nWorth it.',
    goals: [{ t: 'kill', enemies: wild('orchard_hog', 'stubble_stag'), count: 5, label: 'Hogs, and whoever comes with them', area: place(STEPS) }],
  }),
  quest(STEPS, 'read_tree', {
    name: 'What It Says on the Tree', giver: 'shore:wenna', open: OURS, keep: OURS, deeds: 80, goods: { potion: 3 },
    text: 'There\'s an old elm with letters cut into it, all the way round, and it goes on up where nobody can reach. Edwin at the portal\'s told me what some of them mean.\n\nGo and see whether it says BASKET anywhere. I\'ve got a feeling about it.',
    wait: 'Go once all the way round. It begins at the bottom, on the side where the sun is.',
    done: 'Names? And beside each of them a number? And the biggest number\'s an old woman\'s?\n\nThat\'s how many she carried. I knew it. I\'m going to go and cut mine in. It\'s going to say ONE.',
    goals: [{ t: 'explore', area: place(STEPS, '_mark'), r: 14, label: 'Read the letter elm' }],
  }),
  quest(DEAF, 'into_the_horn', {
    name: 'Say Something into It', giver: 'shore:perkin', open: OURS, keep: OURS, deeds: 70, goods: { potion: 3 },
    text: 'There\'s a great horn standing up there that nobody blows. I put my ear to it. I know. Habit.\n\nAnd I HEARD something. Forty years, and I heard something! Go and listen, would you? If you don\'t hear it, don\'t tell me.',
    wait: 'Put your ear right in. The left one\'s better. Mine is.',
    done: 'Birds? It was birds? What sort?\n\nNo, tell me slowly. I want to have all of it.',
    goals: [{ t: 'explore', area: place(DEAF, '_mark'), r: 14, label: 'Listen at the great horn' }],
  }),
  quest(DEAF, 'not_our_washing', {
    name: 'Not Our Washing', giver: 'shore:quill', open: OURS, keep: OURS, deeds: 100, goods: { [stuff('fibre', 1, DEAF)]: 6 },
    text: 'Her slate says: THERE IS WASHING ON THE LINE AND IT IS NOT OURS. She turns it over. IT LOOKED AT ME.\n\nShe wipes it, and writes a five, very large, and underlines it.',
    wait: 'She holds up a shirt, and then a finger, and then she flaps her arms.',
    done: 'She writes: THE LINE IS EMPTY. Then: I MISS THE BLUE ONE.',
    goals: [{ t: 'kill', enemies: wild('shawl'), count: 5, label: 'Shawls', area: place(DEAF) }],
  }),
];

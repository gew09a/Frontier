import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontMaterial } from '../../gear/materials.ts';
import { FEW } from '../size.ts';
import { ALWAYS, OURS, own, place, war, type Pen } from '../write.ts';
import { BELLOWS, CACHE, COUNTRY, MEADOW, STAIR, WARGATE, THRESHOLD } from './nodes.ts';

/** One for each thing one can do here besides fighting, or would walk past: whoever has done it once knows that it is there. */
const stuff = (family: 'metal' | 'timber' | 'fibre' | 'hide', step: number, at: string): string => frontMaterial(family, step, COUNTRY[at as keyof typeof COUNTRY]).id;
const RED_CROWN = 'front:old_red_crown' as EnemyId;

export const firsts = ({ quest }: Pen): readonly TaleDef[] => [
  // ── Before Gull Stair ──
  quest(STAIR, 'horn', {
    name: 'It Is Not for Decoration', giver: 'shore:rook', after: ['go_1'], open: ALWAYS, aside: true, deeds: 40, goods: { potion: 2 },
    text: 'That thing on your belt is a horn. I\'ve seen somebody drink out of his.\n\nBlow it before you go in, and some of ours come running and stay with you for a while. I\'d do it for you. But I\'m a bush.',
    calls: 'Breathe in first! In! Then out!',
    wait: 'Half a mile from one of our banners somebody still hears you. After that you\'re only making music.',
    done: 'I heard it. Everybody heard it. Somebody up there answered, out of politeness.\n\nBut ours came. I\'ve asked them why, and they don\'t know either. They hear it, and they\'re already running.',
    goals: [own('horn', STAIR, 'Blow the war horn, and have somebody come')],
  }),
  // ── What the camp grows by ──
  quest(THRESHOLD, 'crates', {
    name: 'Something to Put in It', giver: 'front:quartermaster', after: ['first'], open: ALWAYS, aside: true, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'Everybody wants a wall, and they ask me for it. I\'ve got nails for half a door, and I could fill a wagon with lists.\n\nIron, oak, hides, meat, whatever you\'ve picked up. Bring it to the stores. What\'s in them gets built. What isn\'t gets talked about.',
    wait: 'It takes four of the simple stuff to be worth carrying in. Of the good stuff, fewer. I weigh it in my head.',
    done: 'I\'ve crossed out NONE and written SOME. That\'s the first time one of my lists has got better.\n\nIt won\'t last. But I\'ve seen it.',
    goals: [war('give', THRESHOLD, 'Bring something for the stores at the portal')],
  }),
  // ── Gull Stair, as it grows ──
  quest(STAIR, 'hammer', {
    name: 'You Have Two Hands', giver: 'shore:ida', open: OURS, keep: OURS, deeds: 60, goods: { [stuff('timber', 0, STAIR)]: 6 },
    text: 'Everybody here is building something, and you\'re standing there with two hands.\n\nThey\'re always at one thing at a time. Go to where the hammering is, and hammer. Three goes. Nobody will ask whether you\'ve learnt it, they haven\'t either.',
    calls: 'The flat end! Hit it with the flat end!',
    wait: 'If nobody\'s hammering, they\'ve run out of things to hammer. Then bring some to the stores.',
    done: 'It\'s straight. I put an egg on it, and it stayed where it was.\n\nThat\'s the only straight thing in this whole country. I\'ve told people not to lean on it.',
    goals: [war('build', STAIR, 'Lend a hand with whatever they are building', 3)],
  }),
  quest(STAIR, 'spare', {
    name: 'Somebody Will Fight in It', giver: 'shore:ida', open: OURS, keep: OURS, stands: 'barracks', deeds: 60, goods: { potion: 3 },
    text: 'Don\'t throw your old things away. I\'ve got men here in things that were thrown away once already.\n\nWhatever you\'ve grown out of, bring it to the barracks. Somebody puts it on, and then he stands there a bit longer. That\'s all it is.',
    calls: 'Boots! If you\'ve got boots!',
    wait: 'Not the rubbish from the portal. That\'s what they\'re wearing now.',
    done: 'It\'s too big for him. He says it\'s perfect. He\'s put it on over the other one, and he\'s walking up and down so that people see it.',
    goals: [war('spare', STAIR, 'Hand in a piece of gear at the barracks')],
  }),
  quest(STAIR, 'roof', {
    name: 'A Roof over the Anvil', giver: 'shore:dob', open: OURS, keep: OURS, stands: 'workshop', deeds: 70, goods: { [stuff('metal', 0, STAIR)]: 8 },
    text: 'We\'ve got a workshop. With a roof. Holt\'s been hitting things in the rain since we got here, she\'ll spit.\n\nGo in and make something. I don\'t mind what. It\'s the first thing that gets made up here, and I want to have been standing next to it.',
    wait: 'In at the front, where it\'s hot. I\'ll be here. I\'m not going anywhere until it\'s done.',
    done: 'And I was standing next to it. Everybody saw me.\n\nI\'d have made the handle longer. But I break stones, so what do I know about ends.',
    goals: [war('made', STAIR, 'Make something in the workshop of Gull Stair', 1, { plot: 'workshop' })],
  }),
  // ── Red Meadow ──
  quest(MEADOW, 'scales', {
    name: 'Scales and Sacks', giver: 'shore:nessa', open: OURS, keep: OURS, aside: true, deeds: 160, hard: true, goods: { potion: 4, [stuff('hide', 0, MEADOW)]: 8 },
    text: 'There\'s a house in the rocks near here, all scales and sacks. The Tally House. Whoever\'s working in there tonight, he isn\'t one of ours.\n\nGo in, and go all the way through. Take friends, if you\'ve got any. If you haven\'t, go slowly.',
    calls: 'If somebody wants to weigh you, say no!',
    wait: 'In at the door, and on until there\'s nobody left to ask. There\'s a way out at the end.',
    done: 'All the way through? Turn round. And the other side.\n\nGood. I\'ve heard that people come out of there lighter, and I didn\'t like to ask by what.',
    goals: [war('hall', MEADOW, 'Clear the Tally House, alone or with others', 1, { hall: 'tally' })],
  }),
  quest(MEADOW, 'red_crown', {
    name: 'As Big as a Hay Cart', giver: 'shore:orrin', open: OURS, aside: true, deeds: 120, hard: true, goods: { stew: 4, [stuff('fibre', 0, MEADOW)]: 8 },
    text: 'There\'s a stag out in that grass as big as a hay cart, and red all over. The Vhar go round him. I\'ve never seen them go round anything.\n\nEvery hour he\'s somewhere else. Take somebody along. Don\'t stand in front of him, that\'s where the horns are.',
    calls: 'If you see two of him, sit down for a bit!',
    wait: 'If there\'s nothing there but trodden grass, somebody\'s been quicker. Give it an hour.',
    done: 'So he\'s real. I\'d told myself he was a bush, so that I could sleep.\n\nKeep whatever he had on him. No, don\'t show me. I had cows. I was very happy with cows.',
    goals: [{ t: 'kill', enemies: [RED_CROWN], count: 1, label: 'Bring down the Red Crown', area: place(MEADOW) }],
  }),
  // ── The Bellows ──
  quest(BELLOWS, 'shines', {
    name: 'It Was Raining, Though', giver: 'shore:tib', open: OURS, deeds: 90, goods: { stew: 2, potion: 2 },
    text: 'I saw something shine. Up there, where nobody goes. Corporal Vetch says it was the sun. But it was raining.\n\nThere are stones, and you can jump from one to the next. I counted five. I\'m not allowed. Are you allowed?',
    calls: 'Don\'t look down! What does it look like down here?',
    wait: 'If you fall off you have to start again from the bottom. I don\'t make the rules.',
    done: 'What was it? Was it a crown?\n\nOh. Well, I\'d have climbed up for that too. Who put it there? And why didn\'t he come back? And can I have the box?',
    goals: [own('cache', BELLOWS, 'Climb up to whatever shines, and open it', 1, { wild: CACHE })],
  }),
  // ── The portal again, for whoever comes back to it ──
  quest(THRESHOLD, 'smaller_one', {
    name: 'A Smaller One', giver: 'shore:hollis', after: ['counted'], open: ALWAYS, group: FEW, deeds: 100, goods: { potion: 4 },
    text: 'Do you hear that? Drums. Behind us. They\'ve put up a gate, not far from here. It\'s only small. So was ours, for about an hour.\n\nBreak the three drums. Take two friends. They come out by the squad, so count them for me.',
    calls: 'If one of them can play anything else, bring him here!',
    wait: 'Step back when you\'re out of breath. They wait for you. It\'s the only polite thing about them.',
    done: 'Down? Properly down? So they can do it too, only with goats and singing. Nobody sang when ours opened.\n\nThere\'ll be more of them. I\'ve started a list. Everybody here has a list.',
    goals: [war('trouble', THRESHOLD, 'Bring down the war gate near the portal', 1, { wild: WARGATE })],
  }),
  quest(THRESHOLD, 'keepsake', {
    name: 'Their Captains Keep Things', giver: 'front:smith', after: ['counted'], open: ALWAYS, aside: true, deeds: 150, hard: true, goods: { [stuff('metal', 0, THRESHOLD)]: 10, potion: 3 },
    text: 'Their captains keep things. Knuckles, tongues, bits of string. It\'s disgusting, and it works.\n\nGet hold of something like that, and three pieces of the best stuff there is. Then one can put a mark on something that was made. Not on camp rubbish. It\'d run off.',
    wait: 'Any bench will do. There\'s a page for marks, and it says where the rest is to be found. Better than I could.',
    done: 'Look at that. Now it does one thing better than any other in the country, and something else a bit worse.\n\nI had a husband like that. I wouldn\'t have changed him either.',
    goals: [own('rare', THRESHOLD, 'Get hold of something rare, from a captain or an old beast'), own('mark', THRESHOLD, 'Put a mark on something at a bench', 1, { stage: 1 })],
  }),
];

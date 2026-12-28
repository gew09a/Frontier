import { explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), where everything that goes by is put into a song. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 22, name: 'And the Hat Went By', giver: 'lisbet', ender: 'morrit', minLevel: 20,
    text: 'Barto\'s got you in the song already. "And the hat went by." The chorus are learning it at Tollgate Tower, and now they want to see the hat.\n\nIt stays shut. Tell them so. Then tell Morrit Varrick, before he hears that it\'s his.',
    calls: 'It\'s free, that verse! That\'s how good it is!',
    wait: 'The tower first, they\'re loud. Then up to Stanmoor, and don\'t let him sit on it.',
    done: 'The Keeper of the GATE? I\'ve broken nine gates! Nobody\'s ever sent me a hat for it!\n\nIt\'s not for me? Hm! It\'s a good box. Somebody\'s stood by one gate for twenty-six years, and there\'s no verse? NOBODY\'S done a VERSE?',
    cheers: 'Tell them they can have one of my verses! Not twelve!',
    goals: [kill(['chorus_man', 'prompter'], 8, 'The chorus, quietened', 'tollgate_tower'), see('Tell Morrit Varrick it isn\'t his')], pay: { gear: ['shoulders', 'hands'] },
  },
  hatbox_stones: {
    level: 24, name: 'Two Uprights, No Lintel', giver: 'morrit', ender: 'ulla', after: ['hatbox', 'quorum'],
    text: 'The North Stones! That\'s a gate! It\'s OUR gate. Ask anybody. Don\'t ask a Tolm.\n\nStand in it and see if there\'s a keeper. If there isn\'t, go and tell Ulla Tolm there would be one if she\'d let us put the top on!',
    calls: 'Stand on the LEFT side! That\'s our side!',
    wait: 'North, two stones with nothing on. Then Galehold. Say it loudly, she pretends she can\'t hear me.',
    done: 'He told you that it\'s theirs. It\'s ours. We\'ve had that conversation since before there was soup.\n\nNo, it has no keeper. It\'s got two. That\'s what\'s the matter with it.',
    cheers: 'Tell him I heard him from here!',
    goals: [explore('north_gate', 'Between the North Stones', { r: 34 }), kill(['march_ogre', 'scree_wolf', 'shaggy_bull'], 6, 'Whatever was in the way', 'north_gate'), see('Tell Ulla Tolm')], pay: { gear: ['back', 'legs'] },
  },
  hatbox_pass: {
    level: 25, name: 'The Only Way Over', giver: 'ulla', ender: 'dag', after: ['hatbox_stones'], hard: true, weight: 1.4,
    text: 'East is over the Proud Pass, and there are giants on it who take things personally. One of them sat on our last parcel.\n\nTake somebody with you, and don\'t look up at them. Well, you\'ll have to. Don\'t look impressed.',
    calls: 'Hold on to the lid! It\'s windier up there than a Varrick!',
    wait: 'The Proud Pass. Dag Skarn at Craghollow has been over it, once, and come back. He\'ll tell you what\'s on the other side.',
    done: 'You\'ve cleared the pass? With that under your arm?\n\nI went over once. It\'s yellow. It\'s all the way flat and it\'s yellow, and I stood there, and I\'d nothing to take to anybody, so I came home. You\'ve got something.',
    cheers: 'It\'s only grass! I found that out after!',
    goals: [kill(['pass_giant', 'walking_spoil', 'crag_harpy'], 8, 'The pass cleared', 'proud_pass'), see('Ask Dag Skarn about the other side')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 25, name: 'Something to Take to Somebody', giver: 'dag', ender: 'amberveldt:lubin', after: ['hatbox_pass'], minLevel: 23, weight: 0.4,
    text: 'You go down until it\'s flat, and there\'s a town with a lot of doors. There\'s a man at the gate. An actual gate. He takes your flint off you.\n\nI didn\'t stop to ask his name. I wish I had.',
    calls: 'Tell him there was a fellow once who nearly came in!',
    wait: 'East, over the pass, to Haysend. The man at the gate.',
    done: 'Gatekeeper? That\'s me! That\'s the gate, and I keep it! Is it for me? I\'ve never had a parcel!\n\nIt rattles. Is that a flint? If it\'s a flint I can\'t let it in, and I can\'t open it to see. Oh, that\'s hard.',
    cheers: 'I\'d have liked the hat!',
    goals: [see('Ask the man at the gate of Haysend')], pay: { goods: { potion: 2, stew: 1 } },
  },
};

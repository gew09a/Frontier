import { ask, collect, explore, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for: a quest that goes through every country, from hub to hub, to the last one there is. Here it has been a doorstep. In each country somebody can take it up who has not carried it before. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 10, name: 'By Hand', giver: 'garrod', ender: 'penn', after: ['to_the_fold'], minLevel: 8,
    text: 'That\'s not a step, it\'s a hatbox. The coach left it twenty-six years ago. "By hand", it says, so no coach will take it on.\n\nThe tollmen had the label off it. I\'d like to know whose hat I\'ve been standing on.',
    calls: 'Don\'t shake it! Everybody shakes it!',
    wait: 'In the Long Hedges. They\'ll have torn it up to share it. Take what you find to Constable Penn, he can read.',
    done: '"To the Keeper of the Gate, at the end of the road." Well, it has been at the end of the road.\n\nIt\'ll be the other end, then. I\'d go myself, only there\'s one of me.',
    cheers: 'It rattles! Did she tell you it rattles?',
    goals: [collect(['tollman', 'toll_archer'], 4, 'Scraps of the label', 'long_hedges'), see('Take the box to Constable Penn')], pay: { gear: ['head', 'feet'] },
  },
  hatbox_gallows: {
    level: 11, name: 'Two Posts and a Beam', giver: 'penn', ender: 'joan', after: ['hatbox'],
    text: 'Two posts and a beam, up on the Rise, and Josse Tully kept it for thirty years. If that\'s not a gate, let him tell me what it is.\n\nThe ghouls look into anything with a lid. Don\'t let them.',
    calls: 'If it is his, he\'s to sign for it!',
    wait: 'Up on Gallows Rise. Then down to the river, whatever he says. Everything here ends up at the river.',
    done: 'Keeper of the Ferry, that\'s me. It isn\'t the same. A gate\'s for keeping shut, and I\'ve never managed that.\n\nIt\'s dry, though. That\'s better than most things I\'m handed.',
    cheers: 'Don\'t put it down near the water!',
    goals: [kill(['ghoul', 'gorged_ghoul'], 8, 'Ghouls kept off the box', 'gallows_rise'), ask('tully', 'Ask Josse Tully', 'A gate? I suppose. People only went through it the one way.\n\nIt\'s not for me. I always had them take their hats off first. Try Joan Keel, she\'s a keeper of something.')], pay: { gear: ['hands', 'waist'] },
  },
  hatbox_abbey: {
    level: 13, name: 'A Gate Under Water', giver: 'joan', ender: 'philippa', after: ['hatbox_gallows'], hard: true, weight: 1.4,
    text: 'Saint Orla\'s had a gate. You can row over it now. If there\'s a keeper, they\'re still down there, and they\'d be glad of a hat.\n\nTake somebody with you. Tell Philippa what you find. Not all of it.',
    calls: 'If something takes hold of your ankle, that\'s not the gate!',
    wait: 'Out on the Abbey Water. See the brothers off, and look at the wall where the gate was. Then Sister Philippa.',
    done: 'Our gate was never shut. That was the rule. We hadn\'t a keeper, we had a mat.\n\nSo this is for somebody whose gate is shut, and who is still standing at it. I shouldn\'t like to keep them waiting.',
    cheers: 'Take a candle! I have four dozen!',
    goals: [kill(['lay_brother', 'sister_of_the_hook', 'bell_walker'], 8, 'The drowned at the gate', 'abbey_water'), explore('abbey_water', 'Where the gate was', { r: 40 }), see('Tell Sister Philippa')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 13, name: 'The Other End', giver: 'philippa', ender: 'sallowfen:nib', after: ['hatbox_abbey'], minLevel: 11, weight: 0.4,
    text: 'The coach is that way, so the other end is this way. It\'s how I find most things.\n\nDownriver there\'s a town with one bridge, and somebody minds it. Ask if it\'s a gate as well. And keep the lid on.',
    calls: 'It isn\'t ours to look in! I\'ve looked at it a great deal!',
    wait: 'Down the river to Reedwick, and ask at the bridge. Keep it dry.',
    done: 'I mind a bridge. It\'s open at both ends, that\'s what it\'s for.\n\nDon\'t put that down! What comes to rest here belongs to whoever finds it. That\'s the law. Are your arms tired?',
    cheers: 'Not there! Not on the rail either!',
    goals: [see('Ask at the bridge in Reedwick')], pay: { goods: { potion: 2 } },
  },
};

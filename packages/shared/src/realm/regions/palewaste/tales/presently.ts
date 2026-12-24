import { find, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What is left of the Twentieth Company, which has put it down. Levels 37 and 38. */
export const PRESENTLY: Readonly<Record<string, TaleDraft>> = {
  soup_at_night: {
    level: 37, name: 'They Leave the Shovels at the Door', giver: 'turnip', ender: 'yarrow', after: ['due_at_eight'], weight: 0.5,
    text: 'We get people at the back door, at night. They\'re soldiers. They were.\n\nThey\'re in tents at the Windbreak, north. Take this bread to the one they call the Corporal. Say it\'s yesterday\'s.',
    calls: 'It isn\'t, but he\'ll not take it if he thinks that it\'s fresh!',
    wait: 'Take the path round. If you come over the top they all lie down.',
    done: 'That\'s fresh, that is. She always says that it isn\'t. Sit down, there\'ll be tea presently. Sorry. We\'re trying to stop saying that.\n\nWe were the Twentieth. There were four hundred of us, and we\'ve got a lot of shovels left.',
    goals: [see('Take the bread to the Windbreak')], pay: { gear: ['waist', 'hands'] },
  },
  fill_in: {
    level: 37, name: 'It Takes Two Nights', giver: 'finch', after: ['soup_at_night'], weight: 1.4,
    text: 'I dug down to a window. There was a man stood behind his chair, and he sort of nodded.\n\nThere\'s two hundred and six shafts, to the south. We do one in two nights. If you\'d fill in five?',
    calls: 'Say "excuse me" down it first! I always do!',
    wait: 'Say "excuse me" down it first. I always do.',
    done: 'Five! That\'s ten nights! It isn\'t that it helps. Yarrow says it\'s bailing with a hat.\n\nBut I had a look at the one that I\'d been down. It\'s just white, with some stars over it. I thought, well, they\'ll have got their dinner back.',
    goals: [use('open_shaft', 5, 'Shafts filled in', 'shafts'), kill(['bone_buyer', 'bone_slinger'], 7, 'Bone buyers driven off', 'shafts')], pay: { gear: ['feet', 'shoulders', 'neck'] },
  },
  transferred: {
    level: 38, name: 'A Very Neat Hand', giver: 'sabeth', after: ['soup_at_night'], minLevel: 36, weight: 1.4,
    text: 'I kept the roll of the Twentieth. If a man dropped, I put "transferred". Three hundred and six times.\n\nTwo of them have a board, one west, past the big hall, and one a long way south. Read them for me?',
    calls: 'I\'m going to do it with a bad pen!',
    wait: 'I have ruled a wider column. There was never room for anything but the one word.',
    done: '"He asked if we could go home. He was told, presently." On both? They\'d have been a month apart. So that was simply what there was to say.\n\nI\'ll write that. Three hundred and six times, and I\'m not going to put "ditto".',
    goals: [find('grave_1', 'The board to the west'), find('grave_2', 'The board in the south')], pay: { gear: ['head', 'ring', 'wrists'] },
  },
};

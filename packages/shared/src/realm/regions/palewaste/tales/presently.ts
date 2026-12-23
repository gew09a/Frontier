import { find, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What is left of the Twentieth Company, which has put it down. Levels 37 and 38. */
export const PRESENTLY: Readonly<Record<string, TaleDraft>> = {
  soup_at_night: {
    level: 37, name: 'They Leave the Shovels at the Door', giver: 'turnip', ender: 'yarrow', after: ['due_at_eight'], weight: 0.5,
    text: 'We get people at the back door, at night. After ten. They don\'t say who they are. They stand there, and I give them soup. And they stick their shovels in the snow, first, a good way off, with the handle down. As if I\'d mind.\n\nThey\'re soldiers. They were. You can see where the badge was. They had been digging for that lot, south of here.\n\nThey\'re in tents, up at the Windbreak, north. There\'s one that they call the Corporal, and he says that he isn\'t. I\'ve put some bread in a cloth. Tell him that it\'s yesterday\'s. It isn\'t, but he\'ll not take it if he thinks that it\'s fresh.',
    wait: 'Take the path round. If you come over the top they all lie down.',
    done: 'Is that from the back door? That\'s fresh, that is. She always says that it isn\'t.\n\nSit down. There\'ll be tea presently. Sorry. We\'re trying to stop saying that.\n\nIt\'s what they told us. When do we go home, sir? "Presently." When\'s the pay, when\'s the boots. We were the Twentieth. There were four hundred of us, with four hundred shovels, and we\'ve got a lot of shovels left.\n\nWhat do we do now? Well. By day we sleep.',
    goals: [see('Take the bread to the Windbreak')], pay: { gear: ['waist', 'hands'] },
  },
  fill_in: {
    level: 37, name: 'It Takes Two Nights', giver: 'finch', after: ['soup_at_night'], weight: 1.4,
    text: 'I got down to a window. I\'ll tell you, because you brought the bread. Forty foot. I rubbed it with my sleeve, and there was a table in there. And there was a man stood behind his chair, with his hand on the back of it, like you do when you\'re waiting to be told. And he looked up, and he sort of nodded. As if I was the window cleaner.\n\nI came up that ladder and I\'ve not been down one since.\n\nThere\'s two hundred and six, to the south, in rows. They let the cold out, or they let the light in, I don\'t know which is worse. We do one in two nights. There\'s traders go down them now, for the bone. If you\'d fill in five?',
    wait: 'Say "excuse me" down it first. I always do.',
    done: 'Five! That\'s ten nights! That\'s me done till a week on Thursday, I could have a lie-in.\n\nIt isn\'t that it helps. They dig them faster than we can. Yarrow says it\'s bailing with a hat.\n\nBut I had a look, last night, at the one that I\'d been down. Number eighty-eight. You can\'t tell. You\'d never know there was anything. It\'s just white, with some stars over it.\n\nI thought, well, they\'ll have got their dinner back. Nobody\'s looking.',
    goals: [use('open_shaft', 5, 'Shafts filled in', 'shafts'), kill(['bone_buyer', 'bone_slinger'], 7, 'Bone buyers driven off', 'shafts')], pay: { gear: ['feet', 'shoulders', 'neck'] },
  },
  transferred: {
    level: 38, name: 'A Very Neat Hand', giver: 'sabeth', after: ['soup_at_night'], minLevel: 36, weight: 1.4,
    text: 'I kept the roll of the Twentieth. If a man dropped, I was to put "transferred". It was so that the rations would come right. They come for as many as there are on the roll, and then somebody noticed that if you put "transferred" and didn\'t say where to, they needn\'t come at all.\n\nI wrote it three hundred and six times. I\'ve been told that it\'s a very neat hand.\n\nThere are two whom the others buried themselves, with a board. There\'s one to the west, past the big hall, and there\'s one a long way south. I never saw what it says. Read them for me? I want to write it down as it was. I\'m going to do it with a bad pen.',
    wait: 'I have ruled a wider column. There was never room for anything but the one word.',
    done: '"He asked if we could go home. He was told, presently."\n\nIt says that on both? The same?\n\nThey\'d have been a month apart. And there\'d be somebody else holding the pencil. So that was simply what there was to say.\n\nI\'ll write that. "Asked if we could go home." I\'ll write it three hundred and six times, and I\'m not going to put "ditto".\n\nI began with the T\'s. I couldn\'t tell you why. There\'s a Tom, and a Tobias, and a Tom.',
    goals: [find('grave_1', 'The board to the west'), find('grave_2', 'The board in the south')], pay: { gear: ['head', 'ring', 'wrists'] },
  },
};

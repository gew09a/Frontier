import { by, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who stands looking south, at what; and a garden made of ash. Levels 36 and 37. */
export const ROW: Readonly<Record<string, TaleDraft>> = {
  facing_south: {
    level: 36, name: 'Don\'t Push in Front', giver: 'hobday', after: ['to_candlecross'],
    text: 'Hobday Fell, Two Hundred and Four! I taught sums. There\'s not the children for it now, so I count these. A hundred and sixty on Monday, and a hundred and sixty-one today, and that\'s one more, before you ask.\n\nThey come up out of the trees, and get into line, very orderly, nobody shoves. And then there they stand. All facing south! I\'ve been along the front of them in my slippers. So, what\'s south? That\'s the question on the board. I can\'t make it out, I\'ve only the one eye and it\'s the bad one. Go down to the end of the Row, where the ground drops off, and look where they\'re looking.',
    wait: 'Show your working.',
    done: 'One. A light. Yellow, a long way down among the trees, on the far side of the line.\n\nWell, but that\'s a window. And there\'s no shutter on it? Who\'d do that?\n\nSo, that\'s a hundred and sixty-one people, from all over the Gloam, and they\'ve walked as far as they can get, to look in at a stranger\'s window. And why hers? Because it\'s the only one that\'s open. There. That comes out exactly. I rather wish that it hadn\'t.',
    goals: [{ t: 'explore', area: 'mourners_row', at: by('mourners_row', 's', 110), r: 26, label: 'Looked where they look' }], pay: { gear: ['shoulders', 'hands'] },
  },
  tell_her: {
    level: 37, name: 'She Ought to Know', giver: 'hobday', ender: 'elderwood:hild', after: ['facing_south'], weight: 0.9,
    text: 'I think she ought to be told. If you\'d a hundred and sixty-one people looking in at you every night, you\'d want to know. You might dust.\n\nThere\'s a road goes round that way, by the west. It\'s a fair step. I\'d go myself, only who\'d count? Find out whose window it is. And would you ask her something? Ask her why she does it. I\'ve asked everybody here why we don\'t, and they say, because one doesn\'t. That isn\'t an answer, that\'s only the question with its hat on.',
    wait: 'South. Walk toward the light. I believe that\'s generally advised against, so mind how you go.',
    done: 'A hundred and sixty-one! And I\'ve had washing hung in it.\n\nIt\'s on the lease, that\'s all I know. A light in every window that isn\'t for you. My mother said, put it where you can\'t see by it yourself, or you\'ll only end up reading.\n\nBut it won\'t be mine they\'re after, will it? They\'re just being polite about mine. They\'ve two hundred windows of their own up there, poor souls. You go back and tell them. And say it needn\'t be the good oil.',
    goals: [see('Find whose window it is')], pay: { gear: ['neck', 'feet'] },
  },
  marigolds: {
    level: 37, name: 'Against Advice', giver: 'elke', after: ['to_candlecross'], minLevel: 36,
    text: 'Elke Brand. Don\'t tell me it won\'t grow. I\'ve been told.\n\nIt\'s the best soil in the country, this. It\'s nine foot deep, and it\'s all ash. When the Company had done with a tree they brought it here and burnt it, so that nobody should count the stumps. Well, somebody\'s got to do something with it. I\'ve put in marigolds every spring for nine years, and every year they come up grey. And then those great undertakers walk along the row and eat them. It isn\'t hunger. They just don\'t like to see it.\n\nDig me over six beds. And if one of them tells you it\'s no use, hit it with the spade.',
    wait: 'Deep. Get the glass out. There\'s always glass.',
    done: 'That\'s a good depth. What\'s that you\'ve turned up? A tag. With a lamp on it, and a number. Number one.\n\nNumber one! So this is where they started. This wasn\'t the last of it, it was the first of it. Then they went and did it somewhere else, I suppose, with a nicer coat on.\n\nOn top of my marigolds. Give me that. I\'m going to put it under the compost.',
    goals: [use('ash_bed', 6, 'Beds dug over', 'ashgarden'), kill('undertaker', 6, 'Undertakers hit with a spade', 'ashgarden')], pay: { gear: ['legs', 'waist'] },
  },
  verdict: {
    level: 37, name: 'He Sits on the Wall', giver: 'elke', after: ['marigolds'], hard: true, weight: 1.6,
    text: 'There\'s a big one. He doesn\'t eat anything. He sits up there on the bit of wall like a magistrate, and he looks at my beds, and he shakes his head. For nine years! And I\'ve gone on, and I\'ve not looked up.\n\nWell, this year I looked up. And I\'d the trowel in my hand and I thought, he\'s right, you know. And I put it down. I put it down, and I went and sat in the tent till the next day.\n\nI\'m not having that. He comes down from high up, and he shrieks. And there\'s always two more who agree with him. Get him off my wall.',
    wait: 'Don\'t look at his face. It\'s a very reasonable face.',
    done: 'He\'s quite small, isn\'t he, off the wall?\n\nDo you know what I found under where he sat? Seeds. Nine years of them. He\'d had them all out, one at a time, and he\'d never even eaten them. He\'d just laid them in a row.\n\nI\'ve put the lot in. I\'ve no idea what they are. I\'m not going to have an opinion about it till June.',
    goals: [kill('verdict', 1, 'The Verdict overturned', 'ashgarden')], pay: { gear: ['weapon', 'back', 'head'], rarity: 'rare' },
  },
};

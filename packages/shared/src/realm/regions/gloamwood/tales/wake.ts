import { ask, collect, escort, kill, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** The house with a lamp in the window, and whose names are on the bases. Levels 37 to 39. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'wake_garden', { inside: 'wake_house' });
export const WAKE: Readonly<Record<string, TaleDraft>> = {
  barnaby: {
    level: 37, name: 'Ask Me About Leeks', giver: 'barnaby', ender: 'hesper', after: ['chinks'],
    text: 'You\'ll have to lean in, I\'ve gone a bit thin. I hold my hand up, and I can see the lamp.\n\nThey\'ve a bed for me at the Wake House, just west. Walk with me, and keep me talking?',
    calls: 'If I stop, ask me about leeks!',
    wait: 'You earth them up. Go on. Ask me how far.',
    done: 'Barnaby\'s gone up? Good. That was kindly done. So that\'s a hundred and eighty-seven.\n\nThere were leeks on my step every autumn, from Seven. I never asked for them. I never did find out what one does with the green part.',
    goals: [escort('barnaby', 'wake_garden', [['thin_traveller', 'gloam_stalker'], ['thin_traveller', 'thin_traveller'], ['gloam_stalker', 'gloam_stalker']], 37, 'Barnaby walked to the Wake House', 'That\'s it, with the lamp in the window. Isn\'t that nice. No, you get on back, it\'s cold. I was going to tell you about the second frost, wasn\'t I. Well. It\'ll keep.')], pay: { gear: ['legs', 'back'] },
  },
  lettering: {
    level: 38, name: 'The Fourth One on the List', giver: 'lettice', after: ['barnaby'], minLevel: 37,
    text: 'I cut the names on the lamps. I work from Monday\'s list. Look at the fourth one down.\n\nBarnaby Stope. We bury at the Blind Church. See if any of them has a stone.',
    calls: 'The six newest! Read them with your thumb, then you\'ll know my hand!',
    wait: 'Read them with your thumb. That\'s how you can tell if it\'s my hand.',
    done: 'Not one. I\'ve cut a hundred and four in nine years, and I knew them all, and there\'s none of them got a stone.\n\nBarnaby Stope. I gave the S a bit of a flourish. I remember that I was pleased with it.',
    goals: [use('church_stone', 6, 'Newest stones read', 'blind_church')], pay: { gear: ['head', 'wrists'] },
  },
  stammer: {
    level: 38, name: 'Three Goes at It', giver: 'annis', after: ['lettering'], minLevel: 37, weight: 0.8,
    text: 'Who\'s that with you? My husband had a stammer. Three goes at it, and then out it came. And there\'s your lamp, going on my wall. One, two, three. And then steady.\n\nAsk Lettice what was on the list.',
    calls: 'Leave him here! No. No, take him with you. I\'d only stand here.',
    wait: 'Leave him here while you go. No. No, take him with you. I\'d only stand here.',
    done: 'Don\'t say the number. I\'m stood in it. Nine years they\'ve been lending him out, to strangers! He never could talk to strangers.\n\nYou keep hold of him. I\'ve bread in. And then you find out who\'s got the rest.',
    goals: [ask('lettice', 'Ask Lettice about Ellis', 'Ellis. E, double L. He was on the first list I ever had. I remember because somebody\'d put a number after the name, and then crossed it out, and written "leave off". It was fifty-two.'), { t: 'talk', label: 'Tell Annis what was on the list' }], pay: { goods: { potion: 3, bark: 1 } },
  },
  lent_out: {
    level: 39, name: 'A Column Headed Returned', giver: 'lettice', after: ['stammer'], minLevel: 37,
    text: 'Somebody writes my list, so there\'s a book. The trimmers carry it about in leaves. They look up at our windows, and tick.\n\nThey\'re in the garden of the Wake House. Five leaves would show me how it\'s ruled.',
    calls: 'Keep them flat! Folding spoils the line!',
    wait: 'Keep them flat. Don\'t fold them again, it spoils the line.',
    done: 'There\'s a column for who has got him, and one at the end, "Returned". It\'s been ruled on every page for eighty years. There\'s nothing in it.\n\nSo every lamp in town is somebody, on the shelf, on the stairs. Nobody\'s to blow anything out.',
    goals: [collect(['trimmer', 'sitter'], 5, 'Leaves of the lending book', 'wake_garden', 0.5)], pay: { gear: ['wrists', 'back'] },
  },
  up_the_stairs: {
    level: 38, name: 'They\'ll Hold the Bread for Him', giver: 'annis', after: ['stammer'], hard: true, group: 3, weight: 1.9,
    text: 'I went up to the Wake House with a loaf. A very nice girl said my Ellis had slipped away peacefully. Nine years ago! And she took the loaf.\n\nSo I\'m done with civil. Get them out of those beds.',
    calls: 'Take two who don\'t nod off! And if they pat your hand, don\'t lie down!',
    wait: 'Count the beds. Whoever\'s in them, ask them their number. They\'ll still know their number.',
    done: 'Thirty-one, and every one of them knew his number. They\'re in my bakehouse. Old Stope\'s telling the dough about leeks.\n\nAnd there\'s hooks, down the cellar stair, with a lamp on each? And one gap. You needn\'t tell me which.',
    goals: [within('under_sitters', 'The Under-Sitters got up'), within('patience', 'Sister Patience told it isn\'t')], pay: { gear: ['chest', 'legs', 'weapon'], rarity: 'rare' },
  },
  chandler: {
    level: 39, name: 'It Was Only Lent', giver: 'lettice', after: ['up_the_stairs', 'lent_out'], hard: true, group: 3, weight: 2,
    text: 'I\'d cut Monday\'s list all wrong, on purpose. The Master Chandler wasn\'t cross. "They\'re only lent, you know, Miss Hollin." And he believed it. That frightened me.\n\nHe\'s in the works, under the house.',
    calls: 'He\'ll offer you a chair! He\'s got beautiful manners! They all have!',
    wait: 'He\'ll offer you a chair. He\'s got beautiful manners. They all have.',
    done: 'And he went on being polite? Right up to the end?\n\nThere\'s a motto over his desk. "Every One Returned In Better Condition." In very good lettering. It\'s mine. He ordered it my first year. I gave it a border.',
    goals: [within('chandler', 'Ivo Fairlight, Master Chandler')], pay: { gear: ['weapon', 'offhand', 'trinket'], rarity: 'rare' },
  },
  whose: {
    level: 39, name: 'Say the Name', giver: 'hesper', after: ['lent_out'], weight: 1.2,
    text: 'There\'s a lamp on my stairs called Alys. And here\'s an Alys Quill in that book. My grandmother\'s sister.\n\nI\'ll do most of the street. You take three? Cress, Ferris, Granny Ure. Say the name.',
    calls: 'And stand there till they\'ve sat down! They can be cross with you!',
    wait: 'If they want to be cross with somebody, let them be cross with you. It\'s a service.',
    done: 'And nobody dropped one? At One-Fifteen he put his under his coat, and sat down on the stairs with it.\n\nTwenty-two years I\'ve been stuffing up the windows. And it was the same people on both sides of the shutter.',
    goals: [
      ask('cress', 'Tell Cress at Forty', 'Tom Abel. That\'s Dad. He\'s on the landing. I\'ve read by him every night since the autumn, out loud, for the company. It was him who taught me. He\'ll have been sitting there thinking I\'d skipped a page.'),
      ask('ferris', 'Tell Ferris at Nineteen', 'There\'s only the one at Nineteen, she hangs over the run. Joan. My gran\'s cousin. Hector won\'t go up on the rail unless she\'s lit. So he\'s known, all this time. I\'ve been calling him stupid. In a nice way.'),
      ask('ure', 'Tell Granny Ure at Eleven', 'I know that, dear. That\'s my brother. I\'ve talked to him every night for sixty years, and the whole street thinks I\'m cracked. I told them that he answers. Not one of them ever asked me what he says.'),
    ], pay: { gear: ['feet', 'neck'] },
  },
};

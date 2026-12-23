import { ask, collect, escort, kill, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** The house with a lamp in the window, and whose names are on the bases. Levels 37 to 39. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'wake_garden', { inside: 'wake_house' });
export const WAKE: Readonly<Record<string, TaleDraft>> = {
  barnaby: {
    level: 37, name: 'Ask Me About Leeks', giver: 'barnaby', ender: 'hesper', after: ['chinks'],
    text: 'Barnaby Stope, Seven. You\'ll have to lean in. I\'ve gone a bit thin. It doesn\'t hurt. You hold your hand up to the lamp one night, and you can see the lamp.\n\nThey\'ve got a bed for me at the Wake House. It\'s very good of them. Somebody sits by you all night with a candle, so that you don\'t go out altogether. I\'d like to go up while I can still work the gate. It\'s not far, it\'s only west. Would you walk with me, and keep me talking? I\'m all right as long as somebody asks. If I stop, ask me about leeks.',
    wait: 'You earth them up. Go on. Ask me how far.',
    done: 'Barnaby\'s gone up? Good. He\'ll have company there. That was kindly done, I shall remember it.\n\nSo that\'s a hundred and eighty-seven.\n\nThere were leeks on my step every autumn, from Seven. I never asked for them. I never did find out what one does with the green part.',
    goals: [escort('barnaby', 'wake_garden', [['thin_traveller', 'gloam_stalker'], ['thin_traveller', 'thin_traveller'], ['gloam_stalker', 'gloam_stalker']], 37, 'Barnaby walked to the Wake House', 'That\'s it, with the lamp in the window. Isn\'t that nice. No, you get on back, it\'s cold. I was going to tell you about the second frost, wasn\'t I. Well. It\'ll keep.')], pay: { gear: ['legs', 'back'] },
  },
  lettering: {
    level: 38, name: 'The Fourth One on the List', giver: 'lettice', after: ['barnaby'], minLevel: 37,
    text: 'Lettice Hollin, Eighty. I cut the names. On the base, inside the rim, so high. I\'ve a list down from the works every Monday, and I cut what\'s on it, and that\'s a lamp with a name to it. I thought it was so people shouldn\'t mix them up. One doesn\'t ask. It\'s lettering.\n\nThis is Monday\'s. Would you read me the fourth one? I can read. I should like to hear somebody else do it.\n\nQuite.\n\nWe bury at the Blind Church. Go and read the stones for me, six of the newest, and see whether there\'s anybody on them that I know.',
    wait: 'Read them with your thumb. That\'s how you can tell if it\'s my hand.',
    done: 'Not one. I\'ve cut a hundred and four in nine years. I knew them all to speak to. They had a lovely wake, everybody said so, and there\'s none of them got a stone.\n\nBarnaby Stope. I gave the S a bit of a flourish. I\'d some room over, and I remember that I was pleased with it.',
    goals: [use('church_stone', 6, 'Newest stones read', 'blind_church')], pay: { gear: ['head', 'wrists'] },
  },
  stammer: {
    level: 38, name: 'Three Goes at It', giver: 'annis', after: ['lettering'], minLevel: 37, weight: 0.8,
    text: 'Annis, Fifty-Two, and the bread\'s not till fifth candle. Who\'s that with you?\n\nDon\'t tell me nobody. I\'ve stood nine years with my face to this oven and I know what my own wall looks like.\n\nMy husband had a stammer. Three goes at it, every time, and then out it\'d come and there\'d be no stopping him. M, m, m, Marrow. And I\'ve got my back to you, and there\'s your lamp going on my wall. One, two, three. And then steady. Where did you get him?\n\nGo and ask Lettice what was on the list.',
    wait: 'Leave him here while you go. No. No, take him with you. I\'d only stand here.',
    done: 'What number? No, don\'t say it. I know what number. I\'m stood in it.\n\nNine years they\'ve been lending him out. To strangers! He\'d have hated that. He never could talk to strangers.\n\nYou keep hold of him. I mean it. I\'ve bread in. And then you go up to that house, and you find out who\'s got the rest.',
    goals: [ask('lettice', 'Ask Lettice about Ellis', 'Ellis. E, double L. He was on the first list I ever had. I remember because somebody\'d put a number after the name, and then crossed it out, and written "leave off". It was fifty-two.'), { t: 'talk', label: 'Tell Annis what was on the list' }], pay: { goods: { potion: 3, bark: 1 } },
  },
  lent_out: {
    level: 39, name: 'A Column Headed Returned', giver: 'lettice', after: ['stammer'], minLevel: 37,
    text: 'I\'ve been thinking about Mondays. Somebody writes my list, so there\'s a book it\'s copied from. I\'d have thought that they would keep it in a safe. They carry it about! It\'s in leaves, and the trimmers have each got a few, folded, in the breast pocket. They go round the town with them of an evening, and look up at our windows, and tick.\n\nI\'d like to see it whole. Five leaves would give me the ruling, and then I can work out the rest from how it\'s laid out. You\'ll find them in the garden of the Wake House, being civil to the hedges.',
    wait: 'Keep them flat. Don\'t fold them again, it spoils the line.',
    done: 'It is lovely work. There\'s a column for the name, and one for who has got him, and one at the end that says "Returned". It\'s been ruled on every page for eighty years. There\'s nothing in it.\n\nSo it\'s them. All over town, on the shelf, on the stairs. It\'s them, and they\'re quite well, they\'re only in there.\n\nYou have to tell people that before you tell them anything else. Nobody\'s to blow anything out.',
    goals: [collect(['trimmer', 'sitter'], 5, 'Leaves of the lending book', 'wake_garden', 0.5)], pay: { gear: ['wrists', 'back'] },
  },
  up_the_stairs: {
    level: 38, name: 'They\'ll Hold the Bread for Him', giver: 'annis', after: ['stammer'], hard: true, group: 3, weight: 1.9,
    text: 'I went up there yesterday with a loaf. I thought, I\'ll be civil. There\'s a very nice girl on the door. She said that he\'d slipped away quite peacefully, and that she\'d hold the bread for him. He slipped away nine years ago! And she took the loaf.\n\nSo I\'m done with civil. There\'s two that sit, one on each side of the bed, and they\'ll pat your hand, and you\'ll want to lie down. Don\'t. And there\'s one who goes from room to room and tells everybody it\'s all right. You can tell her that it isn\'t, from Number Fifty-Two.\n\nTake two who don\'t nod off.',
    wait: 'Count the beds. Whoever\'s in them, ask them their number. They\'ll still know their number.',
    done: 'Thirty-one, and every one of them could say it.\n\nThey\'re in my bakehouse. It\'s warm, and I\'ve got the benches. Old Stope\'s telling the dough about leeks. He\'s a bit of colour. Well, he\'s a bit of edge.\n\nAnd you say there\'s hooks, down the cellar stair. Numbered. And a lamp on each. And there\'s one gap, and you needn\'t tell me which. What have they got them hanging there for? What are they waiting for?',
    goals: [within('under_sitters', 'The Under-Sitters got up'), within('patience', 'Sister Patience told it isn\'t')], pay: { gear: ['chest', 'legs', 'weapon'], rarity: 'rare' },
  },
  chandler: {
    level: 39, name: 'It Was Only Lent', giver: 'lettice', after: ['up_the_stairs', 'lent_out'], hard: true, group: 3, weight: 2,
    text: 'He came down to see me. Mr Ivo Fairlight, the Master Chandler himself. I\'d cut Monday\'s list all wrong, on purpose, it\'s the first time I ever did. He wasn\'t cross. He looked at it for a while, and he said, "What a pity." And then he said, "They\'re only lent, you know, Miss Hollin. My great-grandfather meant to give back every one of them. It\'s just that there has never been a good winter for it."\n\nAnd I could see that he believed it. That was what frightened me.\n\nHe\'s in the works, under the house. When he takes one down off the shelf, say the name. I cut them so you can feel it with your thumb.',
    wait: 'He\'ll offer you a chair. He\'s got beautiful manners. They all have.',
    done: 'And he went on being polite? Right up to the end?\n\nI had one of the girls read me what\'s over his desk. It\'s a motto. "Every One Returned In Better Condition." In very good lettering.\n\nIt\'s mine. He ordered it my first year. I gave it a border.',
    goals: [within('chandler', 'Ivo Fairlight, Master Chandler')], pay: { gear: ['weapon', 'offhand', 'trinket'], rarity: 'rare' },
  },
  whose: {
    level: 39, name: 'The Odd Side of the Street', giver: 'hesper', after: ['lent_out'], weight: 1.2,
    text: 'I have had the book open on this table since second candle. There are four lamps at Number Three. The one on the stairs is called Alys, and she smokes, and I have run past her every night of my life because I didn\'t care for the smell. There\'s an Alys Quill here. She was my grandmother\'s sister.\n\nI could ring the bell and tell the whole street. I\'d sooner that each of them had it from somebody who\'s looking at them. I\'ll do the even side. Would you take three? Cress at Forty, Ferris, and Granny Ure. Say it plainly. Say the name. And then stand there till they\'ve sat down.',
    wait: 'If they want to be cross with somebody, let them be cross with you. It\'s a service.',
    done: 'And nobody dropped one? At One-Fifteen he put his under his coat, and sat down on the stairs with it.\n\nYou\'ve seen what it means, though. I\'ve been all day at the edge of it. Those out there, in the hats. We say that there\'s half of them gone. We\'ve always said it.\n\nTwenty-two years I\'ve been going round stuffing up the windows. And it was the same people on both sides of the shutter.',
    goals: [
      ask('cress', 'Tell Cress at Forty', 'Tom Abel. That\'s Dad. He\'s on the landing. I\'ve read by him every night since the autumn, out loud, for the company. It was him who taught me. He\'ll have been sitting there thinking I\'d skipped a page.'),
      ask('ferris', 'Tell Ferris at Nineteen', 'There\'s only the one at Nineteen, she hangs over the run. Joan. My gran\'s cousin. Hector won\'t go up on the rail unless she\'s lit. So he\'s known, all this time. I\'ve been calling him stupid. In a nice way.'),
      ask('ure', 'Tell Granny Ure at Eleven', 'I know that, dear. That\'s my brother. I\'ve talked to him every night for sixty years, and the whole street thinks I\'m cracked. I told them that he answers. Not one of them ever asked me what he says.'),
    ], pay: { gear: ['feet', 'neck'] },
  },
};

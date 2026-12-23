import { collect, find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A kitchen that has owed one course for nine hundred years. Levels 37 and 38. */
export const SWEET: Readonly<Record<string, TaleDraft>> = {
  to_finish: {
    level: 37, name: 'To Finish', giver: 'tansy', after: ['labels', 'a_horse'], weight: 1.3,
    text: 'Let me sit, no, I\'ll stand, give me the edge of the table. That\'s her k. That\'s Backsoon\'s k. She\'d put her head round the door, and she\'d said "back soon", and it was for something for the sweet, and that\'s all we ever knew, we never knew what the sweet WAS, and we owe it, it\'s the one course that never went down!\n\nAnd that horse, Wick showed me, it\'s on the back of a menu! And I turned it over. "To finish: Snow, with honey and glass apples."\n\nSnow! She\'d gone out for snow!\n\nThere\'s a glass apple tree, it\'s still got fruit on, it\'s out along the road to the east. Would you? I\'ve got to see if I can do it with a cold spoon.',
    wait: 'I\'ve dropped two bowls. I\'m not nervous, I\'m out of practice, it\'s only been nine hundred years.',
    done: 'Oh, it\'s still warm. It isn\'t, it\'s like ice, but it\'s warm in the middle, it\'s got that whole afternoon in it!\n\nI cut one. I had to. It tastes of somebody coming in from the garden and saying that they mustn\'t stop.\n\nSo that\'s apples. And there\'s honey still to get. And then there\'s the snow, you\'d think that\'d be the easy part. But I tried it with what\'s outside, and it\'s no good, it\'s tired. It\'s been at it too long. It wants to be the first of it. It wants to be a treat.',
    goals: [find('fruit_1', 'Glass apples, off the old tree')], pay: { gear: ['waist', 'wrists', 'back'] },
  },
  with_the_aunts: {
    level: 38, name: 'It Goes in With the Aunts', giver: 'tansy', after: ['to_finish'], minLevel: 36, weight: 1.4,
    text: 'Honey! I asked everybody, and there isn\'t a bee for four hundred miles. And then Mabyn said, "What about the aunts?"\n\nIt\'s the family, you see. When one of them went they\'d put her down in the crypts with a jar of honey, so that she\'d have something nice. It\'s northwest, right over by Whitefall, there\'s a stair. And honey doesn\'t go off! It never goes off!\n\nOnly there\'s ladies on the stair. They\'ve been sent to fetch things for the table, and they\'ve got the jars, and nobody\'s told them who to give it to.\n\nYou could say that it\'s for the sweet. You could say that Backsoon sent you. I should love it if somebody said that.',
    wait: 'I\'ve been singing. Mr. Tray asked me what the noise was.',
    done: 'Look at the colour of that. That\'s nine hundred summers old, it\'s from when there were summers.\n\nDid you say it? What did they do? They CURTSEYED?\n\nThat\'s for her. That\'s for old Backsoon. They\'ll have been stood on that stair the whole time, thinking, wherever has that woman got to with the bowl.\n\nI\'m not going to cry in the honey. I\'m going to put it down over here, and then I\'m going to cry.',
    goals: [collect(['lady_in_waiting', 'footman'], 5, 'Jars of honey', 'cold_stairs', 0.55)], pay: { gear: ['hands', 'neck', 'shoulders'] },
  },
};

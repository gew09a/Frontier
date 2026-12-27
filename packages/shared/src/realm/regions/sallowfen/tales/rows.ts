import { collect, defend, escort, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Why the boglings upriver sit in rows and all look this way. Levels 12 to 15. */
export const ROWS: Readonly<Record<string, TaleDraft>> = {
  rows: {
    level: 14, name: 'He Says Hush', giver: 'dribble', after: ['false_lights'],
    text: 'They sit in rows, over on the island. There are gaps. I was one of the gaps.\n\nOne cannot ask from the front, and I have asked from the back. You go. Sit in four of them, and see what it is they look at.\n\nIf somebody says hush, that is only my cousin.',
    calls: 'Do not fidget. They hate it if one fidgets. That was last time.',
    wait: 'Just sit. Do not fidget. That was last time.',
    done: 'You sat badly, but you sat.\n\nThey look at the voice. It lives in the deep bit, by the old man who does not talk. They bring it supper. I have a question about that.',
    goals: [use('empty_place', 4, 'Empty places sat in', 'lantern_island')], pay: { gear: ['back', 'chest'] },
  },
  covered_dish: {
    level: 14, name: 'The Collection', giver: 'dribble', ender: 'pim', after: ['false_lights'],
    text: 'They carry dishes to the voice, with a clean cloth on. I was not told what is in them. I was told not to look.\n\nIf you knock one of us over, he drops it. I know, because I dropped mine. Bring six to the small one at the Bellwater. She knows about food, and she tells one everything.',
    calls: 'Do not lick anything.',
    wait: 'They are clean cloths. I do not know where they come from. We are not clean.',
    done: 'Eels. Those are our eels! And somebody\'s bread with a bite out, and they\'ve turned the bite round to the back.\n\nHe\'s gone a funny colour. He said a word! He said "bell". That\'s the first one since the frost. Then he did a roof, and then he did water. That\'s the abbey. The one that sank.',
    goals: [collect(['pew_bogling', 'bogling_deacon'], 6, 'Covered dishes', 'lantern_island', 0.55)], pay: { gear: ['wrists', 'waist'] },
  },
  bearers: {
    level: 14, name: 'A Question About the Sitting', giver: 'dribble', after: ['rows'], weight: 1.2,
    text: 'They say, carry the dish to the voice, and do not look. Nine times I did not look. Tonight I will. The others will not like it.\n\nWalk with me. It is not far. I have not been that far.',
    calls: 'If I stop, push. Not hard. I am soft at the back.',
    wait: 'If I stop, push. Not hard. I am soft at the back.',
    done: 'It was a toad. I sat eleven weeks for a toad.\n\nIt ate a thing that is not food, and it cried, and we brought it supper. I think I will go on sitting. But I will sit where I can see.',
    goals: [escort('dribble', 'bellwater', [['pew_bogling'], ['bogling_deacon']], 14, 'Dribble walked to the voice', 'There. That is the voice. It has a mouth. It has a rope hanging out of the mouth. Oh, it is very fat, and it does not look well at all.')], pay: { gear: ['ring', 'neck'] },
  },
  compline: {
    level: 14, name: 'Compline', giver: 'osk', after: ['bearers'], hard: true, weight: 1.6,
    text: 'Bell.\n\nIn the toad, over at the Bellwater. Ate it. Rings when it\'s unhappy. It\'s always unhappy.\n\nI can\'t sleep. Please.',
    calls: 'Stand close. Not far.',
    wait: 'Close. Not far.',
    done: 'I haven\'t had an unbroken thought since the frost. It was like living in a spoon. You see a thing shining, you open your mouth, that\'s you for life. I got married like that. She did all the talking.\n\nHark at me. Is there any tea?',
    goals: [kill('old_compline', 1, 'Old Compline silenced', 'bellwater')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  third_bell: {
    level: 17, name: 'Something to Ring', giver: 'pim', ender: 'ines', after: ['compline', 'short_reed'], weight: 1.2,
    text: 'We got it out! It\'s only little, and round it it says "Come in". It\'s for the Waiting, they\'ve only got a pan to bang.\n\nIt\'s hung on the bank there. Somebody\'s got to ring it the first time.',
    calls: 'He says there\'s not much round here that\'d stay away from a bell!',
    wait: 'It\'s on the bank a little way up from the tents. Once is enough.',
    done: 'That\'s a proper sound. With the pan your heart would stop, and it\'d be soup.\n\nYour boglings have come. They\'re on the bank, in rows, sixty or so. One\'s brought a dish. I think I\'ll send it back with something in it.',
    goals: [defend('hung_bell', [['pew_bogling'], ['settled'], ['late_passenger']], 17, 'The bell rung', 'hurry_bend')], pay: { gear: ['hands', 'shoulders'] },
  },
};

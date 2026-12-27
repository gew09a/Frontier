import { collect, defend, escort, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Why the boglings upriver sit in rows and all look this way. Levels 12 to 15. */
export const ROWS: Readonly<Record<string, TaleDraft>> = {
  rows: {
    level: 14, name: 'He Says Hush', giver: 'pim', ender: 'dribble', after: ['false_lights'],
    text: 'He says hush. There\'s something in the water that goes mmm.\n\nThe boglings have gone quiet too! They\'re on Lantern Island, in rows, with gaps. Go and sit in four! What are they looking at?',
    calls: 'Don\'t fidget! They hate it if you fidget, that was last time!',
    wait: 'Just sit. Don\'t fidget. They hate it if you fidget, that was last time.',
    done: 'You sat badly, but you sat.\n\nThey look at the voice. It lives in the deep bit, by the old man who does not talk. They bring it supper. I have a question about that.',
    goals: [use('empty_place', 4, 'Empty places sat in', 'lantern_island')], pay: { gear: ['back', 'chest'] },
  },
  covered_dish: {
    level: 14, name: 'The Collection', giver: 'pim', after: ['false_lights'],
    text: 'The boglings have got dishes, with cloths on, like supper! They carry them down the river, and come back, and they\'re empty!\n\nIf you knock them over they drop it. Get six.',
    calls: 'And don\'t lick anything!',
    wait: 'They\'re clean cloths. Where does a bogling get a clean cloth?',
    done: 'Eels. Those are our eels! And somebody\'s bread with a bite out, and they\'ve turned the bite round to the back.\n\nHe\'s gone a funny colour. He said a word! He said "bell". That\'s the first one since the frost. Then he did a roof, and then he did water. That\'s the abbey. The one that sank.',
    goals: [collect(['pew_bogling', 'bogling_deacon'], 6, 'Covered dishes', 'lantern_island', 0.5)], pay: { gear: ['wrists', 'waist'] },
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

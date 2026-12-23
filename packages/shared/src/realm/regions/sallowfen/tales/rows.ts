import { collect, defend, escort, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Why the boglings upriver sit in rows and all look this way. Levels 12 to 15. */
export const ROWS: Readonly<Record<string, TaleDraft>> = {
  rows: {
    level: 12, name: 'He Says Hush', giver: 'pim', minLevel: 11,
    text: 'He says hush. Well, he doesn\'t say it, he does this with his hand. It\'s been weeks. There\'s something in the water that goes mmm, like that, ever so low, and he puts his ear on the boat, and I\'m not allowed to eat anything crunchy.\n\nAnd the boglings have gone quiet too! They\'re on Lantern Island, sitting in rows. They\'ve left gaps. I\'d go and sit in one and see what they\'re looking at, only I\'m not allowed because of last time. You\'re big. You could sit in four.',
    wait: 'Just sit. Don\'t fidget. They hate it if you fidget, that was last time.',
    done: 'This way? All of them? They\'re looking at our bit?\n\nHe\'s gone a funny colour. He said a word! Did you hear? He said "bell". That\'s the first one since the frost. Osk, say it again.\n\nNo. He\'s used it up.',
    goals: [use('empty_place', 4, 'Empty places sat in', 'lantern_island')], pay: { gear: ['back', 'chest'] },
  },
  covered_dish: {
    level: 13, name: 'The Collection', giver: 'pim', after: ['rows'],
    text: 'I watched them through the good end of his telescope. They go round with dishes, with cloths on, like supper, only nobody has any. They carry it off down the river, ever so careful, and then they come back and the dish is empty and they look all pleased.\n\nI want to know what\'s in it, and he wants to know where it goes. I said, one thing at a time. If you knock them over they drop it. Get six. And don\'t lick anything.',
    wait: 'They\'re clean cloths. Where does a bogling get a clean cloth?',
    done: 'Eels. Those are our eels! And a candle end, and a button, and somebody\'s bread with a bite out of it, and they\'ve turned the bite round to the back so it doesn\'t show.\n\nHe\'s been looking at the cloths. He held up one finger, and then he did a roof, and then he did water. That\'s the abbey. The one that sank. There\'d be people going in and out in rows, and boglings in the reeds with nothing to do but watch.',
    goals: [collect(['pew_bogling', 'bogling_deacon'], 6, 'Covered dishes', 'lantern_island', 0.5)], pay: { gear: ['wrists', 'waist'] },
  },
  bearers: {
    level: 13, name: 'A Question About the Sitting', giver: 'dribble', after: ['covered_dish'], weight: 1.2,
    text: 'You sat. I saw you. You sat badly, but you sat.\n\nThey give me the dish. They say, carry it to the voice, and do not look. Nine times I did not look. It is hard work, not looking. And I have a question, and it is this. If it is so big, and so good, why does it sound sad?\n\nTonight I will look. The others will not like it. Walk with me. You do not have to believe anything.',
    wait: 'If I stop, push. Not hard. I am soft at the back.',
    done: 'It was a toad. I sat eleven weeks for a toad.\n\nThe others say, you see, he looked, and now he is unhappy. I am not unhappy. I am thinking. It ate a thing that is not food, and it cried, and we heard it cry, and we brought it supper. Nobody told us to.\n\nI think I will go on sitting. But I will sit where I can see.',
    goals: [escort('dribble', 'bellwater', [['pew_bogling', 'pew_bogling'], ['pew_bogling', 'bogling_deacon']], 13, 'Dribble walked to the voice', 'There. That is the voice. It has a mouth. It has a rope hanging out of the mouth. Oh, it is very fat, and it does not look well at all.')], pay: { gear: ['ring', 'neck'] },
  },
  compline: {
    level: 14, name: 'Compline', giver: 'osk', after: ['bearers'], hard: true, weight: 1.6,
    text: 'Bell.\n\nIn the toad. It ate it. Abbey\'s, the third one, the small. Rings when it\'s unhappy. They feed it. It\'s always unhappy.\n\nStand close and you\'ll hardly hear. Stand off, it goes through you. And it jumps on people.\n\nI can\'t sleep. Please.',
    wait: 'Close. Not far.',
    done: 'Well, I\'ll say this, and I\'ll say it now, before that child\'s back, I haven\'t had one unbroken thought since the frost, it was like living in a spoon. And it can\'t have been any nicer for him. You see a thing shining, you open your mouth, and that\'s you for life. I got married like that. She was a lovely woman. She did all the talking, and then she died, and I never picked it up.\n\nHark at me. Is there any tea?',
    goals: [kill('old_compline', 1, 'Old Compline silenced', 'bellwater')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  third_bell: {
    level: 15, name: 'Something to Ring', giver: 'pim', ender: 'ines', after: ['compline'], weight: 1.2,
    text: 'We got it out. Don\'t ask how. I had to hold the lamp. It\'s only little, and it\'s got writing round it, and the writing says "Come in".\n\nHe won\'t have it on the boat. He says, he says a lot now, he says it ought to go to the people at the Waiting, because when they find somebody there they\'ve only got a pan to bang. So it\'s gone down on the raft. But somebody\'s got to ring it the first time, and he doesn\'t know what\'ll come. He says there\'s not much round here that\'d stay away from a bell.',
    wait: 'It\'s on the bank a little way up from the tents. Once is enough.',
    done: 'That\'s a proper sound. With the pan you\'d look up, and your heart would stop, and it\'d be soup.\n\nYour boglings have come. They\'re over there on the bank, in rows, sixty or so. Nobody\'s shooting. One of them\'s brought a dish with a cloth on. I think I\'ll send it back with something in it.',
    goals: [defend('hung_bell', [['pew_bogling', 'pew_bogling'], ['settled', 'settled'], ['settled', 'late_passenger', 'pew_bogling']], 15, 'The bell rung', 'hurry_bend')], pay: { gear: ['hands', 'shoulders'] },
  },
};

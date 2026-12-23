import { explore, kill } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Out to the places of Dawnreach that nobody had been sent to. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  one_kettle: {
    level: 20, name: 'One Kettle', giver: 'thimble', after: ['gates'], minLevel: 18, weight: 1.4,
    text: 'You\'re thin. Sit down. I\'ll tell you while you eat.\n\nThere\'s forty lads down in the willows, south of here, with one kettle. They went on leave three winters back, and they\'ve never come off it. And there\'s provost\'s men sat all round them in the bushes, waiting for one to put his head up. So they can\'t light it. The kettle. They\'ve been drinking the river!\n\nI\'ve made it thick, my duck. You set the pot down by where they are, and you say that it\'s from Ma. And you put those provost\'s men down as well. Not by the fire.',
    wait: 'Keep it level. And I want the pot back, tell them.',
    done: 'They sent the pot back. Washed! Somebody\'s mother did something right.\n\nThere was a bit of paper in it. "Forty-one, please." So there\'s another one. He\'ll have come in while it was hot. They do, they smell it.\n\nI\'ll do it Tuesdays. Don\'t you go telling them up the hill. They\'ll want to know whose it is, and which column it goes in. It\'s soup. It\'s for whoever\'s under the lid.',
    goals: [explore('long_leave', 'Soup, set down in the willows'), kill('provost_man', 6, 'Provost\'s men, seen off', 'long_leave')], pay: { gear: ['waist', 'feet', 'back'] },
  },
  forty_carts: {
    level: 23, name: 'Socks, Blankets, Mittens, Urgent', giver: 'maudlin', after: ['soles'], minLevel: 21, weight: 1.5,
    text: 'The Ninth had no winter things. I\'ve had eleven hundred of them through here, one way and another, and I\'ve not seen one pair of wool socks. They went up to the Dyke in what they\'d got on.\n\nIt was sent. That\'s what I can\'t get past. I\'ve found the docket. Forty carts, "socks, blankets, mittens, urgent". It left Dawnhold, and it\'s never been signed for.\n\nThere\'s a line of carts stood out on the flat, northeast of here. I\'ve always taken it for a hedge. Would you see what\'s in them? There are some of ours about there, on foot. They won\'t know you. Be kind, if you can be that and quick.',
    wait: 'Forty. If the brakes are on, leave them on.',
    done: 'Socks. Eleven thousand pair.\n\nAnd the brakes on, and the axles greased. So he got that far, whoever had the front cart. And somebody came back down the road, and told him there wasn\'t any further. And he never turned round. He stopped where he was, in case.\n\nHe was half a day short.\n\nWe\'ve begun to give them out. Some people don\'t care to take them, because of whose they were. I say, they\'re nobody\'s. They\'re for cold feet. It\'s all that it says on them.',
    goals: [explore('last_convoy', 'What is in the carts'), kill('footsore', 6, 'The Footsore, let rest', 'last_convoy')], pay: { gear: ['feet', 'chest', 'trinket'] },
  },
};

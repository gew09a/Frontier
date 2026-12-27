import { ask, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), on a coast where a good many people are officially lost. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 18, name: 'One Hat, Dutiable', giver: 'quince', ender: 'isa', minLevel: 16,
    text: 'I must ask what\'s in it, and you must say you don\'t know. Thank you. "One hat, dutiable."\n\nThe Pennant\'s men have heard of a box nobody dares open. Discourage them. Then ask Isa Rowan, she counts what goes past.',
    calls: 'I\'ll need it in triplicate! I\'ve no paper!',
    wait: 'Wreckers\' Beach first. Mrs Rowan is down at the Hard, looking at the sea.',
    done: 'I count sails, not hats. Who\'d wait twenty-six years for a hat?\n\nNo. That\'s a stupid thing to say, and I\'m the one to have said it. You\'d not mind about the hat.',
    cheers: 'If they\'re still there, tell them somebody was counting!',
    goals: [kill(['pennant_hand', 'pennant_gunner', 'pennant_lampman'], 8, 'Pennant men discouraged', 'wreckers_beach'), see('Ask Isa Rowan at the Hard')], pay: { gear: ['waist', 'shoulders'] },
  },
  hatbox_light: {
    level: 20, name: 'A Keeper of Something', giver: 'isa', ender: 'merrin', after: ['hatbox'],
    text: 'There\'s one keeper left on this coast, and his light\'s out. Ferris Loy, on the Cape. The Pennant sits on his doorstep.\n\nIf it\'s for him I\'d like to know. He could do with a parcel.',
    calls: 'Take him something hot, he won\'t ask!',
    wait: 'Out on the Cape. If it isn\'t his, Merrin Vane in Wrackstead grew up behind a locked door. She knows about keepers.',
    done: 'It isn\'t Dad\'s. He\'d have opened it, and we\'d be picking it out of the roof.\n\nIt\'s light, for something nobody\'s dared to lose. Go and ask the ones who are lost. They\'re not far. They\'re out of socks.',
    cheers: 'Wind\'s going round! Hold on to the lid!',
    goals: [kill(['pennant_hand', 'pennant_gunner', 'squall'], 8, 'The doorstep cleared', 'cape'), ask('loy', 'Ask Ferris Loy', 'Keeper, yes. Gate, no. It\'s the opposite trade. A light\'s for telling everybody where you are, and please don\'t come any closer.\n\nPoor devil. At least I was told when to stop.')], pay: { gear: ['hands', 'feet'] },
  },
  hatbox_stair: {
    level: 21, name: 'They Only Ever Go Up', giver: 'merrin', ender: 'owen', after: ['hatbox_light'], hard: true, weight: 1.4,
    text: 'There\'s a stair up from the sea with a gate at the top, and wet feet go up it every night. Something\'s knocking to be let in.\n\nIf there\'s a keeper there I\'d want him to have more than a hat. Take a friend.',
    calls: 'Go down on the dry side!',
    wait: 'The Drowned Men\'s Stair. When it\'s quiet, get a boat to Cold Skerry, and ask Owen Tarry who\'s missing.',
    done: 'Nobody here\'s short of a hat. We\'re short of socks.\n\nI\'ll tell you what that is. It\'s from an office. Somebody\'s been written down as seen to, and nobody\'s gone to look. They\'ll have it in a book at Dawnhold. We\'re all in there.',
    cheers: 'If you see my name in it, leave it be! I\'m settled!',
    goals: [kill(['empty', 'pallbearer', 'keener'], 8, 'The drowned on the stair', 'drowned_stair'), see('Ask on Cold Skerry')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 21, name: 'It Will Be in a Book', giver: 'owen', ender: 'dawnreach:lark', after: ['hatbox_stair'], minLevel: 18, weight: 0.4,
    text: 'Dawnhold. That\'s where the books are. Go by Fairlode, there\'s a girl there who rides the post, and she\'ll know which door.\n\nI won\'t come. I\'d only have to explain.',
    calls: 'You never saw me! You\'re good at that, I can tell!',
    wait: 'Over the water and down to Fairlode. Ask for the post rider. Listen for the dogs.',
    done: '"By hand!" So I\'m not allowed! Forty minutes to Dawnhold, thirty if there\'s a dog, and it\'s sat about for twenty-six YEARS?\n\nLet me hold it. Just for a minute. Oh, that\'s criminal.',
    cheers: 'It\'d have been there by LUNCH!',
    goals: [see('Ask the post rider in Fairlode')], pay: { goods: { potion: 2 } },
  },
};

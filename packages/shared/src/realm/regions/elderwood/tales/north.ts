import { ask, by, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The last lamp on the road, who stands outside it, and what it costs to be let off. Levels 19 and 20. */
export const NORTH: Readonly<Record<string, TaleDraft>> = {
  north_road: {
    level: 19, name: 'The Other One of Everybody\'s', giver: 'linnet', ender: 'hild', after: ['notice'], minLevel: 18, weight: 0.6,
    text: 'There\'s a column in the rent book that stops. Nobody ruled it off.\n\nIn the last house on the north road, with the light, would you ask her why? And give her these gloves. I knitted the other one of everybody\'s.',
    calls: 'Past the lake, and keep on! If you can\'t see your hand, sing!',
    wait: 'Past the lake, and keep on. If it\'s dark and you can see your hand, that\'s normal. If you can\'t see your hand, sing.',
    done: 'Two right hands. No, don\'t take them back. I like them.\n\nTell her that it stops because they did. That was Candlecross. She\'ll have knitted for them, too. She does the ones who are gone, it keeps her in step.',
    goals: [see('Speak with Hild at the Last Sill')],
  },
  dusk_posts: {
    level: 19, name: 'Where the Light Stops', giver: 'osk', after: ['last_window', 'asked_and_answered'],
    text: 'Every autumn I put a post in where the light stops. I put in the last, and turned round, and I couldn\'t see the one before.\n\nWould you read five of them? North, past here.',
    calls: 'And hum something! Then I can hear where you\'ve got to!',
    wait: 'Not that tune. I can\'t be doing with that one up here.',
    done: 'A pace. A pace. Two. Then eleven. Then thirty. It\'s forty, this year?\n\nI always thought it was coming down on us. It isn\'t, is it? It\'s not pushing. It\'s going where there\'s been room made.',
    cheers: 'Not that tune! I can\'t be doing with that one up here!',
    goals: [use('dusk_post', 5, 'Dusk posts read', 'dim_edge')], pay: { gear: ['feet', 'neck'] },
  },
  what_falls: {
    level: 19, name: 'A Fly, Having a Lovely Day', giver: 'hild', after: ['at_the_window', 'asked_and_answered'],
    text: 'I need a bit of resin for the wick. Only what\'s fallen, mind. I\'m particular.\n\nIt comes off the trees in the Moth Lofts, and sets among the needles. Six pieces. The moths sit on it. They seem to feel it\'s theirs.',
    calls: 'Lift it, don\'t scrape! And no big ones in your other pocket!',
    wait: 'Lift it, don\'t scrape. And don\'t go putting the big ones in your other pocket, I\'ve known some very nice people do that.',
    done: 'Hold it up to the fire. Can you see him? There\'s a fly in there, having a lovely day.\n\nThere always used to be a drop left over in the morning. Now it\'s dry. It doesn\'t burn any quicker. It\'s only that there\'s more of them.',
    goals: [use('fallen_amber', 6, 'Pieces of amber picked up', 'moth_lofts'), kill(['lamp_moth', 'hollow_bats'], 6, 'Moths and bats told so', 'moth_lofts')], pay: { gear: ['ring', 'wrists'] },
  },
  at_the_window: {
    level: 19, name: 'Up Late for the Fireworks', giver: 'hild', after: ['last_window'],
    text: 'They come as far as the light does, and there they stand. They were people, you can tell by the hats.\n\nTake this lamp. When one\'s nearly worn out, let him look. Five, if you would.',
    calls: 'Don\'t talk! They\'ve come to look!',
    wait: 'Don\'t talk. They\'d have to listen to you, and they\'ve come to look.',
    done: 'There wasn\'t one with a stick, was there? A blackthorn, with a strap to it. No. I only wondered.\n\nMy husband went up there with a lantern, thirty-eight years ago, to see whether anybody wanted anything. I\'ve still got his supper plate out.',
    goals: [useOn('Shuttered Lamp', 'Letting him look', 'weak', 'thin_shade', 5, 'Shades shown a light', 'dim_edge')], pay: { gear: ['head', 'hands'] },
  },
  edric: {
    level: 20, name: 'Does Anybody Want Anything', giver: 'osk', after: ['at_the_window', 'asked_and_answered'], hard: true, weight: 1.8,
    text: 'She asked you about a stick. I\'ve seen him. He\'s still got the lantern, only it\'s started to pull.\n\nHe says, "Does anybody want anything?" Don\'t answer. Stop him, and bring me the stick.',
    calls: 'I\'ll say it was in the ditch! I\'ve been practising! It\'s how you say "look"!',
    wait: 'I\'ve been practising it. "Look what was in the ditch." It\'s how you say "look".',
    done: 'I\'d the whole thing ready, about the ditch. She said, "You\'re a bad liar, Osk, and it wants a new ferrule." And she went in.\n\nThen I heard her take the plate down off the dresser. She was washing it.',
    goals: [kill('edric', 1, 'Edric let off his round', 'dim_edge')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  good_intention: {
    level: 19, name: 'The Good Intention', giver: 'jorun', after: ['last_window', 'asked_and_answered'], weight: 0.8, minLevel: 18,
    text: 'My brother\'s master of the Good Intention. A hundred barrels, and three weeks late.\n\nFollow the coast road into Skerrow till you see the big harbour, and look for a mast with a green top.',
    calls: 'It was meant to be blue! He\'s a dreadful painter as well!',
    wait: 'Green. It was meant to be blue. He\'s a dreadful painter as well.',
    done: 'No green one. But there\'s a glow off the point at night, and they don\'t talk about it?\n\nThen she\'s aground, and she\'s still lit. Every ship on that coast will steer for it. He always said he\'d have his name up in lights.',
    goals: [{ t: 'explore', area: 'last_sill', at: by('skerrow_town'), r: 80, label: 'The masts in Skerrow harbour' }], pay: { gear: ['back', 'ring'] },
  },
  subtenant: {
    level: 20, name: 'What Moved In', giver: 'oda', after: ['signed', 'turn_it_off'], hard: true, group: 3, weight: 2.4,
    text: 'I went up to the Heart. Two landlords are holding the door shut with their backs. We let the light out, and something else has taken the room.\n\nGo with people you trust, and a lamp each.',
    calls: 'Leave one burning in there! And come to me first, please! Before Linnet!',
    wait: 'I shall be up. I generally am.',
    done: 'And it stayed alight? Show me with your fingers. That\'s what we put in a window.\n\nThey\'ll want somebody to go and sit with it. No, let me. I was so afraid of what it would cost. And it\'s forty steps, and a can of oil.',
    goals: [kill('subtenant', 1, 'The Subtenant put out', 'heart_ground', { inside: 'hollow_heart' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 21 },
  },
  first_frost: {
    level: 20, name: 'First Frost', giver: 'oda', ender: 'linnet', after: ['subtenant'], weight: 0.6,
    text: 'I stood on the table this morning and told them what the flour was. Then I packed.\n\nYarrow said nothing. Would you ask him what he thinks? And then ask Linnet what\'s on the doors. I can\'t look.',
    calls: 'Yarrow first! I should like to know the worst before the weather!',
    wait: 'Yarrow first. I should like to know the worst before the weather.',
    done: 'They\'re gone! Every twig! And there\'s a spoon on every step, and they\'ve given them all back wrong.\n\nThis was on my door. "Paid, the half of it." I turned it over, and there\'s the other mark, and a number, and it\'s still going up.',
    goals: [ask('yarrow', 'Ask Yarrow what he thinks', 'There\'s four of mine I\'d have planted that winter. I know just where. I\'d the row picked out. You tell her I walked past it this morning, and it\'s nothing but primroses.'), { t: 'talk', label: 'Ask Linnet what\'s on the doors' }], pay: { goods: { bark: 2, might: 2 } },
  },
};

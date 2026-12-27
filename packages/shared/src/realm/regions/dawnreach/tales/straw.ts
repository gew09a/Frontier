import { by, collect, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Fairlode and its garrison. Levels 18 to 20. It begins on the drum where the whole region ends. */
export const STRAW: Readonly<Record<string, TaleDraft>> = {
  dear_tom: {
    page: 1, level: 19, name: 'Dear Tom', giver: 'hester', ender: 'tarrant', weight: 0.5,
    text: 'My Tom\'s with the Ninth. I get a letter every Monday, and I\'ve kept them all, and I\'ve never once written back.\n\nI have now. It\'s only the one line. Would you take it to him? By hand. He\'ll be out on the field, with the garrison.',
    calls: 'He\'ll have his collar up! He always has his collar up!',
    wait: 'Out on the field, with the rest of them. He\'ll have his collar up.',
    done: '"Private T. Pole." Second rank, ninth along. Go and give it him.\n\nNo? You\'ve seen, then. I painted that mouth.\n\nI can\'t sign for this. I\'ll cross us out. But you keep hold of it. There\'s something I want to try.',
    goals: [see('Speak with Corporal Tarrant')], pay: { goods: { victory_pie: 2 } },
  },
  arrivals: {
    level: 19, name: 'Fine Body of Men', giver: 'stiles', ender: 'tarrant', weight: 0.5,
    text: 'Welcome to Fairlode! You\'ll have seen them. Four thousand men, in ranks, rain or shine. It\'s why nobody troubles us.\n\nTake this cheese to Corporal Tarrant, out there. Walk along the front rank, people like to.',
    calls: 'Don\'t talk to the men, they\'re on duty! And don\'t lean on one!',
    wait: 'Out of the gate and along the road, back the way you came. Look for hats.',
    done: 'He told you not to lean on one. Did you lean on one?\n\nYes. That\'s straw. It\'s all straw, barring me. I had an order for four thousand men on this field and I\'d got eleven. I\'m from a farm. I did what I knew.',
    goals: [explore('muster_fields', 'The front rank', { at: by('muster_fields', { want: ['road', 'flat'], within: 110 }), r: 42 }), see('Speak with Corporal Tarrant')],
  },
  fallen_in: {
    level: 19, name: 'Absent From Parade', giver: 'tarrant', after: ['roll_call'],
    text: 'I put each of them on a post, tamped. There\'s posts out there now with nothing on.\n\nLook at six of them for me. Thieves cut the twine. Weather breaks the post. I\'ve thought of a third thing.',
    calls: 'Come back and tell me it isn\'t that!',
    wait: 'Six posts. If one of the lads is facing the wrong way, go round him.',
    done: 'Untied. From the front.\n\nMy knots. I do a hitch my dad taught me, you\'ve to pick at it. It\'d take a man with good fingers a quarter of an hour. I never gave them fingers. I gave them gloves.',
    goals: [use('empty_post', 6, 'Empty posts looked at', 'muster_fields')], pay: { gear: ['hands', 'waist'] },
  },
  roll_call: {
    page: 2, level: 19, name: 'Evening Roll', giver: 'tarrant', after: ['dear_tom'], weight: 1.2,
    text: 'A man must be called by name, or his pay stops. So every evening I read them the roll.\n\nThree weeks ago somebody answered. "Here, Corporal." Would you beat the drum tonight, and let me read? I want to hear at which name it is.',
    calls: 'Middle of the field! Once you\'ve started, finish! It\'s rude not to!',
    wait: 'The drum\'s in the middle of the field. Once you\'ve started, finish. It\'s rude not to.',
    done: 'I watched their mouths. I painted those mouths. They don\'t move.\n\nIt comes from behind them. From the north, a long way. And I\'ll tell you at which name it was. "Pole, Thomas." "Here, Corporal."\n\nSo somebody wants that letter. I only can\'t shout so far.',
    goals: [defend('muster_drum', [['straw_recruit', 'straw_recruit'], ['straw_recruit', 'straw_slinger'], ['straw_recruit', 'straw_recruit', 'straw_slinger']], 19, 'The roll beaten to the end', 'muster_fields')], pay: { gear: ['chest', 'legs'] },
  },
  name_tapes: {
    level: 19, name: 'Sewn in the Collar', giver: 'hester', after: ['roll_call'],
    text: 'I know a used coat. Those are real ones the straw\'s got on.\n\nA soldier\'s mother sews his name in the collar. If you\'re putting them down in any case, would you look? Six.',
    calls: 'Inside, at the back, where it itches! Red thread, most of us!',
    wait: 'Inside, at the back, where it itches. Red thread, most of us.',
    done: 'Hob Farrow. That\'s his mum\'s stitching, she never could do an F. Peter Lamb. Two Tanners.\n\nAnd this one\'s mine. "T. Pole." Well. He wrote to me on Monday to say how warm his coat was.',
    goals: [collect(['straw_recruit', 'straw_slinger'], 6, 'Name tapes', 'muster_fields', 0.5)], pay: { gear: ['neck', 'back'] },
  },
  stook: {
    level: 20, name: 'Sergeant Stook', giver: 'tarrant', after: ['roll_call', 'whistle'], hard: true, weight: 1.6,
    text: 'I made one better than the others, Stook. He\'s drilling them now, at night.\n\nIf they march, they\'ll march on Fairlode. It\'s the only way I taught him to face. I can\'t do it. He\'s got my scarf on.',
    calls: 'He\'ll call for his men, and then you\'ll have a volley!',
    wait: 'He\'s got a post of his own, with a lookout. I built that as well. I thought he\'d like the view.',
    done: 'He saluted? Even then? I never taught him that. I\'m slack about it myself.\n\nPut the scarf down there. I\'ll burn him properly. You\'re not to leave straw lying.',
    goals: [kill('stook', 1, 'Sergeant Stook stood down', 'muster_fields')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  acres: {
    level: 20, name: 'An Acre Each', giver: 'stiles', after: ['name_tapes', 'whistle'],
    text: 'Splendid scheme! Every man of the Ninth to have an acre, with his name up. It\'s all there, north of here.\n\nOnly somebody\'s been hoeing. Read me six of the boards that look tended.',
    calls: 'I\'d go and see, but I\'m needed at a meeting!',
    wait: 'North, over the rise. You\'ll see the stakes. You\'ll see a good many stakes.',
    done: 'Then it is the straw ones. They\'ve each gone and found their own name.\n\nWhat was the last board? Joseph Stiles. He\'s my brother. He can\'t abide gardening, Joe. Will you excuse me? I\'ve got a meeting. No. No, I haven\'t.',
    goals: [use('name_board', 6, 'Tended boards read', 'promised_acres'), kill(['straw_settler'], 6, 'Straw settlers cleared', 'promised_acres')], pay: { gear: ['shoulders', 'feet'] },
  },
};

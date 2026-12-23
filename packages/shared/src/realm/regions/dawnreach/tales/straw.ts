import { by, collect, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Fairlode and its garrison. Levels 18 to 20. It begins on the drum where the whole region ends. */
export const STRAW: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 18, name: 'Fine Body of Men', giver: 'stiles', ender: 'tarrant', weight: 0.5,
    text: 'Welcome to Fairlode! Came over the bridge? Then you\'ll have seen them. Four thousand men, in ranks, rain or shine. Between ourselves it\'s why nobody troubles us.\n\nDo me a kindness and take this cheese to Corporal Tarrant, he\'s out there with them. Walk along the front rank as you go, people like to. Only don\'t stop and talk to the men. They\'re on duty. And don\'t lean on one.',
    wait: 'Out of the gate and along the road, back the way you came. Look for hats.',
    done: 'He told you not to lean on one. Did you lean on one?\n\nYes. That\'s straw. It\'s all straw, barring me. The coach goes by at a good trot, and people see what they\'ve been told is there. I had an order for four thousand men on this field and I\'d got eleven. I\'m from a farm. I did what I knew.',
    goals: [explore('muster_fields', 'The front rank', { at: by('muster_fields', { want: ['road', 'flat'], within: 110 }), r: 42 }), see('Speak with Corporal Tarrant')],
  },
  fallen_in: {
    level: 18, name: 'Absent From Parade', giver: 'tarrant', after: ['arrivals'],
    text: 'I put each of them on a post. Ash, two foot in the ground, tamped. I know what a scarecrow does. It leans, it leaks, it gets a bird in it.\n\nThere\'s posts out there now with nothing on. Look at six of them for me. I want to know if it\'s thieves or weather. Thieves cut the twine. Weather breaks the post. I\'ve thought of a third thing and I\'d like you to come back and tell me it isn\'t that.',
    wait: 'Six posts. If one of the lads is facing the wrong way, go round him.',
    done: 'Untied. From the front.\n\nMy knots. I do a hitch my dad taught me, it won\'t slip, you\'ve to pick at it. It\'d take a man with good fingers a quarter of an hour.\n\nI never gave them fingers. I gave them gloves.',
    goals: [use('empty_post', 6, 'Empty posts looked at', 'muster_fields')], pay: { gear: ['hands', 'waist'] },
  },
  roll_call: {
    level: 19, name: 'Evening Roll', giver: 'tarrant', after: ['fallen_in'], weight: 1.2,
    text: 'There\'s a regulation. A man must be present and called by name, once a day, or his pay stops. So every evening I get the drum out and I read. It comes from Dawnhold, by the page, four thousand one hundred and twelve. I say the name, I wait, I tick.\n\nThree weeks ago somebody answered.\n\nNot loud. "Here, Corporal." I went on reading, I didn\'t know what else to do. Now it\'s most of them. Would you beat it tonight? I\'d like to stand at the back and see where it comes from.',
    wait: 'The drum\'s in the middle of the field. Once you\'ve started, finish. It\'s rude not to.',
    done: 'I watched their mouths. I painted those mouths. They don\'t move.\n\nIt comes from behind them. From the north, a long way, like when you shout across a valley and it\'s somebody else\'s voice that comes back. Every name I read, there\'s a man a long way off who puts his hand up.',
    goals: [defend('muster_drum', [['straw_recruit', 'straw_recruit'], ['straw_recruit', 'straw_slinger'], ['straw_recruit', 'straw_recruit', 'straw_slinger']], 19, 'The roll beaten to the end', 'muster_fields')], pay: { gear: ['chest', 'legs'] },
  },
  name_tapes: {
    level: 19, name: 'Sewn in the Collar', giver: 'hester', after: ['fallen_in'],
    text: 'The Corporal hasn\'t said anything, he\'s too polite. But I do the mending for half this street, and I know a used coat. Those are real ones they\'ve got on. They\'ve been worn, and washed, and there\'s darns.\n\nA soldier\'s mother sews his name in the collar. We all did it, there was an evening for it, with cake. If you\'re putting them down out there in any case, would you look? Six would tell me what I want to know.',
    wait: 'Inside, at the back, where it itches. Red thread, most of us.',
    done: 'Hob Farrow. That\'s his mum\'s stitching, she never could do an F. Peter Lamb. Two Tanners.\n\nAnd this one\'s mine. "T. Pole." I did it twice over because he was hard on collars.\n\nWell. He wrote to me on Monday to say how warm his coat was.',
    goals: [collect(['straw_recruit', 'straw_slinger'], 6, 'Name tapes', 'muster_fields', 0.5)], pay: { gear: ['neck', 'back'] },
  },
  stook: {
    level: 19, name: 'Sergeant Stook', giver: 'tarrant', after: ['roll_call'], hard: true, weight: 1.6,
    text: 'I made one better than the others. It was a long winter. I gave him stripes, and a proper hat, and I\'d put him by the fire and tell him about the day. Stook, I called him.\n\nHe\'s drilling them. He has them out at night, by numbers, and he\'s good at it. Yesterday he looked at the road and I saw what he was thinking. If they march, they\'ll march on Fairlode, because that\'s the only way I ever taught him to face.\n\nHe\'ll call for his men, and then you\'ll have a volley. I can\'t. He\'s got my scarf on.',
    wait: 'He\'s got a post of his own, with a lookout. I built that as well. I thought he\'d like the view.',
    done: 'He saluted? Even then?\n\nI never taught him that. I\'m slack about it myself.\n\nPut the scarf down there. I\'ll burn him properly. You\'re not to leave straw lying.',
    goals: [kill('stook', 1, 'Sergeant Stook stood down', 'muster_fields')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  acres: {
    level: 20, name: 'An Acre Each', giver: 'stiles', after: ['name_tapes'],
    text: 'Splendid scheme. I seconded it. Every man of the Ninth to have an acre of good land when he comes home, staked out and with his name up. We had a band! It\'s all there, north of here, waiting for them.\n\nOnly somebody\'s been hoeing.\n\nI\'d go and see, but I\'m needed at a meeting. You might read me six of the boards that look tended. If it\'s squatters, we can be quite firm.',
    wait: 'North, over the rise. You\'ll see the stakes. You\'ll see a good many stakes.',
    done: 'Then it is the straw ones. In the coats. They\'ve each gone and found their own name.\n\nWhat was the last board? Say it again? Joseph Stiles.\n\nHe\'s my brother. He, well, he can\'t abide gardening, Joe. I\'ve a letter somewhere in which he asks after the soil. I thought that was so unlike him. Will you excuse me? I\'ve got a meeting. No. No, I haven\'t.',
    goals: [use('name_board', 6, 'Tended boards read', 'promised_acres'), kill(['straw_settler'], 6, 'Straw settlers cleared', 'promised_acres')], pay: { gear: ['shoulders', 'feet'] },
  },
};

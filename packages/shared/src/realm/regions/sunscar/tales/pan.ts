import { defend, kill, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What the salt keeps: an anchor, a song with a rest in it, and everybody who has settled in full. Levels 31 to 33. */
export const PAN: Readonly<Record<string, TaleDraft>> = {
  anchor: {
    level: 31, name: 'An Anchor', giver: 'ib',
    text: 'We cut salt here. For roofs, for meat, for paying the Measure with. And you do get things in it. Fish, standing up, looking at you. My brother used to save the fish.\n\nThen last week the saw jumped, and it was an anchor. As long as me. What does anybody want with an anchor out here? Old Stroke says that it\'ll have come off a cart. I\'ve known a lot of things come off carts.\n\nThere\'s more sticking out of the Pan if you walk about. Bring me five bits. I\'ve got an idea about it, and I\'d like to be wrong.',
    wait: 'Cut round it and rock it. If it\'s got a face, leave it, that\'s only a fish.',
    done: 'That\'s an oar. That\'s a sort of a hook. And this has got writing on. "Boats by the Hour. Kindly Hold On to Children."\n\nBy the hour. So they walked out here, in their good clothes, and they hired a boat, and they held on to the children.\n\nI\'ve worked on the bottom of it for twenty years. I can\'t stop looking up now. As if there\'d be somebody going over.',
    goals: [use('salt_find', 5, 'Things sawn out of the salt', 'white_pan')], pay: { gear: ['hands', 'feet'] },
  },
  give_back: {
    level: 31, name: 'A Cup Each', giver: 'ib', after: ['anchor'], weight: 1.1,
    text: 'You\'ll have met the ones who walk. When you die here they lay you out on the Pan, and the salt has your water out of you, and the Measure carts the salt off and gets it back. That\'s the last of what you owe. The family has a slip for it.\n\nOnly they get up. They all go toward the river, every night, and the officers knock them down. They don\'t want anything with us. They\'re thirsty. I\'ve saved these up, it\'s a cup each. When one\'s down and can\'t hurt you, pour it back. If one of them\'s got a red scarf on, that\'s my brother Ruo. You needn\'t tell me which was him.',
    wait: 'On the chest, and slowly. It goes in so fast that it makes you want to cry, only that\'s at your own expense.',
    done: 'And they stayed down. All six?\n\nGreen? What do you mean, green? In the salt? Then that\'s seeds. People have things in their pockets. Ruo had an apple pip that he\'d carried about since he was six, he was going to put it in the ground the next time it rained. I used to say to him, and when\'s that, Ruo?\n\nWhich one was it? No, don\'t. Yes. Take me.',
    goals: [useOn('A Saved Cup', 'Pouring it back', 'dead', ['laid_out', 'laid_mourner'], 6, 'Given back their cup', 'white_pan')], pay: { gear: ['legs', 'neck'] },
  },
  by_the_hour: {
    level: 32, name: 'What the Rest Is For', giver: 'stroke', after: ['anchor'], weight: 1.2,
    text: 'I call the time. Pull, and pull, and rest. There\'s forty verses. It keeps the saws together.\n\nNow a boat\'s turned up. It\'s out there off the end of the quay, standing up in the salt as if it was only waiting for somebody to get in, and the young ones want to have it out. I said it\'s firewood. But I\'ve been walking round it all day.\n\nWe can\'t saw and look about us as well, and the noise fetches them that are laid out. Take the other handle, would you, and keep them off while we get her loose. I\'ll call it. I\'m seventy-four, I\'ve never called it for a boat.',
    wait: 'Pull, and pull, and don\'t you dare come in early on the rest.',
    done: 'We dragged her up on the sand and they all got in, six of them, like geese, and I called it.\n\nPull, and pull. They leaned, and they\'d hold of nothing, and they pulled on it. And on the rest their hands all came up together, and they stopped there, leaning back, with their mouths open.\n\nIt\'s for when the oars come out. It\'s so that you can feel her go! All my life we\'ve been stopping for a breath on every third stroke, and nobody knew that it was the good part.',
    goals: [defend('the_boat', [['laid_out', 'laid_out'], ['laid_out', 'laid_mourner'], ['laid_out', 'laid_out', 'laid_mourner']], 32, 'The boat sawn free', 'white_pan')], pay: { gear: ['chest', 'shoulders'] },
  },
  first_to_lie: {
    level: 33, name: 'Number One', giver: 'ib', after: ['give_back'], hard: true, group: 2, weight: 1.8,
    text: 'There\'s one who doesn\'t go for the river. He stands out in the middle with his arms open and the rest of them walk round him. They reckon that he was the first, before there was a law about it. Somebody will have talked him into it. You lie down there, granddad, it\'s for everybody\'s good, it doesn\'t hurt. And once they\'d done it to one, they could do it to anybody.\n\nHe\'s enormous. He\'s two hundred years of other people\'s salt on him, and he wants it all back, not just his own. I\'ve not got a cup for that. Take somebody with you. And afterwards would you put something over his face?',
    wait: 'When the cold goes out in a ring, be close to him. He doesn\'t mind company. I think that\'s half of it.',
    done: 'I went out myself with the good blanket. He\'s got quite an ordinary face, under it all. Cross. Like somebody who has been kept waiting at a counter.\n\nHe had a slip on his toe like the rest of them. Number one. It says, "With our thanks." I\'ve seen hundreds of those slips. It doesn\'t say that on any of the others.',
    goals: [kill('first_to_lie', 1, 'The first one laid down', 'white_pan')], pay: { gear: ['weapon', 'chest', 'waist'], rarity: 'rare' },
  },
};

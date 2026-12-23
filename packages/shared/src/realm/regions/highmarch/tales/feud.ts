import { collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Two clans, one umpire, a wet loaf, and some young men who have read to the end. Levels 21 to 24. */
export const FEUD: Readonly<Record<string, TaleDraft>> = {
  umpire: {
    level: 21, name: 'The Goat Is Still Disputed', giver: 'morrit', ender: 'bodil', after: ['nine_cows'], weight: 0.5,
    text: 'You\'ve knocked a Tolm over, so you\'ll have to go in the book. There\'s an umpire! She sits up at the Clansmen\'s Ring, north, by the bridge, halfway between us and that lot, and she\'s nobody\'s cousin. We had to send away for her. And if it isn\'t in her book it never happened, and I\'m not having a thing like that cow business never happen.\n\nTell her six cows and a shout. And tell her that the goat is still disputed. She\'ll know. She\'ll close her eyes for a bit.',
    wait: 'North, over the lake. Take her something to eat. She\'s paid by both of us, so she\'s hardly paid.',
    done: 'Six cows, one shout, no calves. Witnesses? The cows. I\'ll allow it.\n\nBodil. Umpire. Nineteen years. I\'ll tell you what I tell everybody. Nobody under sixteen, nobody over seventy except those two. Nobody on the day of a funeral. And no edges.\n\nThat stone over there, standing by itself? There\'s thirty-one names on that. They\'re not in the score. I don\'t give points for those.',
    goals: [see('Report to the umpire at the Ring')],
  },
  wet_loaf: {
    level: 21, name: 'The Worst Person in the Highmarch', giver: 'brannick', ender: 'esk', after: ['nine_cows'], weight: 0.6,
    text: 'I need something taken to Galehold. It\'s an insult. It\'s for Esk Tolm. She\'s the chief\'s granddaughter and she is the worst person in the Highmarch. She called me a wet loaf! In front of forty men! So it\'s got to be good. I\'ve been on it since Sunday.\n\nDon\'t write it down, say it to her, and get the words right. "Esk Tolm, you\'ve a voice like a gate, and I\'d know it anywhere." Is that all right? There was more. I took some out. Do you think it wants something about her hair?',
    wait: '"I\'d know it anywhere." Not "I know it". "I\'d KNOW it."',
    done: 'Say that again. "I\'d know it anywhere." And he said that as an insult, did he?\n\nHa! The nerve of him. The absolute. Wet loaf! What did he look like when he said it? No, I don\'t care. I just want to know what I\'m up against.\n\nStop there. Don\'t you move. I\'m going to have to answer that. I shall want a better word than "loaf".',
    goals: [see('Insult Esk Tolm at Galehold')],
  },
  better_word: {
    level: 22, name: 'Something to Remember It By', giver: 'esk', ender: 'brannick', after: ['wet_loaf'],
    text: 'Right. There\'s a custom. If it\'s a proper insult you send something with it, so that he\'s got to look at it every day and be sick. I want roof crow\'s feathers. For that hat. Have you seen that hat? He looks like a chimney. Seven. They\'re up round the Broch, and mind yourself, they steal.\n\nAnd you tell him this. "Brannick Varrick, you couldn\'t find your own feet in the dark, and you ought to have somebody with you."\n\nWhat are you smiling at? It\'s a very cutting remark!',
    wait: 'Long ones. If they\'re short he\'ll think that I don\'t mean it.',
    done: '"You ought to have somebody with you."\n\nHow did she say it? Was she angry? How angry? Was it the kind where she goes red just here?\n\nAnd feathers. Seven! You don\'t send seven. You send one, stuck through a dead fish, that\'s the custom. Seven\'s. I don\'t know what seven is. I\'ll need to sit down. I\'m going to need a much bigger insult.',
    goals: [collect('roof_crow', 7, 'Long black feathers', 'broken_broch', 0.6)], pay: { gear: ['back', 'hands'] },
  },
  same_nine_cows: {
    level: 22, name: 'The Same Nine Cows', giver: 'ulla', after: ['wet_loaf'],
    text: 'You\'ve been drinking with the Varrick, I can smell the opinions. Sit, sit! You\'ll have heard about cows. Well, now you\'ll hear it properly. Those animals have stolen NINE of my cows, off the Upper Grazings, the nine finest cows between here and the ice! I had them from the bucket! There\'s a red one with a white foot. She\'s called Duchess, she knows her name.\n\nBring me six. Leave the calves. The green on their ears comes off with spit. And if anybody sits down you\'re not to hit him, he\'s only having a rest.',
    wait: 'And shout "TOLM". It\'s a short name, you\'ve got to lean on it.',
    done: 'Six! Look at them, fat as bishops. And what did they shout? Ha! That\'s Morrit, that is. She made that up. Nobody else in that hall could spell it.\n\nDuchess was at the gate before I\'d got my boots on. She\'d let herself in.\n\nI\'ll tell you something and then I\'ll deny it. When they\'ve got her, over there, I ask people how she\'s looking.',
    goals: [use('painted_cow', 6, 'Cows led home, again', 'upper_grazings'), kill(['varrick_raider', 'varrick_seer'], 6, 'Varrick raiders knocked flat', 'upper_grazings')], pay: { gear: ['chest', 'waist'] },
  },
  higher_wall: {
    level: 22, name: 'Improper Masonry', giver: 'bodil', after: ['umpire'],
    text: 'There\'s a wall, south of here, down along the lake. Each of them says that the other lot built it, and every dark night one or other of them goes out with crowbars and pulls a bit of it down. And every morning it\'s a yard higher. I\'ve measured. It\'s got a damp course. There\'s nobody in either of those families could put up a shelf.\n\nThere are new stones in it, big ones, with marks cut in the face. Go along it and copy me six. And if it does turn out to be one of the clans, I\'ll have him for improper masonry. I\'ll think of a rule.',
    wait: 'There\'s always somebody lying behind it, from one side or the other. They call that "keeping an eye on it".',
    done: 'These aren\'t letters. They\'re pictures. Hold it this way up. Two little men, fighting. And the same two little men with a wall between. And here they\'re sitting down, one on each side, with their backs against it. Having their dinner!\n\nThat\'s no boundary. That\'s somebody who lives near by, and has had enough of the noise.\n\nBut look at the size of the chisel.',
    goals: [use('wall_stone', 6, 'Mason\'s marks copied', 'march_wall')], pay: { gear: ['wrists', 'feet'] },
  },
  no_edges: {
    level: 23, name: 'No Edges', giver: 'bodil', after: ['higher_wall'], minLevel: 22,
    text: 'I\'ve got to say this quickly, or I shan\'t say it. There\'s a camp, up by the Cairns, off the Galehold road. Young men, green ones and blue ones, both, all together. In nineteen years I\'ve not once got those two to share a fire, and I walked up there this morning thinking, at last! And they\'ve painted their faces red. And they\'ve been sharpening.\n\nThere\'s a last verse. Nobody sings it, it\'s a stupid verse. "And the last of the one shall stand on the last of the other." They\'re nineteen. They\'ve read it like a set of instructions!\n\nTake the edges off for me. All you can find.',
    wait: 'Both sides of the blade. Then try it on your thumb. Then do it again.',
    done: 'I\'ve weighed them. There\'s thirty-one on that stone, and it took them seventy-two years. There was enough here for one Tuesday.\n\nThey aren\'t wicked. They had it sung to them in the cradle, that\'s all, the whole ninety-nine, by people who then blew out the light and went down to dinner. Nobody thought to go back up and tell them that it was a song.',
    goals: [use('edge_rack', 5, 'Racks of blades filed blunt', 'cairn_camp'), kill(['hothead', 'red_seer'], 8, 'Ninety-Niners knocked flat', 'cairn_camp')], pay: { gear: ['head', 'offhand'] },
  },
  gorrin: {
    level: 24, name: 'He Never Went In to Dinner', giver: 'bodil', after: ['no_edges'], hard: true, weight: 1.7,
    text: 'Gorrin Varrick. He\'s got two brothers on that stone. He believes it, that\'s the whole of what\'s the matter with him. Everyone else sings it, and they bang the table, and then they go in to dinner. And one night there was a boy who sat there and didn\'t go in.\n\nHe\'s got the big tent. He comes straight at you, he spins, and when you\'ve hurt him he doesn\'t get slower, he gets surer.\n\nI\'d come. I\'m not allowed to take part. I\'ve been hiding behind that for nineteen years, and today it doesn\'t seem to be big enough.',
    wait: 'He\'ll tell you which verse you\'re in. You\'re not in any verse. You tell him that.',
    done: 'I\'ve ruled him out of the book. I did it myself, with the good ink.\n\nHe came up here once when he was about nine, with his hands in his pockets, and he read the whole board. Then he said to me, who\'s winning? I told him that it wasn\'t really that sort of a game.\n\nAnd I could see him standing there thinking, then what sort is it?\n\nI\'d nineteen years to go and find him, and tell him.',
    goals: [kill('gorrin', 1, 'Gorrin Varrick stopped', 'cairn_camp')], pay: { gear: ['weapon', 'chest', 'shoulders'], rarity: 'rare' },
  },
};

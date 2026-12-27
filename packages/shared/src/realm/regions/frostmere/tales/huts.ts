import { by, collect, escort, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Eleven huts with one law, a dog who still runs the post, and whoever it is that sits down third. Levels 31 to 34. */
export const HUTS: Readonly<Record<string, TaleDraft>> = {
  to_lodge: {
    level: 31, name: 'I Can Read a Nine', giver: 'marrow', ender: 'two', after: ['arrivals'], weight: 0.4,
    text: 'Furs come in on the first of the month. Eleven huts, eleven bundles, and each has a number on it. This month I got nine. I can read a nine.\n\nThey won\'t write. The last time I asked a trapper a question he thought about it till spring. Go up to the Lodge and see Two, she keeps the stove.\n\nThat\'s what they\'re called. It\'s the hut. Don\'t ask what their mothers called them, they\'ll think somebody\'s dead.',
    wait: 'Past Pikestead or round the lake, it\'s cold both ways. Look for one smoke.',
    done: 'Boots off. Sit. That\'s stew, that\'s bread, and don\'t tell me you\'ve eaten.\n\nNine, was it? Five didn\'t come in, and Eight didn\'t. Decent men, the pair of them. I sent Ten out to look, and he came back, and he won\'t say. He\'s put his chair where he can see the door.\n\nWe\'ve still got our door. Nobody\'s come for it. I shouldn\'t think he\'d dare, I\'ve just done the step.',
    goals: [see('Find Two at the Trappers\' Lodge')],
  },
  hut_law: {
    level: 32, name: 'The Law of the Hut', giver: 'two', after: ['to_lodge'],
    text: 'There\'s one law up here. The door\'s open, the wood\'s cut, and whoever comes in may eat what he finds. Then he cuts the same again and leaves it for the next. You don\'t ask who. You never say he can\'t.\n\nWith Five and Eight gone nobody\'s cut wood on the line for a month. If one of mine comes in tonight with wet feet, he\'s got an axe and a green tree. Go round and stack five of the huts for me. And thin out what\'s sitting on the path.',
    wait: 'Small stuff on top, for a man whose hands won\'t close.',
    done: 'Good. And you shut the doors after you and didn\'t bolt them. You\'d be surprised who bolts them.\n\nHere\'s a thing, though. You say there was none left at Five. But at Nine it was cut. Stacked as pretty as you like. This week\'s wood.\n\nThere\'s been nobody at Nine for nineteen years.',
    goals: [use('hut_woodpile', 5, 'Huts stacked', 'hut_line'), kill(['trace_wolf', 'shore_wolf'], 6, 'Wolves off the path', 'hut_line')], pay: { gear: ['hands', 'back'] },
  },
  first_round: {
    level: 32, name: 'I\'ve Read About It', giver: 'eleven', after: ['to_lodge'],
    text: 'I\'m Eleven! It\'s the newest hut. Nobody\'s ever died in it, Two told me that. I\'ve got traps, and I\'ve got a hat, and I\'ve read about it. My father has a shop in Dawnhold. Umbrellas. The good ones, with the white handles.\n\nI\'m starting today. I\'ve been starting today since last Tuesday. It\'s only that it\'s so quiet out there, and then it isn\'t.\n\nWould you walk the first round with me? You can go in front. I\'ll tell you about snow.',
    wait: 'I\'m right behind you! That was a branch. I shouted at a branch.',
    done: 'I did it! I was only sick once!\n\nSeven came by afterwards to look at my hut. He looked in at the window first. Then he said that I should bar the door at night. And then he said no. He said, "No, don\'t you do that. Don\'t you ever do that." And he went off without his hat.\n\nIs he all right?',
    goals: [escort('eleven', 'hut_line', [['shore_wolf', 'shore_wolf'], ['trace_wolf', 'trace_wolf'], ['rag_elk']], 32, 'Eleven\'s first round walked', 'That\'s it! That\'s my hut! It\'s very small. Oh, look, there\'s a cup on the table already. Did you do that? And somebody\'s cut the wood.')], pay: { gear: ['wrists', 'legs'] },
  },
  cups: {
    level: 33, name: 'Two Men, Three Cups', giver: 'seven', after: ['hut_law', 'first_round'],
    text: 'I was the one who found them. Five and Eight, at Eight\'s place. They were sat at the table, and the stove was hot. Nobody\'d put a hand on them. They were cold right through, like a thing that\'s been kept outside.\n\nTwo men. Three cups.\n\nI\'ve been telling myself that somebody couldn\'t count. Go round the line and look at the tables for me. If it\'s two cups everywhere, come back and tell me I\'m an old fool. I\'d like that.',
    wait: 'Don\'t drink anything.',
    done: 'Three. In every one.\n\nAnd the third\'s been drunk from. Well. That\'s what it\'s there for. One always puts it out, it\'s an old custom, for whoever is still on the way. You don\'t think about who that might be.\n\nI don\'t put one out, at Seven. I\'ve not done it for nineteen years. Nobody\'s ever asked me why.',
    goals: [use('laid_table', 5, 'Tables looked at', 'hut_line')], pay: { gear: ['shoulders', 'ring'] },
  },
  only_me: {
    level: 33, name: 'Only Me', giver: 'seven', after: ['cups'], hard: true, weight: 1.7,
    text: 'I\'ll say it once. It was the winter the trees split. I had food for one, nine days of it, and it was going to be more than nine. And somebody knocked.\n\nI said, who\'s there? He said, "It\'s only me."\n\nI had my back against the door. It was Nine. I knew him by the knock. He wasn\'t angry. After a bit he said, "All right, then."\n\nHe\'ll come to me last. Go out on the line, and sit down at a fire where there\'s an empty chair. He\'ll tell you who it is. Don\'t let him finish.',
    wait: 'He only wants to come in. I know that. That\'s what\'s wrong with it.',
    done: 'There was wood cut behind my hut this morning. A good stack, more than I\'d burn.\n\nNineteen years he\'s gone round, and he kept the law the whole time. He cut for everybody who ever let him in. And then at the end he cut for me.\n\nI\'ve put the cup out. I\'ve taken the bar off the door, too. I didn\'t burn it. I thought, somebody might make something of that.',
    goals: [[use('third_chair', 1, 'The empty chair taken', 'hut_line')], [kill('third_at_fire', 1, 'The Third seen out', 'hut_line')]], pay: { gear: ['chest', 'weapon', 'neck'], rarity: 'rare' },
  },
  major: {
    level: 32, name: 'Letters Before Persons', giver: 'aldis', after: ['to_lodge'], hard: true, weight: 1.6,
    text: 'Post Sledge Number One, Lodge to Rimewatch, three times a week, whatever the weather. It says so on the side of the sledge. The sledge is at the bottom of the lake, and nine dogs with it, and I was in up to the neck when Major got me by the collar.\n\nHe pulled me out. Then he went back for the post.\n\nHe\'s never stopped. He runs the route, on the hour, and he\'s put wolves in the traces, in pairs, and they go through whatever\'s on the road. I can\'t call him off. He was the best lead I ever had. Bring me the harness, first, off the ones behind.',
    wait: 'You\'ll hear them coming. He never could abide a loose trace.',
    done: 'That\'s his collar. And that\'s the pouch. He\'s still got it buckled, he only ever let me do the top one.\n\nIt\'s the post. It\'s all here. It\'s dry. Thirty letters. He\'d got them out from under the ice, and there was nobody there to sign for them, so he just kept going round.\n\nI\'ll want a minute. Then I\'ll want a stamp.',
    goals: [[collect('trace_wolf', 4, 'Pieces of harness', 'hut_line', 0.6)], [kill('major', 1, 'Major relieved of duty', 'hut_line')]], pay: { gear: ['feet', 'trinket', 'weapon'], rarity: 'rare' },
  },
  last_post: {
    level: 34, name: 'Nineteen Weeks Late', giver: 'aldis', after: ['major'], weight: 0.6, minLevel: 33,
    text: 'I\'ve delivered twenty-nine. People cried, mostly. It was seed prices, and somebody\'s aunt. There\'s one left over.\n\nIt\'s for Rimewatch, up past the end of the road where it all turns white. "To whoever keeps the gate." It\'s nineteen weeks late. We have never been nineteen weeks late.\n\nI\'ve no dogs, and my feet aren\'t what they were. It\'s the post, so I\'m not allowed to ask you as a favour. Sign here. And here.',
    wait: 'North, on the road, until there\'s nothing on either side of it. Get a signature.',
    done: 'Signed for. "Received with thanks, no reply." That\'s a very cold hand. I don\'t mean unfriendly, I mean that the ink froze.\n\nThirty out of thirty. I\'ll put it on the side of the next sledge. I\'ll want another sledge.',
    goals: [explore('hut_line', 'The gate of Rimewatch', { at: by('palewaste_town'), r: 70 })], pay: { goods: { pike_pie: 3, potion: 3 } },
  },
};

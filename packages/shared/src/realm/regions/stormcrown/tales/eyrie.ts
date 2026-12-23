import { ask, by, collect, escort, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Two who had had about enough of the rest of us, seventy-two years ago, and four hundred and eleven head of weather. Levels 44 to 46. */
export const EYRIE: Readonly<Record<string, TaleDraft>> = {
  about_enough: {
    level: 44, name: 'About Enough', giver: 'talla', minLevel: 42, weight: 0.5,
    text: 'You\'ve come up from below! Hanno, there\'s a person! He can\'t hear you. It\'s the thunder, he\'s had his head in it since he was twenty-one.\n\nWe don\'t get many. We came up for the quiet. We were to be married, you see, and there were two families there, and they were having a discussion about a cow. And I looked at him, and he looked at me, and I said, "Have you had about enough?"\n\nIt wasn\'t meant to be for good. It was meant to be till they\'d stopped. Have they stopped?\n\nTake him his dinner, there\'s a love. And shout. Not at him. Just shout, he likes to know there\'s somebody.',
    wait: 'He\'s by the barn. If he\'s walking along with his lips moving, don\'t stand in front of him.',
    done: 'He ate it? All of it? He\'ll have given the crust to the little brown one, he thinks I don\'t know.\n\nThey did get that lovely wet one, down there? In May? You never know if things arrive. We do our best, and we send it down, and we stand at the wall and watch it go. And nobody\'s ever written.\n\nWell, why would they. They\'ve got their own lives.',
    goals: [ask('hanno', 'Take Hanno his dinner', 'What? Is that for me? Is that the cheese? What\'s she say? Four hundred and eleven! No, that\'s not you, that\'s them. You\'re one. Hold this. Not like that, she bites. There. That\'s Nettie. She\'ll be a good one, she\'s got a lovely grey on her. How are they all down there? Has anyone fixed that dog?'), see('The plate brought back')],
  },
  strays: {
    level: 44, name: 'Nine Over the Wall', giver: 'ilka', minLevel: 42,
    text: 'Sorry, hold on. MARIGOLD! No? No. Sorry.\n\nI\'m Ilka. I do his running. He points, and I run, and by the time I\'m there he\'s pointing somewhere else. I came up here three years ago to throw myself at something difficult. It turned out to be this.\n\nThere\'s a lot of young ones over the wall on the Near Cloud, and they\'ve gone silly. Squalls. They\'re not bad. You let them run at you till they\'re out of puff, and then you slip a halter on, behind the left ear, and they go all soft. Six would do me. I\'ve brought in nineteen, and I\'ve got eleven. Don\'t ask.',
    wait: 'Behind the LEFT ear. If there\'s three nicks in it you\'ve got the right end.',
    done: 'Look at them, the state of them. Butter wouldn\'t melt.\n\nYou saw the notches? He does those himself. One when they\'re born, one when they\'ve had their first winter, and the third one, he says, is for whoever they\'re for.\n\nI said, "Who\'s this one for, then?" and he said, "Somebody\'s beans." I thought that he was being funny. He\'d got it written down. He\'d got the name of the road.',
    goals: [useOn('Halter', 'Slipping it on, behind the ear', 'weak', 'stray_squall', 6, 'Strays brought in', 'near_cloud')], pay: { gear: ['hands', 'back'] },
  },
  walls: {
    level: 44, name: 'One Over Two', giver: 'hanno', minLevel: 42,
    text: 'What? The wall! It\'s got up again!\n\nI built that. The Folds, over there, west of here. I was twenty-three. I built it one over two, two over one, my grandfather\'s way. It\'d never have shifted for my grandfather. It\'s this last fifty years. It wanders about. I say to it, "You\'re a wall!" and it looks at me.\n\nThere\'s five courses down that I can\'t lift. Forty-four, forty-five. No, that\'s sheep. Put them back up, will you? And put a small one in the middle for luck. What? A small one! For LUCK!',
    wait: 'Two over one! I can see it from here! I can\'t hear a thing, but I can see that!',
    done: 'That\'s straight! Look at that. She said that you\'d have learnt it off somebody. I said, no, that\'s a natural.\n\nCome here, I\'ll tell you a thing. You don\'t build a wall so they can\'t get out. Any fool can get out. You build it so they can lean on it.\n\nI built that one a bit low, on the north side. I was in a hurry. It was only so high. You\'d have had to be about six to get over it. What? Nothing! I said it\'s a good wall!',
    goals: [use('fallen_stone', 5, 'Courses put back up', 'folds')], pay: { gear: ['wrists', 'shoulders'] },
  },
  long_fold: {
    level: 45, name: 'It Keeps Things In', giver: 'talla', after: ['walls'], minLevel: 43, weight: 1.4, hard: true,
    text: 'Don\'t let him see that I\'m telling you. Come over by the sink.\n\nIt\'s the big wall. The one round the top fold. It keeps things in, that\'s all it knows. And one night, a long time ago, something small got out over it, on the north side. It was us that sent him. It was only for salt. But nobody told the wall.\n\nIt got up. It\'s been going round this mountain for fifty-five years, love, keeping things in, in case. It\'s had Ilka in, for two days. It\'ll have the whole herd in a ring next, and squeeze.\n\nI can\'t ask Hanno. He built it. He goes out at night, and he talks to it.',
    wait: 'It\'ll come round behind you. It isn\'t angry. It just doesn\'t want to have to go through that again.',
    done: 'It\'s down, then. All of it? He\'ll have seen, from the yard. He\'ll not say.\n\nI used to think it was stupid, that wall. "He\'s not in there," I said to it once. "You can stop looking. You\'re looking in a heap of sheep." And it just went on round.\n\nAnd then I\'d go in, and I\'d write out my order to that good woman with the bells. A finger wider than last year. So.\n\nHave some cheese. Go on. I can\'t be doing with people who don\'t eat.',
    goals: [kill('long_fold', 1, 'The Long Fold laid down', 'folds')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
  milking: {
    level: 45, name: 'Overdue', giver: 'ilka', after: ['strays'], minLevel: 43,
    text: 'Have you got strong hands? Never mind. Have you got a hat?\n\nIt\'s the grown ones, down on the Overdue, south of the yard, past the Drive. A cloud\'s meant to go down and rain. That\'s what she\'s for. And they won\'t. They go down, and they go all the way over, and they come back up again as tight as drums, and it hurts them. And then they\'re sore, and they kick, and when one of those kicks it\'s a barn.\n\nYou can milk them a bit, to take the edge off. Get her calm. Then both hands, underneath, and pull down. You\'ll want to stand to one side.',
    wait: 'Did you stand to one side? No. Everybody has to find that out by themselves.',
    done: 'You\'re soaked! That\'s right. That\'s five who\'ll sleep tonight.\n\nIt\'s only a pail each, though. They\'ve got a lake in them. I asked him what\'s wrong with them, and he said, "Nothing\'s wrong with them. It\'s the lick." And he went in to his dinner, and he didn\'t eat it.\n\nI did sheep, before this. You put a lick out for sheep. It\'s just salt. I never thought to look if there was any in it.',
    goals: [useOn('Milking Pail', 'Milking her, from one side', 'weak', 'unmilked', 4, 'Clouds eased', 'overdue')], pay: { gear: ['legs', 'waist'] },
  },
  wont_let_down: {
    level: 45, name: 'Won\'t Let Down', giver: 'talla', after: ['about_enough', 'milking'], minLevel: 43,
    text: 'She\'s told you about the lick, then. She\'s sharp, that one.\n\nI\'ll not have it said that we don\'t look after them. There\'s five licks out on the Near Cloud, big stone ones, and I scrub them out every spring. You go and put your hand in. You\'ll see how it\'s worn. That\'s tongues. That\'s nothing but tongues, that is, for seventy-two years.\n\nYou tell me if you find a grain. I\'ve not got the eyes. I always think that I might\'ve missed a corner.',
    wait: 'Right down in the hollow. There\'s a corner on the left where it used to gather.',
    done: 'No. Well, I knew.\n\nThey need it, you see. It\'s what they let down on. Without that they just hold it. We\'d a good sack when we came. It lasted us seventeen years, and then we were down to the corners, and I\'d a leg up in a splint, and he\'d the calving. So we sent for some.\n\nIt\'ll be here. It\'s a long way, that\'s all, and he\'s only got little legs.\n\nWhat am I saying. He\'ll be sixty-one.',
    goals: [use('hollow_lick', 5, 'Licks felt in, right to the corner', 'near_cloud')], pay: { gear: ['ring', 'head'] },
  },
  one_short: {
    level: 45, name: 'One Short', giver: 'hanno', after: ['walls', 'wont_let_down'], minLevel: 43, weight: 1.3,
    text: 'Are you busy? You can walk with me! I\'ve my round to do. I do it every night, out to the Near Cloud. There\'s things in the dark that weren\'t there when I was seventy.\n\nYou take that side. Don\'t talk to me while I\'m counting. I start with the old ones.\n\nThey\'ll have told you about me, down there. I know what they say. "He counts his flock, and he\'s always one short, so come in before he counts you." My own sister used to put me to bed with that one, about somebody else. She\'d be seventy-six now! Have they fixed that dog?\n\nOne. Two. That\'s Trouble. Three.',
    wait: 'Two hundred and six. Two hundred and six. What? Now I\'ve lost it. One. Two.',
    done: 'There you are. Four hundred and eleven. That\'s all of them. That\'s every one I\'ve got.\n\nWhat? No, it\'s right! There\'s four hundred and eleven beasts, and I\'ve counted four hundred and eleven.\n\nAnd I\'m one short.\n\nYou go in, it\'s cold. Tell her that it came out right. She\'ll be at the window, she always asks, and I always say that it came out right. She doesn\'t know that I know that she knows. Seventy-two years! Don\'t you go upsetting it.',
    goals: [escort('hanno', 'near_cloud', [['stray_squall', 'stray_squall'], ['unmilked', 'snow_yearling'], ['unmilked', 'unmilked']], 45, 'Hanno seen round his flock', 'Four hundred and nine. Four hundred and ten. Four hundred and eleven. And. And that\'s the lot. Stand here a bit, will you? I always stand here a bit. You can see the path.')], pay: { gear: ['neck', 'trinket', 'back'] },
  },
  typical: {
    level: 45, name: 'Typical', giver: 'talla', after: ['about_enough'], minLevel: 43, weight: 1.4, hard: true,
    text: 'He\'s gone deaf to me, and he\'s deaf to thunder, and he\'s deaf to Ilka falling over the pails. But there\'s one thing that he hears.\n\nIt comes up from below. It\'s what people say, at their windows, when they look out. It\'s only a mutter. But it\'s been seventy years, and it\'s got into the Hanging Floors, over on the west side, and it\'s stuck together, and got up. It says, "Typical." That\'s all. "Typical. And on a Saturday."\n\nHe stands in the yard, and I see him hear it. And he comes in and he says, "I\'ll do them a nice one tomorrow." Get rid of it for me. I\'d go, but there\'s my knee.',
    wait: 'Whatever it says to you, don\'t agree with it. That\'s how it gets in.',
    done: 'That\'s gone quiet. HANNO! No, he\'s just the same. But look at his shoulders.\n\nI don\'t say that they haven\'t a right to it. If you\'re getting married and it\'s coming down in ropes, you\'d say something. I did. I said it the whole way up.\n\nBut I do think that they might say the other thing. Once. "That was a nice one." You needn\'t make a speech. Just stand at the window, and say it out loud. It all comes up here in the end.',
    goals: [kill('the_mutter', 1, 'Typical, silenced', 'hanging_floors')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'rare' },
  },
  what_didnt: {
    level: 46, name: 'What Didn\'t Come', giver: 'talla', ender: 'osgood', after: ['door', 'wont_let_down'], minLevel: 44, weight: 1.2,
    text: 'That man with the greenhouse. It\'s been on my mind. I\'d like him to know how it was.\n\nThe ones that are too bad to let go, he hangs up. He won\'t have them near a roof. They\'re in that cave, and the ones that there wasn\'t room for are out in front, on the Hanging Floors. He\'s put a label on each. Where it would have gone, and when, and what it\'d have been.\n\nYou read a few. I don\'t go in there, I can\'t be doing with it. And see if you can find the ninth of June. And then go down and tell him, will you? Nicely. It\'s a lot, all at once.',
    wait: 'It\'s his writing. He does his nines like a tadpole.',
    done: '"Bream\'s ford, both banks, a night in March." "The harbour at Skerrow, all boats out." "A school, noon." There are hundreds?\n\nAnd mine? "Ninth of June. Tilley\'s valley, end to end. Hail like fists, two hundred roofs. Held it. Couldn\'t hold the little one as well. Ten past four."\n\nHe\'d only the two hands.\n\nI had two hundred neighbours, that Tuesday. They all came round, with brooms. I remember thinking, why only ME? Excuse me. I think that I shall go and stand over there.',
    goals: [use('storm_label', 5, 'Labels read', 'hanging_floors'), see('Osgood told, nicely')], pay: { gear: ['chest', 'legs', 'offhand'] },
  },
  grievance: {
    level: 46, name: 'And Another Thing', giver: 'winifred', after: ['typical', 'what_didnt'], minLevel: 44, hard: true, group: 3, weight: 1.5,
    text: 'An item has been raised from the floor. By which I mean that it came up through the floor.\n\nThat thing on the ledges was only the overflow. Everything that was ever said has gone down the drains in there, in the Cloud Vault, and it has set. Mrs Peverell heard it on Tuesday. She says that it was using Mr Peverell\'s voice, and saying things that he had promised her he no longer thought.\n\nIt has begun to pull down the hooks. I have read those labels, now. We all have. It is moved that somebody go in at once. There were no votes against. There was one "about time", which I have struck out.',
    wait: 'It will bring up things that you said years ago. We find that the best thing is to say "yes, I did".',
    done: 'And you put your sword down? In front of it? And said that you were sorry?\n\nThat isn\'t in the standing orders. I don\'t believe that it\'s in anybody\'s.\n\nI have a confession for the minutes. I came up here about a hat. It was a very good hat, and it was at a garden party, and it has been thirty years. I should like to withdraw the hat.',
    goals: [kill('grievance', 1, 'The Grievance heard out', 'hanging_floors', { inside: 'cloud_vault' })], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'epic', ilvl: 47 },
  },
};

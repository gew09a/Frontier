import { ask, collect, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Fourwinds, and what blows over from across. It is supposed to be a wreck. Levels 48 to 49. */
export const WINDFALL: Readonly<Record<string, TaleDraft>> = {
  said_twice: {
    level: 48, name: 'Quite an Ordinary Button', giver: 'os', ender: 'wyn', after: ['new_line'], weight: 0.4,
    text: 'Are you going up to Fourwinds at all? Only I found this on the wall by the school, it must have come over in the night. It\'s a button. It\'s quite an ordinary button.\n\nThere\'s somebody up there who writes them all down. Wyn. She got the back half. Of a name. So there\'s her, Wyn, and I\'m Os, and people have been making that joke since we were about six, so don\'t feel you have to. Just give her the button. You could say who sent it. Or not. She\'ll know, I send one most weeks.',
    wait: 'It\'s only a button. You needn\'t run.',
    done: 'Item. One button, horn, four holes, thread still in it. From Os. That is the thirty-first. I have never told him I only collect what comes over on the wind, and that at least nine of these are off his own coat.\n\nSit down. Sit down, I should say, they say it twice here, because the wind takes the first. I\'m from Edge. I only say things once. People think I\'m cross.',
    goals: [see('Give Wyn the button')],
  },
  windfall: {
    level: 48, name: 'Come Down Overnight', giver: 'sabeth', after: ['hold_this'],
    text: 'Mind your hat! Mind your hat. There. Now you\'ll listen.\n\nIt blows from across two nights in three, and it\'s never empty-handed. Spoons. A child\'s shoe. We had a door, once. We go out to the Catch at first light and pick it up before the birds do, and that\'s what we live on, and it\'s an honest trade. Only the squalls have got nasty this year, nasty, and I\'ve two of mine in bed. Seven pieces. Don\'t choose. People always want to choose, they bring me the silver and leave the sock, and it\'s the sock Wyn wants.',
    wait: 'Look under the stones. Under the stones, where they nearly touch.',
    done: 'A ladle, a hymn book, a ladle, that\'s a nice one, that\'ll go in the shop. And socks. Four. What did I tell you. What did I tell you!\n\nMy husband used to say it\'s a wreck out there, and we\'re eating off a wreck. I said, a wreck stops. You get a month of planks, and then it stops. This is twenty-six years. Where does anybody keep that many spoons?',
    goals: [use('windfall', 7, 'Pieces of windfall', 'catch')], pay: { gear: ['head', 'back'] },
  },
  pockets: {
    level: 48, name: 'The Wind Cheats', giver: 'toly', after: ['windfall'],
    text: 'Eh? No, I\'ve had my breakfast. Sit where I can see your mouth.\n\nI play the wind for things. Dice, on the wall there, every evening. I put down a button, it puts down a leaf. I win mostly, it\'s got no head for numbers. But since the spring it\'s been taking without playing. It\'s had my hat. It\'s had my stick. It\'s had my teeth, and it was the good set. That\'s not the wind I know. There\'s squalls up in the Catch with their pockets full. Go through five of them. If there\'s teeth, they\'re mine. What? No. No, after breakfast.',
    wait: 'Speak up. No, the uppers.',
    done: 'Lady\'s glove. Half a letter. Thimble. That\'s never my hat, that\'s a better hat. I\'ll have that.\n\nNo teeth. Well. I\'ll tell you what that is, that\'s not five little ones thieving, that\'s five little ones carrying. They\'re taking it home to somebody. I\'ve known that wind since I was a boy, and it never could keep a thing. It\'s got a big cousin come to stay.',
    goals: [collect('squall', 5, 'Things the wind had on it', 'catch', 0.6)], pay: { gear: ['neck', 'shoulders'] },
  },
  darned: {
    level: 48, name: 'One Sock, Grey', giver: 'wyn', after: ['windfall', 'bread_out', 'night_bells'],
    text: 'Item. One sock, grey, a man\'s, left foot. I have written that down eleven hundred times, near enough, and I always put "worn". Look at the heel of this one.\n\nI\'m not going to say what I think. If I say it first, people will agree with me, or they\'ll be sorry for me. Would you show it to three others and tell me what they say? Ottilie here sells them. Dunstan Fell has an inn\'s worth of linen to look after. And Hesper Loam never said a comforting thing in her life.',
    wait: 'The heel. Don\'t point at it. Just put it down in front of them and wait.',
    done: 'Say it again. What Hesper said. Exactly as she said it.\n\nI have eleven hundred socks in a shed. I\'ve just been out to look. I took a lamp. I stopped at three hundred. They have all been washed. How did I write "worn" for nine years, and never once write "clean"?',
    goals: [
      ask('ottilie', 'Show Ottilie the sock', 'Lovely bit of wool. Lovely bit of wool, that. Somebody\'s mended it. Well, they do mend them, don\'t they, before they. No. That\'s not old, that thread. That\'s this year\'s thread. I\'m not sure I want to sell that one, love. You take it.'),
      ask('dunstan', 'Show Dunstan the sock', 'That\'s a very good darn. I\'ve paid for worse. And I know that sock, there\'s an F on it. That was on the line behind the house, and it went over in the April gale, I said a word about it at the time.\n\nThis April. It had a hole in it, this April.'),
      ask('hesper', 'Show Hesper the sock', 'That\'s Corm\'s darning. He can\'t turn a heel, he goes round and round like a dog lying down. I\'ve unpicked enough of it.\n\nWhat do you mean, who\'s Corm. He\'s my husband. He went across with the front room. Give me that. No, take it away. Take it away, I\'ve got bread in.'),
    ], pay: { gear: ['feet', 'legs'] },
  },
  kite: {
    level: 49, name: 'On a Long String', giver: 'sabeth', after: ['darned'],
    text: 'All right. All right! If somebody\'s sending us their socks, I want to send something back, and I don\'t want to do it in a basket. I\'ve built a kite. Eleven foot across, best linen, and on it, in tar, so a blind man could read it: WE HAVE YOUR LADLES.\n\nDon\'t laugh. I was up all night, and that\'s what came out. The winch is on the way out to the Catch. You start it, I\'ll steer. Everything with wings will want it, and I can\'t let go of the string to hit them, so that\'s you. That\'s you.',
    wait: 'Crank! Crank, and keep your back to the post.',
    done: 'Nine hundred fathoms, I paid out. Nine hundred. I had it like a fish, and then something laid hold, and I thought, that\'s no wind. It didn\'t pull. It was reading.\n\nAnd then the string went. Not cut. A great fat gust came round the big stone with half my neighbours\' washing in its arms and took it, as if I\'d been holding it out! They could have been going to answer. They could have been just about to.',
    goals: [defend('kite_winch', [['line_vulture', 'line_vulture'], ['squall', 'line_vulture'], ['squall', 'squall'], ['line_vulture', 'line_vulture', 'squall']], 49, 'The kite kept up', 'catch')], pay: { gear: ['wrists', 'trinket'] }, weight: 1.2,
  },
  borrower: {
    level: 49, name: 'A Wind With Pockets', giver: 'toly', after: ['pockets', 'kite'], hard: true, weight: 1.7,
    text: 'I know you\'re not deaf. That\'s why I\'m telling you and not them. It\'s called the Borrower. It\'s what comes when people stop giving the wind anything. We used to hang a shirt out for it, every house. Then we got in the habit of only taking.\n\nIt\'s sitting up there in the Catch on a heap of other people\'s things, and it\'s got the kite, and it\'s got my teeth. It\'ll turn out its pockets on you, so keep your feet moving, there was an anvil went missing in March. Don\'t go at it angry. It\'s only what we owed.',
    wait: 'Is it dead? What? Is that it, or is that you?',
    done: 'There they are. They\'ve been up a mountain and back, and they still don\'t fit.\n\nI put a shirt out. My good one. The ordinary wind came by about ten, sniffed all round it, and took it. And then it came back for the trousers. I\'ve not laughed like that since your mother. No, not yours. Whose are you? There\'s a page here, look, it was in with the teeth. It\'s got writing on. Wyn\'ll want that.',
    goals: [kill('borrower', 1, 'The Borrower turned out', 'catch')], pay: { gear: ['weapon', 'head', 'trinket'], rarity: 'rare' },
  },
  roster: {
    level: 49, name: 'A Page With Names', giver: 'wyn', ender: 'berengaria', after: ['borrower'], weight: 0.6,
    text: 'Item. One page, ruled, torn along the left side. It is a list. "Monday, Joachim Post. Tuesday, Loam. Wednesday, Fell." Then a column of figures, and it\'s the same figure all the way down. It\'s a three.\n\nI know what that is. We had one on the back of the door at home, in Edge, everybody has. It says whose turn it is to go round and wake people. But ours says Berengaria on Mondays, and this says Joachim.\n\nWould you take it to her? I\'d come. I think she\'d rather it was somebody she can be rude to.',
    wait: 'Don\'t fold it. It\'s been folded once, very neatly, by somebody else.',
    done: 'Joachim.\n\nHe\'d have been twenty in the spring. The spring after. He\'s my son. He was staying at the Loams\', across the street, because he and I had had words, and he would never in his life get up in the morning.\n\nThey\'ve given him Mondays. And at three o\'clock? But that\'s ours. We only started that because. Go away now, please. Come back tomorrow, and I\'ll be the Ropewarden again.',
    goals: [see('Take the page to Berengaria')], pay: { goods: { half_loaf: 3 } },
  },
};

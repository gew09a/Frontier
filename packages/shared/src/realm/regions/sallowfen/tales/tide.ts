import { collect, explore, find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places in the fen, and who would want to know. By the finds that are there (finds/lore/sallowfen.ts), and to the Drowned Oak. Levels 14 to 16. */
export const TIDE: Readonly<Record<string, TaleDraft>> = {
  still_six: {
    level: 14, name: 'One Out Since Thursday', giver: 'nib', after: ['arrivals'], minLevel: 12, weight: 1.5,
    text: 'I count people over the bridge. It\'s only for something to do. In and out, and at night it\'s got to come to nothing.\n\nIt\'s one out. It\'s been one out since Thursday! It\'s a boy, he\'s about nine. He went over after dinner, and I said, "You\'re number six." And he didn\'t even ask if there was a prize.\n\nThere\'s been soldiers along, and they\'re looking for him as well. He\'ll be out in the reeds somewhere, right over in the east. And there\'s a hole in the bank on the way that talks. It gurgles, and people say that it\'s rude. But it sees who goes by.',
    wait: 'He can hold his breath for ages. He\'ll tell you how long.',
    done: 'He\'s in! He came over just now, all wet. He said, "What number am I?" And I said, "You\'re six. You\'re still six."\n\nSo that\'s nothing. In and out. I can go to bed.\n\nI let him jump on the third plank. And he said, "Is that the prize?" And I\'ve been telling people for eleven years that there isn\'t one. So I said yes.',
    goals: [find('riddle_1', 'The mouth in the bank, answered'), find('runaway_1', 'Number six, found')], pay: { gear: ['head', 'waist', 'ring'] },
  },
  other_clerk: {
    level: 14, name: 'To Be Kept, in Case', giver: 'wilkin', after: ['timber'], minLevel: 12, weight: 1.5,
    text: 'There was another one, on the other side! The Host had a clerk, down on the lower water, doing just what I do. I never met him. I used to see his lamp.\n\nOne of his pages came down. "One chair. One chair. One chair. One table." And then, "I believe that is a dining room." I read it out to Bernard.\n\nThere\'s been no lamp since the spring. The rest of it will be in the reeds, out east, beyond the posts. Would you look? And there\'s Our Lady of the Rope. People leave word with her before they wade out. He might have.',
    wait: 'He\'ll have a careful hand. He leaves a margin.',
    done: 'A piano. He\'d got a piano, and he didn\'t know what rate to put it at.\n\n"I have asked the old woman for a rope." And then he went in.\n\nThat isn\'t one of theirs, is it? They don\'t write like that. So I\'ve opened an entry. "Item, one clerk. Careful. Not yet come down." I\'ve given him a blue ticket. That\'s "to be kept, in case".\n\nAnd I\'ve put a lamp in the window, on that side. It\'s only practical. I work late.',
    goals: [find('page_1', 'The first page'), find('page_2', 'The page with the piano'), find('shrine_1', 'Word left with Our Lady'), find('page_8', 'The last page')], pay: { gear: ['wrists', 'neck', 'offhand'] },
  },
  letters_only: {
    level: 15, name: 'The Fortieth', giver: 'matthias', after: ['bottles'], minLevel: 13, weight: 1.4,
    text: 'Thirty-nine bottles. And it has now been pointed out to me, by somebody who\'d come up the beach on quite another errand, that there is a post.\n\nI\'d no idea! One sits by the sea, and one thinks of the sea. There\'s a man with a punt, over to the east, along by the hurdles. "Letters only."\n\nSo here is the fortieth. Would you see that he takes it? And do look in on the great bones, they\'re on the way round. I\'ve described them to my brother, and I\'ve only ever been told. I put "like a chapel". I should like to know if that was a lie.',
    wait: 'It isn\'t sealed. It says that the weather is as before.',
    done: 'He stamped the letter, and not you? I\'m told that he doesn\'t always distinguish.\n\nAnd it is like a chapel. With a heron in. I hadn\'t got the heron! I shall have to write again.\n\nIt\'s an odd feeling. This one will get there, you see. I watched him go off with it, round the point, and I ran after him, as far as the mud lets one. I\'d wanted to add something. It was only, "How are you?"',
    goals: [find('bones_1', 'The bones, like a chapel or not'), find('drover_1', 'The man with the punt')], pay: { gear: ['chest', 'hands', 'trinket'] },
  },
  heartwood: {
    level: 15, name: 'One Afternoon', giver: 'ansel', after: ['likeness'], minLevel: 13, weight: 1.4,
    text: 'A post is there to hold something back. People say that it\'s the face that does it. It\'s the wood.\n\nThere\'s only ever been one piece of wood in this fen that stopped the river. It came down whole, roots and all, and it stood up. And for one afternoon there wasn\'t any river. My father walked across it in his socks.\n\nIt\'s north of here, the Drowned Oak. Bits of it have got up since, and they go about. They\'ve still got the heart in them. Bring me three good pieces. I\'ve had an order for a post, and I\'m not going to tell you who from.',
    wait: 'Don\'t split it. If it groans, that\'s only the grain.',
    done: 'Smell that. That\'s four hundred years, and then one afternoon.\n\nIt was me who ordered it. I\'ve done eleven, for people who drowned. I thought that I\'d like to do one for somebody who doesn\'t.\n\nI\'ve left the face off. I\'ve stood it on the landing, about as high as your chin. You go and stand behind it, and look over the top. There! It\'s a very good likeness. Everybody says so.',
    goals: [explore('oak', 'Where it stood up'), collect('oak_root', 3, 'Heartwood of the oak', 'oak', 0.8)], pay: { gear: ['shoulders', 'legs', 'back'] },
  },
  how_high: {
    level: 16, name: 'How High\'s That?', giver: 'hal', after: ['plank'], minLevel: 13, weight: 1.6,
    text: 'A plank a year. My father cut them to that, and so did his. I\'ve got the wood here, and the saw, and I can\'t start. She\'s asked me how high. I said, as high as it comes. She said, "And how high\'s that?"\n\nThere\'s stones. People cut a mark, wherever it got to. I\'ve heard of three. There\'s one over by the carved posts. There\'s one up in the northwest, near the hurdles. And there\'s one down past the Waiting that nobody likes to talk about.\n\nGo and stand next to them. See where it comes to on you. Don\'t write it down, I\'ll only lose it.',
    wait: 'Knee, hip, chin. That\'ll do me. I\'ve got a knee.',
    done: 'There? And then there. And the last one was over your head?\n\n"Something in it stood up. We have moved the pig."\n\nSo it\'s not a plank a year. It never was. My father only wanted to keep us busy.\n\nI\'ve had a think. I\'m not cutting legs. I\'m cutting a keel. If it comes, let it come. And don\'t you tell her. She\'ll say that she told me so in March.',
    goals: [find('stone_2', 'The mark by the carved posts'), find('stone_3', 'The mark near the hurdles'), find('stone_4', 'The mark nobody talks about')], pay: { gear: ['feet', 'chest', 'offhand'] },
  },
  ninth_peg: {
    level: 16, name: 'Anybody Further On', giver: 'josiah', after: ['forty_blankets'], minLevel: 14, weight: 1.4,
    text: 'I row them down. They wait. I row them back, some of them. Eleven.\n\nThey all ask me the same. "Is there anybody further on?" I don\'t know. I go as far as I\'m paid for.\n\nThere\'s a mast stood up, right down south, with pegs in. They say that you can tell from the ninth which smokes are houses. Have a look for me. There\'s berries down there, if you\'re hungry. And there\'s a bell. If it\'s got a sock tied round it, then somebody\'s about. You don\'t put a sock on a thing if there\'s nobody it would wake.',
    wait: 'Nine pegs. Not eight. The eighth\'s loose.',
    done: 'Four houses? With smoke? You\'re sure?\n\nNobody\'s ever told them. That\'s four houses, and there might be somebody in them that somebody up here is looking for. And I\'ve had it just round the corner.\n\nI\'ll go down there in the morning. It\'s up on the List. I\'ve not put what it costs. I don\'t think that I\'ll charge.\n\nI\'m not a talker. That\'s more than I\'ve said since the summer.',
    goals: [find('bell_1', 'The bell with a sock on'), find('view_2', 'The view from the ninth peg'), find('fruit_1', 'Something to eat on the way')], pay: { gear: ['back', 'neck', 'hands'] },
  },
};

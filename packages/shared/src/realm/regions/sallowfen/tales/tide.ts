import { collect, explore, find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places in the fen, and who would want to know. By the finds that are there (finds/lore/sallowfen.ts), and to the Drowned Oak. Levels 14 to 16. */
export const TIDE: Readonly<Record<string, TaleDraft>> = {
  still_six: {
    level: 14, name: 'One Out Since Thursday', giver: 'nib', after: ['arrivals'], minLevel: 12, weight: 1.5,
    text: 'I count people over the bridge, in and out, and it\'s one out! A boy, about nine. He\'s number six.\n\nThere\'s soldiers looking for him as well. He\'ll be in the reeds, right over east.',
    calls: 'There\'s a hole in the bank on the way that talks! It sees who goes by!',
    wait: 'He can hold his breath for ages. He\'ll tell you how long.',
    done: 'He came over just now, all wet, and he said, "What number am I?" And I said, "You\'re six. You\'re still six."\n\nI let him jump on the third plank. He said, "Is that the prize?" So I said yes.',
    goals: [find('riddle_1', 'The mouth in the bank, answered'), find('runaway_1', 'Number six, found')], pay: { gear: ['head', 'waist', 'ring'] },
  },
  other_clerk: {
    level: 14, name: 'To Be Kept, in Case', giver: 'wilkin', after: ['timber'], minLevel: 12, weight: 1.5,
    text: 'The Host had a clerk, on the lower water, just like me. There\'s been no lamp since the spring.\n\nWould you find me the rest of his pages? Out east, beyond the posts.',
    calls: 'Ask at Our Lady of the Rope! People leave word with her!',
    wait: 'He\'ll have a careful hand. He leaves a margin.',
    done: '"I have asked the old woman for a rope." And then he went in.\n\nI\'ve opened an entry. "Item, one clerk. Careful. Not yet come down." And I\'ve put a lamp in the window, on that side. It\'s only practical. I work late.',
    goals: [find('page_1', 'The first page'), find('page_2', 'The page with the piano'), find('shrine_1', 'Word left with Our Lady'), find('page_8', 'The last page')], pay: { gear: ['wrists', 'neck', 'offhand'] },
  },
  letters_only: {
    level: 15, name: 'The Fortieth', giver: 'matthias', after: ['bottles'], minLevel: 13, weight: 1.4,
    text: 'I\'m told that there is a post! A man with a punt, east, along by the hurdles. Would you see that he takes the fortieth letter?\n\nAnd do look in on the great bones on the way.',
    calls: 'I told my brother they\'re like a chapel! I should like to know if that was a lie!',
    wait: 'It isn\'t sealed. It says that the weather is as before.',
    done: 'It is like a chapel. With a heron in. I hadn\'t got the heron!\n\nThis one will get there, you see. I ran after him as far as the mud lets one. I\'d wanted to add something. It was only, "How are you?"',
    goals: [find('bones_1', 'The bones, like a chapel or not'), find('drover_1', 'The man with the punt')], pay: { gear: ['chest', 'hands', 'trinket'] },
  },
  heartwood: {
    level: 15, name: 'One Afternoon', giver: 'ansel', after: ['likeness'], minLevel: 13, weight: 1.4,
    text: 'One piece of wood in this fen stopped the river, for one afternoon. My father walked across in his socks.\n\nIt\'s north, the Drowned Oak. Bits of it go about. Bring me three good pieces.',
    calls: 'It\'s for a post! I\'m not going to tell you who from!',
    wait: 'Don\'t split it. If it groans, that\'s only the grain.',
    done: 'It was me who ordered it. I\'ve done eleven for people who drowned. I thought I\'d do one for somebody who doesn\'t.\n\nI\'ve left the face off. You go and stand behind it, and look over the top. There! It\'s a very good likeness.',
    goals: [explore('oak', 'Where it stood up'), collect('oak_root', 3, 'Heartwood of the oak', 'oak', 0.8)], pay: { gear: ['shoulders', 'legs', 'back'] },
  },
  how_high: {
    level: 16, name: 'How High\'s That?', giver: 'hal', after: ['plank'], minLevel: 13, weight: 1.6,
    text: 'I can\'t start. She\'s asked me how high. I said, as high as it comes. She said, "And how high\'s that?"\n\nThere\'s three stones with a mark cut on. Stand next to them. See where it comes to on you.',
    calls: 'By the carved posts, by the hurdles, and down past the Waiting! Don\'t write it down!',
    wait: 'Knee, hip, chin. That\'ll do me. I\'ve got a knee.',
    done: 'And the last one was over your head?\n\nSo it\'s not a plank a year. It never was. I\'m not cutting legs. I\'m cutting a keel. And don\'t you tell her. She\'ll say that she told me so in March.',
    goals: [find('stone_2', 'The mark by the carved posts'), find('stone_3', 'The mark near the hurdles'), find('stone_4', 'The mark nobody talks about')], pay: { gear: ['feet', 'chest', 'offhand'] },
  },
  ninth_peg: {
    level: 16, name: 'Anybody Further On', giver: 'josiah', after: ['forty_blankets'], minLevel: 14, weight: 1.4,
    text: 'They all ask me the same. "Is there anybody further on?" I don\'t know. I go as far as I\'m paid for.\n\nThere\'s a mast down south, with pegs in. Look from the ninth. Tell me which smokes are houses.',
    calls: 'Not the eighth. The eighth\'s loose. And if the bell\'s got a sock on, somebody\'s about.',
    wait: 'Nine pegs. Not eight. The eighth\'s loose.',
    done: 'Four houses? With smoke? You\'re sure?\n\nThere might be somebody in them that somebody up here is looking for. And I\'ve had it just round the corner. I\'ll go down in the morning. I don\'t think that I\'ll charge.',
    goals: [find('bell_1', 'The bell with a sock on'), find('view_2', 'The view from the ninth peg'), find('fruit_1', 'Something to eat on the way')], pay: { gear: ['back', 'neck', 'hands'] },
  },
};

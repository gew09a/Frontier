import { find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places on the Skerrow Coast, and who is wondering about it. By the finds that are there (finds/lore/skerrow.ts). Levels 18 and 19. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  two_plates: {
    level: 21, name: 'Two Plates on a Tuesday', giver: 'merrin', after: ['date_on_it'], minLevel: 19, weight: 1.5,
    text: 'I leave my father\'s dinner on the stair. And now there\'s two plates outside. One\'s tin! It says "Punctual"!\n\nA man off that ship is living rough on the southwest side. Would you see him? I\'d only shout.',
    calls: 'Don\'t say that I\'m cross! Say that I asked what the weather\'s like!',
    wait: 'Don\'t say that I\'m cross. Say that I asked what the weather\'s like, up there.',
    done: 'He\'d come to put the light out. And my father said, "Mind the top step," and made him tea. That\'s what he used to say to me.\n\nI asked, on a plate, "What does Dad look like now?" And back came, "Tired. He\'s got your nose."',
    goals: [find('cache_2', 'The rag on the stick'), find('deserter_1', 'The man off the Punctual')], pay: { gear: ['ring', 'neck', 'back'] },
  },
  sails_sighted: {
    level: 22, name: 'Sails, Sighted', giver: 'quince', after: ['one_in'], minLevel: 20, weight: 1.5,
    text: '"Sails, sighted." I\'ve had that page for two years. I\'ve filled in the date. There\'s a seat for it on the cliff, to the south, but the sea doesn\'t keep still.\n\nWould you sit there for me?',
    calls: 'And look at the figurehead! She\'s never been sick! I should like to know how!',
    wait: 'I\'m quite all right here. I\'m looking at a goat.',
    done: 'Three. And you held your breath, all the time that you were counting? So one waits until they\'re in. It doesn\'t say that in the instructions.\n\nI\'ve ruled another column. "Home." I don\'t believe that I shall sleep.',
    goals: [find('view_1', 'Sails, sighted'), find('chart_2', 'A paper, for the back of it'), find('idol_1', 'The one who is never sick')], pay: { gear: ['feet', 'offhand', 'hands'] },
  },
  half_price: {
    level: 20, name: 'The Dead Drink Half Price', giver: 'walt', after: ['you_never_saw_me'], minLevel: 18, weight: 1.5,
    text: 'What\'ll you have, and when did you die? Sorry.\n\nThere\'s one comes in Fridays, and pays full. He\'s left bits of a book along the cliffs, one north, the others east. Would you see if he\'s dead?',
    calls: 'There\'s eggs on the way! Mind the gulls, they know what you\'re after!',
    wait: 'There\'s eggs on the way. Mind the gulls, they know what you\'re after.',
    done: 'So he IS one of ours! Lost with all hands, it\'s in the Gazette! And he\'s been paying full price for a year!\n\nI gave it him back. He said, "I\'d better buy them all one, then." And he went round with his finger. Eleven.',
    goals: [find('fruit_1', 'Gulls\' eggs, on the way'), find('page_5', 'The leaf in the north'), find('page_1', 'The first leaf'), find('page_2', 'The leaf in the east')], pay: { gear: ['waist', 'chest', 'trinket'] },
  },
};

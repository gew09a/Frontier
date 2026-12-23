import { find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places on the Skerrow Coast, and who is wondering about it. By the finds that are there (finds/lore/skerrow.ts). Levels 18 and 19. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  two_plates: {
    level: 18, name: 'Two Plates on a Tuesday', giver: 'merrin', minLevel: 16, weight: 1.5,
    text: 'Wind west, five. Showers. There were two plates.\n\nI leave his dinner on the stair. I\'ve told you. And it\'s always outside the next day, washed. One plate. And since last spring, on a Wednesday, there\'s two. The other one\'s tin. It\'s got a number on it.\n\nHe\'s got somebody up there! He won\'t see me, and he\'s got somebody up there!\n\nIt\'s a soldier\'s plate. It says "Punctual". There\'s a man living rough out on the southwest side, by himself, who came off that ship. I\'ve not been to see him. I\'d only shout. And there\'s a rag on a stick, on the way, that wasn\'t there last year.',
    wait: 'Don\'t say that I\'m cross. Say that I asked what the weather\'s like, up there.',
    done: 'He\'d come to put it out. He had the bucket. And my father said, "Mind the top step," and made him tea.\n\nThat\'s what he used to say to me. Every time. I\'d be halfway through the door.\n\nI\'ve started leaving two dinners, on a Tuesday. No swede. And I put a note under the tin plate. I only wrote, "What does he look like?"\n\nIt was washed, on the Wednesday. And on the back it said, "Tired. Well. He\'s got your nose."\n\nWind south, two. Fair.',
    goals: [find('cache_2', 'The rag on the stick'), find('deserter_1', 'The man off the Punctual')], pay: { gear: ['ring', 'neck', 'back'] },
  },
  sails_sighted: {
    level: 18, name: 'Sails, Sighted', giver: 'quince', minLevel: 16, weight: 1.5,
    text: 'I\'ve ruled a page for it. "Sails, sighted." It\'s in my instructions. I\'m to sit on the cliff and count them. I\'ve had that page for two years. I\'ve filled in the date.\n\nThere is a seat for it, to the south. I\'ve been as far as the smell. It isn\'t the height. It\'s that it doesn\'t keep still.\n\nWould you sit there for me? Only as long as it takes. And there\'s a figurehead, further round, that looks at it all day long, and I\'m told that she\'s never been sick. I should like to know what she\'s got that I haven\'t. And if there\'s a paper lying about, bring it. I\'m down to the backs.',
    wait: 'I\'m quite all right here. I\'m looking at a goat.',
    done: 'Three. And you held your breath? All the time that you were counting?\n\nSo one doesn\'t only count them, then. One counts them, and one waits until they\'re in. It doesn\'t say that in the instructions. I\'d only made the one column.\n\nI\'ve ruled another. "Home."\n\nI\'ve three in the first, and I\'ve left the second open. I don\'t believe that I shall sleep. I have a feeling that it\'s what the seat is for.',
    goals: [find('view_1', 'Sails, sighted'), find('chart_2', 'A paper, for the back of it'), find('idol_1', 'The one who is never sick')], pay: { gear: ['feet', 'offhand', 'hands'] },
  },
  half_price: {
    level: 19, name: 'The Dead Drink Half Price', giver: 'walt', minLevel: 17, weight: 1.5,
    text: 'What\'ll you have, and when did you die? Sorry. Force of habit.\n\nThere\'s one that I can\'t place. He lives in half a boat, down the shore. He comes in of a Friday, and he has the one, and he pays full. And at ten he stands up and he goes round the room with his finger. Eleven. "All here," he says. And he goes home.\n\nHe can\'t be one of ours. He pays! But I\'ve never seen a live man so easy in himself.\n\nHe was on a boat, I know that much. He\'s left bits of a book all along the cliffs. One\'s just north of here, and the others are over east. Would you have a look, and see if he\'s dead? It makes a difference to the till.',
    wait: 'There\'s eggs on the way. Mind the gulls, they know what you\'re after.',
    done: '"They waved the way one waves to a hearse." And they had the brass off her, and somebody asked him his size in boots.\n\nSo he IS one of ours! He\'s lost with all hands, that man. It\'s in the Gazette, it\'s signed, it\'s as good as mine!\n\nAnd he\'s been paying full price. Eight years! I\'ve worked it out, it\'s forty shillings.\n\nI gave it him back on Friday. He went a bit pink. And he said, "I\'d better buy them all one, then." And he went round with his finger. Eleven.',
    goals: [find('fruit_1', 'Gulls\' eggs, on the way'), find('page_5', 'The leaf in the north'), find('page_1', 'The first leaf'), find('page_2', 'The leaf in the east')], pay: { gear: ['waist', 'chest', 'trinket'] },
  },
};

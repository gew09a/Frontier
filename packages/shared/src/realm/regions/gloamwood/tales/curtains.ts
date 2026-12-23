import { by, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The first Fairlight receives on Thursdays, and the post that nobody opened. Levels 39 and 40. */
export const CURTAINS: Readonly<Record<string, TaleDraft>> = {
  at_home: {
    level: 39, name: 'At Home on Thursdays', giver: 'dorrance', after: ['chinks'], minLevel: 38,
    text: 'Good afternoon. One says afternoon. The family is at home on Thursdays. Mr Fairlight had the curtains drawn in the autumn of the year that he began to dislike the view, and the guests were told it was a remarkably fine day, and to go on dancing. They have gone on dancing.\n\nI gave in my notice when the soup began to go through them.\n\nThey\'re very well-bred, they would never look for themselves. But if somebody were to draw the curtains back, I believe that they would see what time it is. Six pairs will do. Mr Fairlight\'s own rooms one leaves until he sends for one.',
    wait: 'One pulls from the left. They\'re lined.',
    done: 'One was at the back door. The music left off in the middle of a figure, and one thought, now they will scream. One hears of that.\n\nThey came out past me by twos and threes, looking for their hats. Old Lady Tamworth stopped, and she said, "Goodness, is that the time?"\n\nNinety-one years. I said that it was, my lady, and I held the umbrella for her as far as the gate.',
    goals: [use('curtain', 6, 'Curtains drawn back', 'curtains'), kill(['guest', 'footman'], 7, 'Guests seen out', 'curtains')], pay: { gear: ['chest', 'back'] },
  },
  host: {
    level: 40, name: 'He Will Show You the View', giver: 'dorrance', after: ['at_home'], hard: true, group: 2, weight: 1.8,
    text: 'He has sent for you. He sends for everybody in the end. He will tell you that it was a perfectly good wood, and that anybody would have done it. And then he\'ll take you by the elbow, and lead you over to the window, and show you the view. There is no view, sir. Madam. He has had that wallpapered.\n\nHe made the first forty, you understand. With his own hands. He sat up with them. It was meant so well, one was moved to tears. And Mrs Fairlight used to take the boat out, in the evenings, with a basket and some ribbon. She never said a word to him about it. She\'d come in with wet cuffs.\n\nHe\'ll ask you to dance. I should decline.',
    wait: 'If he offers you the chair by the fire, there isn\'t one.',
    done: 'He asked for me? By name?\n\nHe asked whether the boat was in. Yes. I see. He\'d known, then. He sat up at that window every night, before it was papered, with his back to the room. One thought that he was looking at the trees.\n\nOne is quite all right. One was in service with them for a very long time, that\'s all. I believe I\'ll just go and see to the grate.',
    goals: [kill('mr_fairlight', 1, 'Mr Fairlight no longer at home', 'curtains')], pay: { gear: ['weapon', 'offhand', 'ring'], rarity: 'rare' },
  },
  unopened: {
    level: 40, name: 'Ninety Years of Post', giver: 'hesper', after: ['whose', 'tell_her'], weight: 1.3,
    text: 'There\'s a street here called Rent Street, and nobody\'s ever been able to tell me why. Now you say there\'s a lease. Then there\'ll have been an office, and there was, it\'s out west, on the Skerrow road, by the river. The clerk walked out there every quarter day with the book. And one autumn it was put to the town that we should stop, and he said that he\'d not be party to it, and he picked up the book and went out. That\'s in our minutes. "Mr Pell left before the vote."\n\nGo and see what\'s there. If there\'s a copy of that lease, I want it read. And if there\'s any post, bring it. I don\'t like to think of it lying about.',
    wait: 'Wipe your feet, whatever state it\'s in. It\'s still an office.',
    done: 'Twigs, bent double and tied with a hair. One for each quarter day. Three hundred and sixty-odd. Nobody ever came to turn us out, do you see? They just went on writing.\n\nAnd that\'s the lease, four lines of it. "A light in every window that is not for you." And he\'s put in the margin, in red, "NOT YOURS. TO BE RETURNED."\n\nThat isn\'t what it says! He misread it. He\'s a clerk, and he misread one word, and he\'s been sat over there with his pen for ninety years, putting people out.',
    goals: [use('unopened', 6, 'Notices opened', 'rent_office'), collect('old_clerk', 4, 'Leaves of the lease', 'rent_office', 0.5)], pay: { gear: ['wrists', 'head'] },
  },
  regrets: {
    level: 40, name: 'Regrets', giver: 'dorrance', after: ['at_home'], weight: 0.9, minLevel: 38,
    text: 'There is a matter of etiquette. We had a card, in the last week, from a court in the far north. Rimewatch, or near it. The king was to come down for the Thursday, with a party of sixty. We\'d had the good beds aired.\n\nHe never came, and we never heard. One has always supposed that something came up. But nor did we ever write to say that it was off. I have it on my conscience. Would you go up as far as the gates, and say that the Fairlights regret? You needn\'t give a reason. One doesn\'t.',
    wait: 'Say it clearly, and step back three paces. Then you may turn round.',
    done: 'And was there an answer?\n\nIce. All of it? To the windowsills. Then he\'ll have had his hat on, I expect, and been just about to leave.\n\nThank you. I shall cross it off. That leaves the napkins. I have sixty, starched, with the crest on. You haven\'t by any chance got a cold?',
    goals: [{ t: 'explore', area: 'curtains', at: by('palewaste_town'), r: 90, label: 'Regrets conveyed in the far north' }], pay: { gear: ['feet', 'trinket'] },
  },
};

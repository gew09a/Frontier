import { by, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The first Fairlight receives on Thursdays, and the post that nobody opened. Levels 39 and 40. */
export const CURTAINS: Readonly<Record<string, TaleDraft>> = {
  at_home: {
    level: 39, name: 'At Home on Thursdays', giver: 'dorrance', after: ['chinks'], minLevel: 38,
    text: 'Good afternoon. One says afternoon. The guests were told it was a fine day, and to go on dancing. Ninety-one years ago.\n\nIf somebody drew back six pairs of curtains, they would see what time it is.',
    calls: 'One pulls from the left. They\'re lined.',
    wait: 'One pulls from the left. They\'re lined.',
    done: 'They came out past me by twos and threes, looking for their hats. Old Lady Tamworth said, "Goodness, is that the time?"\n\nI said that it was, my lady, and I held the umbrella for her as far as the gate.',
    goals: [use('curtain', 6, 'Curtains drawn back', 'curtains'), kill(['guest', 'footman'], 7, 'Guests seen out', 'curtains')], pay: { gear: ['chest', 'back'] },
  },
  host: {
    level: 40, name: 'He Will Show You the View', giver: 'dorrance', after: ['at_home'], hard: true, group: 2, weight: 1.8,
    text: 'Mr Fairlight has sent for you. He will take you to the window, and show you the view. He has had that wallpapered.\n\nHe made the first forty lamps himself. Somebody has to tell him that it is over.',
    calls: 'He\'ll ask you to dance. I should decline.',
    wait: 'If he offers you the chair by the fire, there isn\'t one.',
    done: 'He asked whether the boat was in? Then he\'d known where the mistress took the first lamps. He sat at that window every night, with his back to the room.\n\nOne is quite all right. I believe I\'ll just go and see to the grate.',
    goals: [kill('mr_fairlight', 1, 'Mr Fairlight no longer at home', 'curtains')], pay: { gear: ['weapon', 'offhand', 'ring'], rarity: 'rare' },
  },
  unopened: {
    level: 40, name: 'Ninety Years of Post', giver: 'hesper', after: ['whose', 'tell_her'], weight: 1.3,
    text: 'We\'ve a Rent Street. So there was a lease, and an office. It\'s out west, by the river. The clerk took the book there, ninety years ago.\n\nIf there\'s a copy, I want it read. And bring the post.',
    calls: 'Wipe your feet, whatever state it\'s in! It\'s still an office!',
    wait: 'Wipe your feet, whatever state it\'s in. It\'s still an office.',
    done: '"A light in every window that is not for you." That\'s the rent. And in the margin, in red, "NOT YOURS. TO BE RETURNED."\n\nThat isn\'t what it says! He misread one word, and he\'s been putting people out for ninety years.',
    goals: [use('unopened', 6, 'Notices opened', 'rent_office'), collect('old_clerk', 4, 'Leaves of the lease', 'rent_office', 0.5)], pay: { gear: ['wrists', 'head'] },
  },
  regrets: {
    level: 40, name: 'Regrets', giver: 'dorrance', after: ['at_home'], weight: 0.9, minLevel: 38,
    text: 'A matter of etiquette. The king at Rimewatch, in the far north, was to come for the Thursday, with sixty. We never wrote that it was off.\n\nWould you go up to the gates, and say that the Fairlights regret?',
    calls: 'Say it clearly, and step back three paces. Then you may turn round.',
    wait: 'Say it clearly, and step back three paces. Then you may turn round.',
    done: 'Ice. To the windowsills. Then he\'ll have had his hat on, I expect, and been just about to leave.\n\nThank you. I shall cross it off. That leaves the napkins. You haven\'t by any chance got a cold?',
    goals: [{ t: 'explore', area: 'curtains', at: by('palewaste_town'), r: 90, label: 'Regrets conveyed in the far north' }], pay: { gear: ['feet', 'trinket'] },
  },
};

import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from people who have been hit. Levels 43 and 44. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  like_a_wall: {
    level: 44, name: 'A Wall Isn\'t Brave', giver: 'berrin', classId: 'warrior', after: ['four_hours'], minLevel: 42, weight: 1.2,
    text: 'You were being brave. Nobody ever called a wall brave. It just stands there.\n\nSouth of here, at the Folds, six of them have got up. Go and see which of you is the wall.',
    calls: 'Chin down! What were you thinking about? Exactly!',
    wait: 'Chin down. Shoulders down. What were you thinking about? Exactly.',
    done: 'Your feet. Good. I\'ve had people tell me "honour".\n\nThe third time it hit me I\'d a lad beside me on the ridge. I stepped over, and I wasn\'t thinking anything. Here, have this. That dent\'s from the day.',
    goals: [kill('fold_wall', 6, 'Walls outstood', 'folds')], pay: { gear: ['weapon', 'offhand'], ilvl: 46 },
  },
  last_word: {
    level: 43, name: 'What It Says', giver: 'isaura', classId: 'mage', after: ['four_hours'], minLevel: 41, weight: 1.2,
    text: 'Tea? It\'ll be cold. Everybody in this town says the lightning said something, when it struck them.\n\nGo out by the Iron Gate, and let five squalls get tired. Write down what it says.',
    calls: 'Pencil! Ink boils!',
    wait: 'Pencil. Ink boils.',
    done: '"You." "You." "Oh, it\'s you." "There you are." I got a "you" as well. I never told anyone.\n\nIt came all the way down out of the sky, and it was so pleased. I thought you ought to have been introduced.',
    goals: [useOn('Notebook, Fireproof', 'Holding the page close', 'weak', 'stray_squall', 5, 'Words taken down', 'iron_gate')], pay: { gear: ['weapon', 'offhand'], ilvl: 45 },
  },
  oh: {
    level: 44, name: 'As Long as "Oh"', giver: 'wendel', classId: 'ranger', after: ['four_hours'], minLevel: 42, weight: 1.2,
    text: 'Between the click and the bang there\'s just time to say "oh". You can do a lot in an "oh".\n\nRoc chicks, over at the Drying Ground. There\'s a click, and they drop. Six. Shoot in the "oh".',
    calls: 'I can see your lips move! Don\'t say it! Use it!',
    wait: 'You\'re saying it. I can see your lips move. Don\'t say it. Use it.',
    done: 'Roomy, isn\'t it! My wife saw the second one hit me. She said, "You looked at me, and you smiled, and THEN it hit you."\n\nIt was the best bit of the day, she said. So keep some of it back.',
    goals: [kill('roc_chick', 6, 'Chicks shot in the "oh"', 'drying_ground')], pay: { gear: ['weapon', 'offhand'], ilvl: 46 },
  },
};

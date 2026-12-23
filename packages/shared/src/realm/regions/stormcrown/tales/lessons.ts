import { kill, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from people who have been hit. Levels 43 and 44. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  like_a_wall: {
    level: 44, name: 'A Wall Isn\'t Brave', giver: 'berrin', classId: 'warrior', after: ['four_hours'], minLevel: 42, weight: 1.2,
    text: 'You stood your four hours. I watched you. You were being brave. It was all over your face. It\'s a waste, that. It\'s like carrying a chair up a hill.\n\nLook at a wall. Nobody ever called a wall brave. There\'s a thing on one side of it and a thing on the other, and it stands there, and that\'s the whole job.\n\nSouth of here, the Folds, they\'ve got walls that\'ve forgotten that. They get up. Six of them. Go and stand in front of one and don\'t shift. And see which of you is the wall.',
    wait: 'Chair down. Shoulders down. What were you thinking about? Exactly.',
    done: 'And what did you think about?\n\nYour feet. Good. That was the only right answer. I\'ve had people tell me "honour".\n\nThe third time it hit me, I\'d a lad beside me on the ridge. Eighteen. He asked me afterwards what I\'d been thinking, stepping over like that. I said that I hadn\'t been. There was a thing on that side and a lad on this side. Here, have this. It\'s got a dent in it. That\'s him, that dent.',
    goals: [kill('fold_wall', 6, 'Walls outstood', 'folds')], pay: { gear: ['weapon', 'offhand'], ilvl: 46 },
  },
  last_word: {
    level: 43, name: 'What It Says', giver: 'isaura', classId: 'mage', after: ['four_hours'], minLevel: 41, weight: 1.2,
    text: 'Tea? It\'ll be cold. It was cold when I made it. I\'ve not had a hot drink since I was struck, they go off me. I did it on purpose, you know. I\'m the only one here who did.\n\nEverybody in this town will tell you that it said something. Right at the moment. And they\'ve each got a different word, and they\'re all rather shy about it. I had a notebook with me. And I came to in a ditch, and the notebook was forty yards off, and on fire.\n\nGo out by the Iron Gate. Let five squalls get tired. Then hold the page close, and don\'t write down what you think. Write down what it says.',
    wait: 'Pencil. Ink boils.',
    done: 'Let me see them. All five.\n\n"You." "You." "Oh, it\'s you." "You." "There you are."\n\nI got a "you" as well. I never told anyone. I\'d gone up that hill to find out what lightning IS. I had it down as a force, I\'d a diagram. And it came all the way down out of the sky, and it was so pleased.\n\nYou can throw it at people. You\'ve been throwing it for years. I only thought that you ought to have been introduced.',
    goals: [useOn('Notebook, Fireproof', 'Holding the page close', 'weak', 'stray_squall', 5, 'Words taken down', 'iron_gate')], pay: { gear: ['weapon', 'offhand'], ilvl: 45 },
  },
  oh: {
    level: 44, name: 'As Long as "Oh"', giver: 'wendel', classId: 'ranger', after: ['four_hours'], minLevel: 42, weight: 1.2,
    text: 'Shh. There. Did you hear that? No, it\'s gone. That was a drip.\n\nYou\'ve got a moment. Between the click and the bang. It\'s as long as it takes to say "oh". I had it twice, and both times I used it for saying "oh".\n\nAnd then I thought, that\'s quite long, really. You can do a lot in an "oh". You can pick where. You can let your breath go.\n\nRoc chicks, over at the Drying Ground. They fold up, and there\'s a click, and they drop. Six. Don\'t shoot when they sit, and don\'t shoot when they fly. Shoot in the "oh".',
    wait: 'You\'re saying it. I can see your lips move. Don\'t say it. Use it.',
    done: 'How was it? Roomy, isn\'t it! There\'s a whole afternoon in there, once you\'ve got the door open.\n\nMy wife was the one who told me. She was in the yard when I had the second one. She said, "You looked up, and you looked at me, and you smiled, and THEN it hit you." I\'d no idea. I thought that I\'d only said "oh".\n\nIt was the best bit of the day, she said. So keep some of it back. Don\'t use it all up on birds.',
    goals: [kill('roc_chick', 6, 'Chicks shot in the "oh"', 'drying_ground')], pay: { gear: ['weapon', 'offhand'], ilvl: 46 },
  },
};

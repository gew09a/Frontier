import { by, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Stanmoor. Level 22. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  out_loud: {
    level: 22, name: 'Say It First', giver: 'hask', classId: 'warrior', after: ['ask_the_dead'], minLevel: 21, weight: 1.2,
    text: 'Walk up to six turf bears, on the Upper Grazings, and tell each one what you\'re about to do to it. Out loud! And then do THAT.\n\nIt isn\'t for the bear.',
    calls: 'And look him in the face! It\'s rude to tell a person\'s knees!',
    wait: 'And look him in the face. It\'s rude to tell a person\'s knees.',
    done: 'What did you tell the last one? "I\'m tired, and I\'d rather go home." And you still? That\'s the best one. That\'s the only one that cost you anything.\n\nHere. It was my father\'s. He was fond of me. I\'m telling you out loud.',
    goals: [kill('hill_bear', 6, 'Bears told first', 'upper_grazings')], pay: { gear: ['weapon', 'offhand'], ilvl: 24 },
  },
  notches: {
    level: 22, name: 'Three Notches', giver: 'ottild', classId: 'mage', after: ['ask_the_dead'], minLevel: 21, weight: 1.2,
    text: 'That cloud\'s got three nicks in its left side. So has the one behind it. And they\'re walking upwind!\n\nLie on your back at the Old Wall, on the Gale Scarp and on the Upper Grazings. Write down the edges.',
    calls: 'Only the edges! Everyone always tells me they look like a rabbit!',
    wait: 'On your back. It\'s no good craning, you see what you expect.',
    done: 'Three, and three, and three, always on the left ear. Edge! I meant edge.\n\nThere\'s only one thing I\'ve ever seen marked like that, and it\'s sheep. Somebody up there\'s got a pair of shears.',
    goals: [{ t: 'explore', area: 'march_wall', r: 34, label: 'Clouds from the Wall' }, { t: 'explore', area: 'gale_scarp', at: by('gale_scarp', { want: 'flat', within: 40 }), r: 34, label: 'Clouds from the Scarp' }, { t: 'explore', area: 'upper_grazings', r: 30, label: 'Clouds from the Grazings' }], pay: { gear: ['weapon', 'offhand'], ilvl: 24 },
  },
  five_hats: {
    level: 23, name: 'Five Hats', giver: 'fenn', classId: 'ranger', after: ['ask_the_dead'], minLevel: 22, weight: 1.2,
    text: 'There\'s a rule everybody\'s forgotten. If a man\'s hat\'s been taken, he can\'t fight till he\'s got it back.\n\nRed faces, up at that camp by the Cairns. Bring me five.',
    calls: 'Two fingers, and up! If it\'s still swinging, you were in a hurry!',
    wait: 'Two fingers, and up. If it\'s still swinging when you look back, you were in a hurry.',
    done: 'That\'s five lads walking home with cold heads, who\'ll be alive on Friday to buy another. There\'s no verse in that.\n\nI\'ve got a chest full. I\'ve got three of Morrit\'s. She thinks it\'s the wind.',
    goals: [use('hung_hat', 5, 'Hats lifted', 'cairn_camp')], pay: { gear: ['weapon', 'offhand'], ilvl: 25 },
  },
};

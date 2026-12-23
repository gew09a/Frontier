import { by, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One for each of the three, from whoever teaches it in Stanmoor. Level 22. */
export const LESSONS: Readonly<Record<string, TaleDraft>> = {
  out_loud: {
    level: 22, name: 'Say It First', giver: 'hask', classId: 'warrior', after: ['whole_song'], minLevel: 21, weight: 1.2,
    text: 'Louder! No, I can HEAR you, that\'s not what it\'s for!\n\nNow, there\'s turf bears up on the Upper Grazings. Six of them. And you\'re going to walk up to each one, and stop, and tell it what you\'re about to do to it. Out loud. In a sentence. And then you do THAT. Not something else that happened to be easier. If you say the left side, it\'s the left side.\n\nHe won\'t understand a word of it. He\'s a bear! It isn\'t for him. It\'s so that you\'ve shut the door behind you.',
    wait: 'And look him in the face. It\'s rude to tell a person\'s knees.',
    done: 'What did you say to them? Go on, all six. I want to hear every one.\n\nHA! And did you? On the left? And the last one, what did you tell him? "I\'m tired, and I\'d rather go home." And you still?\n\nWell, that\'s the best one. That\'s the only one of the lot that cost you anything. Here. It was my father\'s. He never said a word about it, so I\'m telling you now, out loud. It\'s a good one, and he was fond of me.',
    goals: [kill('hill_bear', 6, 'Bears told first', 'upper_grazings')], pay: { gear: ['weapon', 'offhand'], ilvl: 24 },
  },
  notches: {
    level: 22, name: 'Three Notches', giver: 'ottild', classId: 'mage', after: ['whole_song'], minLevel: 21, weight: 1.2,
    text: 'Shut the door. Has anybody told you that I\'m mad? Good, then we can save time.\n\nA cloud is water, and it goes where the wind goes. I taught that for eleven years. Now look at that one! There\'s a nick out of its left side. Three nicks, evenly spaced. And that one behind it\'s got the same three nicks. And they\'re walking UPWIND!\n\nI can only see the one side from here. Go up for me, the Broch, the Falls, the Upper Grazings, and lie on your back at each. And write down the edges. Nothing else, I don\'t want to know what they look like, everyone always tells me that they look like a rabbit.',
    wait: 'On your back. It\'s no good craning, you see what you expect.',
    done: 'Three. Three. And three, always on the left ear. EAR! I said edge, I meant edge.\n\nThere\'s only one thing in the world that I\'ve ever seen marked like that, and it\'s sheep.\n\nI put it in a letter to my old college. They wrote back very kindly to ask if I was sleeping. I\'m not. How can anybody sleep? Somebody up there\'s got a pair of shears.',
    goals: [{ t: 'explore', area: 'broken_broch', r: 30, label: 'Clouds from the Broch' }, { t: 'explore', area: 'clatter_falls', at: by('clatter_falls', { want: 'flat', within: 40 }), r: 30, label: 'Clouds from the Falls' }, { t: 'explore', area: 'upper_grazings', r: 30, label: 'Clouds from the Grazings' }], pay: { gear: ['weapon', 'offhand'], ilvl: 24 },
  },
  five_hats: {
    level: 23, name: 'Five Hats', giver: 'fenn', classId: 'ranger', after: ['whole_song'], minLevel: 22, weight: 1.2,
    text: 'Keep your voice down. Hask\'ll want to know what we\'re whispering about, and then he\'ll tell it to the hall.\n\nThere\'s a rule in the Highmarch that everybody\'s forgotten, because it\'s got no blood in it. If a man\'s hat\'s been taken, he can\'t fight till he\'s got it back. That\'s all. He\'s got to go home and find another hat.\n\nRed faces, up at that camp. They hang them on poles at the back of the tents. Bring me five. And I don\'t want to hear about anybody you knocked down on the way. I want to hear about the ones who never knew.',
    wait: 'Two fingers, and up. If it\'s still swinging when you look back, you were in a hurry.',
    done: 'Five. And that\'s five lads walking home tonight with cold heads, swearing, who\'ll be alive on Friday to buy another.\n\nThere\'s no verse in that. "And nobody noticed." I told you that I was at eleven of those fights, and I\'m not in it. Well, now you know what I was doing.\n\nI\'ve got a chest full. I\'ve got three of Morrit\'s. She thinks it\'s the wind.',
    goals: [use('hung_hat', 5, 'Hats lifted', 'cairn_camp')], pay: { gear: ['weapon', 'offhand'], ilvl: 25 },
  },
};

import { defend, escort, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What was said at the Ring, what thirty-one people died of, and who came to the second wedding. Level 26. */
export const SO: Readonly<Record<string, TaleDraft>> = {
  say_it: {
    page: 11, level: 26, name: 'It Is So', giver: 'uhl', ender: 'bodil', after: ['the_wall', 'bell', 'gorrin'], weight: 1.6, minLevel: 25,
    text: 'The umpire has called both of them to the Ring, tonight, and I am to come and say it.\n\nWhen I go among them they run. If you walk beside me, they will look at you first.',
    calls: 'There are some who would rather I did not. Two of them are in a tree.',
    wait: 'West, to the Ring. I am walking slowly because of the bridge. It is not a strong bridge.',
    done: 'Perrock went first. "That\'s my mam and dad, they\'ve got weather." You never heard such a laugh.\n\nAnd your ogre got up at the back, and he said, "It is so." You could hear the river. And Perrock looked round, and he said, "I did say."',
    goals: [escort('uhl', 'ring', [['hothead', 'red_seer'], ['chorus_man', 'chorus_man', 'prompter'], ['hothead', 'hothead', 'red_seer']], 26, 'Uhl walked to the Ring', 'There are two hundred and six people here. Four of them are behind the goat\'s stone. I will say it now.')], pay: { gear: ['chest', 'offhand'] },
  },
  died_of: {
    level: 26, name: 'What Do I Tell Them', giver: 'morrit', ender: 'ulla', after: ['say_it'], weight: 0.9,
    text: 'He gave me a sugar pig, that morning. "Be good, Mo." I was four. I\'ve burnt barns for him! And he\'d gone for a walk!\n\nI\'ve eighteen doors to go round. Ask Ulla Tolm what I tell them they died of.',
    calls: 'Don\'t shout it! I\'d have shouted it.',
    wait: 'Don\'t shout it. I\'d have shouted it.',
    done: 'Tell her I don\'t know. I\'ve got thirteen. I told every one of the mothers it was for Talla.\n\nTell her I\'ll come down to that stone, and we\'ll read it out together. And nobody\'s to hum.',
    goals: [see('Ask Ulla Tolm for Morrit')], pay: { goods: { potion: 3, might: 1 } },
  },
  wedding: {
    page: 12, level: 26, name: 'Thirty-Eight People and Two Dogs', giver: 'esk', ender: 'perrock', after: ['say_it', 'died_of', 'better_word'], hard: true, weight: 2.4,
    text: 'He came with an insult ready, and what came out was "Will you". And then he couldn\'t finish. The great wet loaf.\n\nSo it\'s at the Falls, south of here. Only the song\'s dead have heard. Keep them off the table?',
    calls: 'I\'ve told him to wear the hat! I can\'t believe I said that!',
    wait: 'South, at the Falls. I\'ve told Brannick to wear the hat. I can\'t believe I said that.',
    done: 'They did the short one. Then there was thunder, out of a clear sky, two claps and a small one. They all got under the table!\n\nI said, that\'s just Dad. I\'ll go up tomorrow. The salt\'s wrapped in your sheet. You keep the last line.',
    goals: [defend('wedding_table', [['sung_dead', 'sung_dead', 'sung_archer'], ['sung_hero', 'sung_dead'], ['sung_dead', 'sung_archer', 'sung_dead', 'sung_archer'], ['sung_hero', 'sung_hero']], 26, 'The table kept till the last dance', 'clatter_falls')], pay: { named: { warrior: 'twelfth_line_mail', mage: 'twelfth_line_cloth', ranger: 'twelfth_line_leather' } },
  },
};

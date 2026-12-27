import { ask, defend, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts): the end of its way. It is for whoever brings it. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 48, name: 'The Gate at Midmost', giver: 'sill', ender: 'berengaria', minLevel: 47,
    text: 'Who\'s it for? Read it me. I don\'t take my eyes off this.\n\nMidmost. Nobody says that now. You want Berengaria Post, up at Edge, she\'d know. Go along by the Hawsers. There\'s cutters on them again, and every rope they get through comes on to mine. I feel it. It\'s like somebody sitting down on the end of your bed. If you\'d see to a few of those on your way, I could blink.',
    wait: 'Along the Hawsers, and up to Edge. If somebody hands you a rope, hold it first and ask afterwards.',
    done: 'Hold this. Midmost! This is Midmost. You\'re standing in it. The middle went, so we called it after what was left.\n\nIt says so on that card, and nobody could find the town for you. It was here the whole time. It was only torn.\n\nAnd the Gate\'s where it always was, and there\'s been a light by it every night. I can see it from my window. I thought that the office had seen to all that. Give me the rope back. No, wait. I want to sit down.',
    goals: [kill(['line_cutter', 'cutter_bow'], 8, 'Cutters off the Hawsers', 'hawsers'), see('Ask Berengaria Post about Midmost')], pay: { gear: ['shoulders', 'back'] },
  },
  hatbox_chair: {
    level: 49, name: 'They Keep Her Chair', giver: 'berengaria', ender: 'tobias', after: ['hatbox'],
    text: 'She\'s got people. There\'s a nephew at Ballast, Tobias Hale, he\'s got the stables. Go there before you go to her. If somebody comes and says "you can go home", then I\'d want to know first that she\'s got one.\n\nIt\'s over the Loose Ground, and the walls are about. They don\'t mean it. They\'ve been put down so often in the wrong place that they\'ve started to look for the right one. But they\'ll walk straight over you while they\'re looking.',
    wait: 'Over the Loose Ground, to Ballast. Both feet on the plate, they\'ll weigh you first.',
    done: 'Aunt Nessa. She said a fortnight. My mother put a cover on the chair, for the dust.\n\nShe\'s changed that cover every spring. It\'s been by the stove. Nobody sits in it. The cat did. We had words with the cat.\n\nYou\'re the one who\'s to take over? You don\'t look very heavy. If you don\'t know her yet, go and have a bean first, and do what she asks you, all of it. She\'ll want to have seen you hold a can. Then put the hat on.',
    goals: [kill(['walking_wall', 'walking_cairn', 'ledge_goat'], 8, 'Walls set down', 'loose_ground'), see('Ask the nephew in Ballast')], pay: { gear: ['wrists', 'waist'] },
  },
  hatbox_relief: {
    level: 50, name: 'I\'ve Got It Now', giver: 'tobias', ender: 'nessa', after: ['hatbox_chair', 'round_once_more'], hard: true, weight: 1.8,
    text: 'I\'ve put the kettle on. I\'ve taken the cover off.\n\nThen you go up there, and you do it properly. Tap on the shoulder, is it? And the whistle. One long. You needn\'t say that it\'s for good. Say it\'s for an evening. She could be here by dark, I\'ll have the cart at the corner.\n\nBut somebody\'s got to stand there while she\'s gone. The Gate knows when she isn\'t there. There\'s things in that field that have been waiting twenty-six years for her to turn her back. They\'ll come one after the other, if you\'re by yourself. If you\'ve company, so will they.',
    wait: 'You\'ve got it now. Don\'t water Gerald from the top.',
    done: 'I\'m back! I ran the last bit. Is it locked? It\'s locked. Oh, you\'ve done the lamp.\n\nI sat in my chair. They\'d kept it by the stove. I had two cups. And then I thought, I\'ll just see how you\'re getting on. And it\'s quite a different thing, walking up here, if you needn\'t.\n\nI\'m stopping on. No, I want to. But I\'m having Thursdays. I\'ll hang that cap on the post, that\'s where it lives now. When you come by, you put it on, and I\'ll know that it\'s Thursday.',
    goals: [
      [ask('nessa', 'One long, and twice on the left', 'That\'s a whistle. That\'s the. Nobody\'s ever.\n\nThat was my left shoulder. But it\'s you! You\'ve had my beans! And you\'d that with you, the whole way here? No, it\'s not mine. Put it on. Let me look at you.\n\nIt suits you. An evening? I could do an evening. It\'s that ring there. You just keep between it and them. I\'ll get my coat. I had a coat.')],
      [defend('gate_ring', [['lamp_moth', 'lamp_moth', 'usher'], ['settled_water', 'usher'], ['settled_fire', 'usher', 'usher'], ['settled_water', 'settled_fire']], 50, 'The Gate, minded', 'gate_field')],
    ], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic' },
  },
};

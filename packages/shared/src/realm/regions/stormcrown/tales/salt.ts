import { ask, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** He got it in the first week. Levels 45 to 47. */
export const SALT: Readonly<Record<string, TaleDraft>> = {
  come_about: {
    level: 45, name: 'Come About the Salt', giver: 'perrock', ender: 'talla', after: ['forty_fourth', 'door', 'one_short'], minLevel: 43, weight: 1.6,
    text: 'Have they called me? You\'ve been up? Is she well? I was six. I could see this mountain the whole time, and I\'d say, that\'s my house, and they\'d laugh.\n\nWould they mind, if I went round by the side? Tell her?',
    calls: 'Is my collar straight? I\'ve not got the bell on! She won\'t mind, will she?',
    wait: 'Is my collar straight? I\'ve not got the bell on. It doesn\'t fit me any more. She won\'t mind, will she?',
    done: 'He lifts the gate, he doesn\'t push. There\'s only one person I ever taught that to. I said, "And the salt?" He said, "I got it the first week, Mam."\n\nHanno\'s been round the flock five times. He keeps on getting four hundred and twelve.',
    goals: [see('Talla told who it is')], pay: { gear: ['weapon', 'chest', 'trinket'] },
  },
  fits: {
    level: 46, name: 'A Name In It', giver: 'tessa', ender: 'perrock', after: ['come_about', 'bell_names'], minLevel: 44, weight: 0.5,
    text: 'He\'s HERE? I\'ve made that boy\'s bells since I was nineteen. Now it can have a name. Perrock? On the inside, where it tickles.\n\nHe\'s down at Thunder Steps, giving up his place. Take it to him?',
    calls: 'Hold it by the clapper! It\'s his to ring first!',
    wait: 'Hold it by the clapper till you\'re there. It\'s his to ring first.',
    done: 'Oh. That\'s just how she calls. From the door. It fits! I\'ve not had one that fits since I was six.\n\nAnd she had one made every year? How did she know how big I was? Somebody must have kept on thinking about it.',
    goals: [see('The bell brought to Perrock')],
  },
  licks: {
    level: 46, name: 'Salt', giver: 'talla', after: ['come_about'], minLevel: 44, weight: 1.2,
    text: '"I got the coarse, Mam." Hanno and the boy are asleep. I\'ve not seen that man asleep in fifty-five years.\n\nSo it\'s you and me. The full ones are on the Overdue. A good scoop in each hollow. Then go a proper way away.',
    calls: 'Have you got something for your head? No, bigger!',
    wait: 'Have you got something for your head? No, bigger.',
    done: 'That\'s the first one letting down. That isn\'t thunder at all, is it? That\'s just somebody saying "aah".\n\nLook at you, there\'s not a dry stitch on you. I\'m not crying, I\'ve been standing at the door.',
    goals: [use('salt_lick', 6, 'Licks filled', 'overdue')], pay: { gear: ['ring', 'waist', 'shoulders'] },
  },
  rope: {
    level: 47, name: 'Who Has the Rope', giver: 'talla', after: ['licks', 'what_didnt'], minLevel: 45, weight: 2, group: 2, hard: true,
    text: 'I let him sleep, and never thought who\'d got the rope. It\'s Old Red, the bull, up north, at the Ring. That\'s fifty-five years of rain, and it\'ll come down on every roof below.\n\nI can\'t run. Take hold!',
    calls: 'Don\'t wind it round your hand! I\'ll be behind you, with the lamp!',
    wait: 'Don\'t wind it round your hand! Hanno did that once, and he was in the next county!',
    done: 'That queue came up in order. "After you." "No, after you." And every one of them took hold.\n\nHe woke up at noon, and there were ninety people on it, singing. I said, "It\'s their weather, Hanno. They\'ve got it. Come and have your egg."',
    goals: [defend('the_rope', [['unmilked', 'unmilked', 'spark', 'spark'], ['thunderhead', 'spark', 'spark'], ['stray_squall', 'stray_squall', 'hail_ewe', 'hail_ewe'], ['thunderhead', 'unmilked'], ['thunderhead', 'thunderhead']], 47, 'The rope held till they came', 'anvil_ground')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 48 },
  },
  thank_you: {
    level: 47, name: 'Kindly Pass This On', giver: 'winifred', ender: 'talla', after: ['rope'], minLevel: 45, weight: 0.8,
    text: 'There is one more item, a letter. It was eleven pages, and now it\'s two words, and everybody\'s name.\n\nIt wants signing by Mr Sole, on the ridge, the lady with the jar, and Mr Tilley. Then take it up. One lifts the gate.',
    calls: 'Mind the blot, by Nineteenth and Twentieth! They signed at the same time!',
    wait: 'Do mind the blot, by Nineteenth and Twentieth. They would sign it at the same time.',
    done: 'HANNO! Somebody\'s written! It says thank you! No, not me, them! There\'s a whole page of them! He says, what for?\n\nLeave him be. He\'s gone over to the window. He\'s counting them.',
    goals: [ask('osgood', 'Get Osgood\'s name', 'Yes. Yes, I know. I\'ve had the pen for an hour. I wanted to put something about the greenhouse, and it turned out I didn\'t. There. Tilley. I haven\'t put the number.'), ask('marten', 'Get Marten\'s name', 'Where? Under who? I can\'t write small, my hand jumps. There. That\'s a bit of a bolt, that is, but they\'ll know who it\'s from.'), ask('sabeen', 'Get Sabeen\'s name', 'I have written it in our letters. It says Sabeen, and my daughter, and four hundred others. My daughter heard the rain before she saw it. She came in and told her grandmother that somebody was drumming on the table.'), see('The letter taken up')], pay: { gear: ['neck', 'ring', 'back'], rarity: 'rare' },
  },
  old_red: {
    level: 47, name: 'Let Down', giver: 'hanno', after: ['rope'], minLevel: 45, hard: true, group: 3, weight: 1.6,
    text: 'He was a calf once! He ate a cloud, and it agreed with him. He doesn\'t know me now.\n\nGo up the rope, from the Anvil. Tire him out, and hold the salt out on your hand. Flat!',
    calls: 'Thumb IN! I\'ve told everyone, and there\'s always one!',
    wait: 'Thumb IN! I\'ve told everyone, and there\'s always one!',
    done: 'He took it? I felt it. It ran down my neck, warm. That\'s from when the boy was six.\n\nShe\'s out there in her good shoes. She says to come and dance. She says there isn\'t any music. She says when was that ever a reason!',
    goals: [kill('old_red', 1, 'Old Red let down', 'anvil_ground', { inside: 'anvil_of_storms' })], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 49 },
  },
};

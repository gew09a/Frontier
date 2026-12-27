import { collect, defend, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Highanvil and the ridge. People who stand where it hits so that it does not hit somebody else. Levels 42 to 45. */
export const STRUCK: Readonly<Record<string, TaleDraft>> = {
  touch_ground: {
    level: 42, name: 'Ground First', giver: 'dorit', minLevel: 40, weight: 0.9,
    text: 'Ground first. Whole palm. Dorit, nine times. Lightning comes down on whoever it knows, so we put a mile of iron outside for it to play with.\n\nThe frost lifts the spikes. Five loose, at the Iron Gate. Knock them in.',
    calls: 'If your teeth start to sing, let go of the hammer!',
    wait: 'Were they singing? High or low? Low\'s fine. Low\'s only interested.',
    done: 'Five, both boots still on. There\'s a cup with your name on it, scratched early. Once it hits you, nobody\'s hands are steady enough.\n\nTake it to Marten, at the Rod Camp, by Thunder Steps. He\'s always one short on the ridge.',
    goals: [use('ground_spike', 5, 'Earth spikes knocked in', 'iron_gate')], pay: { gear: ['feet', 'hands'] },
  },
  crows: {
    level: 42, name: 'What the Crows Are For', giver: 'joss', after: ['touch_ground'], minLevel: 41, weight: 0.9,
    text: 'Mind the horse. He likes to be told things before they happen. The crows have started pulling off the wires to take home. There\'s nests out there that light up.\n\nEight of them, round the Iron Gate.',
    calls: 'And tell the horse before you go! He\'ll stand easier!',
    wait: 'You didn\'t tell him. He\'s been looking at the gate the whole time.',
    done: 'I\'d one of those nests down once. There was a chick in it with its feathers straight out, all round, like a dandelion. It looked so happy.\n\nI put it back up. Don\'t tell Dorit.',
    goals: [kill('storm_crow', 8, 'Storm crows brought down', 'iron_gate')], pay: { gear: ['back', 'waist'] },
  },
  four_hours: {
    level: 42, name: 'Four Hours', giver: 'marten', after: ['touch_ground'], minLevel: 41, weight: 1.3,
    text: 'Marten. Twelve. I\'m one short on the line. You hold up the End Rod, and lightning comes. Then it sends its friends to see who that was. Four hours.\n\nYou\'ll ask what it\'s for. Look between your boots.',
    calls: 'Don\'t lock the knees! If you need to sneeze, sneeze early!',
    wait: 'Feet apart. Don\'t lock the knees. If you need to sneeze, sneeze early.',
    done: 'Did you see it? The village, with the washing out? That big one was going right down their chimney. And somebody down there\'s just said, "It\'s missed us again."\n\nThat\'s all it\'s for. Nobody ever wants it.',
    goals: [defend('great_rod', [['stray_squall', 'spark'], ['spark', 'spark', 'spark'], ['stray_squall', 'snow_yearling'], ['stray_squall', 'spark', 'spark']], 42, 'Four hours stood', 'rod_ridge')], pay: { gear: ['shoulders', 'chest', 'legs'] },
  },
  his_doing: {
    level: 42, name: 'His Doing', giver: 'marten', ender: 'winifred', after: ['four_hours'], minLevel: 41, weight: 0.6,
    text: 'Who sends the lightning? Old man, on the top. Not a kind word in seventy years. I\'d give him soup.\n\nDown the hill, at Thunder Steps, they\'re waiting to tell him off. Take them this pot. Would they hold a rod meanwhile?',
    calls: 'Handle\'s hot! It\'s always hot! We don\'t know why either!',
    wait: 'Handle\'s hot. It\'s always hot. We don\'t know why either.',
    done: 'How kind. We did discuss the rods. It was felt that if the door opened, one would not be in one\'s place.\n\nBut it is excellent soup. Would you tell Mr Sole that we said so? We should not like it thought that we had complained.',
    goals: [see('The soup handed over')],
  },
  told_them: {
    level: 43, name: 'Somebody You Know', giver: 'amity', ender: 'dorit', after: ['headmaster'], minLevel: 42, weight: 0.5,
    text: 'My sparks were shy. So I made them say it, every morning, for nineteen years. "If you don\'t know where to go, go to somebody you know."\n\nEveryone here has left their children because of that. Will you tell Dorit?',
    calls: 'She\'s by the hall! I\'ll have my coat on, in case!',
    wait: 'She\'s by the hall. It\'s all right, take your time. I\'ve my coat on.',
    done: 'So it\'s not after us. It just doesn\'t know anybody else. And I hit it with a shovel once.\n\nYou tell her to take her coat off. They remembered one thing that she said. I\'ve two sons, and I couldn\'t swear they\'ve kept one of mine.',
    goals: [see('Dorit told')],
  },
  a_word: {
    level: 43, name: 'A Word, Lost', giver: 'odd', ender: 'joss', after: ['touch_ground'], minLevel: 41,
    text: 'I came down with a sense of north and a word gone.\n\nMy brother\'s written it down, and the crows have had the postbag, all over the Iron Gate. Joss can read it.',
    calls: 'You\'ll know his hand! It\'s all capitals!',
    wait: 'You\'ll know his hand. It\'s all capitals. He writes like he talks.',
    done: '"IT\'S PUDDING. MARL." Hang on. There\'s something on the back, rubbed out. "It\'s sorry. I shouldn\'t have dared him. DON\'T TELL HIM."\n\nWell. As far as he knows, I only read you the front. And the horse didn\'t hear a thing.',
    goals: [collect('storm_crow', 4, 'Pieces of a loud letter', 'iron_gate')], pay: { gear: ['neck', 'ring'] },
  },
  still_shouting: {
    level: 43, name: 'Well, What Did He Say?', giver: 'odd', after: ['a_word'], minLevel: 41, weight: 0.4,
    text: 'It\'s come! Joss walked straight past me with his collar up. Is Marl well?\n\nNo, wait. Let me sit down. I\'ve been thirty years without that word. Right. That way\'s north. What is it?',
    calls: 'Go on! I\'m holding on to the bench!',
    wait: 'Go on. I\'m holding on to the bench.',
    done: 'PUDDING? I know pudding! Oh, he\'s laughing at me. Has he written something small underneath? MARL has?\n\nNo. Don\'t tell me it. Then he\'s not got the hang of it any more than I have. That\'s all right, then. I\'ll write and tell him.',
    goals: [see('Odd told')],
  },
  in_bed: {
    level: 44, name: 'In Bed, of a Cold', giver: 'dorit', after: ['four_hours'], minLevel: 42,
    text: 'We lost Old Ferris. Struck fifteen times, and he died of a cold. We\'ve told everybody it was the sixteenth.\n\nHe\'s let go at the Drying Ground, south-east. Harpies are on the poles, passing remarks. See off eight?',
    calls: 'And see which way it\'s blowing! He\'d a sister at the coast!',
    wait: 'And see which way it\'s blowing. He\'d a sister at the coast.',
    done: 'South-west. That\'s not the coast. Marten said, "He\'s going down over that village with the washing."\n\nHe did four hours a day, for thirty-one years. They\'ll be shaking him out of their sheets. They\'ll never know what it was.',
    goals: [kill('gale_harpy', 8, 'Harpies seen off', 'drying_ground')], pay: { gear: ['wrists', 'legs', 'head'] },
  },
  bell_names: {
    level: 44, name: 'One Bell, a Finger Wider', giver: 'tessa', after: ['touch_ground'], minLevel: 42,
    text: 'I make the bells for the beasts up there. You need to know where she is in a fog, because she IS a fog.\n\nThey lose them on the poles at the Drying Ground. Fetch me five back.',
    calls: 'By the clapper! If it rings, she\'ll come, and expect to be fed!',
    wait: 'By the clapper. If it rings, she\'ll come. And she\'ll expect to be fed.',
    done: 'That\'s five. You\'re looking at the big one. "One bell, for a boy." That order\'s come every spring for fifty-five years, a finger wider.\n\nNobody grows that evenly. Whoever sends me that has not seen the lad. She\'s guessing.',
    goals: [use('lost_bell', 5, 'Bells picked up, quietly', 'drying_ground')], pay: { gear: ['trinket', 'waist'] },
  },
};

import { ask, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Saighe, their bag, and what is not in it. Levels 26 to 30. */
export const THIRTEEN: Readonly<Record<string, TaleDraft>> = {
  carry_one: {
    page: 4, level: 25, name: 'Chest Deep', giver: 'rain', ender: 'halda', after: ['muddy_sticks'],
    text: 'This stick was Sit Down, Mother\'s. She was a hundred and four, and she has six places left in the old grass.\n\nPush until it stops, and remember the number. Then say them at Drywell, to the Ollen. They know whose turn it is.',
    calls: 'One says it once, and remembers it! It is not hard work!',
    wait: 'Where the grass is trodden there is a spot. Push until it stops. It goes a long way.',
    done: 'First, who\'s last? You say "I am." Second, say them again. Nine, nine, ten, eight, ten, eleven. That\'s over your head.\n\nThird, that grass has been waiting for its turn for thirty years, and nobody\'s told it who it\'s after. That isn\'t manners.',
    goals: [use('measuring_spot', 6, 'Places measured', 'the_lie')], pay: { gear: ['legs', 'feet'] },
  },
  a_door: {
    level: 29, name: 'What Is Behind It', giver: 'hat', after: ['foals'], weight: 0.8,
    text: 'Why do they have doors? A person comes. They hit it. It opens. They go in. It shuts, and they are still the same person, but now they are not here.\n\nWould you ask the headman? And the old one with the first door?',
    calls: 'Ask what is behind it! Then ask what was there before!',
    wait: 'Ask what is behind it. Then ask what was there before. I have been wondering about that all summer.',
    done: '"So I know which side of it I\'m on." And she laughed? I think that it is true, and she laughed so that you would not notice.\n\nAnd the headman said that it is blue. That is not an answer. But he sounds kind.',
    goals: [ask('lorne', 'Ask Lorne what a door is for', 'For? Well, it\'s. It\'s blue! You should see it with the sun on.\n\nDo they really not have any? What do they do when they want to be cross?'), ask('odile', 'Ask Odile Tedder', 'So I know which side of it I\'m on.\n\nBefore there was a door, dear, there was a flap. It was April, and it blew, and I could see their legs going round and round out there, forty of them, waiting on me. I said, I want something that shuts.')], pay: { gear: ['wrists', 'neck'] },
  },
  the_reason: {
    level: 30, name: 'One Sleeps Sitting Up', giver: 'hat', after: ['wind_poles', 'token'], hard: true, weight: 1.6,
    text: 'The horse people sleep in the saddle. They say it is to leave early. There is a black one on the Lying Lion, and she takes only who has lain down.\n\nShe comes every night now. My grandmother\'s knees are bad this year.',
    calls: 'When she goes flat, be somewhere else! And do not lie down to wait!',
    wait: 'On the head of it, between the paws. In the day she sleeps. I do not think you should lie down to wait.',
    done: 'My grandmother has lain down. No! She is not dead! I told her, and she said "Good," and she folded her legs, one, two, three, four. Then she began to snore.\n\nI have never heard anybody do that. It is horrible. We are all so happy.',
    goals: [kill('the_reason', 1, 'The Reason slain', 'lying_lion')], pay: { gear: ['weapon', 'back', 'hands'], rarity: 'rare' },
  },
  third_time: {
    level: 29, name: 'First Green', giver: 'vanna', after: ['birthday'],
    text: 'This was us. Last year\'s turn, and the two before. Thirteen bones in the bag, and my husband comes out with the hoof every time.\n\nBut look there. First green. It\'s only the kites drop fire on it. Ring me seven with thorns?',
    calls: 'Thorns out! I had a lad do it the other way, and we\'d to dig him free!',
    wait: 'Thorns out. Points out. I had a lad do it the other way and we\'d to dig him free.',
    done: 'That\'s like a row of little hats.\n\nIt\'s not that I grudge it. It wants burning, and you\'ve never seen a cow so pleased after. Only then it\'s somebody else\'s go, and you take them a cheese. I\'ve got three cheeses owing.',
    goals: [use('green_shoot', 7, 'Shoots ringed', 'last_turn'), kill('brand_kite', 7, 'Brand kites slain', 'last_turn')], pay: { gear: ['chest', 'waist'] },
  },
  which_way: {
    page: 8, level: 28, name: 'No Pulse', giver: 'linnea', ender: 'bettan', after: ['pepper'],
    text: 'Ten thousand of them, sixty years ago, with the grass on fire behind them. A herd in a fire goes every which way. These are in rows.\n\nTake a sight along the horns, six of them. Then ask the horse people what\'s out there.',
    calls: 'Down the left horn! And don\'t let them get behind you, it\'s undignified!',
    wait: 'Down the left horn. Some of them still walk about. Don\'t let them get behind you, it\'s undignified.',
    done: 'This is Soup. Who are you with? Ah. Somebody get them a drink.\n\nSouth-west, were they? That\'s water. That\'s the lake at Haysend, and somebody\'s fence in the way. Soup says the grass there smells wrong. It\'s been smelling wrong for years.',
    goals: [use('standing_beast', 6, 'Bearings taken', 'clay_ground'), kill(['clay_ram', 'clay_drover'], 6, 'Baked beasts broken', 'clay_ground')], pay: { gear: ['head', 'shoulders'] },
  },
  one_short: {
    level: 28, name: 'One Short', giver: 'linnea', ender: 'rain', after: ['pepper'],
    text: 'That singer, on the Ninth Wind. She\'s a bone short. She counts them out every spring, and every spring it\'s twelve. They\'re cut from these.\n\nTake her six knuckles, off the ones that walk. It\'s no trouble. They\'ve forty thousand.',
    calls: 'The foreleg! It\'ll be warm! They\'re all still warm!',
    wait: 'A knuckle, off the foreleg. It\'ll be warm. They\'re all still warm.',
    done: 'None of these. I could cut the mark, but I would know that I had cut it.\n\nHoof. Wheel. Bucket. Ear. Two strokes. Kettle. The bird. Rope. Horn. The one like a comb. Knot. Stirrup. Twelve. They say, count again. I am Saighe.',
    goals: [collect(['clay_ram', 'clay_drover', 'clay_bull'], 6, 'Knucklebones', 'clay_ground', 0.6)], pay: { gear: ['ring', 'trinket'] },
  },
  long_summer: {
    level: 30, name: 'It Has Not Finished', giver: 'linnea', after: ['which_way'], hard: true, group: 3, weight: 2.2,
    text: 'I\'ve found the way in. There\'s a hole in the crust, and I let an egg down on a string, and it came up boiled.\n\nThere\'s some of that fire down there yet, and the bellcow. Let her off. Take three.',
    calls: 'What\'s burnt can\'t burn! Stand where it\'s been!',
    wait: 'What\'s burnt can\'t burn. Stand where it\'s been. It\'s the only thing I know about fire.',
    done: 'It\'s going cold. He was like a loaf this morning, and now he\'s like a table.\n\nI\'ve been a cow doctor for thirty-four years, and I\'ve never been so glad to lose ten thousand patients. I\'ll stop up with them tonight, and walk up and down.',
    goals: [kill('bellcow', 1, 'The Bellcow let off', 'clay_ground', { inside: 'buried_herd' }), kill('long_summer', 1, 'The Long Summer ended', 'clay_ground', { inside: 'buried_herd' })], pay: { gear: ['chest', 'weapon', 'legs'], rarity: 'rare' },
  },
};

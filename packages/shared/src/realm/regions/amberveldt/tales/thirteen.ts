import { ask, collect, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The Saighe, their bag, and what is not in it. Levels 26 to 30. */
export const THIRTEEN: Readonly<Record<string, TaleDraft>> = {
  carry_one: {
    level: 26, name: 'Chest Deep', giver: 'rain', after: ['muddy_sticks'],
    text: 'You are still here. I had thought that you would go. That is also something I will keep.\n\nTake the stick. It was Sit Down, Mother\'s. She has six places left. One pushes it down until it stops, and the top of the mud is a number, and one remembers the number. It is not hard work. It is only at night because in the day they throw things.\n\nI am not asking you to be sorry. Sorry is a thing that is said once and then the other one has to carry it. I am asking you to do her round.',
    wait: 'Where the grass is trodden there is a spot. Push until it stops. It goes a long way.',
    done: 'Nine. Nine. Ten. Eight. Ten. Eleven.\n\nEleven is over your head. When I was young we measured it in fingers. On the third day of the wet month, thirty years ago, it was four fingers and there was a lark\'s nest.\n\nThat is thirty summers, lying one on another. It has not burned. It waits for something the size of your thumbnail. I have told them. I told a man with a clean collar. He said it was very interesting.',
    goals: [use('measuring_spot', 6, 'Places measured', 'the_lie')], pay: { gear: ['legs', 'feet'] },
  },
  a_door: {
    level: 26, name: 'What Is Behind It', giver: 'hat', after: ['muddy_sticks'], weight: 0.8,
    text: 'I have a question and nobody here can help me. Why do they have doors?\n\nThe Rain Stopped Short says it is to keep things out. But then there are the windows. Two Geese says it is so that one can charge. I have stood outside and watched. A person comes. They hit it. It opens. They go in. Then it shuts, and they are still the same person, but now they are not here.\n\nWould you ask them? Ask the one who is headman, and ask the old one with the first door. I would go, but the last time I did, a man rang a bell at me.',
    wait: 'Ask what is behind it. Then ask what was there before. I have been wondering about that all summer.',
    done: '"So I know which side of it I\'m on." That is what the old one said? And she laughed?\n\nI do not think that is a joke. I think it is true and she laughed so that you would not notice.\n\nAnd the headman said that it is blue. That is not an answer. But he sounds kind. He sounds like somebody who has never been told what is behind it.',
    goals: [ask('lorne', 'Ask Lorne what a door is for', 'For? Well, it\'s. It\'s blue! You should see it with the sun on. It\'s for coming home to, I suppose. I\'ve never been anywhere that hadn\'t got one.\n\nDo they really not? What do they do when they want to be cross?'), ask('odile', 'Ask Odile Tedder', 'So I know which side of it I\'m on.\n\nHa! You can tell them that. Before there was a door, dear, there was a flap. It was April, and it blew, and I could see their legs going round and round out there, forty of them, waiting on me. I said to Edvin, I want something that shuts.')], pay: { gear: ['wrists', 'neck'] },
  },
  the_reason: {
    level: 27, name: 'One Sleeps Sitting Up', giver: 'hat', after: ['wind_poles'], hard: true, weight: 1.6,
    text: 'The horse people sleep in the saddle. They say it is so they can leave early. That is not why.\n\nThere is one on the Lying Lion. She is black, and she comes down in the dark, and she does not take horses. She takes the one who has lain down. She only ever takes the one who has lain down. My people do not lie down until we are dead, so she has always been polite to us. She sits near. She looks at our knees.\n\nMy grandmother\'s knees are bad this year. The black one has started to come every night. She throws those quills, so do not stand in one place, and when she goes flat, be somewhere else.',
    wait: 'On the head of it, between the paws. In the day she sleeps. I do not think you should lie down to wait.',
    done: 'My grandmother has lain down.\n\nNo! No, she is not dead. She asked me what had happened to the black one, and I told her, and she said "Good," and she folded up her legs, one, two, three, four. We all stood round. We did not know what to do! Then she began to snore.\n\nI have never heard anybody do that. It is horrible. We are all so happy.',
    goals: [kill('the_reason', 1, 'The Reason slain', 'lying_lion')], pay: { gear: ['weapon', 'back', 'hands'], rarity: 'rare' },
  },
  third_time: {
    level: 26, name: 'First Green', giver: 'vanna',
    text: 'Mind, that\'s a cow. She\'s just very flat at the moment.\n\nThis was us. Last year\'s turn. Year before that was us, down by the stream, and the one before as well. You draw a bone. Thirteen in the bag, there\'s meant to be, and three times running my husband\'s put his hand in and come out with the hoof. He\'s got a lucky hand, he says.\n\nBut look there. That\'s this morning\'s. If I can get that to a finger high by the new moon I\'ll not lose the calves. It\'s only them kites. They pick up a burning stick and they drop it to see what runs out. Ring me seven of those with thorns?',
    wait: 'Thorns out. Points out. I had a lad do it the other way and we\'d to dig him free.',
    done: 'That\'s lovely. That\'s like a row of little hats.\n\nIt\'s not that I grudge it. It wants burning. You should see what comes after, you\'ve never seen a cow so pleased. Only you do it, and then it\'s somebody else\'s go, and you sit there on your nice green and take them a cheese.\n\nIt\'s meant to go round. I\'ve got three cheeses owing.',
    goals: [use('green_shoot', 7, 'Shoots ringed', 'last_turn'), kill('brand_kite', 7, 'Brand kites slain', 'last_turn')], pay: { gear: ['chest', 'waist'] },
  },
  which_way: {
    level: 28, name: 'No Pulse', giver: 'linnea',
    text: 'Can you hold a string? Good. I\'m a cow doctor. These are cows. That\'s where it stops being my field.\n\nTen thousand, about. Sixty years ago the old grass went up, all of it, at once. They ran for the gully and it went over the top of them, and the clay baked. I came out for a week to have a look at the teeth.\n\nHere\'s what I can\'t leave alone. A herd in a fire goes every which way. It\'s soup. These aren\'t. They\'re in rows. Take a sight along the horns for me, six of them, well apart, and tell me what they were looking at.',
    wait: 'Down the left horn. Some of them still walk about. Don\'t let them get behind you, it\'s undignified.',
    done: 'South-west. South-west, a hair south, south-west. Give me the map.\n\nWater. They were facing water, they could smell it. Two miles off. There\'s a lake there, and a nice flat bank to stand on, and nothing to burn. They\'d have been all right.\n\nThey stopped, though. Something was in the way. What was there, sixty years ago? Nothing. A hay camp. Somebody\'d have had a fence.',
    goals: [use('standing_beast', 6, 'Bearings taken', 'clay_ground'), kill(['clay_ram', 'clay_drover'], 6, 'Baked beasts broken', 'clay_ground')], pay: { gear: ['head', 'shoulders'] },
  },
  one_short: {
    level: 29, name: 'One Short', giver: 'rain', after: ['carry_one', 'third_time'], minLevel: 27,
    text: 'Hold out your hands. I will count into them.\n\nHoof. Wheel. Bucket. Ear. Two strokes. Kettle. The bird. Rope. Horn. The one like a comb. Knot. Stirrup.\n\nTwelve. There are thirteen shares of the grass, and there were thirteen bones. I have said that it is twelve every spring for twenty-nine springs. They say, count again. I do not need to count again. I am Saighe.\n\nThe bones are cut from the herd that burned, so that nobody forgets why we do it. Bring me six, from the baked ones, that would do. I will hold each against the others. If one was only lost, then I can make it again. I shall know then that it was only lost.',
    wait: 'A knuckle, from the foreleg. It will be warm. They are still warm.',
    done: 'No. None of these. I could cut the mark, but I would know that I had cut it.\n\nThe thirteenth was a square. It was the hay people\'s, when they were nine tents. They said it was a door. They had not got one yet.\n\nI drew it, thirty years ago in April. It was their turn. There was a woman having a child, and she could not be moved, and she was shouting. I gave her the bone to bite on. I said, next year.\n\nAsk her what she did with it.',
    goals: [collect(['clay_ram', 'clay_drover', 'clay_bull'], 6, 'Knucklebones', 'clay_ground', 0.6)], pay: { gear: ['ring', 'trinket'] },
  },
  long_summer: {
    level: 30, name: 'It Has Not Finished', giver: 'linnea', after: ['which_way'], hard: true, group: 3, weight: 2.2,
    text: 'I\'ve found the way in. I wish I hadn\'t. There\'s a crust, and there\'s a hole in it, and warm air comes up. I let an egg down on a string. It came back up as if it had just been laid.\n\nIt\'s still going. That\'s what I\'m telling you. It\'s been sixty years, and there\'s a bit of that fire down there which has been eating one root at a time and biding its time. And they\'re all stood round it. When the bell goes, they take a step.\n\nShe was the bellcow. They followed her in. I\'d like her to be let off now. And then whatever\'s at the bottom of it. Take three, take water, and take your turn on the ash. You\'ll see what I mean.',
    wait: 'What\'s burnt can\'t burn. Stand where it\'s been. It\'s the only thing I know about fire.',
    done: 'It\'s going cold. I\'ve had my hand on this one\'s neck since morning. He was like a loaf, and now he\'s like a table.\n\nThey\'re dying, that\'s what it is. I\'ve been a cow doctor for thirty-four years and I\'ve never been so glad to lose ten thousand patients.\n\nI\'ll stop up with them tonight. It\'s not medicine. I\'ll just walk up and down.',
    goals: [kill('bellcow', 1, 'The Bellcow let off', 'clay_ground', { inside: 'buried_herd' }), kill('long_summer', 1, 'The Long Summer ended', 'clay_ground', { inside: 'buried_herd' })], pay: { gear: ['chest', 'weapon', 'legs'], rarity: 'rare' },
  },
};

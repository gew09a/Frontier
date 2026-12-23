import { collect, defend, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** One lesson for each trade. The last ones for now, so they are about the other half of it. Level 48. */
export const CLASSES: Readonly<Record<string, TaleDraft>> = {
  other_end: {
    level: 48, name: 'Not a Wall', giver: 'anselm', classId: 'warrior', after: ['hold_this'], weight: 1.2,
    text: 'Heels! Good. Now. Every sergeant you\'ve ever had has told you to be a wall. A wall\'s got one good side! I teach rope. A rope\'s no use unless it\'s got hold of something at both ends, and it doesn\'t hit back, and it\'s still there in the morning.\n\nThere\'s a line come off its post, out by the arches. Take the end, put it round your back, and stay there till I\'ve sent a lad with a new pin. Things will come and try to talk you out of it. You can hit them, of course! Only don\'t let go to do it.',
    wait: 'Round your back! Not round your wrist. Round your wrist, you only do it once.',
    done: 'The lad says you were leaning back and whistling. He also says you were bleeding, but he led with the whistling!\n\nI was on that line the first winter, two days and a night. There\'s a girl on the other end of it. I mean I knew her, I knew which window it came from. Whenever I thought of letting go, it went tight. I used to think that was me being brave. Here, take this. It\'s got a good grip.',
    goals: [defend('slack_line', [['line_vulture', 'line_vulture'], ['hauled_dead', 'hauled_dead'], ['line_vulture', 'hauled_dead'], ['hauled_dead', 'hauled_dead', 'line_vulture']], 48, 'The line held', 'arches')], pay: { gear: ['weapon', 'chest'], ilvl: 50 },
  },
  both_sides: {
    level: 48, name: 'The Other Person\'s Lines', giver: 'verity', classId: 'mage', after: ['hold_this'], weight: 1.2,
    text: 'You do fire. Or you do frost, and you tell people that fire is showy. Sit down. I was up at three, and I\'m in no mood to be impressed.\n\nHere is what they don\'t teach you in Dawnhold. A flame is one half of a conversation. You\'ve been shouting your half at people for years, and you\'ve never once waited for the answer. Go down to the Scald. Listen to three fires while they go out, and three waters. Take it down word for word. Then come and read it to me, with the lines in the right order.',
    wait: 'Word for word. Not what you would have said.',
    done: '"You never." "I always." "If you had only once." Yes. Now the water. "You always." "I never." "If you had only."\n\nDo you hear it? It\'s the same argument. They\'ve only got hold of each other\'s lines. I wrote four volumes on the difference between the two of them. You had better have this. I\'ve been using it to prop the window open.',
    goals: [collect('hearthless', 3, 'What the fire said', 'scald', 0.7), collect('scaldling', 3, 'What the water said', 'scald', 0.6)], pay: { gear: ['weapon', 'offhand'], ilvl: 50 },
  },
  across: {
    level: 48, name: 'Bet You a Supper', giver: 'linnet', classId: 'ranger', after: ['hold_this'], weight: 1.2,
    text: 'There\'s iron rings set high in the wall at the Split Temple, for lamps. I want a line through five of them. You tie a thread to the arrow and you shoot, and the thread goes through and the arrow keeps going. Any fool can hit a thing. I bet you a supper you clip one.\n\nMy mother put half the first ropes across like that, after. There wasn\'t anybody there to catch them. She shot, and she waited, and they were caught.',
    wait: 'Don\'t aim at the ring. Aim at where you want to be when it\'s through.',
    done: 'Five, and not a scratch on the iron. That\'s a supper I owe you. It\'s soup. Don\'t pull that face, there\'s a bone in it!\n\nI asked her once who caught them. She said that was a good way to spoil your aim. Sixty-one of those, before her eyes went, and after every one she\'d stand there with her head on one side, and then she\'d nod. You know. Like when somebody across a room has said thank you.',
    goals: [use('line_ring', 5, 'Lines shot through', 'split_temple')], pay: { gear: ['weapon', 'offhand'], ilvl: 50 },
  },
};

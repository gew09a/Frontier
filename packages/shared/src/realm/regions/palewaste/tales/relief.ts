import { defend, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** They were due at eight, and they were there at eight. Levels 37 to 39. */
export const RELIEF: Readonly<Record<string, TaleDraft>> = {
  due_at_eight: {
    level: 37, name: 'Due at Eight', giver: 'averil', ender: 'lantern', after: ['expected'], weight: 0.5,
    text: 'Whitefall, across the ice, northwest. They\'re the Relief. They marched in to take over the watch that night, sixty of them, at eight. And there was nobody to take over from.\n\nThey\'ve been ready ever since. Say that you\'re from me.',
    calls: 'If you haven\'t got the password, they\'ll give you theirs!',
    wait: 'It\'s two of the clock now. They\'ll know when you ought to have been there.',
    done: 'Halt! Password? You haven\'t got one. It\'s "button". Say "button". Pass, friend. You\'re four minutes late.\n\nI\'m Blue Lantern. That was the password on the day I was born. My sister\'s Turnip. It isn\'t a joke, it\'s a system.',
    goals: [see('Report to Blue Lantern')], pay: { gear: ['legs', 'feet'] },
  },
  turned_out: {
    level: 37, name: 'Who Goes There', giver: 'lantern', after: ['due_at_eight'], weight: 1.4,
    text: 'The old watch is still at the gate, southwest. Every evening they say, "Password?" And we\'ve never had that night\'s.\n\nIt\'d be chalked on the slates, one in every box. Read me five, and put some of the watch down.',
    calls: 'Do it properly! They\'ve been on since four!',
    wait: 'Knees slightly bent. You can stand for ever, with your knees slightly bent.',
    done: 'Rubbed out? All of them? Then it was to be kept quiet, that night. The password was a secret! Well, of course it is, but it isn\'t usually a secret.\n\nOne of them told me once, "You\'re late." We weren\'t, you know.',
    goals: [use('sentry_box', 5, 'Slates looked at', 'old_gate'), kill(['gate_sentry', 'court_archer'], 8, 'Old watch put down', 'old_gate')], pay: { gear: ['chest', 'hands', 'weapon'] },
  },
  all_of_them: {
    level: 38, name: 'He Is Not Supposed to Help', giver: 'thursday', ender: 'sergeant_pike', after: ['turned_out'], minLevel: 36, weight: 0.8,
    text: '"Marrow", "candlestick", "no fish". I\'ve got them all, but that night\'s. We\'d set out by then.\n\nThere\'s a sentry on the left of the gate, by himself. Get it wrong in front of him, and see how he looks.',
    calls: 'Try "candlestick"! It won\'t be that, but it\'s a nice one to say!',
    wait: 'Try "candlestick". It won\'t be that, but it\'s a nice one to say.',
    done: '"Halt," he says. You try "button". You try "marrow". He shakes his head, and he looks sorry. He isn\'t supposed to help.\n\nThen he looks straight up, and goes on looking. A flake lands on his visor. He doesn\'t wipe it off.',
    goals: [see('Be challenged, on the left')], pay: { gear: ['wrists', 'ring'] },
  },
  password: {
    level: 38, name: 'It Knew the Word', giver: 'sergeant_pike', ender: 'lantern', after: ['all_of_them'], minLevel: 36, weight: 0.7,
    text: '"Snow," you say. "Pass, friend."\n\n"It was a surprise for the lady," he says. "Whoever has the word, you open up. And it came along the road. It was only snow. It knew the word. Would you tell the Relief?"',
    calls: '"Halt," he says, out of habit, and then he waves you on.',
    wait: '"Halt," he says, out of habit, and then he waves you on with two fingers.',
    done: 'Snow. We\'ve had nine hundred years of buttons. And that\'s why they won\'t come off duty. They think it was their fault.\n\nThey did just what they\'d been told! I\'d have opened up. Right. Eight o\'clock. I\'m going to need the good belt.',
    goals: [see('Tell Blue Lantern the word')], pay: { gear: ['offhand', 'trinket'] },
  },
  officer: {
    level: 38, name: 'Somebody Who Outranks Him', giver: 'lantern', after: ['password'], minLevel: 36, weight: 1.7, hard: true,
    text: 'It works! Half of them put up their pikes. But the Officer of the Watch has put them all on a charge, and himself. "Self. Asleep at post."\n\nHe won\'t be relieved. So you\'ll have to knock him down.',
    calls: 'He salutes first! Let him! It\'s the only bit he still enjoys!',
    wait: 'He salutes first. Let him. It\'s the only bit that he still enjoys.',
    done: 'He said, "I stand relieved"? To you? That\'s the actual words. I\'ve practised it with a broom.\n\nThis is the charge sheet. He\'s put a line through each. There\'s just the one left. I don\'t suppose he could do his own. Give me that pencil.',
    goals: [kill('officer_of_watch', 1, 'The Officer of the Watch relieved', 'old_gate')], pay: { gear: ['weapon', 'chest', 'shoulders'], rarity: 'rare' },
  },
  stand_down: {
    level: 39, name: 'The Second Half', giver: 'lantern', after: ['officer'], minLevel: 36, weight: 1.6,
    text: 'We\'re going to do it right. At eight, with the drum. There\'s a bell at the gate, once for "guard on" and once for "guard off".\n\nRing it, and stand by it. The far end will think it\'s an attack.',
    calls: 'One long, two short! The other way about it means fire!',
    wait: 'One long, two short. If you do it the other way about it means fire.',
    done: 'Eight o\'clock! And all\'s well! I\'ve never said the second half. It goes up at the end.\n\nThey marched off, in step, sixty of them. There\'s just him, on the left. He\'s stopping on for a bit. He\'s never had a chance to look at it.',
    goals: [defend('gate_bell', [['gate_sentry', 'gate_sentry'], ['court_archer', 'gate_sentry'], ['gate_sentry', 'gate_sentry', 'court_archer']], 39, 'The bell rung, and stood by', 'old_gate')], pay: { gear: ['legs', 'offhand', 'back'] },
  },
  airing_them: {
    level: 39, name: 'Only Airing Them', giver: 'thursday', after: ['stand_down'], minLevel: 36, weight: 1.6,
    text: 'Three hundred and thirty thousand passwords, and as of last night nobody wants one. That lad on the left of the gate has only ever had the one.\n\nIt\'s southwest, and I don\'t hit very hard. Walk with me?',
    calls: 'I\'ll say some as we go! "Hatstand." "Rhubarb." "Not on a Sunday."',
    wait: '"Hatstand." "Rhubarb." "Not on a Sunday." That was a good year.',
    done: 'He asked if he could have "candlestick" to keep. And then he gave me one. He\'d made it up himself, in case somebody should ever ask him to choose.\n\nI never had one that was for me. No, I\'m not telling you. It\'s a password.',
    goals: [escort('thursday', 'old_gate', [['bone_buyer', 'bone_slinger'], ['table_wolf', 'table_wolf', 'table_wolf'], ['footman', 'footman']], 38, 'Old Thursday walked to the gate', 'There he is. Look at him, he has put his pike down. Good evening, son. It is only me. Now, I have got one here that I think you will like.')], pay: { gear: ['neck', 'back', 'wrists'] },
  },
};

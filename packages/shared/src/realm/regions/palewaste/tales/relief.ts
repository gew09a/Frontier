import { defend, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** They were due at eight, and they were there at eight. Levels 37 to 39. */
export const RELIEF: Readonly<Record<string, TaleDraft>> = {
  due_at_eight: {
    level: 37, name: 'Due at Eight', giver: 'averil', ender: 'lantern', after: ['expected'], weight: 0.5,
    text: 'If you\'ve got legs, use them. There\'s a village across the ice, northwest. Whitefall. They\'re the Relief.\n\nYou don\'t know what that is. It\'s the ones who come on when the others go off. They\'d marched in to take over the watch that night, sixty of them, with the drum. They were due at eight. And they were there at eight! And there was nobody to take over from.\n\nThey\'ve been ready ever since. I trained with them. You never saw such boots. Say that you\'re from me. And if they ask you for the password, and you haven\'t got one, they\'ll give you theirs. They can\'t stand to see anybody without.',
    wait: 'It\'s two of the clock now. They\'ll know when you ought to have been there.',
    done: 'Halt! Who goes there? Password?\n\nYou haven\'t got one. It\'s "button". Say "button". Pass, friend.\n\nFrom Averil? How\'s her knee? You\'re four minutes late. I don\'t mean to be rude, only somebody has to write it down.\n\nI\'m Blue Lantern. That was the password on the day that I was born. My sister\'s Turnip. It isn\'t a joke, it\'s a system. You might have been "Wet Sock".',
    goals: [see('Report to Blue Lantern')], pay: { gear: ['legs', 'feet'] },
  },
  turned_out: {
    level: 37, name: 'Who Goes There', giver: 'lantern', after: ['due_at_eight'], weight: 1.4,
    text: 'You\'ve seen the gate? Southwest of here. There\'s two towers, and there\'s sentries. They\'re the old watch. They\'re the ones that we\'ve come to relieve!\n\nI\'ve been down there every evening of my life, at eight, with a file of men. And I say, "Relief, reporting." And they say, "Halt. Password?" And I say, "Button," or whatever it is. And it isn\'t. It\'s not that night\'s.\n\nAnd then they do what you do to somebody who hasn\'t got it.\n\nIt\'d be on the slate. There\'s one in every box, the officer chalks it up. Get in there and read them for me. You\'ll have to put some of them down. Do it properly. They\'ve been on since four.',
    wait: 'Knees slightly bent. You can stand for ever, with your knees slightly bent.',
    done: 'Rubbed out. All of them? With a sleeve?\n\nThen somebody\'d told them to keep it quiet, that night. That\'s not like the officer. He used to have it called right down the wall, so that everybody could hear.\n\nSo it was a secret. The password was a secret! Well, of course it\'s a secret, but it isn\'t usually a secret.\n\nI had one of them on the ground, once. I\'d got my knee on him. And he looked up at me, and he said, "You\'re late." And I said, "We weren\'t!" We weren\'t, you know.',
    goals: [use('sentry_box', 5, 'Slates looked at', 'old_gate'), kill(['gate_sentry', 'court_archer'], 8, 'Old watch put down', 'old_gate')], pay: { gear: ['chest', 'hands', 'weapon'] },
  },
  all_of_them: {
    level: 38, name: 'He Is Not Supposed to Help', giver: 'thursday', ender: 'sergeant_pike', after: ['turned_out'], minLevel: 36, weight: 0.8,
    text: '"Marrow", "candlestick", "no fish". "Uncle\'s hat". "Seven". I\'ve got all of them, back to the first. My grandmother gave them to me when I was four, along with a boiled sweet.\n\nI haven\'t got that one. We\'d set out by then. It was given at the gate, to the ones at the gate.\n\nBut I\'ll tell you what I\'d do. There\'s a sentry stands off by himself, on the left. I\'ve been past him for sixty years. He says "Halt" like somebody who\'d be glad if you didn\'t. He\'d never tell you. He\'s not allowed. But I once told him about my wife, and he lowered the pike a bit.\n\nGo and get it wrong in front of him. See how he looks.',
    wait: 'Try "candlestick". It won\'t be that, but it\'s a nice one to say.',
    done: '"Halt," he says. "Password?"\n\nYou try "button". You try "marrow". You try "candlestick". He shakes his head at each of them, a little, and he looks sorry.\n\nHe isn\'t supposed to help. He looks to the left, along the wall. Then he looks to the right. Then he tips his head back, as far as it will go in that helmet, and looks straight up, and goes on looking.\n\nA flake comes down. It lands on his visor. He doesn\'t wipe it off.',
    goals: [see('Be challenged, on the left')], pay: { gear: ['wrists', 'ring'] },
  },
  password: {
    level: 38, name: 'It Knew the Word', giver: 'sergeant_pike', ender: 'lantern', after: ['all_of_them'], minLevel: 36, weight: 0.7,
    text: '"Snow," you say.\n\n"Pass, friend." The pike goes up. He has to do it with both hands.\n\n"It was so that they\'d let the carts in," he says. "It was a surprise for the lady. She\'d never seen any. We weren\'t to say. And they told us, whoever has the word, that\'s all right, you open up.\n\n"And it came along the road about six, and I said halt. And it didn\'t. It wasn\'t anybody. It was only snow." He thinks about it. "It knew the word. So we let it in. We let all of it in.\n\n"I thought it was so pretty," he says. "Would you tell the Relief? I\'d sooner they had it from you."',
    wait: '"Halt," he says, out of habit, and then he waves you on with two fingers.',
    done: 'Snow.\n\nIt was snow. We\'ve had nine hundred years of buttons.\n\nAnd that\'s why they won\'t come off. They think it\'s them. They\'ll have been standing there the whole time, waiting for somebody to say so.\n\nIt was the word! They did just what they\'d been told. You can\'t put a man on a charge for that. I\'d have opened up.\n\nRight. Eight o\'clock. "Snow." I\'m going to need to sit down for a minute, and then I\'m going to need the good belt.',
    goals: [see('Tell Blue Lantern the word')], pay: { gear: ['offhand', 'trinket'] },
  },
  officer: {
    level: 38, name: 'Somebody Who Outranks Him', giver: 'lantern', after: ['password'], minLevel: 36, weight: 1.7, hard: true,
    text: 'It works! I walked up there, and I said it, and half of them put up their pikes and just stood there and looked at me. And then he came out.\n\nThe Officer of the Watch. He doesn\'t care what I\'ve got. He\'s got it as well. He\'s put the whole guard on a charge, for letting something past. He\'s put himself on it. He wrote it down, I\'ve seen it. "Self. Asleep at post." He wasn\'t asleep!\n\nAnd you can\'t relieve an officer if he won\'t be. It takes somebody who outranks him. There isn\'t anybody. They\'re all at dinner.\n\nSo you\'ll have to knock him down. I\'m sorry. Be civil. When he goes back a step he\'ll want his men.',
    wait: 'He salutes first. Let him. It\'s the only bit that he still enjoys.',
    done: 'He said what? "I stand relieved"?\n\nHe said it to you?\n\nThat\'s the actual words. You say, "I relieve you," and he says that. I\'ve practised it with a broom.\n\nHe had this in his glove. It\'s the charge sheet. He\'d got every name on it, all sixty. And someone\'s been over it afterwards and put a line through them, one at a time, all the way down, and there\'s just the one left. I don\'t suppose that he could do his own.\n\nGive me that pencil.',
    goals: [kill('officer_of_watch', 1, 'The Officer of the Watch relieved', 'old_gate')], pay: { gear: ['weapon', 'chest', 'shoulders'], rarity: 'rare' },
  },
  stand_down: {
    level: 39, name: 'The Second Half', giver: 'lantern', after: ['officer'], minLevel: 36, weight: 1.6,
    text: 'We\'re going to do it right. At eight, with the drum. I\'ve got the belt on.\n\nThere\'s a bell at the gate. It\'s rung twice a day, once for "guard on" and once for "guard off". Well, it\'s been rung the once. That\'s half. You can\'t leave a thing like that, it\'s like a boot in the air.\n\nOnly it\'s loud. There\'s some at the far end who\'ve not heard about it, and they\'ll come running, and they\'ll think that it\'s an attack. You ring it. Then stand by it, and hold on till they\'ve had time to count.\n\nIt\'s one long and two short. If anybody says "halt" to you, tell them, "Not any more."',
    wait: 'One long, two short. If you do it the other way about it means fire.',
    done: 'Eight o\'clock! And all\'s well!\n\nI\'ve never said the second half. You can\'t, you see, not until you\'ve been relieved. I didn\'t know what it\'d be like. It goes up at the end.\n\nThey marched off. In step! Down the road, sixty of them, and at the bend you couldn\'t see them any more, it wasn\'t that they\'d gone, it was only that the snow was the same colour.\n\nThere\'s just him, on the left. He asked if he might stop on for a bit. He says that he\'s never had a chance to look at it.',
    goals: [defend('gate_bell', [['gate_sentry', 'gate_sentry'], ['court_archer', 'gate_sentry'], ['gate_sentry', 'gate_sentry', 'court_archer']], 39, 'The bell rung, and stood by', 'old_gate')], pay: { gear: ['legs', 'offhand', 'back'] },
  },
  airing_them: {
    level: 39, name: 'Only Airing Them', giver: 'thursday', after: ['stand_down'], minLevel: 36, weight: 1.6,
    text: 'I\'ve three hundred and thirty thousand passwords in here, and as of last night nobody wants one. You\'ve no idea of the noise.\n\nThere\'s one still at the gate, on the left. He said that he\'d stop on. I\'ve been going past that lad for sixty years, and he\'s never been able to say anything to me but "Halt".\n\nI\'d like to go down there and give them to him. He might be glad of a few. He\'s only ever had the one.\n\nIt\'s a fair step for me, southwest, and there\'s things about, and I don\'t hit very hard. Would you walk with me? I\'ll say some as we go. You needn\'t answer.',
    wait: '"Hatstand." "Rhubarb." "Not on a Sunday." That was a good year.',
    done: 'He\'d like "candlestick". He asked if he could have it to keep. I said, it\'s yours, son, I\'ve another one very like it.\n\nAnd then he gave me one. He\'d made it up himself. He\'d stood there all that while with it ready, in case somebody should ever ask him to choose.\n\nI\'ve got to go and lie down. I\'ve had three hundred and thirty thousand of them, and I never had one that was for me.\n\nNo, I\'m not going to tell you what it is. It\'s a password.',
    goals: [escort('thursday', 'old_gate', [['bone_buyer', 'bone_slinger'], ['table_wolf', 'table_wolf', 'table_wolf'], ['footman', 'footman']], 38, 'Old Thursday walked to the gate', 'There he is. Look at him, he has put his pike down. Good evening, son. It is only me. Now, I have got one here that I think you will like.')], pay: { gear: ['neck', 'back', 'wrists'] },
  },
};

import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Highmarch, and to whom. The feud has an umpire, a score and rules, and the Host has never heard
 * of any of them. Bodil opens a third column. Levels 21 to 26.
 */
export const THIRD: Readonly<Record<string, TaleDraft>> = {
  third_column: {
    level: 25, name: 'A Third Column', giver: 'bodil', after: ['quorum'], minLevel: 23, weight: 0.8,
    text: 'These grey ones broke all my rules on a Tuesday, before dinner. I blew the whistle. They looked at the whistle.\n\nSo I\'ve ruled a third column. I want both chiefs\' thumbs to it. They\'ll not like the "we".',
    calls: 'Morrit first, then Ulla! The other way round, neither of them\'ll sign!',
    wait: 'Morrit first. Then Ulla. If you do it the other way round, neither of them\'ll sign.',
    done: 'Two thumbs, on one bit of paper. They\'ve not touched, have they? No. There\'s a good inch. I\'ll not push it.\n\nVarrick, two hundred and fourteen. Tolm, two hundred and thirteen. Host, twelve.',
    goals: [[ask('morrit', 'Morrit\'s thumb', 'Against WHO? Them? I\'ve been against them since breakfast! Give it here! Where\'s Ulla going to put hers? Below? BELOW mine? Ha! Where do I press?'), ask('ulla', 'Ulla\'s thumb', 'She\'s signed. I can see that she\'s signed, she\'s gone through the paper. And I\'m to go underneath. I\'m not upset. There. I\'ve done it a bit bigger.')], [see('Back to the Umpire')]], pay: { goods: { stew: 3, potion: 3 } },
  },
  headcount: {
    level: 22, name: 'Stand Still, I\'m Counting', giver: 'morrit', after: ['umpire'], minLevel: 20, weight: 1.6, hard: true,
    text: 'They\'ve put a fort on my doorstep! Fort Headcount! "Would everybody stand still, please." And we did! I was number nineteen. I\'m the chief!\n\nI\'ve said on the table that it\'s coming down.',
    calls: 'Bring me the board! I want to see who was number ONE!',
    wait: 'Bring me the board! With the numbers on! I want to see who was number ONE!',
    done: 'HA! They heard that in Galehold! Now, who did they start with? It\'s the dog. And Duchess\'s calf is number two.\n\nWell. I don\'t mind being nineteen, then. That\'s a very fair order.',
    goals: [hold('fort_headcount', 'Fort Headcount taken')], pay: { gear: ['weapon', 'chest', 'offhand'], rarity: 'rare' },
  },
  borrowed_fire: {
    level: 21, name: 'That\'s Not Our Beacon', giver: 'hask', after: ['umpire', 'other_half'], minLevel: 19, weight: 1.2,
    text: 'There\'s a beacon on the west road, at Marchgate. I was over the wall in my shirt! It was four men and a basket. "All\'s well." Every hour!\n\nA beacon\'s a promise. Tell them that. Then put it out.',
    calls: 'Say it to their faces first! And then do THAT!',
    wait: 'Say it to their faces first! What you\'re going to do! And then do THAT!',
    done: 'I slept till ten! I thought I\'d died. And there was a real one on Friday. A Tolm lad was drying his socks. We were over there in no time, forty of us. They gave us soup.\n\nI didn\'t know what to do with my axe.',
    goals: [hold('marchgate_beacon', 'The Marchgate Beacon put out')], pay: { gear: ['wrists', 'head', 'back'] },
  },
  cold_ear: {
    level: 21, name: 'It Was Me That Sneezed', giver: 'tobber', after: ['fourth_man', 'umpire'], minLevel: 19, weight: 1.2,
    text: 'They\'ve a post on that hill behind me, the Cold Ear. They lie with an ear to the ground.\n\nAnd I\'m in the ground. I sneezed on Wednesday, and they dug up Alf. Clear them off?',
    calls: 'Tread heavy! Give them something to listen to!',
    wait: 'Tread heavy, when you go. It\'ll give them something to listen to.',
    done: 'Hear that? That\'s my knee. I\'ve been saving that. We all had a stretch, the whole row, crack, crack, crack.\n\nAlf\'s back in. He says he quite liked it out there. He saw a hare.',
    goals: [hold('cold_ear', 'The Cold Ear cleared')], pay: { gear: ['feet', 'waist', 'ring'] },
  },
  saplings: {
    level: 23, name: 'Next Year\'s Props', giver: 'agna', after: ['what_they_bought'], minLevel: 21, weight: 1.3,
    text: 'Props come from Norrin\'s Wood. Forty years old. We cut six a month, and we plant twelve. The Host\'s got a yard there, cutting the ones we planted. For burning.\n\nI need it stopped.',
    calls: 'Count what\'s still standing! Not what\'s down!',
    wait: 'Count what\'s still standing. Not what\'s down. What\'s standing.',
    done: 'Three hundred and four. That\'s something. A great lump of a Varrick came over with a spade, and asked how long till they\'re ready.\n\nI said, "Forty years." He said, "I\'d better get on, then."',
    goals: [hold('sapling_yard', 'The Sapling Yard shut')], pay: { gear: ['hands', 'legs', 'shoulders'] },
  },
  friendly: {
    level: 23, name: 'He Used My Smile', giver: 'lisbet', after: ['good_excuse'], minLevel: 21, weight: 1.2,
    text: 'They\'ve put a bar on the drovers\' road. The man says, "Welcome, friend! Shall we say a cow?" Somebody\'s taught them our patter.\n\nI never knew what it looked like from the front. Lift it, would you?',
    calls: 'Don\'t smile back! That\'s how it starts!',
    wait: 'Don\'t smile back. That\'s how it starts.',
    done: 'I took our own pole down as well. It\'s made a very nice bench. A drover stood there for ten minutes, looking for the catch.\n\nI didn\'t smile. I thought it might frighten him. I waved, a bit.',
    goals: [hold('drovers_bar', 'The Drovers\' Bar lifted')], pay: { gear: ['neck', 'offhand', 'wrists'] },
  },
  exactly: {
    level: 23, name: 'What They Wrote', giver: 'uhl', after: ['was_there'], minLevel: 21, weight: 1.5, hard: true,
    text: 'There is a fort by the bog, to the south. They have a writer. He wrote, "The bridge was destroyed by bandits." It was them. I was there.\n\nSomebody will read it. Take the fort.',
    calls: 'It is not a good fort. The north wall has sunk by a hand.',
    wait: 'It is Bogside Fort. It is to the south. It is not a good fort. The north wall has sunk by a hand.',
    done: 'I have the book. I crossed out "bandits", and I wrote "us". It takes up the page.\n\nA woman came, with her arm in a cloth. She asked me to put in that she had been carrying a goose. It is in now.',
    goals: [hold('bogside_fort', 'Bogside Fort taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  picket: {
    level: 23, name: 'Nobody Goes Home', giver: 'jonna', after: ['what_they_bought'], minLevel: 21, weight: 1.2,
    text: 'South end of the valley, the Lower Picket. They stop anybody who\'s leaving. It\'s not a toll. You can\'t pay.\n\nMy sister\'s girl was off to be married. She\'s been sat in my kitchen for a fortnight.',
    calls: 'She\'s still got it on! It wants a wash!',
    wait: 'She\'s still got the dress on. She says that if she takes it off it\'s bad luck. It wants a wash.',
    done: 'She went through at six this morning. She didn\'t stop to wave.\n\nI\'ve never been further than Stanmoor. But I walked down after my shift, and I went out about ten paces. And then I came home again. That was nice.',
    goals: [hold('lower_picket', 'The Lower Picket broken up')], pay: { gear: ['feet', 'back', 'ring'] },
  },
  long_drop: {
    level: 25, name: 'It Went Through the Chapel', giver: 'rolf', after: ['held_door'], minLevel: 23, weight: 1.4,
    text: 'They\'ve got a slide for timber, the Long Slide. At the bottom there used to be a chapel. You\'d touch the step, before you went down the mine.\n\nThere wasn\'t anybody in it. I\'d only just left. Stop it.',
    calls: 'Cross it quickly! If you hear it, it\'s too late!',
    wait: 'Cross it quickly. Don\'t look up. If you hear it, it\'s too late, so there\'s no use in listening.',
    done: 'We found the step, forty yards off, under all that. There wasn\'t a mark on it. So there isn\'t a chapel, there\'s just a step, in a field.\n\nEverybody put their hand on it this morning. I did mine twice. One was for the helmet.',
    goals: [hold('long_slide', 'The Long Slide stopped')], pay: { gear: ['head', 'legs', 'chest'] },
  },
  wedge: {
    level: 24, name: 'He Taught Them That', giver: 'agna', after: ['saplings'], minLevel: 22, weight: 1.4,
    text: 'They\'ve a yard at Wedge and Maul, east. They\'re splitting trunks our way, with three wedges. Nobody knows that but us and my uncle Stein.\n\nSo he\'s sold it, or he\'s in there. Shut it and tell me.',
    calls: 'He whistles through his teeth! If he\'s whistling, he\'s all right!',
    wait: 'He whistles through his teeth. There\'s a gap. If he\'s whistling, he\'s all right.',
    done: 'Chained to the block. He\'d turned the wrong wedge on every one, he says. Nine hundred beams, and they\'ll all go in the first damp winter.\n\nI said, "I thought you\'d sold us." He said, "I\'d have thought it, too." He\'s had his tea.',
    goals: [hold('wedge_and_maul', 'The yard at Wedge and Maul shut')], pay: { gear: ['shoulders', 'waist', 'offhand'] },
  },
  goatless: {
    level: 25, name: 'The Umpire\'s Goat', giver: 'bodil', after: ['third_column'], minLevel: 23, weight: 1.4,
    text: 'My goat\'s an official. And the Host\'s taken her. They\'ve eaten every goat to the east, and they call it Goatless Camp. They think it\'s funny.\n\nForty years I\'ve been fair. Break it up.',
    calls: 'I\'d take it kindly if you didn\'t mention that I said so!',
    wait: 'She\'ll be the one that\'s looking at them as if they were offside.',
    done: 'She walked in by herself, with a tent peg on a rope, and got straight up on the stone. She\'s eaten the Host\'s score.\n\nI\'ve added a rule. "The goat is not to be eaten." Both sides signed it at once.',
    goals: [hold('goatless_camp', 'Goatless Camp broken up')], pay: { gear: ['chest', 'hands', 'neck'] },
  },
  pinefoot: {
    level: 25, name: 'In Our Colours', giver: 'esk', after: ['third_column'], minLevel: 23, weight: 1.4,
    text: 'The Host\'s got a camp up north, Pinefoot. They put on our blue and burn a Varrick barn. And I shouted at Brannick across the ford, and he didn\'t shout back.\n\nI want that camp burnt.',
    calls: 'Look at the belts! They tie them on the right, the great puddings!',
    wait: 'Look at the knots, on the belts. We tie ours on the left. They\'ve all got it on the right, the great puddings.',
    done: 'I held it up at the ford. I said, "Look at the knots, you turnip!" He looked for ages. Then he said, "I\'ve seen better knots on a pig."\n\nOh, I could have kissed him. I didn\'t! I had to put my head in the trough.',
    goals: [hold('pinefoot_camp', 'Pinefoot Camp burnt')], pay: { gear: ['legs', 'back', 'ring'] },
  },
  iron_byre: {
    level: 26, name: 'Ours', giver: 'ulla', after: ['headcount', 'exactly', 'pinefoot'], minLevel: 24, weight: 2.2, hard: true, group: 3,
    text: 'The Iron Byre, a mile from my door. Four hundred cattle, walled up for the army. Nine of them I know by sight. They\'re all we\'ve got in common with the Varricks.\n\nMorrit\'s sent word. She says, "Shall we?"',
    calls: 'She\'ll come from the south, and I from the north! You go in the middle!',
    wait: 'She\'ll come from the south, and I\'ll come from the north. We shan\'t speak. You\'ll have to go in the middle.',
    done: 'Nine, with Duchess at the front, as if she\'d been to church. And there was Morrit on one side, and me on the other, and they\'d never been asked.\n\nThey\'ve gone in the Ring. Bodil didn\'t know which column. She\'s written "ours".',
    goals: [hold('iron_byre', 'The Iron Byre taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 27 },
  },
};

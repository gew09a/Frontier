import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Highmarch, and to whom. The feud has an umpire, a score and rules, and the Host has never heard
 * of any of them. Bodil opens a third column. Levels 21 to 26.
 */
export const THIRD: Readonly<Record<string, TaleDraft>> = {
  third_column: {
    level: 22, name: 'A Third Column', giver: 'bodil', after: ['umpire'], minLevel: 20, weight: 0.8,
    text: 'Rule one, no edges. Rule two, no calves. Rule three, nobody after a funeral. Forty years I\'ve umpired this, and there\'s not a one of them that hasn\'t been broken and paid for.\n\nThese grey ones broke all three on a Tuesday. Before dinner. I went up and I blew the whistle. They looked at the whistle.\n\nWell, I can\'t have people playing who aren\'t on the board. So I\'ve ruled a third column. Twelve points they\'ve got. A point for every wall. And I want both chiefs to put a thumb to it, that this is a side, and that we\'re all against it. They\'ll not like the "we".',
    wait: 'Morrit first. Then Ulla. If you do it the other way round, neither of them\'ll sign.',
    done: 'Two thumbs, on one bit of paper. They\'ve not touched, have they? No. There\'s a good inch.\n\nThat\'ll do. I\'ll not push it.\n\nVarrick, two hundred and fourteen. Tolm, two hundred and thirteen. Host, twelve. It\'s the first new chalk on that stone since I was a girl.',
    goals: [[ask('morrit', 'Morrit\'s thumb', 'Against WHO? Them? I\'ve been against them since breakfast! Give it here! Where\'s Ulla going to put hers? Below? BELOW mine? Ha! Where do I press?'), ask('ulla', 'Ulla\'s thumb', 'She\'s signed. I can see that she\'s signed, she\'s gone through the paper. And I\'m to go underneath. I\'m not upset. There. I\'ve done it a bit bigger.')], [see('Back to the Umpire')]], pay: { goods: { stew: 3, potion: 3 } },
  },
  headcount: {
    level: 22, name: 'Stand Still, I\'m Counting', giver: 'morrit', after: ['third_column'], minLevel: 20, weight: 1.6, hard: true,
    text: 'Sit! Are you sitting? No, get up, we haven\'t time!\n\nThey\'ve put a fort on my doorstep! Two hundred paces! Fort Headcount! And a little fellow comes out of it with a board, and he says, "Would everybody stand still, please, I\'m counting." And they DID! Forty Varricks! We\'ve never stood still for anybody! I was so surprised that I stood still myself!\n\nI was number nineteen. NINETEEN! I\'m the chief!\n\nI\'ve stood on the table, and I\'ve said it, so it\'s owed. That fort\'s coming down. I\'d do it with my own hands, only I\'ve gone and said that you would.',
    wait: 'Bring me the board! With the numbers on! I want to see who was number ONE!',
    done: 'HA! Did you hear that go? They heard that in Galehold! I hope that they heard it in Galehold!\n\nGive me that board. Nineteen, that\'s me. Who\'s one? Who did they start with?\n\nIt\'s the dog.\n\nIt\'s DUCHESS\'S CALF, is number two. Well! I don\'t mind being nineteen, then. That\'s a very fair order. I\'ve known worse.',
    goals: [hold('fort_headcount', 'Fort Headcount taken')], pay: { gear: ['weapon', 'chest', 'offhand'], rarity: 'rare' },
  },
  borrowed_fire: {
    level: 21, name: 'That\'s Not Our Beacon', giver: 'hask', after: ['umpire'], minLevel: 19, weight: 1.2,
    text: 'There\'s a beacon on the west road! Marchgate! I saw it last night, and I thought, that\'s the Tolms, that\'s a raid, and I was over the wall in my shirt. I was HALFWAY there!\n\nThere weren\'t any Tolms. It was four men and a basket. They light it for each other. "All\'s well." Every hour. And I\'m lying there, and every hour I\'m out of bed!\n\nI\'m sixty-six. I can\'t be called out by people who don\'t mean it. A beacon\'s a promise. You light it, and somebody gets hurt. Tell them that. Then put it out.',
    wait: 'Say it to their faces first! What you\'re going to do! And then do THAT!',
    done: 'I slept. I slept right through! I woke up at ten, and I thought that I\'d died.\n\nAnd there was a real one, on Friday. Did you see? One of the Tolm lads lit theirs, by mistake, he was drying his socks. We were all over there in no time! Forty of us! And nobody was hurt at all. They gave us soup.\n\nIt was a lovely night. I didn\'t know what to do with my axe.',
    goals: [hold('marchgate_beacon', 'The Marchgate Beacon put out')], pay: { gear: ['wrists', 'head', 'back'] },
  },
  cold_ear: {
    level: 21, name: 'It Was Me That Sneezed', giver: 'tobber', after: ['fourth_man'], minLevel: 19, weight: 1.2,
    text: 'You wouldn\'t have a cushion? No.\n\nThere\'s some of them up on that hill, behind me. The Cold Ear. They\'ve got it there for listening. They lie on the ground with an ear to it, they do, to hear if anybody\'s coming.\n\nAnd I\'m in the ground. So\'s the lad next to me. We\'re just underneath. And you can\'t turn over! You can\'t do anything! I sneezed, on Wednesday, and there was forty men out here with lanterns until it got light. They dug up Alf.\n\nI know I\'m only the fourth man who fell. But I\'d like to have a scratch.',
    wait: 'Tread heavy, when you go. It\'ll give them something to listen to.',
    done: 'Oh, that\'s better. Hear that? That\'s my knee. I\'ve been saving that.\n\nWe all had a stretch. The whole row of us. It went right along, crack, crack, crack, like somebody walking on nuts.\n\nAlf\'s back in. He says that he quite liked it out there. He saw a hare.',
    goals: [hold('cold_ear', 'The Cold Ear cleared')], pay: { gear: ['feet', 'waist', 'ring'] },
  },
  saplings: {
    level: 22, name: 'Next Year\'s Props', giver: 'agna', minLevel: 20, weight: 1.3,
    text: 'Props come from Norrin\'s Wood. Forty years old. We cut six a month, and we plant twelve.\n\nThey\'ve got a yard there now. Sapling Yard. They\'re cutting the ones we planted. They\'re this thick. You can\'t hold a roof up with that. I went and told them. "It\'ll not bear," I said. "It\'s not for bearing," he said, "it\'s for burning."\n\nEleven people are under Number Seven at this moment, sat eating their dinner, under a prop that my mother planted.\n\nI don\'t need it explained to anybody. I just need it stopped.',
    wait: 'Count what\'s still standing. Not what\'s down. What\'s standing.',
    done: 'Three hundred and four. All right. That\'s something.\n\nI\'ve had the shift out, putting in. All of them. And there\'s this great lump of a Varrick come over the hill, with a spade, and he said, "Is it true they\'re for holding up a roof?" I said that it was. He said, "How long till they\'re ready?"\n\nI said, "Forty years." He said, "I\'d better get on, then."',
    goals: [hold('sapling_yard', 'The Sapling Yard shut')], pay: { gear: ['hands', 'legs', 'shoulders'] },
  },
  friendly: {
    level: 23, name: 'He Used My Smile', giver: 'lisbet', minLevel: 21, weight: 1.2,
    text: 'I\'ll be plain with you. I\'m practising.\n\nThey\'ve a bar on the drovers\' road. The Drovers\' Bar. Well, we\'d one, for a hundred years. It\'s how the Ledders got to be Ledders. You put a pole across, and you smile.\n\nI went up there to see how they do it. And there\'s this man, and he said, "Welcome, friend! It\'s nothing personal! Shall we say a cow?" It was my grandfather. It was him to the life. He\'d got the hands and everything. Somebody\'s been teaching them our patter.\n\nI went cold all over. I never knew what it looked like from the front.',
    wait: 'Don\'t smile back. That\'s how it starts.',
    done: 'It\'s gone. I took our own pole down as well, while I was about it. It\'s in the yard. It\'s made a very nice bench.\n\nA drover came by. I said, "It\'s free." He said, "What\'s the catch?" I said, "There isn\'t one," and he stood there for a good ten minutes, looking for it.\n\nI didn\'t smile. I thought that it might frighten him. I waved, a bit.',
    goals: [hold('drovers_bar', 'The Drovers\' Bar lifted')], pay: { gear: ['neck', 'offhand', 'wrists'] },
  },
  exactly: {
    level: 23, name: 'What They Wrote', giver: 'uhl', after: ['was_there'], minLevel: 21, weight: 1.5, hard: true,
    text: 'There is a fort by the bog. There are sixty-one men in it. They have a writer. He writes down what they did.\n\nI can read. I went and I read it over his shoulder. He did not notice. He was cold. It said, "The bridge was destroyed by bandits." It was not bandits. It was them. It was on a Monday. I was there. It said, "No one was hurt." There was a woman. It was her arm.\n\nIt is not that they did it. Things are done. It is that somebody will read it. They will think that that is what happened. I have thrown a rock. I would like you to do more than that.',
    wait: 'It is Bogside Fort. It is to the south. It is not a good fort. The north wall has sunk by a hand.',
    done: 'It is down. I went and I sat in the place where it was.\n\nI have the book. I have gone through it. I crossed out "bandits", and I wrote "us". I did that eleven times. My hand is large. It takes up the page.\n\nI have put it in the wall, with the others. The woman came. She asked me to put in that she had been carrying a goose. I had not known about the goose. It is in now.',
    goals: [hold('bogside_fort', 'Bogside Fort taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  picket: {
    level: 23, name: 'Nobody Goes Home', giver: 'jonna', minLevel: 21, weight: 1.2,
    text: 'South end of the valley. Lower Picket. They stop anybody who\'s leaving.\n\nIt\'s not a toll. You can\'t pay. They just say, "Where are you going?" and whatever it is, it\'s the wrong answer. My sister\'s girl was off to be married, down in the downs. She\'d got the dress on. She\'s been sat in the kitchen for a fortnight.\n\nWe\'re miners. We don\'t mind a wall with a hole in it. It\'s when somebody comes and stops up the hole.',
    wait: 'She\'s still got the dress on. She says that if she takes it off it\'s bad luck. It wants a wash.',
    done: 'She went through at six this morning. She didn\'t stop to wave.\n\nIt\'s opened. That\'s all I wanted. I don\'t want to go anywhere. I\'ve never been further than Stanmoor.\n\nBut I walked down there after my shift, and I stood in the gap, and I went out about ten paces. And then I came home again. That was nice.',
    goals: [hold('lower_picket', 'The Lower Picket broken up')], pay: { gear: ['feet', 'back', 'ring'] },
  },
  long_drop: {
    level: 25, name: 'It Went Through the Chapel', giver: 'rolf', minLevel: 23, weight: 1.4,
    text: 'You haven\'t seen a helmet? No. All right.\n\nThey\'ve got a slide. For timber. The Long Slide, it\'s half a mile. They cut them at the top, and they let go. And they come down like, I can\'t do it, you\'d have to hear it. And whatever\'s at the bottom.\n\nIt used to be a chapel. It was only a little one. It was for miners, for before you went down. You\'d put your hand on the step.\n\nThere wasn\'t anybody in it. I keep saying that to people. I\'d been in it ten minutes before. I\'d gone back for my helmet.',
    wait: 'Cross it quickly. Don\'t look up. If you hear it, it\'s too late, so there\'s no use in listening.',
    done: 'It\'s stopped. I\'ve been stood at the bottom. It\'s a funny feeling, standing there.\n\nWe found the step. It was forty yards off, under all that. It hadn\'t got a mark on it.\n\nWe\'ve put it back. There isn\'t a chapel, there\'s just a step, in a field. But you can put your hand on it. Everybody did, this morning. I did mine twice. One was for the helmet.',
    goals: [hold('long_slide', 'The Long Slide stopped')], pay: { gear: ['head', 'legs', 'chest'] },
  },
  wedge: {
    level: 24, name: 'He Taught Them That', giver: 'agna', after: ['saplings'], minLevel: 22, weight: 1.4,
    text: 'Wedge and Maul. It\'s another of their yards. East, past the shaft head.\n\nThere\'s a way that you split a trunk so it\'ll never warp. Three wedges, and you turn the second. My uncle Stein worked that out. There\'s nobody knows it but us.\n\nThey\'re doing it. I found an offcut in the stream. Three wedges, and the second one turned.\n\nHe\'s not been home since the first frost. We\'d thought that it was a fall. I\'d got as far as doing the board for him. So either he\'s sold it to them, or he\'s in there. I\'d like to know which board I\'m carving.',
    wait: 'He whistles through his teeth. There\'s a gap. If he\'s whistling, he\'s all right.',
    done: 'He was chained to the block. He\'d turned the wrong wedge on every one of them, he says. Nine hundred beams. They\'ll all go in the first damp winter, wherever it is that they\'ve sent them.\n\nI said, "I thought that you\'d sold us." He said, "I know you did. I\'d have thought it, too."\n\nHe\'s had his tea. He\'s whistling. I\'ve burnt the board.',
    goals: [hold('wedge_and_maul', 'The yard at Wedge and Maul shut')], pay: { gear: ['shoulders', 'waist', 'offhand'] },
  },
  goatless: {
    level: 25, name: 'The Umpire\'s Goat', giver: 'bodil', after: ['third_column'], minLevel: 23, weight: 1.4,
    text: 'You know I\'ve a goat. She\'s on the score stone. She\'s up there because of a disputed point, in my mother\'s time. She\'s a sort of an official.\n\nShe\'s been taken. Not by a side! I\'d know what to do about that, that\'s four points and an apology. It was them. They\'ve a camp, far over to the east. They\'ve eaten every goat on that side of the hill, and they call it Goatless Camp. They think that it\'s funny.\n\nI\'ve been fair for forty years. I\'ve never once wanted anybody to lose. I find that I do. I\'d take it kindly if you didn\'t mention it.',
    wait: 'She\'ll be the one that\'s looking at them as if they were offside.',
    done: 'She walked in here by herself, with a tent peg on a rope, and got straight up on the stone. She\'s eaten the Host\'s score.\n\nI\'m not going to write it in again. She\'s an official.\n\nI\'ve added a rule. It\'s number twenty. "The goat is not to be eaten." Both sides signed it at once. They didn\'t even read it.',
    goals: [hold('goatless_camp', 'Goatless Camp broken up')], pay: { gear: ['chest', 'hands', 'neck'] },
  },
  pinefoot: {
    level: 25, name: 'In Our Colours', giver: 'esk', after: ['third_column'], minLevel: 23, weight: 1.4,
    text: 'That\'s a dreadful coat. I only say it because I\'ve got to say something horrible to somebody, and Brannick\'s not here.\n\nThey\'ve got a camp in the pines, up north, Pinefoot. They\'ve cloth there. Blue and green. They put on ours, and they go and burn a Varrick barn. Then they put on theirs, and they come and burn one of ours. We\'ve been raiding each other like mad since summer!\n\nAnd I shouted something across the ford to him last week. And he didn\'t shout back. He just looked at me. He\'d lost his byre. He really thought it was us.\n\nI want that camp burnt. I want it back to how it was. I had such a good one ready for him.',
    wait: 'Look at the knots, on the belts. We tie ours on the left. They\'ve all got it on the right, the great puddings.',
    done: 'You found it? All that cloth? I took a piece down to the ford. I held it up. I said, "Look at the knots, you turnip!"\n\nHe looked at it for ages. And he went red. And then he said, "I\'ve seen better knots on a pig."\n\nOh, I could have kissed him. I didn\'t! I said that he\'d know, about pigs. I came home and I had to put my head in the trough.',
    goals: [hold('pinefoot_camp', 'Pinefoot Camp burnt')], pay: { gear: ['legs', 'back', 'ring'] },
  },
  iron_byre: {
    level: 26, name: 'Ours', giver: 'ulla', after: ['headcount', 'exactly', 'pinefoot'], minLevel: 24, weight: 2.2, hard: true, group: 3,
    text: 'I\'m not upset. I want that understood. I\'ve been looking at it through the telescope for three years, and I\'m perfectly calm.\n\nIt\'s the Iron Byre. It\'s a mile from my door. They\'ve four hundred head of cattle in it, walled up, for the army. And there\'s nine of them that I know by sight. They\'re the same nine, they\'ve always been the same nine. We take them off the Varricks, and they take them off us. It\'s the only thing that we\'ve got in common.\n\nIt\'s got a thing on the gate made of rock. It opened the pass, they say. Morrit\'s sent word. She says, "Shall we?" She\'s never in her life said "we".',
    wait: 'She\'ll come from the south, and I\'ll come from the north. We shan\'t speak. You\'ll have to go in the middle.',
    done: 'Nine. They came out in a line, with Duchess at the front, as if she\'d been to church.\n\nAnd they got to the fork, and there was Morrit on the one side, and me on the other. And they stopped. They didn\'t know which way to go. They\'ve never been asked.\n\nShe said, "You have them this week." I said, "No, you." It got quite heated. They\'ve gone in the ring, in the end. Bodil\'s got a point down on the stone. She didn\'t know which column. She\'s written "ours".',
    goals: [hold('iron_byre', 'The Iron Byre taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 27 },
  },
};

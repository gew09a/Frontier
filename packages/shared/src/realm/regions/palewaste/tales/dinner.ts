import { defend, explore, find, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who is late, who will not stop talking, and who gets up first. Levels 38 to 42. */
export const DINNER: Readonly<Record<string, TaleDraft>> = {
  they_keep_stopping: {
    level: 40, name: 'They Keep Stopping', giver: 'hanneke', after: ['other_way_about'], minLevel: 38, weight: 1.5,
    text: 'I track for a living. I\'ve got forty noses. And there\'s one track out there that I don\'t take people to see.\n\nIt\'s southeast, on the Cold Miles. There\'s a coach on its side, and one set of prints goes off from it, a dancing shoe. And they go ten steps, and stop. And the toes turn round. And then it\'s ten more. I thought, she\'s lost. And then I thought, no. If you\'re lost you go in a ring.\n\nIt\'s fresh. It\'s fresh every morning. The dogs won\'t follow it, they lie down and put their chins on it.\n\nLook in the coach. And southwest of here, off the road, I\'ve seen somebody standing. Go up to her quietly.',
    wait: 'Lady\'s been lying in the door since you left. She\'s not my dog\'s name for nothing.',
    done: 'She\'d stopped to look at it?\n\nShe\'d never seen any. That\'s all that it was? She got out to look at the snow, and she thought that they wouldn\'t start without her.\n\nAnd they didn\'t.\n\nI\'ve had it wrong for thirty years. She was the only one of the whole lot who was having a nice time.\n\nAnd you told her that there\'s a light on? Which way did she go? No, don\'t point. Button\'s up. They\'re all up. Would you look at that, they\'re all looking the same way.',
    goals: [use('coach_door', 1, 'The coach climbed into', 'cold_miles'), find('hermit_1', 'Somebody looking at the snow')], pay: { gear: ['feet', 'back', 'ring'] },
  },
  pray_silence: {
    level: 42, name: 'Pray Silence', giver: 'grace', after: ['enough'], minLevel: 40, weight: 2, hard: true, group: 2,
    text: 'He\'s written it! And Wick says that there\'s whispering, down there. There\'s chairs being looked at.\n\nAnd there\'s one who won\'t have it. You\'ll have heard him, on the roof. He\'s the Toastmaster. He\'s got a speech. He\'d only got as far as "My lords", nine hundred years ago, and somebody said, "Not yet, she isn\'t here," and he\'s been holding the rest of it in ever since. And one can\'t sit while somebody\'s speaking! If he once gets started they\'ll have to stand there till the end of the world.\n\nTake a friend. When he draws himself up and fills his chest, stop him. I don\'t care how. I\'ve wanted to do it at every wedding I ever went to.',
    wait: 'It\'s in eleven parts. I found the notes. There\'s a joke in part nine, and it isn\'t one.',
    done: 'You stopped him in the middle of a word? Which word?\n\n"Unaccustomed."\n\nI shouldn\'t laugh. He was so ready. He\'d have been told that it was the most important thing in the whole evening, he\'d have done it in front of the glass. Nobody ever said to him, "It\'s only so that people know when to stop chewing."\n\nI\'ve put the notes with the other papers. I\'ll read them to him some time. All eleven parts. I\'ll say it slowly.',
    goals: [kill('toastmaster', 1, 'The Toastmaster interrupted', 'skylights')], pay: { gear: ['weapon', 'head', 'neck'], rarity: 'rare' },
  },
  the_sweet: {
    level: 42, name: 'Back Soon', giver: 'tansy', after: ['enough', 'with_the_aunts', 'first_evening'], minLevel: 40, weight: 1.8,
    text: 'I\'ve got it. That\'s the glass bowl, that\'s the big spoon. That\'s the apples, cut like a fan. That\'s the honey, it\'s to go on last. And that\'s the first evening\'s, that Sill sent over, in a box with straw in, and I opened the lid, and I heard it.\n\nIt won\'t keep. It\'s got to go down now. Not by the kitchen chimney, that\'s for bread. There\'s the great one, on top of the hall, east.\n\nThey\'ll try to stop you, it\'s not on the list any more, it\'s been so long. Let it down slow, and stand there till it\'s landed.\n\nAnd say it. When you let go of the rope. Go on. Say it\'s Backsoon.',
    wait: 'I can\'t sit down. I\'ve been to the door eleven times. I keep saying it, to see how it sounds from the outside.',
    done: 'Is it down?\n\nAnd they moved back? All along the table? To make room?\n\nShe\'d only popped out. That\'s all it ever was, she\'d got her sleeves rolled up, she\'d left the tap running. And every one of us since has gone about feeling as if there was something on the stove.\n\nIt\'s off. I can feel it\'s off. Isn\'t that funny? I don\'t know what you do in the evenings.\n\nYou said it? Out loud? What did they say?',
    goals: [defend('great_chimney', [['footman', 'court_fiddle'], ['footman', 'footman', 'lady_in_waiting'], ['court_fiddle', 'footman', 'footman']], 42, 'The bowl let down', 'skylights')], pay: { gear: ['chest', 'hands', 'offhand'] },
  },
  shall_we: {
    level: 42, name: 'Shall We?', giver: 'tray', after: ['the_sweet', 'pray_silence', 'they_keep_stopping', 'his_hand_closed'], minLevel: 40, weight: 1.6,
    text: 'It is five to seven. I\'ve done the napkins.\n\nI\'m not going to let the basket down tonight. I stood there with the rope, and I thought, no. They\'ve got a sweet.\n\nSomebody ought to be there. I should go. I\'ve put my gloves on. But I find that I\'m a servant, and it\'s a family matter. And I\'d like to be told about it by somebody who can say it to me plainly. You\'re not expected anywhere, are you?\n\nGo and stand at the skylights. You needn\'t do anything. If there\'s a draught, that will be the front door. Then come back, and I shall ask you a number of questions, and you must just answer them.',
    wait: 'I\'ve sat down. In the Butler\'s chair. I got up again directly.',
    done: 'She came in? She\'d snow on her shoes? And what did he do?\n\nHe pulled out her chair.\n\nAnd then he sat. And then they all sat. Did it make a noise? Four hundred chairs? I heard it. I thought it was the ice.\n\nAnd they ate it? With the little spoons?\n\nAnd she got up first. Yes. It was her birthday. "Shall we?" And they went. In twos.\n\nWould you listen a moment? In the yard. There. And there again. What is that? It sounds like something dripping.',
    goals: [explore('skylights', 'The skylights, at seven', { r: 40 })], pay: { gear: ['trinket', 'ring', 'neck'], ilvl: 43 },
  },
  was_not_asked: {
    level: 38, name: 'She Was Not Asked', giver: 'linnet', after: ['one_empty_peg'], minLevel: 36, weight: 1.8, hard: true, group: 3,
    text: 'There\'s one hook round the back that we don\'t talk about. It\'s got a fox on it. With the head.\n\nThat\'s the Dowager. That\'s his mother. She was down in the crypts by then, she\'d been there a twelvemonth, so naturally nobody sent her a card. Naturally! And it seems that she heard the music.\n\nShe\'s up. She\'s sat there at the bottom of the stairs in her pearls, with the uncles, and she says that she\'ll come when she is asked. And nobody dares to go down there and tell her that she\'s dead.\n\nGo in company, there\'s a lot of her. If she tells you to sit up straight, don\'t you move a muscle. She means it.',
    wait: 'I\'ve brushed the fox. It bit me. It\'s only the clasp, but I took it personally.',
    done: 'She gave you her card? With the corner turned down?\n\nThat means that she called in person, and found nobody at home. She\'d rather that than not have been asked. That\'s manners. That\'s what they\'re for.\n\nI\'ll put it on the plate in the hall. They\'ll see it on their way out.\n\nI\'ve hung the fox up at the front, next to the shawl. They never got on.',
    goals: [kill('dowager', 1, 'The Dowager told', 'cold_stairs', { inside: 'ice_crypts' })], pay: { gear: ['weapon', 'back', 'hands'], rarity: 'rare' },
  },
  getting_cold: {
    level: 42, name: 'It Is Getting Cold', giver: 'boots', after: ['his_hand_closed'], minLevel: 40, weight: 1.8, hard: true, group: 4,
    text: 'I know a man by his boots. I\'ve got four hundred pair, and there\'s one that I\'ve never liked. They\'re beautiful boots. There\'s no wear on them at all. That\'s a man who doesn\'t walk up and down. He stands there, and he waits for you.\n\nThat\'s the Carver. He\'d have had the joint in front of him, and the knife, and nine hundred years. You keep on sharpening, don\'t you? It\'s something to do. I had a look down there, and there isn\'t any joint. He\'s cut it all up. He\'s cut up the dish.\n\nAnd he\'s started looking along the table.\n\nIt wants four or five of you. Keep the table between you and him, and when he whets it, get behind a chair.',
    wait: 'I\'ve done his boots again. I thought it might help. It\'s like polishing a cupboard.',
    done: 'He\'d put the knife down? When you\'d got him on his knees? He laid it straight, next to the fork?\n\nWell. That\'s how he was brought up.\n\nI\'ve had a look at the edge. There\'s nothing left of it. It\'s like a bit of wire. Nine hundred years, and all he ever wanted was for somebody to say, "Shall I be mother?"\n\nI\'ll put a new blade to it. For bread.',
    goals: [kill('carver', 1, 'The Carver told it is enough', 'skylights', { inside: 'winter_court' })], pay: { gear: ['weapon', 'legs', 'shoulders'], rarity: 'rare' },
  },
};

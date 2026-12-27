import { ask, by, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** A sum that comes out wrong, what everybody over twenty knew, and a dreadful day that was nice. Levels 45 and 46. */
export const DAY: Readonly<Record<string, TaleDraft>> = {
  deep_drift: {
    level: 45, name: 'Where It All Went', giver: 'nat', after: ['good_ash'],
    text: 'Can I ask you something before I say it to Gwenda? So I don\'t look daft. I took the first cart down to Cinderwell, and a man kissed me. He\'d got a squash under his arm.\n\nBut there\'s only two winters\' worth of good ash in the Sweepings. And I lay awake, and I thought, that\'s just what fell on Slagholm. Where\'s the rest of it? It blows east! It\'s always blown east. So it\'ll be lying out there on the Far Ledge, and I bet you nobody\'s so much as put a stick in it.\n\nWould you measure it? In five places? I made you a stick. There\'s big black things walk about there, but I don\'t think they\'re using it.',
    wait: 'Right down till it stops, and then cut a notch. I\'ve brought you a spare stick.',
    done: 'Two arms. Three arms. And here you couldn\'t, you ran out of stick!\n\nThat\'s a hundred years of dinners. That\'s, no, I can\'t do that one, it goes off the edge of the paper. It\'s just been lying there. And nobody knew, because the only people who\'d ever have looked were us, and we only ever look at roofs.\n\nI\'ll tell her at breakfast. No. No, I\'m going to tell her now. How do I look?',
    goals: [use('drift', 5, 'Drifts measured', 'far_ledge'), kill('obsidian_walker', 3, 'Black walkers broken', 'far_ledge')], pay: { gear: ['wrists', 'back'] },
  },
  the_sum: {
    level: 45, name: 'A Different Sum', giver: 'rhoda', after: ['listen', 'knocking_off', 'prioress', 'a_light'], weight: 1.2,
    text: 'Mr Penhallow has written to me about the men inside. It isn\'t on a form. So that\'s why my father is waiting.\n\nLeave the gate open, and the skin goes, this winter or next, and that\'s Slagholm, and the south, nineteen thousand. Shut it, and the river stops, the Foundry\'s cold by evening, and that\'s four hundred and six. I\'m good at sums. I know what that comes to, and I can\'t write it down.\n\nSo I want a different sum. Find me something in this country that\'s hot and isn\'t in that river. Ask anybody. Ask old people. I\'ve only ever asked clever ones.',
    wait: 'Somebody must have been warm once. I\'m sure I was.',
    done: 'All three of them? They all said the same?\n\nBut I know that. I\'ve swept it out of my own bed. I had it down my neck once, on the way to school, and I thought, oh, that\'s lovely, that\'s warm.\n\nEverybody knows that. Every single person over twenty in this country knows that. He knows it. And nobody ever said so, because why would you? You\'d feel such a fool. It\'d be like telling someone that the sea\'s wet.',
    goals: [
      ask('juniper', 'Ask Juniper about the book', '"And were not cracked"! Nineteen days! I\'ve got it here, dear, I\'ve been pressing flowers in it. Fancy, all those people, out for a walk, in that! It must have been as warm as anything.'),
      ask('warming_pan', 'Ask the lady on the rim', 'But it is warm, child. Hadn\'t I said? It\'s as warm as a loaf, right through, for weeks. How else would you expect it to be? It\'s only just come out.'),
      ask('tamar', 'Ask Tamar Threefall', 'Hot? Here? After a fall, you mean. Well, you could bake in it for a fortnight! We used to lie the babies on it, it was the only time they\'d all sleep at once. Why, what does she want to cook?'),
    ], pay: { gear: ['neck', 'trinket', 'offhand'] },
  },
  ask_them: {
    level: 45, name: 'Will It Be a Nice Day', giver: 'rhoda', ender: 'penhallow', after: ['the_sum'],
    text: 'Nineteen days. And then it\'s cold again, and I don\'t know about the twentieth. I want that said. I want it said first. They weren\'t told anything, the last time. We shut the door behind them, and we sent a card at New Year.\n\nMr Penhallow is to put it to them at the hatch, all of it: what\'s under Slagholm, what the gate does, how long they\'d have, and that nobody knows about the twentieth. And they\'re allowed to say no.\n\nGo by way of Dilys Amory. She ought to hear it from somebody who\'ll stand still for it.',
    wait: 'All of it. He\'s to read out the full stops.',
    done: 'I read it to them. It was very quiet, and then I could hear them talk it over, it\'s a sort of a chiming. And then Evan Amory came to the hatch. He never comes.\n\nHe said, "We should like to know, Mr Penhallow. Will it be a nice day?"\n\nI said, I believe it\'s going to be absolutely dreadful.\n\nAnd they cheered! I\'ve never heard anything like it. They cheered, and something got broken, and a voice said, leave it, leave it, we\'re going out!',
    goals: [ask('dilys', 'Tell Dilys Amory', 'Out? Out of doors? What, up the street? In that? No. Go away. Come here. Say it again, only slower, I\'m going to sit down on the stairs.'), { t: 'talk', label: 'Have Mr Penhallow ask them' }], pay: { gear: ['feet', 'ring'] },
  },
  props: {
    level: 45, name: 'Everybody Out of Upstairs', giver: 'sund', after: ['ask_them'],
    text: 'I have an announcement, and I\'m going to make it from the ground. We have put two hundred second floors on this town, and not one of them was built to be stood on by ash. Three fingers will bring down the Ambles\'. A hand will bring down mine.\n\nEverybody is to be out of upstairs by dark. And I want a prop under every rafter that hasn\'t got one. There are seven I know of just in these few streets. I\'d do it myself, but they\'ve asked me to keep off the ladders. I weep, and it makes the rungs slippery.',
    wait: 'Hit the wedge on the thick end! I used to know that sort of thing.',
    done: 'That\'ll hold two fingers. That\'ll hold three.\n\nI went up to my own just now to fetch the chart, and I sat down in the window for a minute. It\'s a marvellous view, you know. You can see all the way to Bastion. I\'ve had that window for nine years, and I\'ve always told people it faced the other way.\n\nWould you take the other end of this bed? Do be careful of the knobs. That\'s my wife\'s mother.',
    goals: [use('roof_prop', 7, 'Props set', 'slagholm')], pay: { gear: ['shoulders', 'waist'] },
  },
  fall_bell: {
    level: 46, name: 'Not on Thursday', giver: 'rhoda', after: ['props'], weight: 1.4,
    text: 'There used to be a bell in Slagholm. In the good years they moved it out past the walls, to the edge of the Looking-Glass, because it was in the way of the market. The clapper\'s been tied. My father did that one as well. I\'ve found the wire.\n\nIt\'s got to be rung until the last door\'s shut, and it\'s got to be before she falls, do you understand? Not during, and not on Thursday. Everything on that hillside will come to see what it is. And some of the Sluice will object, they\'re paid by the barrel.\n\nI\'m going from house to house. If it stops I\'ll think you\'re dead, and I\'ll carry on knocking.',
    wait: 'Three turns and a twist. Undo it, don\'t cut it. I\'d like to have it.',
    done: 'I could feel it in my teeth. They\'re all out, or they\'re under something. There was an old man in Kiln Row, he was behind his door in his good coat, and he\'d got his boots on, laced. And he said, "There it is. They\'ve took their time."\n\nHe\'d got it into his head that it was the one for Bastion. He thought that it was eleven years ago, and it was all going to be all right.\n\nI said, yes. I said, come along then, it\'s this way.',
    goals: [defend('fall_bell', [['homeless_hearth', 'homeless_hearth'], ['sluiceman', 'sluiceman', 'sluice_archer'], ['slag_brute', 'ash_devil', 'ash_devil']], 46, 'The bell kept ringing', 'looking_glass')], pay: { gear: ['chest', 'head', 'legs'] },
  },
  the_gate: {
    level: 46, name: 'Both Hands on the Gate', giver: 'rhoda', ender: 'tamar', after: ['fall_bell'], hard: true, group: 3, weight: 2.4,
    text: 'My father won\'t come up. I\'ve sent him all of it. The nineteen days, the book, what they said at the hatch. He sent it back, he\'d corrected my adding, and at the bottom he\'d put, "And if it does not fall?"\n\nIt\'s a fair question. I haven\'t got an answer. I don\'t think he was ever a wicked man. I think he made a mistake on a Monday, and he\'s been putting it right ever since.\n\nHe\'s got both his hands on that gate. Take people. Get him to let go, wind it shut, and then run, all of you, south, to Cinderwell. There\'s a woman there with a stick. And if he asks you who\'s ringing, say that it\'s Rhoda.',
    wait: 'I sent him buns. I couldn\'t think what else.',
    done: 'Hush. Hold your hand out. No, flat.\n\nThere. And there. Oh, that\'s warm. Look at it, look at it come down, as if it had never been away!\n\nHe asked who it was, and you told him, and he let go? Then this time he\'s heard a bell ring, at any rate.\n\nHe\'s to come down here. You tell them that. We\'ve room in the north field, he can have seed in his hand like anybody else.\n\nNow give me the stick. No. The long one.',
    goals: [[kill('emmet_quarrel', 1, 'Emmet Quarrel let go', 'red_seam')], [use('gate_wheel', 1, 'The gate wound shut', 'red_seam')]], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 47 },
  },
  first_fall: {
    level: 46, name: 'Two Fingers', giver: 'tamar', ender: 'midge', after: ['the_gate'], weight: 0.8,
    text: 'It\'s stopped falling, and there isn\'t a soul indoors. I\'ve got the red ink open and my hand\'s shaking, so you\'ll have to read them for me. Four sticks. At the ground, remember. And don\'t you dare round it up.\n\nThen go and find Midge. She\'s been stood out in the yard with her mouth open since breakfast, and somebody ought to ask her.',
    wait: 'If you can\'t see the notch, dig down to it. Oh, listen to me. Dig down to it!',
    done: 'It\'s warm. Wilf said it was like snow, but it\'s not, it\'s like when you put your face in the washing.\n\nIt tastes like licking the stove. And a bit like eggs. I did it twice. Ox did it eleven times, and he was sick, and he says it was worth it.\n\nMum\'s up on the roof, she\'s shouting at everybody. There\'s a man come with a cart, and he\'s got a broom with his name on, only it\'s wrong, and he asked if he could do the other side. And she said, can you sing?',
    goals: [use('depth_stick', 4, 'Depth sticks read', 'long_acres'), { t: 'talk', label: 'Ask Midge' }], pay: { goods: { acre_squash: 4, black_crust: 4, potion: 3 } },
  },
  day_six: {
    level: 46, name: 'On the Sixth Day', giver: 'dilys', after: ['first_fall'], weight: 0.8,
    text: 'He came up the street. There were forty of them, or more, right up the middle, with one hand along the wall, and it was coming down like feathers. We all just stood on our steps. He stopped in front of the house and looked at it. He said, "You\'ve put in stairs."\n\nHe\'s in the garden. I\'ve got him covered to the chin. I did a potato by his left foot.\n\nBut that\'s six days. It leaves thirteen, and he\'s not going back behind that wall. There must be somewhere in this country that\'s hot all the year. Ask Gwenda Rake, she knows the old places. And then you go and put your hand on it.',
    wait: 'Quietly, he\'s asleep. Listen to that. It\'s like a bear in a crystal shop.',
    done: 'Hot right through the door? And it\'s dry? How far down does it go, is there anywhere you could put a kitchen?\n\nTwo to a landing, then. I\'ll want a rota. And a bell, at the bottom, where they can get at it, and nobody\'s to lay a finger on it but them.\n\nWould you tell the others? I\'m just going to sit here for a bit. He asked me what day it was, and I told him, and he said, is it? It feels like a Sunday.',
    goals: [[ask('gwenda', 'Ask Gwenda Rake', 'Hot all year round? There\'s only the stair, down her throat. You couldn\'t stand an hour of it, it\'s like an oven down there, we used to draw lots who. Oh! Oh, but they could do the listening. They\'d be marvellous!')], [explore('throat_road', 'The door on her throat', { at: by('old_mothers_throat', { within: 60 }), r: 34 })]], pay: { gear: ['hands', 'ring', 'neck'] },
  },
  // ── Inside: only once there is a Throat one can go down. Nothing waits for it ──
  somewhere_warm: {
    level: 46, name: 'Letting It Down Gently', giver: 'gwenda', after: ['day_six'], hard: true, group: 4, weight: 2,
    text: 'She\'s filling up again. You can hear it. But there\'s eleven years of fire down there that never got to fall, and two fingers wasn\'t the half of it. It\'s sitting on the bottom landing. I got as far as the forty-second step, and it looked up.\n\nWe can\'t move people in on top of that. You don\'t kill a fire like that one, you let it fall, a bit at a time, and you keep out from under until it\'s tired. We\'ve done that all our lives. Only never from inside.\n\nTake people. And take a table. I\'m not joking about the table.',
    wait: 'When it\'s stopped, don\'t come up straight away. Say something to it. My uncle always did.',
    done: 'It\'s gone quiet. No, it hasn\'t, it\'s snoring!\n\nThey\'ve moved in. All four hundred and six, with bedding, and a harmonium made of glass. Nat\'s doing the sign for the door. I said, it\'s one word, Nat, take your time.\n\nYou ought to go down and look at the forty-third step. They\'ve put you in, with what she said underneath. It says, "Good night."',
    goals: [kill('eleven_years', 1, 'Eleven Years let down', 'throat_road', { inside: 'old_mothers_throat' })], pay: { gear: ['weapon', 'back', 'shoulders'], rarity: 'epic', ilvl: 48 },
  },
};

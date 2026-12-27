import { between, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Pikestead, whose people lived beneath the ice until there was none. Levels 31 to 35. */
export const UNDER: Readonly<Record<string, TaleDraft>> = {
  barrel: {
    level: 31, name: 'A Barrel a Week', giver: 'odile', ender: 'bleak', after: ['thicker_quilt'], weight: 0.4,
    text: 'Pikestead brings me a barrel of lamp oil every week. Fish oil, their own. They put it on the counter, they take their bread for it, they don\'t say a word, and they walk out backwards. They were doing it in my grandmother\'s day.\n\nThere\'s been nobody since April. First I thought somebody had died. Now I\'m thinking, perhaps it\'s everybody.\n\nWould you go up the road and see? Ask for Old Bleak, and take them this bread. You\'ll have to lean in to hear what he says.',
    wait: 'Round the little lake, and north. If it\'s very quiet you\'re either there or too late.',
    done: 'Bread. Thank you. Oil? There\'s oil. Take it all. We\'ve no dark to burn it in.\n\nYou talk very loud. You all do, up top. Come in. You needn\'t duck. We all do that, there\'s nothing there.\n\nThere used to be a roof.',
    goals: [see('Speak with Old Bleak at Pikestead')],
  },
  no_roof: {
    level: 32, name: 'Too Much Ceiling', giver: 'dace', after: ['barrel'],
    text: 'You want to know what\'s wrong with us? That is. That\'s bloody water. All of it, out in the open, going up and down.\n\nIn winter the lake sinks and the ice stays where it is. So there\'s a roof, see, and a floor, and us in between with lamps. We had streets. Long Candle. I was born in Drip Lane. And now it\'s all come down, and I\'m supposed to sit on top of it in a box.\n\nOur lamps are still there, in the shallows. Get me six. I\'m not having them down there by themselves.',
    wait: 'Iron, with a hook on. Where there\'s three together, that was a corner.',
    done: 'That\'s the Loaches\'. That\'s ours, with the dent, I did that with my head.\n\nI\'ve lit it. In the middle of the day! You can\'t even see that it\'s on. Old Bleak came out all the same and stood there with his hands round it. He looked up for a bit. D\'you know what he said? He said, "Too much ceiling."',
    goals: [use('drowned_lamp', 6, 'Lamps fished out', 'roofless_shore')], pay: { gear: ['feet', 'legs'] },
  },
  knocking: {
    level: 32, name: 'Three Is Good Evening', giver: 'bleak', after: ['no_roof'], weight: 1.2,
    text: 'They knock. They always have. Out from the deep side, up against the ice, with the knuckles. Three. And we knocked back, three. My father said it was manners.\n\nThere\'s no ice. There\'s nothing to knock on. So now they come up and look for something that sounds right. A boat. A barrel. Last night, the side of my house.\n\nThere\'s a hollow post on the shore. Go and knock. Three. Then stay by it. I think, if somebody answers, they\'ll have it out with you, and go home.',
    wait: 'Three. Four was for a death.',
    done: 'I heard. Three. And then a lot of other things.\n\nIt was quiet, after. Then a bit before light, only the once, from right out in the deep part. Three.\n\nI did it on the table. I didn\'t get up. I just did it on the table, with my spoon.',
    goals: [defend('knocking_post', [['knocker', 'knocker'], ['knocker', 'knock_caller'], ['knocker', 'knocker', 'knock_caller']], 32, 'The knocking answered', 'roofless_shore')], pay: { gear: ['ring', 'neck'] },
  },
  boatyard: {
    level: 32, name: 'The Other Way About', giver: 'mungo', after: ['barrel'],
    text: 'Come here, you\'ve a sensible face, you\'re not from here, are you, no more am I, Mungo Tarr, boatbuilder, Skerrow Coast. They sent for me. A letter! Eight words, and one of them was "please". I\'ve been here two months and nobody\'s said the rest of it yet.\n\nTimber, that\'s what I need, all there is up here is that black stuff that splits if you look at it. But there were sledges on that ice when it went, good ash, seasoned, and they\'ve washed up all along the shore. Five would do it. And the crabs that wear stoves are all over them, see off six. Oh, it\'s nice to talk.',
    wait: 'Ash, the pale stuff, if it\'s got runners on it that\'s the one, leave the harness, there\'s things still in the harness.',
    done: 'Lovely, smell that. Now I\'ll tell you something. I\'ve shown them how to row, right, and they all turn round! They won\'t sit with their back to where they\'re going. They stand up, face front, and hold a lamp out. At noon!\n\nI shouted about that for a week. And last night I thought, Mungo, who\'s the fool here. I\'m going to build it the other way about. It\'ll be the ugliest boat you ever saw. And nobody in it will ever have to look over their shoulder.',
    goals: [use('sledge_wreck', 5, 'Sledges broken up', 'roofless_shore'), kill('stove_crab', 6, 'Stove crabs slain', 'roofless_shore')], pay: { gear: ['waist', 'back'] },
  },
  great_gran: {
    level: 33, name: 'Over the Corner by the Nets', giver: 'gudgeon', after: ['no_roof'],
    text: 'This will sound odd to you.\n\nWe put our dead into the roof. We cut a place in the ice from below, and it closed, and then you\'d go along with your lamp and there they were. You could say good morning. My great-grandmother was over the corner by the net store. Lamprey. I went past her every day of my life.\n\nShe went out with the ice. There are pieces of it still, lying along the shore. I\'ve looked in eight and I can\'t do any more. Would you look in some?',
    wait: 'Hold a light behind it. She\'s small. She\'s got her hands folded round a lamp.',
    done: 'That\'s her. That\'s her. Hello.\n\nShe\'s turned a little on her side. She\'d hate that, everybody seeing her ear.\n\nI couldn\'t leave her in the sun. That sawyer from Hearthmere came by about the timber, the one with the hand. She looked in, and she took off her cap. And then she said, "We\'ve seven sheds full of sawdust, and nothing in them worth keeping cold. How many of you are there?"',
    goals: [use('stranded_floe', 5, 'Floes looked into', 'roofless_shore')], pay: { gear: ['hands', 'trinket'] },
  },
  lodger: {
    level: 33, name: 'The Rent', giver: 'bleak', after: ['knocking'], hard: true, weight: 1.7,
    text: 'We don\'t say what it is. We say the Lodger. It lived at the deep end of Long Candle, past the last lamp. First fish of every day, you put that down its hole. That was the rent. I don\'t know who was paying whom.\n\nMy father paid. I paid, sixty years. Now there isn\'t a hole, and nobody\'s paid since April, and it\'s come up on the shore at night to see why.\n\nIt\'s long. It goes straight at you, and then it comes round. I\'d like it to stop before it gets as far as the houses.',
    wait: 'A good fish, always. Never the small one. My father would have known.',
    done: 'You cut it open. Yes. One does look.\n\nFish. All fish? In rows. Ninety years of fish, and not one with a tooth in it.\n\nIt never ate them. It didn\'t care for fish. Every day we sent it the best we had, and every day it took it, and laid it by with the others. And it never liked to say.',
    goals: [kill('lodger', 1, 'The Lodger given notice', 'roofless_shore')], pay: { gear: ['chest', 'weapon', 'waist'], rarity: 'rare' },
  },
  nine_hands: {
    level: 34, name: 'Nine Hands Down', giver: 'orfe', ender: 'wainscot', after: ['lodger'],
    text: 'I keep the lamps, and by the lamps I keep the hours, and I keep the level. There are iron pegs all down the shore, a hand apart. My teacher drove them in. In sixty years the lake has gone up two hands and come down two.\n\nSince May it has gone down nine.\n\nNo river takes that, and it has rained. Read me five of the pegs, I may have miscounted, I am not young. Then go toward the hills in the north, after dark, until you see what the sky is doing. I have a theory. I should like to be laughed at.',
    wait: 'You will see it before you smell it. Then you will smell it.',
    done: 'Down, get down, they\'ll see your hat! There. You\'re from the lake. Fish, I can smell it on you, oh, I haven\'t had fish.\n\nYes, that\'s them. That\'s the big kettle. They\'ve been dipping it full out of your lake since May, with a bucket you could keep a cow in. It wants a lot of water, a kettle like that. It wants a month to come to the boil.\n\nWhat for? Soup. What do you mean, what kind?',
    goals: [[use('level_peg', 5, 'Pegs read', 'roofless_shore')], [explore('kettle_rim', 'The red light in the north', { at: between('kettle_rim', 'pikestead', 0.27), r: 45 })]], pay: { gear: ['head', 'wrists'] }, weight: 1.2,
  },
};

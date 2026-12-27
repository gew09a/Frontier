import { ask, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * The thread through the wood. The landlords have hung a birch twig on every door, bent double: out by first frost. Whoever comes in by the gate has one as well.
 * A notice can be answered: one carries the twig from door to door, and whoever has had nothing without asking ties a knot in it, with whatever is in his hands
 * all day. Everybody is sure that it was the next one along. Thirteen people live off this wood, and one of them can't tie hers.
 * What there is to do at each place comes after the page that leads there (hedge.ts, rent.ts, harbour.ts, planted.ts, silk.ts, walkers.ts, north.ts). It goes round in
 * three loops, and home to Rootholm after each: the south, 14 and 15; the river, 16 and 17; the court, the lake and the last lamp, 18 and 19.
 */
export const TWIG: Readonly<Record<string, TaleDraft>> = {
  by_your_leave: {
    page: 1, level: 14, name: 'By Your Leave', giver: 'bettany', minLevel: 13, weight: 0.4,
    text: 'Stop there! Your foot. That\'s Little Spite you\'re about to tread on.\n\nYou knock, before you go in. Any tree by the road, three times, and you say what you want. You\'d do it at a door.',
    calls: 'And wait! The waiting\'s the bit people leave out!',
    wait: 'Three knocks. And wait! The waiting\'s the bit people leave out.',
    done: 'Nothing? No. Three years it\'s been like knocking on a wall.\n\nOnly, what\'s that in your hood? Birch. Bent double! That\'s notice, that is. Out by first frost. It\'s on every door we\'ve got. I didn\'t know they did strangers.',
    cheers: 'Show it to Agnes! She\'ll know whose fault it is! She always does!',
    goals: [use('asking_tree', 1, 'Knocked, and waited', 'windfalls')],
  },
  black_and_poor: {
    page: 2, level: 14, name: 'Look at the Smoke', giver: 'agnes', ender: 'nolly', after: ['fallen_twice'], weight: 0.4,
    text: 'A notice can be answered. One carries it round, and whoever\'s had nothing without asking ties a knot in it. There\'s mine.\n\nNow ask who\'s been burning wood. West, down the stream. Forty cords a week! I\'m fair. Take them this salve.',
    calls: 'Follow your nose, and after that your cough!',
    wait: 'Follow your nose, and after that your cough.',
    done: 'Are you real? Say something only a real person would say. "Agnes sent me." Oh, that\'s good.\n\nShe thinks we did it, and she\'s sent salve. She\'d hang you, but she\'d want you in a clean shirt. Sit down. Not there. That\'s the stool.',
    goals: [see('Find the colliers at Five Nights')],
  },
  sooty_string: {
    page: 3, level: 15, name: 'More Soot Than String', giver: 'nolly', ender: 'iven', after: ['sawn'], weight: 0.4,
    text: 'I\'ve done you a knot. It\'s more soot than string. I was awake for most of it.\n\nWe never cut a live one. Somebody does, though. Who\'d know? Them that peel. Ask Iven, in Thornglade, how he takes his bark.',
    calls: 'Don\'t say I said! Or do! I shan\'t remember!',
    wait: 'Iven. Short knives, short answers. You want to listen quick.',
    done: 'Peelers. It\'s always peelers.\n\nOne strip, one hand wide, seven years. My father\'s trees are still standing. Count them.\n\nGive it here. That\'s bark, it\'ll outlast the string. There\'s some who go all the way round, though. Up in the Acre.',
    goals: [see('Ask Iven how he takes his bark')],
  },
  to_rootholm: {
    page: 4, level: 16, name: 'If the Road\'s In', giver: 'iven', ender: 'oda', after: ['bridge_graft'], minLevel: 14, weight: 0.5,
    text: 'Rootholm. They hold the lease. They\'ll know who\'s broken it. Up the road, if the road\'s in.\n\nAsk for Oda. And there\'s Ines on the way, who rakes. She only has what falls. She\'ll tie you one.',
    calls: 'Road goes away, sometimes. Sit down. It comes back.',
    wait: 'Over the last rise, over the bridge, and duck. Everything there\'s as high as your forehead.',
    done: 'Linen, soot, bark, and the stalk of a leaf. You have been to every door in the south, and it was none of them. No.\n\nYou are wet through. Come to the fire. You knocked, before you came in? Good. And did anything answer?',
    goals: [ask('ines', 'Ask Ines, who rakes', 'A knot? I\'ve only leaves. There, that\'s the stalk of one. I never asked for them, mind. They come down, and I say thank you. Is that the same?'), see('Speak with Oda in Rootholm')],
  },
  notice: {
    page: 5, level: 16, name: 'They Looked at the Floor', giver: 'oda', after: ['to_rootholm'], minLevel: 15, weight: 0.8,
    text: 'So it is one of us. I would sooner that you asked than I did.\n\nLinnet keeps the rent book. Yarrow looks after the dead. They are honest, both of them, and it makes them nervous. Bring me their knots.',
    calls: 'Then tell me what they were careful not to say.',
    wait: 'Linnet is in the round house with the books, and Yarrow will be digging. They are both honest. It makes them nervous.',
    done: 'All paid. And eleven missing. And they looked at the floor? Yes.\n\nPeople here will tell you that a thing is wrong. They won\'t tell you that they wondered. No, not mine. Not yet. Do the others first.',
    goals: [
      ask('linnet', 'Ask Linnet about the rent', 'Paid! To the crumb! Bread, thread, first sap, a light in the window, every quarter for three hundred and six rings. If it\'s for somebody else\'s arrears, there isn\'t anybody else. Is there? That\'s wool, that knot. It was going to be a glove.'),
      ask('yarrow', 'Ask Yarrow about the dead', 'Mine are all where I put them. It\'s the other ones. Eleven have walked into that wood since harvest and never come out to be planted. There. That\'s root, it ties itself, if you hold it long enough.'),
    ], pay: { gear: ['neck', 'waist'] },
  },
  follow_nose: {
    page: 6, level: 17, name: 'Till Your Eyes Water', giver: 'mab', ender: 'petra', after: ['notice', 'window_oil'], minLevel: 15, weight: 0.4,
    text: 'I don\'t repeat what I hear. But Mossmouth\'s got new roofs. Slate! And it isn\'t the leather.\n\nTake your twig to Petra Vell at the tan pits, west down the river. There\'s mine in it now. That\'s off an apron.',
    calls: 'If you can still smell the river you\'re not there yet!',
    wait: 'If you can still smell the river you\'re not there yet.',
    done: 'Mab! Does she still tell the one with the goat? There were two goats. The other one was hers.\n\nSlate, yes. And one ship a month, down to her marks when she goes. I\'ve stood here and thought, what with?',
    goals: [see('Speak with Petra Vell in Mossmouth')],
  },
  signed: {
    page: 7, level: 18, name: 'An O That Doesn\'t Close', giver: 'petra', ender: 'oda', after: ['in_writing'], minLevel: 16, weight: 0.9,
    text: 'There\'s my knot, that\'s calf. And there\'s the paper. I can\'t take it to her. I\'d shout, and then I\'d cry, and she\'d make me tea.\n\nGo by the Rows, there\'s a Wenna. Then put it in front of Oda. That\'s what strangers are for.',
    calls: 'Don\'t say anything! She\'ll know by how you\'re holding it!',
    wait: 'By the Rows first, so that you\'ve seen it. Then both copies. She\'ll look for the second one.',
    done: 'Yes. That is my O.\n\nWe had boiled the harness. He came with one cart of flour. And I did not ask the trees, because I knew what they would say. I would do it again. That is what I lie awake over.',
    goals: [ask('wenna', 'Look at the Rows on the way', 'Two hundred, it says. That\'s sixteen hundred behind me, in lines, with a hole in each. Can\'t they bloody count? No, I\'m not angry with you. Take it to her. And mind where you tread, it\'s running.'), see('Lay the contract before Oda')], pay: { goods: { potion: 2 } },
  },
  asked_late: {
    page: 8, level: 18, name: 'Silent on Having Asked Late', giver: 'oda', ender: 'serle', after: ['signed'], minLevel: 16, weight: 0.4,
    text: 'You see that I can\'t tie it. I have picked it up twice.\n\nMatthias Serle sits at Ivy Court, out east. He speaks for the trees. Ask him whether a thing like that can be paid. He needn\'t be kind about it.',
    calls: 'Tell him two hundred! No. Tell him all of them.',
    wait: 'East, at Ivy Court. One bows to the ivy. I would.',
    done: 'Take what falls, ask for what stands. That is the lease, so far as anybody knows. It is silent on having asked late.\n\nSilent! It isn\'t forbidden! Hand me that. A knot, in red tape. I have waited ninety years to use some.',
    goals: [see('Consult Counsel for the Forest')],
  },
  eleven_short: {
    page: 9, level: 18, name: 'The Other Side Must Be Heard', giver: 'serle', ender: 'cade', after: ['clauses'], minLevel: 16, weight: 0.5,
    text: 'The other side must be heard, and it has eight legs and no address.\n\nBut one man hung five weeks among them, up by the lake. Cade. He came home folded. He has a tent on the lake road. Ask what they want.',
    calls: 'Don\'t lead the witness! Let him wander!',
    wait: 'On the lake road, in a tent. He was a woodcutter. He could drink six. Now he asks for hot water.',
    done: 'You\'re not hurt, are you? Show me your hands. Good. Then they won\'t trouble themselves.\n\nI put an axe in my shin. And then there was a sort of soft, quick knitting. Five weeks I was in there. I have never been so well looked after.',
    goals: [see('Find Cade on the lake road')],
  },
  last_window: {
    page: 10, level: 19, name: 'A Town That Stopped Paying', giver: 'cade', ender: 'hild', after: ['dressings'], minLevel: 17, weight: 0.5,
    text: 'There. That\'s their thread. It won\'t come undone.\n\nI used to hear them, nights. They talk with their feet. It was always about the north, and a town that stopped paying. There\'s one house left up that road, with a lamp. Ask her.',
    calls: 'If it goes quiet, that\'s only them listening!',
    wait: 'North, past the lake. Go on till there\'s one window, and it\'s lit.',
    done: 'Candlecross. Two hundred and eleven houses. One autumn they gave up the lamp in the window. Why burn good oil for nobody?\n\nNobody threw them out. The light stopped coming, that\'s all, and then so did they.\n\nThat\'s wool, that knot. I\'ve plenty.',
    goals: [see('Ask in the last house on the road')],
  },
  look_in_first: {
    page: 11, level: 19, name: 'Something Else Has the Room', giver: 'hild', ender: 'wenna', after: ['at_the_window'], minLevel: 18, weight: 0.5,
    text: 'They stand out there because they\'re empty. It\'s the same with a tree. Let the light out, and something else will have the room.\n\nThere\'s a Wenna, by the Rows, who closes them. Somebody should tell her to look in first.',
    calls: 'Keep by the water going down! It knows the way!',
    wait: 'By the Rows, with a bucket. You\'ll hear her before you see her.',
    done: 'Look in first. Bloody hell. I\'ve been putting the lid on, haven\'t I? I\'ve been shutting it in with them.\n\nGive me the twig. There. Bandage, and a good hard pull. That\'s everybody but one, and I know whose that is.',
    goals: [see('Tell Wenna, by the Rows')],
  },
  asked_and_answered: {
    page: 12, level: 20, name: 'Asked and Answered', giver: 'wenna', ender: 'oda', after: ['home_soil'], minLevel: 18, weight: 2.4,
    text: 'She won\'t tie hers, because she\'s got manners, damn her.\n\nTell her there\'ll be foxgloves in the ones we\'ve laid down, and nobody asked them to. Then find the little one with the one glove, and hand it him. He\'ll count.',
    calls: 'And knock! I don\'t, but you should!',
    wait: 'Oda first. Then the little one with the glove. He stands about on the square, he\'s no trouble.',
    done: 'It bowed? Then we have until spring.\n\nThe light is gone, though. Some went by sea, and that ship is late in Skerrow. The rest burns at a gate in Dawnreach. Somebody ought to fetch it home. I\'m asking you.\n\nSo that is how it\'s done.',
    cheers: 'North for Skerrow, past Hild\'s window! East for Dawnreach! Please!',
    goals: [
      [ask('oda', 'Put the twig before Oda', 'I went to the ash this morning, and knocked, and said it out loud. Two thousand, and I never asked. It took me four goes. Nothing answered. But I had asked. There. That is mine. It\'s only string.')],
      [ask('thursday', 'Hand it to the one with one glove', 'It counts the knots. It goes back to the last, and holds it up to its own light for some time. Then it pulls it tighter, puts the twig in with the others, and bows. It is not a large bow. There is not much of it.')],
      [see('Tell Oda')],
    ], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
};

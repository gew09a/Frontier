import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in Dawnreach, and to whom. It sits in sight of the walls, and the Gazette has a word for everything it
 * builds: a hayrick, some harvesters, improvements to the road. Somebody has to say what it is called. Levels 18 to 24.
 */
export const HOUSESTYLE: Readonly<Record<string, TaleDraft>> = {
  harvesters: {
    level: 19, name: 'They Aren\'t Harvesters', giver: 'marlow', after: ['fallen_in'], minLevel: 17, weight: 1.2,
    text: '"Seasonal harvesters have been made welcome by Fairlode." That\'s sixty men with pikes. It\'s January, my love. Who harvests in January?\n\nIt\'s called Stubble Camp, and that\'s all that there\'ll be left. Send them home, would you?',
    calls: 'Don\'t let the Reeve see you! He\'ll want to shake somebody\'s hand!',
    wait: 'Don\'t let the Reeve see you go. He\'ll want to come and shake somebody\'s hand.',
    done: 'They\'ve left a scythe behind, for the look of it. It\'s still got the ticket on.\n\nThe Reeve said, "Tansy, I don\'t believe that they were harvesters." I said, "No, Barnaby." I gave him a brandy. It\'s a start.',
    goals: [hold('stubble_camp', 'Stubble Camp sent home')], pay: { gear: ['feet', 'waist', 'back'] },
  },
  leather_goods: {
    level: 19, name: 'A Welcome Addition to Local Trade', giver: 'bale', after: ['roll_call'], minLevel: 17, weight: 1.3,
    text: '"A leather works, a welcome addition to local trade." They\'re taking the farms\' plough teams. Boots, you see. There\'s a big roan, he used to do my deliveries. He looked in my basket.\n\nHide and Lime, it\'s called. Shut it.',
    calls: 'He\'s got a white sock! He answers to "Loaf"!',
    wait: 'He\'s a roan with a white sock. He answers to "Loaf". He never had another name.',
    done: 'There\'s thirty-one of them, out in the lane, blocking the road. Loaf walked in as though he\'d only been round the block. I said, "You\'re late."\n\nI\'ve told the Gazette it\'s shut. They asked if I could say it had "moved".',
    goals: [hold('hide_and_lime', 'Hide and Lime shut down')], pay: { gear: ['legs', 'hands', 'shoulders'] },
  },
  improvements: {
    level: 20, name: 'Improvements to the Road', giver: 'coyle', after: ['arrivals'], minLevel: 18, weight: 1.2,
    text: 'My sister\'s got the stable in Aldercote. We don\'t write. We send a wave. And at the Riverhand Toll they had my carter in for two hours. What\'s it a signal for?\n\nThey\'ve drawn it. It\'s a picture of my hand.',
    calls: 'I\'d send a wave with you! I don\'t dare to!',
    wait: 'I\'d send a wave with you. I don\'t dare to. I\'ll just stand here.',
    done: 'It\'s gone through! Lark says that Ruth looked at it, and she said, "What does he want?" Eleven years!\n\nI got the drawing. It\'s really very good. I\'m going to send it to her. I\'ve written "nothing" on the back.',
    goals: [hold('riverhand_toll', 'The Riverhand Toll lifted')], pay: { gear: ['wrists', 'neck', 'offhand'] },
  },
  east_count: {
    level: 22, name: 'Counted Coming In', giver: 'addicott', after: ['arrivals'], minLevel: 20, weight: 1.3,
    text: '"Name and business." Thirty years I\'ve said it. Now there\'s another gate, five hundred yards out, the Eastern Count. They look at people\'s thumbs.\n\nI had a child hold hers out to me yesterday. I need that gate gone.',
    calls: 'They\'ll ask you! Say, "Mind your own!" I miss it!',
    wait: 'They\'ll ask you. Say, "Mind your own." It\'s what people always used to say to me. I miss it.',
    done: 'First cart this morning, I said, "Name and business." He said, "Mind your own, you great lump, it\'s cabbages." I had to look at the wall for a bit.\n\nI\'ve told the lads we\'ll say good morning, and then see.',
    goals: [hold('eastern_count', 'The Eastern Count taken down')], pay: { gear: ['head', 'back', 'ring'] },
  },
  bayonets: {
    level: 22, name: 'Never Breaks Any', giver: 'tamm', after: ['arrivals'], minLevel: 20, weight: 1.6, hard: true,
    text: 'Four thousand bayonets I made, and never a complaint. And there\'s a man on the wall at Barrel Fort, out along the river, and he\'s got one of mine.\n\nI\'ve been arming them. I\'d like my bayonets back.',
    calls: 'You can\'t miss them! They\'re the good ones!',
    wait: 'You can\'t miss them. They\'re the good ones.',
    done: 'Three thousand, eight hundred and six. I\'m going to melt them. I\'ve told the Committee it\'ll be railings.\n\nI\'ve kept back two hundred. I didn\'t tell them that. We thought it might be as well if there was somebody to give them to.',
    goals: [hold('barrel_fort', 'Barrel Fort taken')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
  hayrick: {
    level: 22, name: 'It\'s Only a Hayrick', giver: 'purl', after: ['whose_shirt'], minLevel: 20, weight: 1.2,
    text: 'There\'s soot on my sheets. "It\'s only a hayrick, Mrs Purl. You must have been mistaken."\n\nIt\'s on the north road, with a man on top of it, and it catches fire of an evening. I\'m not mistaken.',
    calls: 'Mind your cuffs! Straw ash gets into the weave!',
    wait: 'Mind your cuffs. Straw ash gets into the weave, and then you\'ve got it for life.',
    done: 'White! You could be married in it. I hung them all along the ridge, and the Committee asked if I would mind taking them in. It looked like a signal.\n\n"It\'s only washing," I said. "You must have been mistaken."',
    goals: [hold('hayrick_beacon', 'The Hayrick Beacon put out')], pay: { gear: ['chest', 'wrists', 'trinket'] },
  },
  rest: {
    level: 23, name: 'He Likes to Be Rested', giver: 'ruth', after: ['north_road'], minLevel: 21, weight: 1.3,
    text: 'They\'ve got everything in the Quartermaster\'s Rest that Aldercote\'s lost. Every ham. Our door keys. Forty clocks, and he has them all stopped.\n\nI\'ve put a loose nail in all eleven horses. It\'s a good day for it.',
    calls: 'It\'s always a quarter to four, in there! Did Sander wave? Never mind!',
    wait: 'It\'s a quarter to four. It\'s always a quarter to four, in there.',
    done: 'I\'ve got the clocks in the loft. All forty going. The horses hate it. People stand there with their heads on one side, and they say, "That\'s her."\n\nThere\'s one left over. I\'ll send it to Sander. He\'ll think I want something.',
    goals: [hold('quartermasters_rest', 'Quartermaster\'s Rest cleared')], pay: { gear: ['legs', 'feet', 'neck'] },
  },
  their_fire: {
    level: 23, name: 'One of Them Got an Answer', giver: 'dole', after: ['dark_beacon'], minLevel: 21, weight: 1.3,
    text: 'I lit mine, and nobody came. There\'s one of theirs now, the Cinder Basket. They light it at nine, and there\'s a wagon by ten.\n\nIt isn\'t that it\'s burning. It\'s that it works. Put it out.',
    calls: 'If you leave the basket, I could use it! Mine\'s rusted through!',
    wait: 'If you leave the basket, I could use the basket. Mine\'s rusted through.',
    done: 'This morning there were four of them, up the hill, with their hats in their hands. "We saw that one go out, and we thought that you might like some help with yours."\n\nI\'d forgotten how to do it. You have to hold the ladder.',
    goals: [hold('cinder_basket', 'The Cinder Basket put out')], pay: { gear: ['shoulders', 'offhand', 'ring'] },
  },
  signature: {
    level: 23, name: 'I\'ve Got the Docket', giver: 'ferrow', minLevel: 21, weight: 1.3,
    text: 'Forty carts, and they said, wait here for the signature. Now there\'s tents at Greyfield, and an officer with a pen. "Are you the Ninth of Foot?" I said, and he laughed.\n\nHe\'s coming back tomorrow with more men.',
    calls: 'I\'d come with you! But somebody has to be here, for the right person!',
    wait: 'I\'d come with you. But somebody has to be here, in case the right person turns up.',
    done: 'I got four of the carts back. The oranges I\'d already eaten.\n\nThe right person isn\'t coming, is he? You sign it. "Received." Isn\'t that nice. I can go home. I don\'t remember which way it is, but I expect that the horses do.',
    goals: [hold('greyfield_tents', 'The Greyfield Tents struck')], pay: { gear: ['back', 'hands', 'waist'] },
  },
  in_triplicate: {
    level: 24, name: 'In Triplicate', giver: 'harle', after: ['north_road'], minLevel: 22, weight: 1.6, hard: true,
    text: 'Fort Inkwell. The Gazette says it\'s a school. They\'ve got our boys in there, the ones who could write.\n\n"Dear Mother, I am well." My sister had one. He\'s never called her Mother in his life. Get them out.',
    calls: 'North. I\'ll leave a lamp out.',
    wait: 'North. I\'ll leave a lamp out.',
    done: 'Eleven came through last night. I gave them soup.\n\nMy sister\'s lad sat down, and he wrote to her. It took him an hour. "Dear Mam. Not dead. Boots gone. Is there any of that pie." I\'ve never read a better letter.',
    goals: [hold('fort_inkwell', 'Fort Inkwell taken')], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  listening: {
    level: 24, name: 'Say It Softly', giver: 'lull', after: ['walls'], minLevel: 22, weight: 1.6, hard: true,
    text: 'Closer. They can hear us, you see. The Listening Fort, over the wall. They\'ve great brass horns. And in the morning somebody says, "We understand that you were unhappy last night."\n\nPeople have stopped talking. Would you?',
    calls: 'I\'m speaking to the stone! They think that I\'m praying! I am, mostly!',
    wait: 'I\'m speaking to the stone. They think that I\'m praying. I am, mostly.',
    done: 'Would you listen to that? It\'s "pass the salt", and "your dog\'s in my garden". At the top of their voices!\n\nThere was a man who\'d only dared to write it on a slate. "I miss her." She\'d a laugh like a gate, he says.',
    goals: [hold('listening_fort', 'The Listening Fort taken')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  ashhand: {
    level: 24, name: 'Nothing Against You', giver: 'maudlin', after: ['in_triplicate', 'listening'], minLevel: 22, weight: 2.2, hard: true, group: 3,
    text: 'There\'s a Provost at Ashhand Keep. He says, "I\'ve nothing against you," and then it\'s forty days on the wheel. They send me the feet.\n\nI had a girl who\'d taken an apple. I\'m a nun. I\'ve got something against him.',
    calls: 'Take people! Take dry socks! And don\'t let him get to the end of it!',
    wait: 'Take people. Take dry socks. If he starts reading you your rights, don\'t let him get to the end of it.',
    done: 'Sixty-two pairs since yesterday. I\'ve got them soaking in the font.\n\nThe girl with the apple does the drying. I said, "There\'s a bowl of apples in the vestry." She said, "Am I allowed?" and I had to go and count bandages.',
    goals: [hold('ashhand_keep', 'Ashhand Keep taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 25 },
  },
  not_a_hill: {
    level: 24, name: 'It Isn\'t Good News', giver: 'bray', after: ['bayonets', 'hayrick', 'on_the_plinth'], minLevel: 22, weight: 2.2, hard: true, group: 3,
    text: 'Good news! No. I can\'t do it. "The new pavilion on the hill was greatly admired." It\'s a keep! They can see it over my head!\n\nIf you go up there and take it, I\'ll tell them what it is.',
    calls: 'Taxman\'s Hill! I\'m to cry it at noon! It\'s ten to twelve!',
    wait: 'It\'s ten to twelve. I\'ve been stood here since ten to twelve yesterday.',
    done: 'I rang the bell, and I said, "There\'s a castle on that hill! And somebody\'s just gone up there and TAKEN it!" Nobody said a word.\n\nAnd then old Nayle, up in the tower, shouted down, "WE KNOW!" And everybody laughed. The whole square.',
    goals: [hold('taxmans_hill', 'Taxman\'s Hill taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 25 },
  },
  correction: {
    level: 24, name: 'A Correction', giver: 'bray', ender: 'button', after: ['not_a_hill'], minLevel: 22, weight: 0.6,
    text: 'There\'s a bit in the paper called "Corrections". It\'s always been empty. I\'ve written one. "For harvesters read soldiers. For hayrick, for pavilion, for school."\n\nAsk Mrs Abney what she thinks. Then take it to the boy with the papers.',
    calls: 'He\'ll want a penny for it! Give him tuppence!',
    wait: 'He\'ll want a penny for it. Give him tuppence.',
    done: 'This is TODAY\'S! It\'s never today\'s!\n\nCan I shout it? What, even the bit about the hayrick? I\'ve sold these for two years, and I just shout what they say. I can read, you know. I never thought that there was anything in it.',
    goals: [[ask('abney', 'Ask Mrs. Abney', 'Give it here. "For harvesters read soldiers." Hm. "For the line holds, read, we don\'t know." I\'ve said that over the sink every morning for three years. Nobody ever printed it. You\'ve spelled "cooperage" right. I\'d not change a thing.')], [see('The correction taken to Button')]], pay: { gear: ['neck', 'trinket'] },
  },
};

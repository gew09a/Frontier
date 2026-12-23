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
    text: 'Have you seen the Gazette? Page two. "Seasonal harvesters have been made welcome in the fields by Fairlode." That\'s a tent camp. That\'s sixty men with pikes.\n\nThe Reeve says that we\'re to wave. So we\'ve waved. I\'ve had them in here, they\'re no trouble, they don\'t pay. And one of them said to me, "What\'ve you got left?" and I said, "There\'s the seed corn," and he said, "There isn\'t, you know."\n\nIt\'s January, my love. Who harvests in January?\n\nIt\'s called Stubble Camp. It\'s a very good name for it. That\'s all that there is.',
    wait: 'Don\'t let the Reeve see you go. He\'ll want to come and shake somebody\'s hand.',
    done: 'They\'ve left a scythe behind. They\'d got one, then! For the look of it. It\'s still got the ticket on.\n\nThe Reeve\'s been in. He sat there with his hat on his knees for a bit. And he said, "Tansy, I don\'t believe that they were harvesters."\n\nI said, "No, Barnaby." I gave him a brandy. It\'s a start.',
    goals: [hold('stubble_camp', 'Stubble Camp sent home')], pay: { gear: ['feet', 'waist', 'back'] },
  },
  leather_goods: {
    level: 19, name: 'A Welcome Addition to Local Trade', giver: 'bale', after: ['roll_call'], minLevel: 17, weight: 1.3,
    text: 'I supply the garrison, eleven loaves a day. You know about the garrison. You\'re very discreet.\n\nNow I\'ve a new customer. The Gazette says, "A leather works, a welcome addition to local trade." Forty loaves. I took them up there myself, to Hide and Lime. I\'d thought there\'d be cows.\n\nThey\'re taking the farms\' plough teams. Every ox in the parish, and the horses. Boots, you see. I stood there with forty loaves. And there was a big roan that I knew, he used to do my deliveries, and he put his head over the rail and looked in the basket.\n\nI gave him one. I gave him all of them.',
    wait: 'He\'s a roan with a white sock. He answers to "Loaf". He never had another name.',
    done: 'There\'s thirty-one of them, out in the lane, blocking the road. I\'ve had complaints. I\'ve had a complaint from the Reeve.\n\nLoaf\'s in my yard. He walked in as though he\'d only been round the block. I said to him, "You\'re late."\n\nI\'ve written to the Gazette, and I\'ve told them it\'s shut. They wrote back and asked if I could say it had "moved".',
    goals: [hold('hide_and_lime', 'Hide and Lime shut down')], pay: { gear: ['legs', 'hands', 'shoulders'] },
  },
  improvements: {
    level: 20, name: 'Improvements to the Road', giver: 'coyle', after: ['arrivals'], minLevel: 18, weight: 1.2,
    text: 'My sister\'s got the stable in Aldercote. We don\'t write. We send a wave, by whoever\'s going. It\'s gone on for eleven years.\n\n"Improvements to the road." It says so in the paper. They\'ve improved it with a gate. Riverhand Toll. And they ask what you\'re carrying, and I had a carter in last night who\'d said, "Nothing, only a wave for Ruth Coyle," and they had him in there for two hours. Who\'s Ruth Coyle? What\'s it a signal for? They wrote it down. They made him do it again, slowly.\n\nThey\'ve drawn it. It\'s a picture of my hand.',
    wait: 'I\'d send a wave with you. I don\'t dare to. I\'ll just stand here.',
    done: 'It\'s gone through! Lark took it. She says that Ruth looked at it, and she said, "What does he want?"\n\nWhat do I want! Eleven years.\n\nI got the drawing, look. They\'d found it in the hut. It\'s really very good. It looks just like my hand. I\'m going to send it to her. I\'ve written "nothing" on the back.',
    goals: [hold('riverhand_toll', 'The Riverhand Toll lifted')], pay: { gear: ['wrists', 'neck', 'offhand'] },
  },
  east_count: {
    level: 22, name: 'Counted Coming In', giver: 'addicott', after: ['arrivals'], minLevel: 20, weight: 1.3,
    text: 'I stand on that gate and I say, "Name and business." Thirty years.\n\nThere\'s another gate now. Five hundred yards out, on the east road. The Eastern Count. The Committee calls it "a courtesy". And everybody who comes to me has already been asked it. They\'ve got it ready. They say it before I\'ve opened my mouth, and they hold their hands out, so that I can look at their thumbs.\n\nI don\'t look at thumbs. What do they want with people\'s thumbs? I had a child do it to me yesterday. She\'d got her sleeve rolled up. I need that gate gone. I can\'t do my job with people being so good at it.',
    wait: 'They\'ll ask you. Say, "Mind your own." It\'s what people always used to say to me. I miss it.',
    done: 'First cart in this morning. I said, "Name and business." He said, "Mind your own, you great lump, it\'s cabbages."\n\nI had to turn round and look at the wall for a bit.\n\nI\'ve told the lads that we\'ll only ask for the name. No. We\'ll say good morning, and then see.',
    goals: [hold('eastern_count', 'The Eastern Count taken down')], pay: { gear: ['head', 'back', 'ring'] },
  },
  bayonets: {
    level: 22, name: 'Never Breaks Any', giver: 'tamm', after: ['arrivals'], minLevel: 20, weight: 1.6, hard: true,
    text: 'Four thousand bayonets, I told you. Paid, collected, never a complaint. I said it was a funny sort of army that never breaks any. I thought that I was being droll.\n\nI was out along the river on Sunday, and there\'s that place that the Gazette calls "a cooperage". Barrel Fort. And there\'s a man on the wall, and he\'s got one of mine. I know my own work. I put a little twist at the shoulder.\n\nThere isn\'t an army. You know that. I know that. But somebody\'s been coming with an army\'s papers, and an army\'s money. I\'ve been arming them. Since spring. I\'d like my bayonets back.',
    wait: 'You can\'t miss them. They\'re the good ones.',
    done: 'Three thousand, eight hundred and six. They\'re in the yard. I\'ve been sat looking at them.\n\nI\'m going to melt them. I\'ve told the Committee it\'ll be railings, for the park. They were very pleased. They said, "What a confident gesture."\n\nI\'ve kept back two hundred. I didn\'t tell them that. I had a word with that Captain on the gate. We thought it might be as well if there was somebody to give them to.',
    goals: [hold('barrel_fort', 'Barrel Fort taken')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
  hayrick: {
    level: 22, name: 'It\'s Only a Hayrick', giver: 'purl', after: ['whose_shirt'], minLevel: 20, weight: 1.2,
    text: 'There\'s soot on my sheets. I put them out at five, white, and at seven they\'re grey. It\'s not chimneys. Chimney\'s greasy, it wants soda. This is straw.\n\nI asked. I was told, "It\'s only a hayrick, Mrs Purl." It\'s in the Gazette. "The great hayrick by the north road." Well, I\'ve got eyes. It\'s got a man on top of it. And it catches fire of an evening, and it\'s there again in the morning.\n\nI notice things. It\'s all I\'m any good for. And they\'ve begun to say to me, "You must have been mistaken." I\'m not mistaken. It\'s straw.',
    wait: 'Mind your cuffs. Straw ash gets into the weave, and then you\'ve got it for life.',
    done: 'White! Look at that. You could be married in it.\n\nI hung them all out, every one, right along the ridge where you can see it from the walls. And somebody came down from the Committee, and asked if I would mind very much taking them in. He said that it looked like a signal.\n\nI said, "It\'s only washing." I looked him in the eye. "You must have been mistaken."',
    goals: [hold('hayrick_beacon', 'The Hayrick Beacon put out')], pay: { gear: ['chest', 'wrists', 'trinket'] },
  },
  rest: {
    level: 23, name: 'He Likes to Be Rested', giver: 'ruth', after: ['north_road'], minLevel: 21, weight: 1.3,
    text: 'Did Sander wave? Never mind.\n\nThey bring their horses to me from the Quartermaster\'s Rest. "Lodgings for commercial gentlemen," that\'s what it is in the paper. I do the feet. And I hear them talk. They talk in front of me, I\'m only holding the hoof.\n\nThey\'ve got everything in there that Aldercote\'s lost. Every ham. Maudlin\'s blankets. They\'ve got a sack of our door keys, with labels on, for when they want to come in. He\'s got forty clocks. He likes to be rested, the Quartermaster. He has them all stopped.\n\nI\'ve put a loose nail in all eleven horses. They\'ll not get far. It\'s a good day for it.',
    wait: 'It\'s a quarter to four. It\'s always a quarter to four, in there.',
    done: 'I\'ve got the clocks in the loft. All forty going. You can\'t hear yourself think. The horses hate it.\n\nPeople come in for theirs. They stand there, with their heads on one side, and they say, "That\'s her." I don\'t know how they do it. They\'re all ticking.\n\nThere\'s one left over. Tell Sander, if you see him. No. I\'ll send it him. He\'ll think I want something.',
    goals: [hold('quartermasters_rest', 'Quartermaster\'s Rest cleared')], pay: { gear: ['legs', 'feet', 'neck'] },
  },
  their_fire: {
    level: 23, name: 'One of Them Got an Answer', giver: 'dole', after: ['dark_beacon'], minLevel: 21, weight: 1.3,
    text: 'I lit mine. Put that down first. I lit it, and it was seen, and nobody came.\n\nThere\'s one over there now. The Cinder Basket. It\'s one of theirs. They light it, and do you know what? Somebody comes. Every time. It\'s lit at nine, and there\'s a wagon by ten. I\'ve sat here and I\'ve timed it.\n\nI\'m not a bitter man. I\'ve had three years to get bitter in, and I\'ve used them for something else. But I can\'t look at that every night. It isn\'t that it\'s burning. It\'s that it works.',
    wait: 'If you leave the basket, I could use the basket. Mine\'s rusted through.',
    done: 'It\'s dark. I sat and looked at it being dark until about eleven.\n\nNobody\'d come to mine for three years, and then this morning there were four of them, up the hill, with their hats in their hands. From Aldercote. They said, "We saw that one go out, and we thought that you might like some help with yours."\n\nI\'d forgotten how to do it. You have to hold the ladder.',
    goals: [hold('cinder_basket', 'The Cinder Basket put out')], pay: { gear: ['shoulders', 'offhand', 'ring'] },
  },
  signature: {
    level: 23, name: 'I\'ve Got the Docket', giver: 'ferrow', minLevel: 21, weight: 1.3,
    text: 'Forty carts. They said, wait here for the signature. I\'ve got the docket. It\'s dry.\n\nWell, somebody\'s come. They\'ve put tents up, over there. Greyfield. And this officer came across with a pen, and he said, "I\'ll sign for those." It\'s what I\'ve been waiting for! Three years!\n\nAnd I looked at his coat. And I looked at the docket. It says, "To the Ninth of Foot." And I said, "Are you the Ninth of Foot?" and he laughed.\n\nI haven\'t let go of it. They\'ve had six carts in the night, but they\'ve not had the docket. He\'s coming back tomorrow with more men. I don\'t think I can wait any longer.',
    wait: 'I\'d come with you. But somebody has to be here, in case the right person turns up.',
    done: 'They\'ve gone? All of them? I got four of the carts back. The oranges I\'d already eaten.\n\nI\'ve been thinking. The right person isn\'t coming, is he?\n\nYou sign it. Go on. There. "Received." I don\'t care what you put. That\'s a signature.\n\nIsn\'t that nice. I can go home. I don\'t remember which way it is, but I expect that the horses do.',
    goals: [hold('greyfield_tents', 'The Greyfield Tents struck')], pay: { gear: ['back', 'hands', 'waist'] },
  },
  in_triplicate: {
    level: 24, name: 'In Triplicate', giver: 'harle', after: ['north_road'], minLevel: 22, weight: 1.6, hard: true,
    text: 'Fort Inkwell.\n\nThe Gazette says it\'s a school. I went and looked in at a window. There\'s rows of desks. They\'ve got our boys in there, the ones who could write.\n\nThey write letters. "Dear Mother, I am well and have joined of my own accord." All the same one. They put different names. I had one from my sister\'s lad. He\'s never called her Mother in his life.\n\nI\'ve nothing against ink.',
    wait: 'North. I\'ll leave a lamp out.',
    done: 'Eleven of them came through last night. I gave them soup. They\'ve all got a lump, on this finger, here.\n\nMy sister\'s lad sat down at my table, and he wrote to her. It took him an hour. It says, "Dear Mam. Not dead. Boots gone. Is there any of that pie."\n\nI\'ve never read a better letter.',
    goals: [hold('fort_inkwell', 'Fort Inkwell taken')], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  listening: {
    level: 24, name: 'Say It Softly', giver: 'lull', after: ['walls'], minLevel: 22, weight: 1.6, hard: true,
    text: 'Closer. No, closer than that. They can hear us, you see.\n\nIt\'s called the Listening Fort. It\'s just there, over the wall. They\'ve great horns, on poles, brass ones. They point them at the houses. And in the morning somebody comes to the door and says, "We understand that you were unhappy last night."\n\nPeople have stopped talking. They nod to one another. I had a man in here who wanted to tell me something, and he looked at that hill, and then he wrote it on a slate, and showed me, and wiped it with his sleeve.\n\nHe\'d written, "I miss her." I should so like it if he could say it.',
    wait: 'I\'m speaking to the stone. They think that I\'m praying. I am, mostly.',
    done: 'Would you listen to that?\n\nIt\'s the whole of Aldercote. They\'ve been out in the street since six. They aren\'t saying anything. It\'s "pass the salt", and "your dog\'s in my garden". They\'re saying it at the top of their voices.\n\nHe came back, that man. He sat down there, and he told me all about her. It took until it got dark. She\'d a laugh like a gate.',
    goals: [hold('listening_fort', 'The Listening Fort taken')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  ashhand: {
    level: 24, name: 'Nothing Against You', giver: 'maudlin', after: ['in_triplicate', 'listening'], minLevel: 22, weight: 2.2, hard: true, group: 3,
    text: 'Sit. Boots off. I\'ll talk while I do this, or I\'ll throw something.\n\nThere\'s a man at Ashhand Keep that they call the Provost. The Gazette\'s got him down as "a visiting jurist". He tries people. He\'s ever so fair. He hears both sides, and he says, "I\'ve nothing against you," and then it\'s forty days, on the wheel, or it\'s the wall.\n\nThey send me the ones who\'ve done the forty days. I do feet. I can do most things with a foot. I had a girl in on Monday, she\'d taken an apple. He\'d said to her that he\'d nothing against her. I\'m a nun. I\'ve got something against him.',
    wait: 'Take people. Take dry socks. If he starts reading you your rights, don\'t let him get to the end of it.',
    done: 'And did he say it? He did, didn\'t he. Right to the last.\n\nI\'ve had sixty-two pairs through here since yesterday. I\'ve run out of basins. I\'ve got them soaking in the font.\n\nThe girl with the apple came in, to help. She does the drying. I said to her, "There\'s a bowl of apples in the vestry." She said, "Am I allowed?" and I had to go and count bandages.',
    goals: [hold('ashhand_keep', 'Ashhand Keep taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 25 },
  },
  not_a_hill: {
    level: 24, name: 'It Isn\'t Good News', giver: 'bray', after: ['bayonets', 'hayrick', 'on_the_plinth'], minLevel: 22, weight: 2.2, hard: true, group: 3,
    text: 'Good news! It\'s nearly always\n\nI can\'t do it. I\'ve got it here. "The new pavilion on the hill was greatly admired by strollers." I\'m to cry it at noon. It\'s Taxman\'s Hill. It\'s a keep, it\'s got four towers and a wall, and it\'s six hundred yards away! They can see it! They\'ll be stood there looking at it, over the top of my head, while I say "pavilion"!\n\nI asked. I always ask. I said, "Is it good?" and they said, "Jonquil, it\'s house style."\n\nI\'ve got a very loud voice. It\'s the only thing I\'ve got. I\'ve never once said anything with it. If you go up there, I\'ll tell them what it is.',
    wait: 'It\'s ten to twelve. I\'ve been stood here since ten to twelve yesterday.',
    done: 'I did it. I got up on the plinth, and I rang the bell, and I said, "There\'s a castle on that hill! It isn\'t a pavilion! They\'ve been there for three years, and we\'ve all been walking round it! And somebody\'s just gone up there and TAKEN it!"\n\nNobody said a word. And then old Nayle, up in the tower, who\'s as deaf as a post, shouted down, "WE KNOW!"\n\nAnd everybody laughed. The whole square. I\'ve never made anybody laugh before. I\'ve only ever told them good news.',
    goals: [hold('taxmans_hill', 'Taxman\'s Hill taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 25 },
  },
  correction: {
    level: 24, name: 'A Correction', giver: 'bray', ender: 'button', after: ['not_a_hill'], minLevel: 22, weight: 0.6,
    text: 'Would you take something to the boy with the papers? He\'ll be by the gate.\n\nThere\'s a bit on the back page called "Corrections". It\'s always been empty. They\'ve never been wrong before. I\'ve written one. It\'s rather long.\n\n"For harvesters read soldiers. For cooperage read fort. For hayrick, for pavilion, for school." It goes on like that. And then at the bottom, I\'ve put, "For the line holds, read, we don\'t know. Nobody\'s written." I thought that people might like to have it all in one place. They could cut it out.\n\nAnd ask Mrs Abney what she thinks. She reads it out to the kitchen.',
    wait: 'He\'ll want a penny for it. Give him tuppence.',
    done: 'Gazette! Get your, hang on. This is TODAY\'S.\n\nIt\'s never today\'s! It\'s always yesterday\'s. It\'s got ink that comes off!\n\nCan I shout it? All of it? What, even the bit about the hayrick?\n\nMister, I\'ve sold these for two years. I\'ve never read one, I just shout what they say. I can read, you know. I just never thought that there was anything in it.',
    goals: [[ask('abney', 'Ask Mrs. Abney', 'Give it here. "For harvesters read soldiers." Hm. "For the line holds, read, we don\'t know." I\'ve said that over the sink every morning for three years. Nobody ever printed it. You\'ve spelled "cooperage" right. I\'d not change a thing.')], [see('The correction taken to Button')]], pay: { gear: ['neck', 'trinket'] },
  },
};

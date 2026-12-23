import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Elderwood, and to whom. The Kiln wants eleven thousand trunks, and nobody asked. Serle, whose
 * grandfather was appointed to speak for the trees, brings it before a court that fell in a hundred years ago. Levels 15 to 20.
 */
export const COURT: Readonly<Record<string, TaleDraft>> = {
  served: {
    level: 17, name: 'Served by Hand', giver: 'serle', minLevel: 15, weight: 1.2,
    text: 'In the matter of the Trees, against the Host. I have it all drawn up. It wants serving.\n\nOne must put it into a person\'s hand, that is the law. I have been twice to the High Stand. They have built it round an oak of four hundred years, and they were very pleasant. They said, "What is it, Grandad?" and they lit the brazier with it.\n\nI have made another copy. I find that I am rather angry. Would you see to it that there\'s nobody left up there who isn\'t listening, and lay it where they\'ll find it?',
    wait: 'North-west of here. Say, "You have been served." It has to be said out loud. I practise it.',
    done: 'And you said it? Aloud? How did it sound?\n\nThen it\'s begun. Do you know, my father had this gown, and his father, and none of us has ever once been in a court. I\'ve got the moth out of it.\n\nI shall need witnesses. They must come of their own accord. One can\'t summon a person. One can only let it be known that somebody will write it down.',
    goals: [hold('high_stand', 'The High Stand served notice')], pay: { gear: ['wrists', 'head', 'back'] },
  },
  green_wood: {
    level: 15, name: 'It Screams', giver: 'jessamy', minLevel: 13, weight: 1.2,
    text: 'Can you hear that? No? You\'ve slept, then.\n\nYou burn wood that\'s dead. It ticks. It\'s company. If you put green on it spits, and the wet comes out at the ends, and it makes this noise. It\'s only steam. I know that it\'s only steam.\n\nThere\'s a lot of them in tents, off to the north-east, Stump Camp. They burn whatever they\'ve cut that morning. All night long. And I sit here on my one leg, and I\'m meant to stay awake, and I do. Oh, I do. Go and put them out.',
    wait: 'If I\'m asleep when you come back, kick the stool.',
    done: 'Listen. No, listen. That\'s nothing, that is. That\'s just the dark.\n\nNolly\'s gone off. He\'s asleep sitting up, with his mouth open, look at him.\n\nIf there\'s anybody writing down what they did, you can say I\'ll tell it. I don\'t know about laws. I can do the noise for them. I\'ll do it in front of anybody.',
    goals: [hold('stump_camp', 'The fires at Stump Camp put out')], pay: { gear: ['feet', 'hands', 'waist'] },
  },
  ground: {
    level: 17, name: 'I Saw Ground', giver: 'ines', minLevel: 15, weight: 1.2,
    text: 'I rake. I expect they told you. Since I was nineteen. And there was one day I\'d got nearly to the edge, and I saw ground. I\'ve thought about it all my life. It was brown.\n\nWell, they\'ve got ground. North-east of me, they call it Rootpit. They cut the trees, and then they dig up what\'s left, so it can\'t come back. There\'s nothing on it. Not a leaf. It\'s a quarter of a mile of brown.\n\nI went and stood there with my rake. I\'d got nothing to do. I never want to see it again.',
    wait: 'Take a rake, if you like. No, I suppose that you\'ve got your own thing.',
    done: 'It blew, last night. I went over this morning, and it was all covered. Ankle deep. Oak, mostly.\n\nI stood there, and I thought, well, that wants raking. And then I thought, no. Let it lie. I went home and I had my breakfast sitting down.\n\nI\'ll be a witness. I\'ll say what colour it was.',
    goals: [hold('rootpit', 'The digging at Rootpit stopped')], pay: { gear: ['legs', 'back', 'neck'] },
  },
  wrong_light: {
    level: 17, name: 'I\'ve Got the Drawing Here', giver: 'sculley', after: ['served'], minLevel: 15, weight: 1.2,
    text: 'Look! There\'s a light! Up there, on Crow Platform! I came out this morning and I thought, that\'s it, they\'ve started, that\'s my light on the end of my wall!\n\nI\'ve got the drawing here. It\'s meant to be out in the water.\n\nThat one\'s on a dead elm, and it looks inland. It isn\'t for boats. It\'s for telling them when one of our lads goes into the trees. And I\'d waved at it! I\'d waved my hat! Put it out, will you? I\'m not having the first light in Mossmouth be that one.',
    wait: 'You get up there by the back, where the hide carts go. I\'d come, only there\'s the drawing to look after.',
    done: 'It\'s down. I had the lads bring me the basket off the top. It\'s good iron.\n\nSo I\'ve hung it off the end of the jetty. There\'s no wall, I know there\'s no wall. It\'s on a pole. But we lit it, and Wilmot rowed out, and he rowed back, and he said that he could see exactly where he was!\n\nIt\'s a beginning. I\'ve put it in on the drawing.',
    goals: [hold('crow_platform', 'The light on Crow Platform put out')], pay: { gear: ['wrists', 'ring', 'offhand'] },
  },
  full: {
    level: 18, name: 'That\'s Full', giver: 'odger', after: ['served'], minLevel: 16, weight: 1.5, hard: true,
    text: 'Hear that? That\'s empty. Hear that? That\'s full. Everybody knows that I do that.\n\nI went up to Fort Splinter with forty barrels, for their nails. And while the fellow was counting them I gave the wall a knock. You know. Just in passing. It\'s whole trunks, with the bark on.\n\nIt was full.\n\nI did it again, further along. Full. Full. They\'d only cut them that week. I\'ve not been able to knock on anything since. I made a bucket yesterday, and I put it down very gently.',
    wait: 'North-west of the harbour. When you get there, knock on it. Then you\'ll see.',
    done: 'I went up, when it was quiet. I did the whole length of it with my knuckles.\n\nSome of them were empty by then. But there\'s eleven in the north corner, where it\'s wet, and they\'re full. They\'ve got feet down. I\'ve told the lads that nobody\'s to touch that corner.\n\nI\'ll swear to it. I\'m a cooper. It\'s the one thing that I do know.',
    goals: [hold('fort_splinter', 'Fort Splinter taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  lovely_smell: {
    level: 18, name: 'It Smells Lovely', giver: 'petra', after: ['served'], minLevel: 16, weight: 1.5, hard: true,
    text: 'Breathe in! No, not that, that\'s only the pits. Behind it. There! Do you get it?\n\nIt\'s fresh oak. It comes down the stream from Sawpit Fort. They\'ve two hundred men up there at it, and the dust goes in the water, and by the time that it gets to me it\'s as thick as porridge. It\'s the best smell there\'s ever been in this town. People have been opening their windows.\n\nI tan hides, my love. I need oak bark. I know what one tree smells like. I know what ten do. I can smell how many. Go and stop it, before I start to like it.',
    wait: 'Upstream. Follow your nose. For once in your life you\'ll enjoy it.',
    done: 'There. Back to normal. Horrible. Isn\'t it wonderful?\n\nWilmot\'s shut the window. They\'ve all shut the windows. I went down the whole street this morning breathing in, and I cried like a child.\n\nEleven hundred and something. That\'s what I\'ll tell him, the old boy in the gown. I\'d put my nose on it.',
    goals: [hold('sawpit_fort', 'Sawpit Fort taken')], pay: { gear: ['chest', 'weapon', 'shoulders'], rarity: 'rare' },
  },
  through_the_house: {
    level: 18, name: 'Through the House', giver: 'maris', after: ['served'], minLevel: 16, weight: 1.2,
    text: 'You\'ll have heard about my house. It leans. A tree wants it. We\'ve got used to each other.\n\nMy sister\'s is worse. She\'s on the south road, in the big beech. It was. They wanted a gate there, and they couldn\'t be bothered with going round, so they\'ve sawn it down the middle. You go in at her front door, and out through the pantry, and there\'s a man sat at her table who wants tuppence.\n\nShe\'s in with me. She keeps on getting up in the night to see who\'s in her kitchen. It\'s called the Split Trunk now. It was called "Come In".',
    wait: 'Wipe your feet on the way through. I know. She asked me to say it.',
    done: 'She\'s gone back. I said, "Ann, you\'ve no middle." She said, "I\'ve a very good left and a very good right."\n\nShe\'s put a rope across, with washing on it. If you\'re going south you have to duck under her sheets. And she comes out and has a look who it is, and nine times out of ten they stop for tea.\n\nShe\'s calling it "Come Through".',
    goals: [hold('split_trunk', 'The Split Trunk opened')], pay: { gear: ['feet', 'hands', 'ring'] },
  },
  wrong_quiet: {
    level: 18, name: 'Quiet on the Wrong Side', giver: 'hild', after: ['served'], minLevel: 16, weight: 1.4,
    text: 'Sit. Hold that wool. Don\'t talk.\n\nNorth\'s quiet. It\'s always been quiet, that\'s what it\'s for. I\'ve my back to it. But I listen south, of an evening, while I knit. There\'s creaking. There\'s an owl who thinks he\'s funny.\n\nIt\'s gone quiet on that side as well. It began over by the lake, at Barkstrip. They take the bark off, all the way round, up as high as a ladder goes. Then they leave them stood there. It takes a tree till spring to find out. I\'m between the two of them now. I\'ve dropped a stitch.',
    wait: 'They\'ll look all right, the trees. They\'ve still got their leaves on. That\'s what I can\'t bear.',
    done: 'Wenna\'s been. With her clay and her bandages, and that mouth on her. She says she can save the ones they\'d only started. She went on for an hour about the others. I learned some words.\n\nI\'ve been listening. There\'s one creak.\n\nAnd there\'s that owl. He isn\'t funny. I laughed, though.',
    goals: [hold('barkstrip', 'The knives at Barkstrip stopped')], pay: { gear: ['shoulders', 'waist', 'trinket'] },
  },
  teeth: {
    level: 19, name: 'Paid in Teeth', giver: 'linnet', after: ['served'], minLevel: 17, weight: 1.4,
    text: 'I need your advice, it\'s about an entry.\n\nYou know that they collect. The landlords. Spoons, and gloves, and so on, if somebody\'s behind. Well, this morning they came to me, eleven of them, in a row, and they laid something out on my step, very neatly, by size. It was teeth. Off saws! Two hundred and forty!\n\nThey\'ve been calling at the Long Saw Yard, you see. For the rent. And they\'ve been taking what they could carry. But they\'re only so high. They looked at me. They want it to go in the book as a part payment. I think that they\'re asking if anybody could go and collect the rest.',
    wait: 'Thursday\'s put his glove on. The one. I think he means to come with you.',
    done: 'They came again! They\'d got the big blade, from the pit. It took thirty of them, underneath, like ants. They stood it up against my wall.\n\nI said, "I can\'t possibly write that this settles it." And Thursday looked at me. And then he went and patted the ground, where the door is. As if to say, you\'re all right.\n\nI\'ve got it in red ink. "Received."',
    goals: [hold('long_saw_yard', 'Rent collected at Long Saw Yard')], pay: { gear: ['chest', 'legs', 'hands'] },
  },
  splinter: {
    level: 19, name: 'A Man With a Splinter', giver: 'cade', after: ['served'], minLevel: 17, weight: 1.2,
    text: 'They were very kind to me, the spiders. I say so to everybody. People move their chairs.\n\nThere\'s a bar across the road here, Bracken Bar. And last week one of the soldiers had a splinter, in his thumb. He was making a fuss. So in the night they came, and they took him home, and saw to it. He\'ll be so comfortable.\n\nBut his sergeant wants him back. They\'ve been going in with torches. They\'re burning the wards. There are people in there who\'ve only just got off to sleep. I can hear it all from here. Would you ask them to stop? I\'d go, but I might not come back. I might not want to.',
    wait: 'You\'ll see threads across the path. Step over them. They\'re not traps, they\'re only so that somebody knows.',
    done: 'He\'s back. The one with the thumb. They\'d discharged him! He walked out of there this morning with it all bandaged, and there wasn\'t anybody left at the bar to report to.\n\nSo he sat down here with me. He said, "They tucked me in." I said, "I know."\n\nHe\'s staying on for a bit. We don\'t talk about it much. It\'s very nice to have somebody to not talk about it with.',
    goals: [hold('bracken_bar', 'Bracken Bar pulled down')], pay: { gear: ['wrists', 'neck', 'back'] },
  },
  in_time: {
    level: 19, name: 'In Time With Me', giver: 'osk', after: ['served'], minLevel: 17, weight: 1.2,
    text: 'I sing while I work, so I know where I am. You sing back. It\'s a safe sort of thing to do up here.\n\nAbout a month ago somebody sang back. Well, not sang. It was a knock, on the beat. "And it\'s one for the road," knock, "and it\'s two for the stone," knock. I thought, that\'s friendly! So I did all the verses. I did it every day. I put in some new ones.\n\nIt\'s axes. It\'s Axe Row. It\'s sixty men, and they\'ve been working to my song. They\'ve got through twice as much as they used to. I haven\'t sung for three days, and I\'ve got lost twice. Go and stop them. I want it back.',
    wait: 'South of here. If you\'ve got to hum, hum something in three. It puts them off.',
    done: '"And it\'s one for the road."\n\nHear that? Nobody.\n\nI\'m going to need another tune. I\'ll never get through that one now without hearing them come in on it. Jorun\'s got one about a herring. It hasn\'t got any beat to it at all. It just goes on.',
    goals: [hold('axe_row', 'Axe Row broken up')], pay: { gear: ['feet', 'head', 'offhand'] },
  },
  judgment: {
    level: 20, name: 'The Trees Against the Host', giver: 'serle', after: ['green_wood', 'full', 'lovely_smell', 'teeth'], minLevel: 18, weight: 2.2, hard: true, group: 3,
    text: 'It was heard last night, at the old stones. The roof\'s gone, but there\'s a bench. I had four witnesses. One of them did a noise. There were twelve in the jury, about so high, all with a light on.\n\nThe other side failed to appear. So I waited an hour, as one must, and I put my case, and they went out. They came back in. They laid down a spoon.\n\nI believe that that is a verdict. It says, "Get them out." They\'ve a hall over by Thornglade, eleven thousand trunks, and one Jory Split who sits in it. I am ninety. I can only say it. Somebody has to carry it out.',
    wait: 'Hewn Hall. Take the paper with you. It\'s got a seal on. It\'s jam, but it\'s a very good impression.',
    done: 'Carried out.\n\nMy grandfather had a case. My father had it after him. They used to say to me, "It will come to court, boy." I don\'t think that either of them believed it. I didn\'t. I got the gown out every spring and I shook it.\n\nWe have won. I\'m not at all sure what one does next. I think that one goes home, and tells them.',
    goals: [hold('hewn_hall', 'Hewn Hall cleared')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 21 },
  },
  in_leaf: {
    level: 20, name: 'It\'s Come Into Leaf', giver: 'serle', ender: 'bettany', after: ['judgment'], minLevel: 18, weight: 0.6,
    text: 'I went round and told them. It took all day. I did the oaks first.\n\nI\'d like Bettany to know as well, at the hedge. She\'s got that hall at the end of her road, and she\'s had to look at it for three years. Tell her that it\'s empty. Tell her that she may do as she likes with it, it goes to the parish.\n\nShe\'ll talk. Let her. She\'s had nobody but the hedge.',
    wait: 'She\'s on the gate. She\'s always on the gate. I\'ve put in a word about her evening off.',
    done: 'Empty? Is that what he told you, empty? You come here, you stand there. Look at it!\n\nThey put it up in such a hurry, didn\'t they? They never took the bark off. They never dried it. They just stood them in the ground, wet, eleven thousand of them, side by side. It\'s come into LEAF. The whole hall has! There\'s a wren in the gatehouse!\n\nI\'m not on tonight. I\'ve got my evening. I\'m going to go and sit in it.',
    goals: [see('Tell Bettany at the hedge')], pay: { gear: ['neck', 'trinket'] },
  },
};

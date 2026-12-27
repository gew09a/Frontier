import { see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/** Here one is asked whose one is. The Host asks what one is worth, and writes it on a ticket. Levels 46 to 50. */
export const WORTH: Readonly<Record<string, TaleDraft>> = {
  next_valley: {
    level: 47, name: 'In the Next Valley', giver: 'mim', after: ['boots_off'], minLevel: 45, weight: 1.5,
    text: 'If you snore, there\'s a bed in the next valley. I say that to everybody.\n\nThere\'s two hundred of them in it.\n\nThey\'re to the north. Shed Skin. They\'ve got nails in their boots, and a man who shouts the time. And at night they snore, all two hundred, and after a bit they fall into step.\n\nPillow\'s breathing with it. I put a cup of water on the floor and it goes in rings. Nora says that he\'s only dreaming. He isn\'t. I\'ve done his breakfast noise and he didn\'t move. He\'s holding his breath.\n\nI\'m not one to turn folk out in the night. But I want that bed back.',
    wait: 'Socks. Over the boots. Over your boots, not theirs.',
    done: 'Listen. No. Nothing.\n\nThey went off down the road at about two. There was one who had his boots off, and he was carrying them. He looked in at the window. He made a sort of face, like that. Is this all right? And I nodded.\n\nThat one\'s in the next valley now. He\'s got it to himself.\n\nHe does snore. But it\'s only the one. It\'s quite company.',
    goals: [hold('shed_skin', 'Shed Skin sent on')], pay: { gear: ['feet', 'back', 'ring'] },
  },
  two_gates: {
    level: 48, name: 'What They\'d Fetch', giver: 'gerda', after: ['whose'], minLevel: 45, weight: 1.5,
    text: 'Whose are you? Next! Whose are you? There isn\'t a next. There\'s been nobody next since Tuesday, and I\'ll tell you for why. There\'s another gate! Just west, in front of mine! It\'s made of planks!\n\nThe Jawgate. And they don\'t ask whose you are, they ask what you\'re worth. They\'ve a man with a stick who looks at your teeth. He told old Mrs. Elbow that she was tuppence.\n\nShe\'s buried three husbands, and she does the flowers! Twenty-two years I\'ve stood in this rib, and I\'ve never told a soul what they\'d fetch. You ask whose somebody is because there might be somebody missing them.\n\nGo and have that down.',
    wait: 'Go through the middle of it, if you can. That\'s how it\'s done with a gate.',
    done: 'Next! Whose are you? Next! Oh, it\'s like music.\n\nThey\'d a box there with everybody\'s ticket in, what they\'d been put down at. I\'m handing them back. I say, "You can keep it or you can eat it."\n\nMrs. Elbow had a look at hers. And she got out her pencil, and she wrote a word after it. "Tuppence each."\n\nI don\'t know what she means by that. But she went under that rib like a duchess.',
    goals: [hold('jawgate', 'The Jawgate taken down')], pay: { gear: ['chest', 'wrists', 'neck'] },
  },
  his_thumb: {
    level: 48, name: 'Slight Tear', giver: 'spindle', after: ['teeth'], minLevel: 45, weight: 1.5,
    text: 'There is a light in my window. I had grown used to not having a window, and now there is a light in it.\n\nThey sit up there to the southwest with a brass tube. "Quiet Beacon." And one of the upright ones was with them, in a good coat. He shut one eye, and he held up his thumb, and he moved it along me from the one end to the other. And then he wrote it down.\n\nI have been stared at. I have been shot at, and wept over, and once somebody threw a goat. I have never before been measured.\n\nPut it out. And bring me what he wrote. I should like to see if he has got my waist right.',
    wait: 'I am sitting up perfectly straight. I always sit like this.',
    done: '"Wing, left, four hundred. Wing, right, four hundred, slight tear. Temper, deduct."\n\nSlight tear! I\'ve had that since I was ninety, and nobody has ever had the bad manners to mention it.\n\nDeduct. Well.\n\nHe has got everything wrong. The waist, the age, he has me down as green. But it\'s a curious thing. In seven hundred and four years nobody had ever written down what I was like.\n\nYou may burn it. No. Leave it there. I\'m going to correct it.',
    goals: [hold('quiet_beacon', 'Quiet Beacon put out')], pay: { gear: ['head', 'trinket', 'back'] },
  },
  on_account: {
    level: 48, name: 'It Had a Frame and Everything', giver: 'solly', after: ['weathercock'], minLevel: 45, weight: 1.5,
    text: 'There\'s a beacon out east, the Singed one. They light it when they see a dragon. And who comes to find out what all the fuss is about? Weathercock! He thinks that it\'s for him! He\'s come down and sat on it nine times. That\'s how it got the name.\n\nAnd now they want him to come. They\'ve got a chain up there as thick as I am. And do you know what they\'ve put down in the middle of it? A mirror!\n\nHe\'ll never get past that. He\'s a hundred and forty and he\'s not once seen his own back.\n\nHe\'s paid me for two barrels. Out of nine! He brought it himself, in his mouth. You don\'t put somebody like that on a chain.',
    wait: 'Cover the mirror up, first thing. Use your coat. Use my coat.',
    done: 'He\'d been already? He\'d gone off with the mirror, and there they all were, still holding on to the chain? Ha!\n\nIt\'s behind the bar. It was on the step this morning, with a label on. "On account." It\'s got a crack in it, so that\'s half a barrel.\n\nHe\'d breathed on the corner and he\'d written in it, with a claw, very small. "Is this what everybody sees?"\n\nI didn\'t know what to put. I\'ve left it a day. I\'ve put, "You want to see yourself from the front, son."',
    goals: [hold('singed_beacon', 'Singed Beacon put out')], pay: { gear: ['hands', 'legs', 'offhand'] },
  },
  by_weight: {
    level: 49, name: 'One Off Each End', giver: 'ada', after: ['whose'], minLevel: 46, weight: 1.5,
    text: 'That\'s a real tooth. I\'m not going to do the rest of it. I\'ve told that joke every day for thirty years, and I\'ve not felt like it since Monday.\n\nThey\'ve set up to the northeast, Rib Camp. They\'re buying bone. All of it! And they don\'t look at it. I had a pair of earrings on the table there, off the one dragon, one off each end, I\'ve been keeping them for somebody who\'d see it. And he tipped them in with the rest, and he said, "Four ounces."\n\nI said, "Don\'t you want to know what they are?" And he said, "Four ounces."\n\nThey\'ll want the Ribs next. There\'s people in there. My mother\'s in there. She\'d come to about eight stone.',
    wait: 'They\'re small. They look like nothing much. You have to hold them up together.',
    done: 'That\'s them! That\'s the left end, and that\'s the right.\n\nThey\'d been in the Ribs already, with chalk. They hadn\'t touched anybody. They\'d only put a number on. So I went along with a wet cloth. And I got to Mother, and I stood there, and I thought, I never said what she was, either. I only had them put the dates.\n\nI\'ve left one of the earrings with her. I\'ve got the other one in.\n\nPeople say, "Where\'s the pair to that?" And I say, one off each end.',
    goals: [hold('rib_camp', 'Rib Camp broken up')], pay: { gear: ['neck', 'shoulders', 'waist'] },
  },
  price_list: {
    level: 49, name: 'Upright, Per Dozen', giver: 'reader', ender: 'magda', after: ['wrong_house'], minLevel: 46, weight: 0.7,
    text: 'One has had a new kind of paper in. One reads letters, claims, condolences. This is a price list.\n\n"Dragon, large, by the wing. Dragon, small, by the pair. Upright, house-trained, per dozen." And one knows the hand. He was Second Inkwell, with a family on the ridge. He did a beautiful capital D.\n\nHe has a name now. Vess. One had wondered what he took, to get it. He didn\'t take anything. They gave it to him. It was on the form.\n\nIf one asks him whose he is he says, "The Host\'s." He says it as if it were a good price. Would you take this to the huntswoman, at the camp in the south? She\'s on it too. "Hunters, four, used."',
    wait: 'One has made a copy. It took no time. He left such nice margins.',
    done: '"Used."\n\nWell. That\'s fair.\n\nAnd he\'s got her down, the red one. "Female, bad-tempered, four hundred the wing." I was two years after her. I know what she\'s like in the rain. I know which foot she leads with. He\'s never set eyes on her, and he\'s sold her twice.\n\nYou\'d think that I\'d be glad. I\'ve got twenty-six good reasons to be glad.\n\nI\'m not. Give me a minute, I\'m trying to see what it is.',
    goals: [see('Take the list to Magda Rook')], pay: { gear: ['ring', 'wrists'] },
  },
  ninth_bone: {
    level: 50, name: 'It Is Her Ninth', giver: 'ploughshare', after: ['she_says'], minLevel: 47, weight: 1.8, hard: true,
    text: 'They have. A fort. To the east. It is. White.\n\nIt is. Her back. It is. The ninth. Bone. I know it. When I was small. I used to. Slide.\n\nThey have cut. Windows. In it.\n\nI went. I said. Good day. That. Is my mother. And they said. Have you. A receipt.\n\nI do not. Get cross. It is bad. For the beans. I have been. Sitting here. Since Tuesday. Not. Getting cross.\n\nPlease. Go there. Before. I stop.',
    wait: 'I am. Counting. Beans. There are. Four thousand. I have. Counted them. Twice.',
    done: 'It is. Empty?\n\nI went. To look. I put. My chin. On it. It is. Still. The right. Shape.\n\nThey had. A shelf. With cups. I washed. The cups. I do not know. Why. Somebody. Had to.\n\nThere was. One small man. Left. He was. Under the stairs. He said. He was sorry. About the windows.\n\nI said. Can you. Pick up. Stones.',
    goals: [hold('fort_vertebra', 'Her ninth bone emptied')], pay: { gear: ['weapon', 'chest', 'legs'], rarity: 'rare' },
  },
  nil: {
    level: 50, name: 'By the Wing', giver: 'magda', after: ['price_list', 'ninth_bone'], minLevel: 47, weight: 2.4, hard: true, group: 3,
    text: 'That\'s Scalebreak, northwest. They\'ve got hooks all along the wall, and a number under every hook. There\'s nothing on them. That Vess has sold it all already, and now he wants it fetched.\n\nI\'ve hunted all my life. You lie out in the wet for a fortnight, and at the end of it one of you\'s dead, and you sit down beside it and take your hat off. He\'s never once got his knees dirty. I think that\'s what it is.\n\nTake people. Good ones. I had thirty, and I sat them down to eat, so don\'t sit down.\n\nHe puts a price on you. Out loud, and on the ground, right where you\'re standing. Don\'t be standing there.',
    wait: 'I\'ve cleaned the good knife. I don\'t know who for.',
    done: 'It\'s down, then. I saw the hooks go.\n\nThis was sewn into his collar. It\'s one of his own tickets. "Upright. No wings. Nil." He\'d filled it in himself. It\'s lovely writing.\n\nI showed it to that lad by the gate, in the pressed coat. He read it for a long while. Then he got out a pencil, and he put a line through the "Nil", very straight. He asked me what one would write there instead.\n\nI said, what do you think?\n\nHe\'s written, "Somebody\'s."',
    goals: [hold('scalebreak', 'Scalebreak taken')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'epic', ilvl: 51 },
  },
};

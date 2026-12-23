import { kill, see, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** The lake road: eleven empty stools, some very good sewing, and who changes the dressings. Levels 16 to 19. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'silk_water', { inside: 'silkfall' });
export const SILK: Readonly<Record<string, TaleDraft>> = {
  eleven_short: {
    level: 16, name: 'Eleven Stools', giver: 'mab', ender: 'cade', after: ['notice'], weight: 0.5,
    text: 'I know what they drink, that\'s how I know they\'re gone. Corwin with his reeds. Both the Latches. Old Bette, who can\'t be lost, she\'s never been anywhere. They went up by the lake one at a time, and every one of them had hurt himself first. That\'s what I can\'t get past. Cut hand, bad foot, boil. Nobody\'s gone who was well!\n\nThere\'s one came back. Cade. He won\'t come indoors. He\'s got a tent on the lake road, and he sits and looks at the water as if he\'d left a pan on. You try him. He won\'t talk to me, and everybody talks to me.',
    wait: 'He was a woodcutter. He could drink six. Now he asks for hot water.',
    done: 'You\'re not hurt, are you? Show me your hands. No. That\'s good. Then they won\'t trouble themselves.\n\nI put an axe in my shin. I lay there and I thought, well, that\'s me. And then there was a sort of soft, quick knitting. Five weeks I was in there. I have never been so well looked after.',
    goals: [see('Find Cade on the lake road')],
  },
  bundles: {
    level: 17, name: 'Nobody Signs Them Out', giver: 'cade', after: ['eleven_short'],
    text: 'People say they eat us. I can see how it looks. But nobody goes to eat a man, and then five weeks later sends him home with his toenails cut.\n\nThere\'s some hanging along the shore who are done. They\'re well, you can tell by the colour. They ought to go home, only it\'s nobody\'s job to say so. Would you cut five of them down? Hold on to them when they come out, they\'ll be dozy. And don\'t be put out if they ask you to put them back.',
    wait: 'If it\'s hot to the hand, leave it hanging. That\'s the fever ones.',
    done: 'Were they clean? Yes. And did you see the hems? My mother couldn\'t sew like that, and she sewed for the gentry.\n\nTwo of them asked for their pillow. I know. I\'d one as well. It\'s only silk with moss in. I still can\'t get off without it.',
    goals: [use('bundle', 5, 'Bundles cut down', 'silk_water')], pay: { gear: ['chest', 'back'] },
  },
  dressings: {
    level: 17, name: 'Lift a Corner', giver: 'cade', ender: 'wenna', after: ['bundles'],
    text: 'It isn\'t us they came for. We\'re only by the way. You go up the bank and look at the trees.\n\nDone up to the crown, all of them, and everybody says, see what those things have done to the wood. That\'s what I said. But I was lying there for five weeks with nothing to look at, and I saw one of them come and change it. Fresh on, old one off, folded.\n\nLift a corner. Do seven, so you\'re sure. Then go and tell Wenna, she\'s by the Rows with a bucket. She\'ll not want to hear it.',
    wait: 'Tuck it in again after. They do it like a bed.',
    done: 'Hold this bucket. Say that again.\n\nTap holes, packed, and the silk pulled tight, and it\'s closing underneath.\n\nI\'ve been burning those webs. Three years. I went along behind the spiders with a torch, saving the wood from them, and I was proud of my damned self.\n\nRight. Right! How do you ask a spider for bandage?',
    goals: [use('dressing', 7, 'Dressings looked under', 'silk_water')], pay: { gear: ['wrists', 'feet'] },
  },
  bodkin: {
    level: 18, name: 'Three Scars', giver: 'cade', after: ['dressings'], hard: true, weight: 1.6,
    text: 'There\'s one of them who isn\'t right. The others won\'t work with her. Bodkin, we called her. She does the stitching, she\'s very quick, and there\'s not the wounds there were, now that people keep away. So she makes them. Only a small one. And then she\'s so pleased. You can hear it.\n\nShe did my leg again. It was better, and she did it again. She did it three times.\n\nI didn\'t like to say, when they\'d all been so kind. She\'s down at the water\'s edge. She jumps, and what she spits makes your feet slow.',
    wait: 'If she lets you think you\'ve hurt yourself, you haven\'t. Look first.',
    done: 'Did she say anything? No. I know they don\'t. I know that.\n\nI\'ve been looking at this leg. There\'s three scars. That one\'s the axe, and that one\'s mine, I did that. I\'d just like to be able to tell which is which.',
    goals: [kill('sister_bodkin', 1, 'Sister Bodkin slain', 'silk_water')], pay: { gear: ['hands', 'ring', 'legs'], rarity: 'rare' },
  },
  visiting: {
    level: 18, name: 'Visiting Hours', giver: 'mab', after: ['bodkin'], hard: true, group: 3, weight: 1.8,
    text: 'Two you\'ve sent me back, that\'s Latch and the other Latch. There\'s nine to come. They\'re further in, up behind the fall, where the whole ravine\'s done over in white. Cade\'s drawn a map. He\'s written "Linen" on it!\n\nThere\'s one that goes round at night, putting out the lamps, and if you stand about she\'ll take you for a patient. And there\'s one they call the Surgeon. Cade says to be quick with that one, because it\'s thorough.\n\nTake two people with you. And you\'re none of you to go in there with so much as a cut finger, I\'ll be looking at your hands.',
    wait: 'Wipe your feet, he says. He says it matters.',
    done: 'Seven! Sit, sit, don\'t all, mind the. Well, it was only a table.\n\nThey keep thanking me. Nobody\'s thanked me in this house since I took it on. And one of them\'s folded his napkin into a sort of a swan.\n\nBut that\'s nine, not eleven. I\'ve no Corwin, and I\'ve no Bette. They say the one at the top won\'t let go of those two. They call her the Matron. They say it the way we say Oda.',
    goals: [within('night_sister', 'The Night Sister slain'), within('surgeon', 'The Surgeon slain')], pay: { gear: ['chest', 'head', 'weapon'], rarity: 'rare' },
  },
  discharged: {
    level: 19, name: 'Discharged', giver: 'mab', ender: 'agnes', after: ['visiting'], hard: true, group: 3, weight: 2,
    text: 'Cade\'s been over it with me. He says the Matron isn\'t wicked. She\'s got it into her head that nobody\'s ever well. And he says, if you look at people closely, she\'s got a point.\n\nAgnes down at Thornglade sends up a pot for Corwin every Friday, in case he\'s back. And every Friday I\'ve sent it down empty. I\'ve been eating it, God forgive me, I didn\'t know how to tell her. So you go up there and fetch her husband. And then you go to Thornglade and tell her, not me. I\'d only make a story of it.',
    wait: 'Bette\'s deaf in the left ear. Say it\'s Mab, and say it\'s closing time.',
    done: 'He walked in, and he looked at the fire, and he said I\'d let it go down. Nine weeks. I\'d had a whole speech.\n\nHe\'s asleep. He does it flat on his back now, hands folded, ever so straight. He asked me what time the lamps go out here. I said, when you like, love, it\'s your house. He looked so worried.\n\nYou can tell Mab that I knew. She washes a pot a lot better than he does.',
    goals: [within('matron', 'The Matron relieved')], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'rare' },
  },
};

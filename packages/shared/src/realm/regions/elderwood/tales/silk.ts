import { explore, kill, see, use } from '../../../author.ts';
import type { GoalDraft, TaleDraft } from '../../../draft.ts';

/** The lake road: eleven empty stools, some very good sewing, and who changes the dressings. Levels 16 to 19. */
const within = (enemy: string, label: string): GoalDraft => kill(enemy, 1, label, 'silk_water', { inside: 'silkfall' });
export const SILK: Readonly<Record<string, TaleDraft>> = {
  bundles: {
    level: 18, name: 'Nobody Signs Them Out', giver: 'cade', after: ['eleven_short'], weight: 0.9,
    text: 'People say they eat us. But nobody eats a man, and then sends him home with his toenails cut.\n\nThere\'s some along the shore who are well again, only nobody\'s said so. Would you cut five down?',
    calls: 'Hold on to them, they\'ll be dozy! And they may ask you to put them back!',
    wait: 'If it\'s hot to the hand, leave it hanging. That\'s the fever ones.',
    done: 'Did you see the hems? My mother couldn\'t sew like that.\n\nTwo of them asked for their pillow. I\'d one as well. It\'s only silk with moss in. I still can\'t get off without it.',
    goals: [use('bundle', 5, 'Bundles cut down', 'silk_water')], pay: { gear: ['chest', 'back'] },
  },
  dressings: {
    level: 18, name: 'Lift a Corner', giver: 'cade', after: ['eleven_short'], weight: 0.9,
    text: 'It isn\'t us they came for. Look at the trees along the lake, done up to the crown.\n\nLift a corner. Do seven, so you\'re sure.',
    calls: 'Tuck it in again after! They do it like a bed!',
    wait: 'Tuck it in again after. They do it like a bed.',
    done: 'Tap holes, packed, and it\'s closing underneath. Every one?\n\nI\'d a birch hung up beside me, the whole five weeks. I used to say to it, they\'ll have you first. It was in for its dressings.',
    goals: [use('dressing', 7, 'Dressings looked under', 'silk_water')], pay: { gear: ['wrists', 'feet'] },
  },
  with_a_torch: {
    level: 18, name: 'Behind the Spiders', giver: 'cade', ender: 'wenna', after: ['dressings', 'asked_and_answered'],
    text: 'Somebody should tell Wenna, out by the Rows. She goes along behind the spiders with a torch, and burns the webs off. Three years, now.\n\nI can\'t. She\'d want a look at my leg.',
    calls: 'See that she\'s put the torch down first!',
    wait: 'See that she\'s put the torch down first.',
    done: 'Bandage. That\'s bandage?\n\nI\'ve been burning those webs. Three years. I went along behind the spiders with a torch, and I was proud of my damned self. Right. Right! How do you ask a spider for bandage?',
    goals: [see('Tell Wenna what the webs are')],
  },
  bodkin: {
    level: 18, name: 'Three Scars', giver: 'cade', after: ['dressings'], minLevel: 17, hard: true, weight: 1.4,
    text: 'There\'s one who isn\'t right. Bodkin, we called her. There\'s not the wounds there were. So she makes them.\n\nShe did my leg three times. She\'s down at the water\'s edge.',
    calls: 'If she lets you think you\'ve hurt yourself, you haven\'t! Look first!',
    wait: 'If she lets you think you\'ve hurt yourself, you haven\'t. Look first.',
    done: 'Did she say anything? No. I know they don\'t.\n\nThat scar\'s the axe, and that one\'s mine, I did that. I\'d just like to be able to tell which is which.',
    cheers: 'There\'s the rest of them, behind the fall! Mab\'s kept their stools!',
    goals: [kill('sister_bodkin', 1, 'Sister Bodkin slain', 'silk_water')], pay: { gear: ['hands', 'ring', 'legs'], rarity: 'rare' },
  },
  // The way to Silkfall, for whoever has just walked into the country: nothing has to be done first.
  nine_weeks: {
    level: 17, name: 'His Supper\'s Getting Cold', giver: 'mab', minLevel: 16,
    text: 'See that stool? Corwin\'s. Nine weeks. He cut his thumb on a Tuesday, and by Wednesday it was just the stool.\n\nFollow the lake road until the trees go white. There\'s a fall at the end. See where they carry them, and tell me.',
    calls: 'If something offers to look at your thumb, you say no thank you!',
    wait: 'Lake road, until the trees go white. If something offers to look at your thumb, you say no thank you.',
    done: 'Behind the water. Carried in, all tucked up, and nobody carried out.\n\nThen that\'s where he is, and Bette, and nine others. It isn\'t a nest, is it? It\'s a hospital. Oh, he\'ll hate that.',
    goals: [explore('silk_water', 'Where they are carried')], pay: { gear: ['hands', 'back'] },
  },
  visiting: {
    level: 18, name: 'Visiting Hours', giver: 'mab', after: ['nine_weeks'], hard: true, group: 3, weight: 1.8,
    text: 'There\'s eleven stools empty, and their owners are behind that fall, where it\'s white.\n\nThey say there\'s one in there puts the lamps out, and a Surgeon. Take two people, and none of you with so much as a cut finger.',
    calls: 'Wipe your feet, he says! He says it matters!',
    wait: 'Wipe your feet, he says. He says it matters.',
    done: 'Seven! Sit, sit, don\'t all, mind the. Well, it was only a table.\n\nBut I\'ve no Corwin, and I\'ve no Bette. The one at the top won\'t let go of those two. The Matron. They say it the way we say Oda.',
    goals: [within('night_sister', 'The Night Sister slain'), within('surgeon', 'The Surgeon slain')], pay: { gear: ['chest', 'head', 'weapon'], rarity: 'rare' },
  },
  discharged: {
    level: 19, name: 'Discharged', giver: 'mab', ender: 'agnes', after: ['visiting'], hard: true, group: 3, weight: 2,
    text: 'Agnes sends up a pot for Corwin every Friday, and I\'ve been eating it, God forgive me.\n\nThe Matron thinks nobody\'s ever well. Fetch him from her. And then tell Agnes, not me. I\'d make a story of it.',
    calls: 'Bette\'s deaf in the left ear! Say it\'s Mab, and say it\'s closing time!',
    wait: 'Bette\'s deaf in the left ear. Say it\'s Mab, and say it\'s closing time.',
    done: 'He walked in, and he said I\'d let the fire go down. Nine weeks. I\'d had a whole speech.\n\nHe asked me what time the lamps go out here. I said, when you like, love. You can tell Mab that I knew.',
    goals: [within('matron', 'The Matron relieved')], pay: { gear: ['weapon', 'trinket', 'shoulders'], rarity: 'epic', ilvl: 20 },
  },
};

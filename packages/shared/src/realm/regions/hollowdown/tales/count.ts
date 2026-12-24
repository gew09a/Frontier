import { see } from '../../../author.ts';
import { hold } from '../../host.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * What the Host does in Hollowdown, and to whom. It takes one in ten and calls it counting. Nineteen quarrymen from
 * Briarvale went through its columns; a woman in Wethercross keeps the columns, and nobody sits next to her. Levels 9 to 14.
 */
export const COUNT: Readonly<Record<string, TaleDraft>> = {
  // ── Nineteen ──
  singing: {
    level: 9, name: 'Two Wagons, Nailed', giver: 'garrod', ender: 'clemency', after: ['arrivals'], minLevel: 8, weight: 0.6,
    text: '"Two wagons, at night. Nailed. Singing." And under it, in my own hand, "Drink?" Nobody nails up a drunk.\n\nClemency Strake signs for them, in Wethercross. Go and sit down next to her.',
    calls: 'There\'ll be a space round her!',
    wait: 'She\'ll be by the storehouse, with a ledger. There\'ll be a space round her.',
    done: 'You\'ve sat down. Nobody sits down.\n\nI sign for four wagons a week. If it wasn\'t me it\'d be somebody who can\'t add. Nineteen. Yes, I remember those. One of them held the door for me.',
    goals: [see('Sit next to Clemency Strake')],
  },
  vats: {
    level: 11, name: 'Four Columns to a Sheep', giver: 'clemency', after: ['singing', 'headcount'], minLevel: 10, weight: 1.4,
    text: '"Nineteen, sound. To the Vats." That\'s the tannery, south-west, past the tor. Maud\'s sheep went there as well.\n\nPut the overseer down and put his fire out, and they\'ll all walk.',
    calls: 'I never told you! And don\'t look in the second vat!',
    wait: 'Go up to High Fold first, and then south. You\'ll smell it from the tor. Breathe through your scarf, and don\'t look in the second vat.',
    done: 'Sixty-one walked out. I\'ve put them down as dead of fever. Nobody ever queries fever.\n\nYour nineteen had been moved on. All but one, who didn\'t fit in the wagon and ran for it.',
    goals: [hold('stinking_vats', 'The Stinking Vats shut down')], pay: { gear: ['legs', 'hands', 'waist'] },
  },
  little: {
    level: 11, name: 'Six Foot Four, Timid', giver: 'clemency', ender: 'arthur', after: ['vats'], minLevel: 10, weight: 0.6,
    text: '"Six foot four. Timid." He\'ll not have got far, he\'s never seen so much sky.\n\nTry north of Sodden Row, between the tor and the water. And listen. They sing when they\'re frightened, that lot.',
    calls: 'Don\'t creep up on him! Hum something!',
    wait: 'Don\'t creep up on him. Hum something.',
    done: 'Don\'t shout. Please. I\'m not hiding. I\'m only sat down.\n\nThey put Wilf in the first wagon, he\'s only sixteen, and I wouldn\'t go in the second. I ran. I didn\'t know that I\'d be so loud.',
    goals: [see('Find the one who got away')],
  },
  moved_on: {
    level: 11, name: 'One Short', giver: 'arthur', after: ['little'], minLevel: 10, weight: 1.3,
    text: 'They keep them at Sodden Row. There\'s a sergeant who counts, and if there\'s one short he takes it out on whoever\'s next. So I couldn\'t get anybody out.\n\nBut if there wasn\'t any sergeant.',
    calls: 'Wilf\'s got red hair! He\'ll say he\'s nineteen! He isn\'t!',
    wait: 'Wilf\'s got red hair. He\'ll say he\'s nineteen. He isn\'t.',
    done: 'Thirty of them came by! I stood up. I frightened an old lady.\n\nWilf\'s in Tallow Keep. They\'ve got a wall to build. It\'ll be a good wall. I\'m sorry. We can\'t do a bad one.',
    goals: [hold('sodden_row', 'Sodden Row emptied')], pay: { gear: ['shoulders', 'feet', 'back'] },
  },
  his_hand: {
    level: 12, name: 'Sevens With a Hat On', giver: 'maud', after: ['headcount', 'singing'], minLevel: 10, weight: 1.6, hard: true,
    text: 'My clerk does his sevens with a little hat on. Yesterday there\'s a demand under my door, sealed at Fort Ledger, and every seven\'s wearing a hat.\n\nSo Toby\'s alive. North of the town. Fetch him.',
    calls: 'There\'s a ditch and forty men! He\'ll be wherever there\'s a table!',
    wait: 'He\'ll be wherever there\'s a table. He\'ll have squared the edges of everything on it.',
    done: 'He\'s asleep on the wool sacks. He asked if there was anything wanted adding up.\n\nHe\'d dropped a nought. On every demand for the whole county. And not one of them up there noticed.',
    cheers: 'And I gave you his coat! No, you keep it! He\'s grown!',
    goals: [hold('fort_ledger', 'Fort Ledger taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  tallow: {
    level: 14, name: 'The Assessor of the Downs', giver: 'clemency', after: ['moved_on', 'his_hand'], minLevel: 12, weight: 2.2, hard: true, group: 3,
    text: 'I do quarter-day at Tallow Keep. Hobb Carrow measured me once, with a chain, and wrote it down.\n\nNineteen stone men are building him a second wall. Take friends. When people ask what I did, I\'ll say I told you.',
    calls: 'I\'ve got the garrison written down! I\'ll read it to you, if you like! It takes a while!',
    wait: 'Don\'t go by yourself. I\'ve got the garrison written down here. I\'ll read it to you, if you like. It takes a while.',
    done: 'I\'ve ruled it off. Double line, and the date.\n\nTwo hundred and six I\'ve got down as dead of fever went over the hill with my dinner in their pockets. I wanted it to be you who saw the double line.',
    goals: [hold('tallow_keep', 'Tallow Keep taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 15 },
  },
  they_sing: {
    level: 14, name: 'Nineteen, Westbound', giver: 'arthur', ender: 'garrod', after: ['tallow'], minLevel: 12, weight: 0.8,
    text: 'They\'re all here! Wilf\'s got a beard! It\'s a terrible beard! We\'re going home, by the road.\n\nOnly there\'s a lady who writes down what goes past. Would you go ahead and tell her it\'s only us?',
    calls: 'We\'re slow! Every time we come to a wall they all stop and look at it!',
    wait: 'You go on. We\'re slow. Every time we come to a wall they all stop and look at it.',
    done: '"Nineteen, on foot, westbound. Singing. No wagons." I asked them to go past again, to be sure. They did it three times.\n\nAnd the big one asked if he might touch the stone.',
    goals: [see('Tell Ilse Garrod who is coming')], pay: { gear: ['neck', 'offhand'] },
  },

  // ── One in ten: what it is like to live next door to it ──
  lambing: {
    level: 9, name: 'The Lambing Light', giver: 'noakes', after: ['yan_tan'], minLevel: 8, weight: 1.2,
    text: 'You lit that post on the hill when the first ewe started, and they all came. Now the grey ones light it when somebody goes out after dark.\n\nPut it out for me. I never thought I\'d ask that.',
    calls: 'I met my wife up there! With my arm in a sheep!',
    wait: 'Come at it from the bracken side. My grandfather always meant to clear that bracken.',
    done: 'Dark. That\'s better. You can see the stars get up.\n\nWe\'ll want it again, come February. Rosamund said, "Even the Tansleys?" I said, it\'s everybody. It was always everybody.',
    goals: [hold('lambing_beacon', 'The Lambing Beacon put out')], pay: { gear: ['head', 'wrists', 'back'] },
  },
  damp_beds: {
    level: 10, name: 'The Beds Are Damp', giver: 'marsh', after: ['downriver'], minLevel: 9, weight: 1.2,
    text: 'Four came in from the camp at Ram\'s Loss. Beautiful manners. They asked who I\'d got staying. Whoever slept here Monday wasn\'t on the road Tuesday.\n\nSouth-west, past the willows. Break it up.',
    calls: 'Don\'t sleep here tonight, dear! The beds are damp! I tell everybody!',
    wait: 'Don\'t sleep here tonight. No, I mean it, dear. The beds are damp.',
    done: 'An old lady asked me, "Is it dry?" and I said, "Madam, it\'s the driest bed in Hollowdown, I ironed it."\n\nAnd then I had to go and stand in the yard for a bit.',
    goals: [hold('rams_loss', 'The camp at Ram\'s Loss broken up')], pay: { gear: ['chest', 'waist', 'feet'] },
  },
  nine_glad: {
    level: 10, name: 'Nine Glad People', giver: 'sorrel', after: ['downriver'], minLevel: 9, weight: 1.3,
    text: 'They tapped every tenth one on the shoulder. My Colin was ninth. I looked at the Hobley boy next to him, and I was glad.\n\nHe\'s at Thistle Levy, past the mills. His mother still comes in. Fetch him home.',
    calls: 'Dan Hobley! He\'s got a scar through his eyebrow! My Colin did that, with a gate!',
    wait: 'Dan Hobley. He\'s got a scar through his eyebrow. My Colin did that, with a gate, when they were six.',
    done: 'He walked in at ten past six with his boots round his neck. She said, "You\'ve missed your tea."\n\nI\'ve never heard this bar so quiet. And then I took her glass, and she let me.',
    goals: [hold('thistle_levy', 'Thistle Levy broken up')], pay: { gear: ['legs', 'shoulders', 'ring'] },
  },
  my_nails: {
    level: 11, name: 'Four Thousand Nails', giver: 'beckett', after: ['downriver'], minLevel: 10, weight: 1.5, hard: true,
    text: 'Palisade Nine. I made the nails for that. Four thousand. He said, "A fence." I hadn\'t sold a nail in a month. I didn\'t ask how high.\n\nGo and pull it down, would you? They\'ll come out straight.',
    calls: 'They skimped on the north side! I gave them two short in every hundred!',
    wait: 'They skimped on the north side. I gave them two short in every hundred. I don\'t know why I did that. Yes, I do.',
    done: 'Three thousand, nine hundred and eleven. The children went out for them with buckets.\n\nI\'m going to make hinges. Every door in Oxcombe. So that they open.',
    goals: [hold('palisade_nine', 'Palisade Nine taken')], pay: { gear: ['weapon', 'offhand', 'hands'], rarity: 'rare' },
  },
  chalk: {
    level: 12, name: 'A Cross in Chalk', giver: 'coram', after: ['downriver'], minLevel: 11, weight: 1.6, hard: true,
    text: 'Crookback Fort eats four of our bullocks a week, and I\'m the one who chalks them.\n\nWhen I\'ve chalked the last, there\'s no reason left for there to be an Oxcombe. Take it before Friday.',
    calls: 'It\'s Wednesday! I\'ve got the chalk in my pocket, I keep breaking it!',
    wait: 'Friday, I said. It\'s Wednesday. I\'ve got the chalk in my pocket. I keep breaking it.',
    done: 'Forty head came home last night, by themselves, in the dark. They know where a gate is.\n\nSome had still got my cross on. I went round with a bucket and a cloth. They\'re very patient about it.',
    goals: [hold('crookback_fort', 'Crookback Fort taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  one_disputed: {
    level: 12, name: 'So Much a Leg', giver: 'jem', after: ['downriver'], minLevel: 11, weight: 1.2,
    text: 'The Wool Gate charges by the leg. Last week there was an old fellow, and one of his is wood. It isn\'t in the book. So they\'ve kept the leg.\n\nGo down there, and be as rude as you like.',
    calls: 'He\'d go himself, he says, but he\'d only get halfway!',
    wait: 'He\'d go himself, he says, but he\'d only get halfway.',
    done: 'He\'s got it on. It was in a drawer, with a ticket tied to the ankle. "One, disputed."\n\nThe ticket\'s over the door there. The horses can\'t read, but I think they\'ve got the idea.',
    goals: [hold('wool_gate', 'The Wool Gate opened')], pay: { gear: ['feet', 'legs', 'neck'] },
  },
  candle: {
    level: 12, name: 'If You Don\'t Mean It', giver: 'withy', after: ['high_mark'], minLevel: 11, weight: 1.2,
    text: 'The Widow\'s Candle, south of the abbey. It\'s soldiers, and they burn it to see who\'s on the water.\n\nBut the dead see it too, and think it\'s been left for them. They walk up, and get a pike. Put it out.',
    calls: 'You don\'t put a light on if you don\'t mean it!',
    wait: 'Follow them, if you like. They know the way up. They\'ll not mind you.',
    done: 'When it went out they turned round. One went right by me and touched his cap. He hadn\'t got a cap.\n\nI\'ve put a lamp out myself, on the jetty. It\'s a small one. I\'m up most of the night anyway.',
    goals: [hold('widows_candle', 'The Widow\'s Candle put out')], pay: { gear: ['wrists', 'head', 'ring'] },
  },
  her_key: {
    level: 13, name: 'It Fits', giver: 'penn', after: ['mag'], minLevel: 11, weight: 1.3,
    text: 'Mag\'s key was for a gate that isn\'t there. Well, there is one now. Pennygate. They found her old lock, and built their own gate round it.\n\nIt fits. I\'d like to open it in the daytime.',
    calls: 'There\'s a captain! He\'ll tell you that it isn\'t personal! That\'s how you\'ll know him!',
    wait: 'East of the town, on the road. There\'s a captain. He\'ll tell you that it isn\'t personal. That\'s how you\'ll know him.',
    done: 'I opened it at noon, in my good hat. And nobody came.\n\nAnd then the goose went through, with its neck up, like the King\'s man. I took my hat off to it. I didn\'t charge.',
    goals: [hold('pennygate', 'Pennygate opened')], pay: { gear: ['shoulders', 'offhand', 'back'] },
  },
  january: {
    level: 14, name: 'Shorn in January', giver: 'rosamund', after: ['lambing', 'vats'], minLevel: 12, weight: 2, hard: true, group: 3,
    text: '"Wool, due first quarter." So they shear, first quarter. I\'ve watched them turn out six hundred into the snow, bare as eggs.\n\nCold Shears, north-west. I\'m so angry that I can\'t sit down. Take friends.',
    calls: 'I\'ve got every blanket in High Fold! I\'m ready for them!',
    wait: 'I\'ve got the barn full of straw. I\'ve got every blanket in High Fold. I\'m ready for them.',
    done: 'Four hundred and ten came down. We put them in people\'s kitchens. Old Mrs Hale buttoned her best coat on one, and walked it home.\n\nFather counted them in. He ran out of stick, and went on down the gatepost.',
    goals: [hold('cold_shears', 'Cold Shears taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 15 },
  },
};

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
    text: 'I write down what goes by. It\'s all I\'m for. And there\'s a line in here I don\'t like.\n\n"Two wagons, at night. Nailed. Singing." And under it, in my own hand, "Drink?" I\'ve been looking at that question mark for five weeks.\n\nNobody nails up a drunk. There was a white hand on the tailboards, so somebody in Wethercross signed for them. There\'s a woman there who does the Host\'s sums. Clemency Strake. Nobody sits next to her. Go and sit next to her.',
    wait: 'She\'ll be by the storehouse, with a ledger. There\'ll be a space round her.',
    done: 'You\'ve sat down. Nobody sits down.\n\nI sign for four wagons a week. I count what\'s in them, and it goes in the column. Wool, hides, hands. Don\'t look at me like that. If it wasn\'t me it\'d be somebody who can\'t add, and then they\'d come and count for themselves.\n\nNineteen. Yes, I remember those. One of them held the door for me.',
    goals: [see('Sit next to Clemency Strake')],
  },
  vats: {
    level: 11, name: 'Four Columns to a Sheep', giver: 'clemency', after: ['singing', 'headcount'], minLevel: 10, weight: 1.4,
    text: 'I\'ll tell you what it said, and then I never told you.\n\n"Nineteen, sound. To the Vats." That\'s the tannery, right down in the south-west, past the tor. It\'s where Maud\'s nine hundred went as well. A sheep\'s four columns, if you do it properly. Fleece, hide, tallow and bone.\n\nThe overseer\'s paid by the load. Put him down and put his fire out, and they\'ll all walk, there\'s nothing else holding them there. I\'d be interested to see what that does to my totals.',
    wait: 'Go up to High Fold first, and then south. You\'ll smell it from the tor. Breathe through your scarf, and don\'t look in the second vat.',
    done: 'Sixty-one walked out. I\'ve put them down as sixty-one dead of fever. It\'s a good clean entry. Nobody ever queries fever.\n\nYour nineteen weren\'t there. They\'d been moved on. All but one, a very big one, who didn\'t fit in the wagon and then ran for it. The guards were sent to look for him. They looked very hard, I\'m told, in all the places where he wasn\'t.',
    goals: [hold('stinking_vats', 'The Stinking Vats shut down')], pay: { gear: ['legs', 'hands', 'waist'] },
  },
  little: {
    level: 11, name: 'Six Foot Four, Timid', giver: 'clemency', ender: 'arthur', after: ['vats'], minLevel: 10, weight: 0.6,
    text: '"Six foot four. Timid." That\'s what it says, under remarks. I didn\'t write that. Somebody up there has a kind streak, and they\'ll have it out of him by spring.\n\nHe\'ll not have got far. He\'s from a quarry, he\'s never seen so much sky. There\'s a bit of rough ground north of Sodden Row, between the tor and the water. I\'d look there.\n\nAnd listen for him. They sing when they\'re frightened, that lot. It\'s how they know where everybody is in the dark.',
    wait: 'Don\'t creep up on him. Hum something.',
    done: 'Don\'t shout. Please. I\'m not hiding. I\'m only sat down.\n\nWas it Mr Dunn who sent you? Is he cross? I was to look after Wilf Dowsett, he\'s only sixteen. And they put him in the first wagon and me in the second, and then I wouldn\'t go in.\n\nI ran. I\'d never run before. I didn\'t know that I\'d be so loud.',
    goals: [see('Find the one who got away')],
  },
  moved_on: {
    level: 12, name: 'One Short', giver: 'arthur', after: ['little'], minLevel: 10, weight: 1.3,
    text: 'They stop at Sodden Row. It\'s a camp, down by the water. They keep everybody there until there\'s enough for a wagon.\n\nI went and looked. I can see over things. There\'s a sergeant who counts them all, morning and night, and if it comes out one short then he takes it out on whoever\'s next in the row. So I couldn\'t get anybody out, do you see? It would have been somebody else.\n\nBut if there wasn\'t any sergeant.',
    wait: 'Wilf\'s got red hair. He\'ll say he\'s nineteen. He isn\'t.',
    done: 'They came by here! Thirty of them, all walking. I stood up. I frightened an old lady.\n\nWilf wasn\'t there. But there was a man who\'d been chained next to him, and he said "Tallow Keep". That\'s where all the stone men go. They\'ve got a wall to build.\n\nIt\'ll be a good wall. I\'m sorry. It will, though. We can\'t do a bad one.',
    goals: [hold('sodden_row', 'Sodden Row emptied')], pay: { gear: ['shoulders', 'feet', 'back'] },
  },
  his_hand: {
    level: 12, name: 'Sevens With a Hat On', giver: 'maud', after: ['headcount', 'singing'], minLevel: 10, weight: 1.6, hard: true,
    text: 'I told you that I\'d sent my clerk. You were kind. You didn\'t ask.\n\nToby Ansell. Seventeen. He does his sevens with a little hat on. And yesterday there\'s a demand pushed under my door, one sheep in ten, sealed at Fort Ledger, and every seven on it\'s wearing a little hat.\n\nSo he\'s alive. He\'s up there north of the town, behind a ditch and forty men, and he\'s writing to tell me what I owe. I don\'t know if I\'m to laugh. Would you fetch me my clerk?',
    wait: 'He\'ll be wherever there\'s a table. He\'ll have squared the edges of everything on it.',
    done: 'He\'s asleep on the wool sacks. He came in, and he said that he was sorry about the knife, and then he asked if there was anything wanted adding up.\n\nHe\'d dropped a nought. On every demand for the whole county, for eight weeks. One in a hundred, not one in ten. And not one of them up there noticed.\n\nAnd I gave you his coat! No, you keep it. I\'ll get him one that fits. He\'s grown.',
    goals: [hold('fort_ledger', 'Fort Ledger taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  tallow: {
    level: 14, name: 'The Assessor of the Downs', giver: 'clemency', after: ['moved_on', 'his_hand'], minLevel: 12, weight: 2.2, hard: true, group: 3,
    text: 'I\'ve been inside Tallow Keep. I do his quarter-day there. Hobb Carrow. He\'s got a chain that he measures with. He measured me once, for no reason, and wrote it down.\n\nThey\'re building him a second wall. He doesn\'t need one. But he\'s nineteen men who can, and it\'d look bad if they weren\'t used.\n\nI\'ve thought about what I\'ll say when people ask me what I did. I\'ll say that I told you the east side\'s only rubble, behind the facing. One of them let me see it. It was the one who held the door.',
    wait: 'Don\'t go by yourself. I\'ve got the garrison written down here. I\'ll read it to you, if you like. It takes a while.',
    done: 'I\'ve ruled it off. Look. Double line, and the date.\n\nThere are forty pages, and I know every name in there, and which ones I made up. I\'ve two hundred and six down as dead of fever who went over the hill at night with my dinner in their pockets. I never told anybody. Who\'d have sat next to me for long enough?\n\nI wanted it to be you who saw the double line.',
    goals: [hold('tallow_keep', 'Tallow Keep taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 15 },
  },
  they_sing: {
    level: 14, name: 'Nineteen, Westbound', giver: 'arthur', ender: 'garrod', after: ['tallow'], minLevel: 12, weight: 0.8,
    text: 'They\'re all here! Wilf\'s got a beard! It\'s a terrible beard!\n\nMr Hallam\'s hand\'s bad, and Joe Pike doesn\'t talk much, but it\'s nineteen. I\'ve counted it on my fingers and gone round again. We\'re going home. We thought we\'d go by the road, and in the day.\n\nOnly there\'s a lady who writes down what goes past. The others said that she\'d be worried. Would you go ahead and tell her? Say it\'s only us. Say we\'ll try and keep it down.',
    wait: 'You go on. We\'re slow. Every time we come to a wall they all stop and look at it.',
    done: 'I heard them a mile off. I had my pencil ready. "Nineteen, on foot, westbound. Singing. No wagons."\n\nI asked them to go past again, so as to be sure of the count. They did it three times.\n\nAnd the big one asked if he might touch the stone. He says it\'s one of theirs. He says that Mr Dunn\'s father cut it. And they all went quiet, the whole nineteen, and stood there and looked at the edges.',
    goals: [see('Tell Ilse Garrod who is coming')], pay: { gear: ['neck', 'offhand'] },
  },

  // ── One in ten: what it is like to live next door to it ──
  lambing: {
    level: 10, name: 'The Lambing Light', giver: 'noakes', after: ['yan_tan'], minLevel: 9, weight: 1.2,
    text: 'See the hill to the west, with the post on it? My grandfather put that up. You lit it when the first ewe started, and they all came. Whoever they were, and whoever they weren\'t speaking to. Nobody slept for a week. I met my wife with my arm in a sheep.\n\nThere\'s a handful of the grey ones on it now. They light it when somebody goes out after dark. Last week it was for a lad and a girl from the lower farm.\n\nPut it out for me. I never thought I\'d ask anybody that.',
    wait: 'Come at it from the bracken side. My grandfather always meant to clear that bracken.',
    done: 'Dark. That\'s better. You can see the stars get up.\n\nWe\'ll want it again, come February. I\'ve told Rosamund who\'s to be asked. She said, "Even the Tansleys?" I said, it\'s not a party, girl. It\'s everybody. It was always everybody.',
    goals: [hold('lambing_beacon', 'The Lambing Beacon put out')], pay: { gear: ['head', 'wrists', 'back'] },
  },
  damp_beds: {
    level: 11, name: 'The Beds Are Damp', giver: 'marsh', after: ['downriver'], minLevel: 9, weight: 1.2,
    text: 'They came in here in the autumn, four of them, from that camp at Ram\'s Loss. Beautiful manners. They paid. They asked who I\'d got staying, and I told them, why wouldn\'t I? And whoever\'d slept here on the Monday wasn\'t on the road on the Tuesday.\n\nI\'ve gone on letting the rooms, or they\'d know. But I tell everybody that the beds are damp. I\'ve had people walk out of here into the rain, thinking I\'m a slattern.\n\nIt\'s south-west, down past the willows. I\'d like to be asked who\'s staying by somebody who only wants to know.',
    wait: 'Don\'t sleep here tonight. No, I mean it, dear. The beds are damp.',
    done: 'I\'ve two in the front, and an old lady in the back with a parrot.\n\nShe said to me, "Is it dry?" and I said, "Madam, it\'s the driest bed in Hollowdown, I ironed it." And then I had to go and stand in the yard for a bit.',
    goals: [hold('rams_loss', 'The camp at Ram\'s Loss broken up')], pay: { gear: ['chest', 'waist', 'feet'] },
  },
  nine_glad: {
    level: 11, name: 'Nine Glad People', giver: 'sorrel', after: ['downriver'], minLevel: 10, weight: 1.3,
    text: 'They stood us in the street in a row, everybody over fifteen. A man came along and tapped every tenth one on the shoulder. Very lightly. It was like being asked to dance.\n\nMy Colin was ninth. I was glad. I want you to know that about me. I looked at the Hobley boy next to him, with that hand on his shoulder, and I was glad.\n\nHis mother still comes in. She has a half, and she sits where she always sat. He\'s at Thistle Levy, out east, past the mills. Fetch him home. I\'ve got to be able to take her glass.',
    wait: 'Dan Hobley. He\'s got a scar through his eyebrow. My Colin did that, with a gate, when they were six.',
    done: 'He walked in at ten past six with his boots round his neck. She\'d got her half in her hand.\n\nShe said, "You\'ve missed your tea."\n\nThirty years I\'ve kept this bar, and I\'ve never heard it so quiet. And then she looked round at me, over the top of him. And I took her glass, and she let me.',
    goals: [hold('thistle_levy', 'Thistle Levy broken up')], pay: { gear: ['legs', 'shoulders', 'ring'] },
  },
  my_nails: {
    level: 11, name: 'Four Thousand Nails', giver: 'beckett', after: ['downriver'], minLevel: 10, weight: 1.5, hard: true,
    text: 'You\'ve seen that thing out to the east. Palisade Nine. I made the nails for that. Four thousand, square cut. A man came with a purse. I said, "What\'s it for?" and he said, "A fence."\n\nI hadn\'t sold a nail in a month. I didn\'t ask how high.\n\nYou can hear them hammering when the wind\'s right. That\'s me. That\'s my four thousand, going in. I\'d sooner make a gate, I\'ve always said so. Go and pull it down, would you? They\'re good nails. They\'ll come out straight.',
    wait: 'They skimped on the north side. I gave them two short in every hundred. I don\'t know why I did that. Yes, I do.',
    done: 'Three thousand, nine hundred and eleven. The children went out for them with buckets, a penny a hundred.\n\nI\'m going to straighten them, and then I\'m going to make hinges. Every door in Oxcombe. So that they open.',
    goals: [hold('palisade_nine', 'Palisade Nine taken')], pay: { gear: ['weapon', 'offhand', 'hands'], rarity: 'rare' },
  },
  chalk: {
    level: 12, name: 'A Cross in Chalk', giver: 'coram', after: ['downriver'], minLevel: 11, weight: 1.6, hard: true,
    text: 'They\'ve never burnt us. Have you wondered? They did the Dowells, and the mill cottages. Not Oxcombe. We\'ve got good beef.\n\nCrookback Fort, up to the north-east, eats four bullocks a week, and I\'m the one who picks them. I\'ve been round the byres every Friday for eleven weeks with a stick of chalk. I\'ve begun on the milkers.\n\nAnd I\'ve done the sum, I do it every night. When I\'ve chalked the last one there\'s no reason left for there to be an Oxcombe.',
    wait: 'Friday, I said. It\'s Wednesday. I\'ve got the chalk in my pocket. I keep breaking it.',
    done: 'Forty head came home last night. By themselves, in the dark, down the middle of the street. They know where a gate is.\n\nSome of them had still got my cross on. I went round with a bucket and a cloth. They\'re very patient about having their faces washed.',
    goals: [hold('crookback_fort', 'Crookback Fort taken')], pay: { gear: ['chest', 'weapon', 'trinket'], rarity: 'rare' },
  },
  one_disputed: {
    level: 12, name: 'So Much a Leg', giver: 'jem', after: ['downriver'], minLevel: 11, weight: 1.2,
    text: 'I used to take carts south. Now there\'s the Wool Gate. It\'s so much a leg. A horse is four, that\'s fair. A cart\'s two, they say, because of the wheels. A man with a stick\'s three.\n\nThere was an old fellow came up last week, one of his is wood. Well, does that count? They were at it for an hour. They got the book out. I held his horse.\n\nIt isn\'t in the book. So they\'ve kept the leg, until they hear back. He\'s in my hay loft. He\'s very good about it. Would you go down there, and be as rude as you like?',
    wait: 'He\'d go himself, he says, but he\'d only get halfway.',
    done: 'He\'s got it on. It was in a drawer, wrapped in paper, with a ticket tied to the ankle. "One, disputed."\n\nHe walked round the yard twice, and then he gave me the ticket to put up. It\'s over the door there. The horses can\'t read, but I think they\'ve got the idea.',
    goals: [hold('wool_gate', 'The Wool Gate opened')], pay: { gear: ['feet', 'legs', 'neck'] },
  },
  candle: {
    level: 12, name: 'If You Don\'t Mean It', giver: 'withy', after: ['high_mark'], minLevel: 11, weight: 1.2,
    text: 'There\'s a light on the hill south of the abbey. The Widow\'s Candle, they call it. There wasn\'t ever a widow. It\'s soldiers. They burn it so they can see who\'s on the water.\n\nBut the others see it as well. The ones who are walking home. They\'ve been in the dark for years, some of them, and there\'s a light on, and they think it\'s been left for them. They go up that hill all night long. And they get a pike in them.\n\nThey\'re dead. I know they\'re dead. But you don\'t put a light on if you don\'t mean it.',
    wait: 'Follow them, if you like. They know the way up. They\'ll not mind you.',
    done: 'They stood about a while, last night, when it went out. Then they turned round.\n\nOne went right by me. He touched his cap. He hadn\'t got a cap. He just did the thing that you do.\n\nI\'ve put a lamp out myself, on the jetty. It\'s a small one. I\'m up most of the night anyway.',
    goals: [hold('widows_candle', 'The Widow\'s Candle put out')], pay: { gear: ['wrists', 'head', 'ring'] },
  },
  her_key: {
    level: 13, name: 'It Fits', giver: 'penn', after: ['mag'], minLevel: 11, weight: 1.3,
    text: 'You remember Mag\'s key. I said it was for a gate that isn\'t there. Well, there is one now. Pennygate, up on the Dawnhold side. They found her old lock in the grass, and they\'ve built their own gate round it.\n\nI went up there in the night and I tried it. It fits. I turned it, and I turned it back again, and I came home. I\'m sixty, and I\'ve got a knee.\n\nThere\'s one lawful toll in this county, and it was hers. I\'d like to open that gate in the daytime.',
    wait: 'East of the town, on the road. There\'s a captain. He\'ll tell you that it isn\'t personal. That\'s how you\'ll know him.',
    done: 'I opened it at noon, in my good hat. And nobody came. I hadn\'t thought of that. I\'d got all dressed up.\n\nI stood there for half an hour. And then the goose went through.\n\nIt\'s the same goose. It must have followed me. It walked through with its neck up, like the King\'s man, and I took my hat off to it. I didn\'t charge.',
    goals: [hold('pennygate', 'Pennygate opened')], pay: { gear: ['shoulders', 'offhand', 'back'] },
  },
  january: {
    level: 14, name: 'Shorn in January', giver: 'rosamund', after: ['lambing', 'vats'], minLevel: 12, weight: 2, hard: true, group: 3,
    text: 'Do you know what happens to a sheep if you shear her in January? No. Nobody does. Nobody\'s ever been stupid enough to find out.\n\nIt\'s in their book. Wool, due first quarter. So they shear, first quarter. I\'ve been up on the ridge and I\'ve watched them turn out six hundred into the snow, as bare as eggs, and tick it off.\n\nCold Shears, they call it. It\'s a proper keep, up in the north-west, walls and yards and all. I\'m not a brave person. I\'m only so angry that I can\'t sit down. Take friends.',
    wait: 'I\'ve got the barn full of straw. I\'ve got every blanket in High Fold. I\'m ready for them.',
    done: 'Four hundred and ten came down. The whole village sat up. We put them in people\'s kitchens. We\'d run out of blankets, and so old Mrs Hale took off her best coat, and buttoned it on one, and walked it home.\n\nFather counted them in. He got right up through methera, and pip, and he didn\'t stop. He cuts a notch for every score. He ran out of stick, and he went on down the gatepost.',
    goals: [hold('cold_shears', 'Cold Shears taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 15 },
  },
};

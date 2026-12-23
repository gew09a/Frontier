import { ask, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Below the walls: what comes down the river, and what is kept from going on. Levels 19 to 22. */
export const BOOTS: Readonly<Record<string, TaleDraft>> = {
  one_owner: {
    level: 19, name: 'One Previous Owner', giver: 'merrial', ender: 'mullins', weight: 0.6,
    text: 'I bought these. For my brother, for his birthday. From Hanna Latch.\n\nThat\'s my mend. On the heel, there. I hadn\'t any brown, so I used blue.\n\nThey\'re Rob\'s.\n\nHe writes that he\'s got his feet up by the stove. I don\'t know what he\'s got on them. Would you ask her where she had them from? I went to ask, and I bought a pair of laces.',
    wait: 'She\'s on the market. She\'s nice. That\'s what makes it hard.',
    done: 'Hanna said what? She said me? Ah, that\'s Hanna, that is. That\'s friendship.\n\nI\'ve got a boat. A man says, Gaff, there\'s crates at such a place at such an hour, bring them down and don\'t light a lamp. I bring them down. I never opened one. You can tell by the weight, though. A full boot weighs a certain amount. These don\'t.\n\nWhich one was it bought them? Oh, no. Not Merrial.',
    goals: [ask('latch', 'Ask Hanna Latch', 'Blue thread? Let me see. Oh, love. Oh, I sold her those. I did her a price.\n\nI get them off a boat. I get everything off a boat. Ask Gaff Mullins, down at the dock. I never asked him because I\'ve got three kids and he\'s got a very expressive face.'), see('Find Gaff Mullins at the dock')], pay: { goods: { gutter_perch: 3, potion: 1 } },
  },
  night_boots: {
    level: 21, name: 'Without a Lamp', giver: 'mullins', after: ['one_owner'],
    text: 'They put in at the old landings, up the Orrin. It comes down from the Marches, by night: coats, shirts, boots. There\'s somebody up there goes over the field with a cart. Then it\'s shirts to the bleachers, coats to that corporal, and I get the boots.\n\nI was all right while it was boots. It\'s when it\'s a boot with a mend in it.\n\nSix crates came last night and I haven\'t fetched them. You have them. I don\'t want the money. I do want the money, but I\'ll not take it. The lads there have got guns, they\'re not from round here.',
    wait: 'Round behind the city, and up the river. There\'s a jetty that isn\'t on the map. If they\'re very polite to you, duck.',
    done: 'All six. Put them down. Give me that bar.\n\nThat\'s the other one, isn\'t it? Left foot. No mend.\n\nI\'ll take it up to her. I\'ll say it myself. I\'ve been asleep for three years if anybody asked, and I wish to God that somebody had asked.',
    goals: [use('boot_crate', 6, 'Crates of boots', 'landings'), kill(['night_bargee', 'barge_gunner'], 6, 'Night bargees slain', 'landings')], pay: { gear: ['feet', 'legs'] },
  },
  gates: {
    level: 20, name: 'For the Good of the Quays', giver: 'thimble',
    text: 'Now you\'ve seen my floor, my duck, and you\'ve been very nice about it. That\'s not rain. That\'s the Penny. They\'ve shut the sluices out on the meadows so it stays nice and deep at the merchants\' quay, and what doesn\'t go over the meadows comes in here and has a sit down.\n\nI wrote to them. I had it scratched on a slate, very civil. They wrote back that below is below.\n\nThere\'s a wheel on each gate. You get four of them open and I\'ll have a dry kitchen by Sunday, and I\'ll bake you something, and you\'ll say it\'s lovely. Take a stick. There\'s toads.',
    wait: 'Out the back and east. It\'s all wet, my duck. Go where it\'s wettest.',
    done: 'Listen. No, listen. That\'s a drip, and there, that\'s another, and then there isn\'t one. I\'ve not heard that since my Albert was alive.\n\nThey\'ve been down from the quay already. A man in a hat. He says his barge is on its side. I said, oh dear. I said, somebody ought to write to somebody.',
    goals: [use('sluice_gate', 4, 'Sluices wound open', 'slow_meadows')], pay: { gear: ['head', 'feet'] },
  },
  toadskin: {
    level: 20, name: 'Contra the College', giver: 'catchpole',
    text: 'There\'s a fever in the low end. Fourteen in bed, and nine beds. The College says it\'s the air! They came and smelled it, they had a man with a stick who smelled it for them, and they went home.\n\nIt\'s the wet. You keep a body dry, it mends. I had it from my own mother, who never read a word. So I want toad. Not in a potion, God help us, on the bed! It\'s the best waterproof there is. Six good skins off the big meadow ones, and I\'ll have fourteen dry backs by tonight, and the College can come and smell that.',
    wait: 'The big ones. If it\'s looking you in the eye, it\'s big enough.',
    done: 'Lovely. Look at that, it\'s running straight off. Hold the end. No, the other end. That\'s the one with the face.\n\nTwelve of the fourteen are sitting up and asking for soup. I\'m going to write a paper. I\'m going to call it "Toad", and I\'m going to nail it to their door.',
    goals: [collect('meadow_toad', 6, 'Toad skins', 'slow_meadows', 0.6)], pay: { gear: ['back', 'hands'] },
  },
  lockkeeper: {
    level: 21, name: 'The Lockkeeper', giver: 'thimble', after: ['gates'], hard: true, weight: 1.6,
    text: 'It\'s shut again. Sunday night, bang, the big one, the old gate at the bottom end. I sent two lads, and I got one lad.\n\nThere used to be a lockkeeper. Mr. Unwin, with the pipe. They stopped paying him, and he stopped there anyhow. And then he wasn\'t there, and there was something else in his gate, the length of this house, with its back against the wheel. The lad says it\'s got a pipe in it. In its teeth, like. I don\'t say it\'s him. I say it never lets anybody touch that wheel, and neither did he.\n\nTake a friend, my duck, and stay off the low bits. It pulls.',
    wait: 'Don\'t stand in the water and wonder where it is. That\'s what the first lad did.',
    done: 'And it\'s open? It\'s open, and the wheel\'s off.\n\nGive me the pipe. I\'ll put it on the shelf by Albert\'s. They used to play cribbage.\n\nThe floor\'s bone dry. I keep going round in my stockings. I don\'t know what to do with the buckets.',
    goals: [kill('lockkeeper', 1, 'The Lockkeeper slain', 'slow_meadows')], pay: { gear: ['weapon', 'legs'], rarity: 'rare' },
  },
  vat_nine: {
    level: 21, name: 'It Won\'t Come Out', giver: 'purl', after: ['whose_shirt'], hard: true, weight: 1.6,
    text: 'You boil a shirt and whatever was on it goes in the water. That\'s all washing is. You move it somewhere else. Beer, gravy, whatever\'s happened to a person. I tip it down the bank and it goes.\n\nVat Nine I couldn\'t tip. It got too heavy. I\'d had nothing in there but army for three years, and one morning it had climbed out.\n\nIt goes up and down the rows at night, very slow, and it stops at each shirt. I think it\'s looking for its size.\n\nIt\'ll spill, when it\'s hurt. Stay off the spilled bits. I\'m sorry to ask. It\'s the only stain that ever beat me.',
    wait: 'You\'ll see the grass is clean where it\'s been. Really clean. White.',
    done: 'It had buttons in it. Hundreds. I\'ve got them in the colander.\n\nI\'ll boil that vat out, and I\'ll do it myself, and then I think I\'ll do a bit of colour. There\'s a woman wants curtains. Yellow. I\'ve not touched yellow since I don\'t know when.',
    goals: [kill('vat_nine', 1, 'Vat Nine emptied', 'bleachfields')], pay: { gear: ['shoulders', 'trinket', 'offhand'], rarity: 'rare' },
  },
  boots_north: {
    level: 22, name: 'Two Hundred Pair, at Cost', giver: 'latch', ender: 'goodge', after: ['night_boots'], weight: 0.7,
    text: 'I can\'t sell these now, can I? I did try. I\'d got my mouth open to say "one previous owner".\n\nThere\'s a coach by the stone, up top, goes out to the Marches. The Marshal\'s got a town out there he\'s on about, he says it\'s nine towns, he says there\'s kids standing sentry in clogs. I\'ve two hundred pair, all sizes, and I went through the barrel, and I\'ve matched the lefts.\n\nAsk Nan Coulter for a wagon. And there\'ll be a form, up the hill there\'s always a form, so see that Goodge fellow and get it stamped. Tell him it\'s at cost. Tell him it\'s a gift. I don\'t know, tell him what he likes to hear.',
    wait: 'I\'ve put a pair of socks in each. They\'re the War Fund\'s. They\'ve been sitting on a shelf.',
    done: 'Two hundred pairs. To the Marches. As a delivery?\n\nI\'ve never had a delivery. I have requests: four thousand and six. There\'s a town out there that took our name, you know. Dawnhold! They thought we could hardly refuse ourselves. I send them Form Eleven, and they fill it in so neatly.\n\nThere isn\'t a form for actually sending it. Would you hold this ruler? I\'ll make one.',
    goals: [ask('coulter', 'Hire a wagon from Nan Coulter', 'For boots? To the Marches? I\'ll drive it up to the Marshal\'s stone myself. If anyone asks, it\'s cabbages.\n\nNo charge. My lad went with the Ninth. He was a size ten.'), see('Get it stamped by Septimus Goodge')], pay: { gear: ['hands', 'back'] },
  },
};

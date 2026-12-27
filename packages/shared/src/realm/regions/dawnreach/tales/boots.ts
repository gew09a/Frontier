import { ask, collect, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Below the walls: what comes down the river, and what is kept from going on. Levels 19 to 22. */
export const BOOTS: Readonly<Record<string, TaleDraft>> = {
  one_owner: {
    level: 21, name: 'One Previous Owner', giver: 'merrial', ender: 'mullins', after: ['spelled'], weight: 0.6,
    text: 'I bought these for my brother, for his birthday. From Hanna Latch, on the market. That\'s my mend, on the heel, in blue. They\'re Rob\'s.\n\nWould you ask her? I went to ask, and I bought a pair of laces.',
    calls: 'She\'s nice. That\'s what makes it hard.',
    wait: 'She\'s on the market. She\'s nice. That\'s what makes it hard.',
    done: 'Hanna said me? That\'s friendship.\n\nA man says, there\'s crates at such a place, bring them down. I never opened one. You can tell by the weight, though. Which one was it bought them? Oh, no. Not Merrial.',
    goals: [ask('latch', 'Ask Hanna Latch', 'Blue thread? Let me see. Oh, love. Oh, I sold her those. I did her a price.\n\nI get them off a boat. I get everything off a boat. Ask Gaff Mullins, down at the dock. I never asked him because I\'ve got three kids and he\'s got a very expressive face.'), see('Find Gaff Mullins at the dock')], pay: { goods: { gutter_perch: 3, potion: 1 } },
  },
  night_boots: {
    level: 22, name: 'Without a Lamp', giver: 'mullins', after: ['one_owner', 'dark_beacon'],
    text: 'I was all right while it was boots. It\'s when it\'s a boot with a mend in it.\n\nSix crates came last night, at the old landings, up the Orrin. You have them. The lads there have got guns.',
    calls: 'There\'s a jetty that isn\'t on the map! If they\'re very polite to you, duck!',
    wait: 'Round behind the city, and up the river. There\'s a jetty that isn\'t on the map. If they\'re very polite to you, duck.',
    done: 'Give me that bar. That\'s the other one, isn\'t it? Left foot. No mend.\n\nI\'ll take it up to her. I\'ve been asleep for three years if anybody asked, and I wish to God that somebody had asked.',
    goals: [use('boot_crate', 6, 'Crates of boots', 'landings'), kill(['night_bargee', 'barge_gunner'], 6, 'Night bargees slain', 'landings')], pay: { gear: ['feet', 'legs'] },
  },
  gates: {
    level: 21, name: 'For the Good of the Quays', giver: 'thimble', after: ['spelled', 'dark_beacon'],
    text: 'That\'s not rain on my floor, my duck. They\'ve shut the sluices, so it stays nice and deep at the merchants\' quay.\n\nThere\'s a wheel on each gate. You get four of them open, and I\'ll bake you something.',
    calls: 'Out the back and east! Go where it\'s wettest! And take a stick, there\'s toads!',
    wait: 'Out the back and east. It\'s all wet, my duck. Go where it\'s wettest.',
    done: 'Listen. That\'s a drip, and that\'s another, and then there isn\'t one. I\'ve not heard that since my Albert was alive.\n\nThey\'ve been down from the quay. He says his barge is on its side. I said, oh dear.',
    goals: [use('sluice_gate', 4, 'Sluices wound open', 'slow_meadows')], pay: { gear: ['head', 'feet'] },
  },
  toadskin: {
    level: 21, name: 'Contra the College', giver: 'catchpole', after: ['gates'],
    text: 'There\'s fourteen with fever, and nine beds. The College says it\'s the air!\n\nIt\'s the wet. You keep a body dry, it mends. I want toad, on the bed! Six good skins off the meadows.',
    calls: 'The big ones! If it\'s looking you in the eye, it\'s big enough!',
    wait: 'The big ones. If it\'s looking you in the eye, it\'s big enough.',
    done: 'Look at that, it\'s running straight off.\n\nTwelve of the fourteen are sitting up and asking for soup. I\'m going to write a paper. I\'m going to call it "Toad", and I\'m going to nail it to their door.',
    goals: [collect('meadow_toad', 6, 'Toad skins', 'slow_meadows', 0.6)], pay: { gear: ['back', 'hands'] },
  },
  lockkeeper: {
    level: 21, name: 'The Lockkeeper', giver: 'thimble', after: ['gates'], hard: true, weight: 1.6,
    text: 'The big gate\'s shut again. I sent two lads, and I got one lad.\n\nThey stopped paying the lockkeeper, and he stopped there anyhow. There\'s something in his gate now, my duck. It\'s got a pipe in it.',
    calls: 'Take a friend! And don\'t stand in the water and wonder where it is!',
    wait: 'Don\'t stand in the water and wonder where it is. That\'s what the first lad did.',
    done: 'Give me the pipe. I\'ll put it on the shelf by Albert\'s. They used to play cribbage.\n\nThe floor\'s bone dry. I keep going round in my stockings. I don\'t know what to do with the buckets.',
    goals: [kill('lockkeeper', 1, 'The Lockkeeper slain', 'slow_meadows')], pay: { gear: ['weapon', 'legs'], rarity: 'rare' },
  },
  vat_nine: {
    level: 21, name: 'It Won\'t Come Out', giver: 'purl', after: ['whose_shirt', 'three_nights'], hard: true, weight: 1.6,
    text: 'Vat Nine I couldn\'t tip. I\'d had nothing in there but army for three years, and one morning it had climbed out.\n\nIt goes up and down the rows, and stops at each shirt. I think it\'s looking for its size.',
    calls: 'Stay off the spilled bits! It\'s the only stain that ever beat me!',
    wait: 'You\'ll see the grass is clean where it\'s been. Really clean. White.',
    done: 'It had buttons in it. Hundreds. I\'ve got them in the colander.\n\nI\'ll boil that vat out, and then I think I\'ll do a bit of colour. There\'s a woman wants curtains. Yellow. I\'ve not touched yellow since I don\'t know when.',
    goals: [kill('vat_nine', 1, 'Vat Nine emptied', 'bleachfields')], pay: { gear: ['shoulders', 'trinket', 'offhand'], rarity: 'rare' },
  },
  boots_north: {
    level: 22, name: 'Two Hundred Pair, at Cost', giver: 'latch', ender: 'goodge', after: ['night_boots'], weight: 0.7,
    text: 'I can\'t sell these now, can I? There\'s kids in clogs, out in the Marches. I\'ve two hundred pair.\n\nAsk Nan Coulter for a wagon. Then get the form stamped by that Goodge fellow, up the hill.',
    calls: 'I\'ve put socks in each! They\'re the War Fund\'s!',
    wait: 'I\'ve put a pair of socks in each. They\'re the War Fund\'s. They\'ve been sitting on a shelf.',
    done: 'As a delivery? I\'ve never had a delivery. I have requests: four thousand and six. I send them Form Eleven, and they fill it in so neatly.\n\nThere isn\'t a form for actually sending it. Would you hold this ruler? I\'ll make one.',
    goals: [ask('coulter', 'Hire a wagon from Nan Coulter', 'For boots? To the Marches? I\'ll drive it up to the Marshal\'s stone myself. If anyone asks, it\'s cabbages.\n\nNo charge. My lad went with the Ninth. He was a size ten.'), see('Get it stamped by Septimus Goodge')], pay: { gear: ['hands', 'back'] },
  },
};

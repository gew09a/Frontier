import { ask, defend, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/**
 * The thread along the coast, and it is a clock. A ship lies at anchor in the fjord with all her lamps lit: the Charlotte. She waits for a pilot. Whoever comes in by
 * the road is shown her mourning card, already printed: lost with all hands, on Thursday. It is Saturday. That is twelve tides. Everybody on this coast can see her from
 * where he stands, everybody has something to do with it, and nobody lies about it if one asks. She cannot be warned (she has it in writing), and the gale is ordered.
 * What can be done is to show her another light.
 * It goes round once: the Haven and the Hard (17), over the bridge to the beach (18), the chapel and the old light (19), along the cliffs to the sixty dead men (19, 20), by
 * the stone to Wrackstead and the sands under the Stormglass (20), home to Isa (21), and up to the Cape for Thursday (22). What is beside the way is told by the same people
 * once one has passed (docs/skerrow-hour.md).
 */
export const CHARLOTTE: Readonly<Record<string, TaleDraft>> = {
  twelve: {
    page: 1, level: 17, name: 'With All Hands, on Thursday', giver: 'quince', ender: 'daw', minLevel: 16, weight: 0.4,
    text: 'There\'s a ship at anchor in the fjord, the Charlotte. And this came with my tea. "The Charlotte. Lost with all hands, on Thursday. Sadly missed."\n\nIt\'s Saturday. They waved to me. Would you ask the harbourmaster if there has been a mistake?',
    calls: 'He\'ll look ill! Don\'t be alarmed!',
    wait: 'Corwen Daw, at the Guildhall, in Gannet Haven. He\'ll look ill. Don\'t be alarmed.',
    done: 'It\'s a nice card. We have them done by the dozen.\n\nShe\'s only waiting for a pilot. They all wait for a pilot. You\'ll be wanting a bed. We\'ve a great many beds here that are only slept in on the one side.',
    cheers: 'It\'s only my stomach!',
    goals: [see('Ask the harbourmaster')],
  },
  two_sails: {
    page: 2, level: 17, name: 'Nobody Crosses Over', giver: 'una', ender: 'isa', after: ['twelve', 'stones'], minLevel: 16, weight: 0.4,
    text: 'The Charlotte? I only make ropes. Ask Isa Rowan, down at the Hard. She lost her man eight years ago, and she lost him properly. People here cross the street.\n\nI\'m one of them. Take her this rope. Say that it was going spare.',
    calls: 'Say it was going spare!',
    wait: 'Down the hill, by the boats. Say it was going spare. She\'ll know that it wasn\'t.',
    done: 'It was never going spare. That\'s Una\'s good hemp.\n\nI rowed out to her, last night, and told them. The master\'s twenty-two. He said, "Madam, we\'ve a letter from the owners. We\'re to lie here, and come in by the light on Thursday." He was very nice about it. He gave me a biscuit.',
    goals: [see('Take the rope to Isa Rowan')], pay: { goods: { potion: 2 } },
  },
  over_the_water: {
    page: 3, level: 18, name: 'She\'s Got a Flask', giver: 'isa', ender: 'lyle', after: ['two_sails', 'rum'], minLevel: 17, weight: 0.4,
    text: 'There\'s a woman sat over the water, on a stool, looking at that ship. Since Friday. I know what that looks like.\n\nOnly she\'s got a flask with her, and a rug. I count them in. I\'d like to know what she\'s counting. It\'s round by the bridge.',
    calls: 'Say good morning first! She\'ll be somebody\'s aunt!',
    wait: 'North, over the bridges. Say good morning first. She\'ll be somebody\'s aunt.',
    done: 'Good morning! Prudence Lyle, loss adjuster. I\'m here to see the Charlotte go down, and to sign for it. Thursday, on the evening tide. I do like to be early.\n\nThe crew? Oh, they\'re always taken off first! It\'s in the contract. I should never have anything to do with it otherwise.',
    goals: [see('Say good morning')],
  },
  in_his_cupboard: {
    page: 4, level: 18, name: 'Crew Taken Off, Dry', giver: 'lyle', ender: 'crake', after: ['over_the_water', 'lusk'], minLevel: 17, weight: 0.4,
    text: 'I\'ve signed for nineteen ships here. "Crew taken off, dry." I never asked who had seen them. One doesn\'t. It\'s like asking to look in somebody\'s cupboard.\n\nBut somebody has buried them. There\'s a priest, up on the cliff. Would you look in his?',
    calls: 'I\'m told that one hears him before one sees him!',
    wait: 'Father Crake, north, up on the cliff. One hears him before one sees him.',
    done: 'THE CREWS? Forgive me, it\'s the wind. I\'ve buried them all! Four hundred and six. With full honours!\n\nI have always been most particular to say, "We commit this COFFIN." In twenty years nobody has asked me why. I did so hope that somebody would.',
    goals: [see('Ask Father Crake about the crews')],
  },
  eleven_more: {
    page: 5, level: 19, name: 'Eleven More by Friday', giver: 'crake', ender: 'loy', after: ['in_his_cupboard', 'light_coffins'], minLevel: 18, weight: 0.4,
    text: 'So there\'s ONE man under all that grass, and four hundred somewhere else. And I\'m to do eleven more on Friday. The coffins have come. They\'re in the vestry. I hang my coat on them.\n\nShe\'ll come in by the light. They always do. There used to be another one. Ask Ferris Loy, on the Cape.',
    calls: 'TELL HIM I ASKED! He won\'t believe you!',
    wait: 'Ferris Loy, on the Cape, west along the cliff. TELL HIM I ASKED. He won\'t believe you.',
    done: 'Thursday? Then it\'ll be by that other one. It\'s all pretty colours.\n\nA ship goes to the light she can see. It isn\'t stupid of her, that\'s what a light\'s for. I could show her an honest one. I\'ve got the lamp, and the wick, and two bad knees. And I\'ve got the Pennant sat in my kitchen.',
    goals: [see('Ask Ferris Loy about a light')],
  },
  smoke: {
    page: 6, level: 19, name: 'Mist With a Chimney', giver: 'loy', ender: 'owen', after: ['eleven_more', 'up_the_cape'], minLevel: 18, weight: 0.5,
    text: 'She\'ll want oil, and somebody to haul it. And there isn\'t a man on this coast. So they all say.\n\nOnly there\'s smoke, west along the cliffs, behind a sign that says "Plague". It used to say "Flooding". Tib leaves me a basket for them, for the monks. Go and see what sort of monks.',
    calls: 'If it\'s monks, I\'ll eat the wick!',
    wait: 'West, past the sign, till there\'s a palisade. If it\'s monks, I\'ll eat the wick.',
    done: 'Shut the gate! Were you followed?\n\nRight. I\'m Owen Tarry, lost with the Petrel. That\'s Walt, lost with the Rose. There\'s sixty of us. We\'re all extremely dead. There was a lovely service. It was only meant to be for the one winter. Is that eggs?',
    goals: [see('Find out who lights that stove')], pay: { goods: { boiled_egg: 3 } },
  },
  you_never_saw_me: {
    page: 7, level: 20, name: 'He Bottles It', giver: 'owen', ender: 'merrin', after: ['smoke', 'oil'], minLevel: 18, weight: 0.4,
    text: 'So we carry the oil, by night. Nobody minds what a dead man\'s got on his back.\n\nBut it wants a gale as well, a wreck, and there\'s old Vane, in that other light. He puts up weather in bottles. If there\'s one for Thursday, his girl would know. Merrin, over at Wrackstead.',
    calls: 'Give my love to, no! You never saw me!',
    wait: 'Wrackstead, south over the water. By the waystone it\'s no distance. You never saw me.',
    done: 'Wind north-west, seven. You don\'t have to say who sent you. You smell of kale.\n\nDad isn\'t wicked. People write to him and ask for a bit of weather, and he likes to be asked. If there\'s one for Thursday, it\'ll be on a label.',
    goals: [see('Ask Merrin Vane, in Wrackstead')],
  },
  as_ordered: {
    page: 8, level: 20, name: 'As Ordered', giver: 'merrin', after: ['you_never_saw_me'], minLevel: 19,
    text: 'He throws the empties out on the sands, below the light. Read five of the labels, and tell me who they\'re made out to.\n\nIf the one for Thursday has still got its cork in, then we\'ve time.',
    calls: 'Don\'t shake them! If it\'s corked, walk away slowly!',
    wait: 'Don\'t shake them. If one\'s still got the cork in, put it down and walk away from it slowly.',
    done: '"Gale, one, large. The Charlotte, for Thursday. As ordered. A. T." And it was empty?\n\nThen it\'s out. He\'s got it upstairs with him, getting its growth. And look, he\'s underlined "large". All that he ever wanted was to be some use to somebody.',
    goals: [use('storm_bottle', 5, 'Labels read', 'glass_sands')], pay: { gear: ['ring', 'waist'] },
  },
  date_on_it: {
    page: 9, level: 21, name: 'It Says "Mine"', giver: 'merrin', ender: 'isa', after: ['as_ordered'], minLevel: 19, weight: 0.4,
    text: 'There was this one too. It hasn\'t got an order on, only a date, eight years ago. "Wind south-west, eleven. Mine."\n\nIt got away from him. I know whose husband that was. I can\'t take it to her. I\'d talk about the weather.',
    calls: 'You needn\'t say anything! She can read!',
    wait: 'Isa Rowan, at the Hard. You needn\'t say anything. She can read.',
    done: 'Eleven. I said eleven. They told me that it was seven, and that I\'d been upset.\n\nSo there was one wind that nobody ordered, and one man who wasn\'t taken off. I think that I\'ve known that for a good while. I wanted it in somebody else\'s writing.',
    goals: [see('Give Isa Rowan the label')],
  },
  what_time: {
    page: 10, level: 21, name: 'Two Chops', giver: 'isa', after: ['date_on_it'], minLevel: 20, weight: 0.8,
    text: 'Nell Tarry buys two chops of a Friday. I can count. So I know where theirs are. And if not one of them can look at me, then I know about mine.\n\nGo and ask Corwen Daw what time it was.',
    calls: 'That\'s all. Just ask him what time. He\'s always in.',
    wait: 'He\'ll be in. He\'s always in.',
    done: 'A quarter past four.\n\nHe came down and got it all out, and then he was sick in the harbour.\n\nSo Davin went back for the boy. And the boy went back for the cat. By the wall, is he? I never knew where to stand.\n\nWell. There\'s eleven more out there, with their lamps lit. You\'d better go up.',
    cheers: 'Tell Ferris Loy that it\'s Thursday!',
    goals: [ask('daw', 'Ask Corwen Daw what time it was', 'What time? Oh, God. A quarter past four. It was getting light. It was the wrong storm, it was ten times what we\'d asked for. The boat was full, and my Sim had gone back below for the cat, and Davin said, I\'ll get him. And he handed him down to me. And then there wasn\'t a ship there. We found him on the Thursday. He\'s by the wall. He\'s the only one who is. Tell her I\'m coming. Tell her I\'m coming down now.')], pay: { gear: ['ring', 'hands'] },
  },
  lit: {
    page: 11, level: 22, name: 'Never Lost a Dinghy', giver: 'loy', after: ['what_time', 'up_the_cape', 'oil'], hard: true, minLevel: 20, weight: 1.8,
    text: 'It\'s Thursday, isn\'t it? The other one\'s lit already. And I\'ve got sixty dead men on my stairs, with oil, and not one who dares put a match to her. She\'s been out eleven years.\n\nEvery ship she turns is a month\'s money to the Pennant. So light her, and then stand in the door.',
    calls: 'Go gently with her! The wick sticks!',
    wait: 'Light her and stand there. She\'ll do the rest, she knows how.',
    done: 'I hadn\'t the nerve to look. And then I saw my own shadow go by.\n\nShe\'d got her anchor up. She was headed for the pretty one. And she stopped, like somebody who\'s heard their name in a crowd. And she went about. That\'s one. That\'s one!',
    goals: [defend('cape_lamp', [['pennant_hand', 'pennant_gunner'], ['harpy', 'harpy', 'harpy'], ['squall', 'squall'], ['pennant_bosun', 'pennant_hand']], 21, 'The old light kept burning', 'cape')], pay: { gear: ['chest', 'head', 'offhand'], rarity: 'rare' },
  },
  one_in: {
    page: 12, level: 22, name: 'One In', giver: 'loy', ender: 'isa', after: ['lit'], minLevel: 20, weight: 2.4,
    text: 'She\'s going in! To the Haven, in the dark, by my light! There hasn\'t a stranger tied up down there in twenty years.\n\nThey\'ll none of them remember how. Only Isa. Run down and tell her that it\'s one, and to put the kettle on!',
    calls: 'Tell her it\'s ONE! She\'ll want to write it down!',
    wait: 'Down to the Hard. Tell her it\'s one. She\'ll want to write it down.',
    done: 'Three. I\'d got it down before you opened your mouth.\n\nEleven of them, up those steps, and a goat. He\'s still got his letter. He asked me whose light that was, and I said, "Ours."\n\nThere\'s one in a hat who\'s for the Highmarch, and he\'s telling people that you held that door against two hundred. I\'d go and see where he gets it from.',
    cheers: 'And there\'s a stone on Una\'s rope with your name on it! Look up, when you go by!',
    goals: [see('Tell Isa that it is one')], pay: { named: { warrior: 'stone_on_the_rope_mail', mage: 'stone_on_the_rope_cloth', ranger: 'stone_on_the_rope_leather' } },
  },
};

import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does on the Skerrow coast, and to whom. It wants masts, pitch, rope, and one man in ten. Gannet Haven has
 * no men. It says so in the register. For once the lie is a shelter, and everybody has to keep it up. Levels 17 to 22.
 */
export const DUES: Readonly<Record<string, TaleDraft>> = {
  no_men: {
    level: 19, name: 'We\'ve No Men', giver: 'daw', after: ['smoke'], minLevel: 17, weight: 0.8,
    text: 'Shut the door, it\'s fresh out.\n\nThey\'ve sent up a paper. "One in ten of all males from fifteen." And I wrote back, "Gannet Haven has none." It\'s in my register! It\'s the truth, on paper. They\'re all lost.\n\nSo now they\'re sending somebody round to see. Tomorrow. Would you go along the street for me? Nell, and Hester at the forge. Just tell them to have a look about. If there\'s a pipe on the mantelpiece. If there\'s two plates. You needn\'t say why. They\'ll go white, and they\'ll see to it.',
    wait: 'Walk. Don\'t run. If anybody asks, you\'re collecting for a wreath.',
    done: 'He came. He\'d a list. He went into every house on the street, and they gave him tea in all of them.\n\nHe said to me, "It\'s the saddest town I\'ve ever been in." He put his hat on. He said, "There was a woman there who\'d still laid his place." I said, "Yes. They do that."\n\nI\'ve been sick twice. It\'s the first time that lie\'s ever done anybody any good, and I\'m no better at it.',
    goals: [[ask('nell', 'Tell Nell to have a look about', 'Tomorrow? Oh, Lord. There\'s his boots. There\'s his other boots. There\'s half a suet pudding with a thumb mark in it. Right. I\'ll put them on the hearth, and I\'ll cry on them. I\'m good at that. I only have to think what he\'ll say about the boots.'), ask('hester', 'Tell Hester at the forge', 'They\'ll want to know who does the striking. I do. I do my own striking. Feel that arm. Go on. What they\'ll want to know is why there\'s two aprons. I\'ll say that one\'s for Sundays.')], [see('Back to the Harbourmaster')]], pay: { goods: { potion: 3, stew: 3 } },
  },
  too_many_chops: {
    level: 19, name: 'Somebody Counts Smoke', giver: 'nell', after: ['no_men'], minLevel: 17, weight: 1.3,
    text: 'There\'s one of them that isn\'t stupid. He\'s up at that False Light. He doesn\'t come down, he just looks. He\'s got a glass.\n\nHe counts chimneys. He\'s been counting what we burn. He asked the butcher\'s girl how many chops go up this street of a Friday, and she\'s six, she told him.\n\nEleven years I\'ve done this. I\'ve been to my own husband\'s funeral, and I sang. I\'m not losing him to somebody who can do sums. Put that light out. And break the glass.',
    wait: 'West, up on the head. If he asks you anything, say that widows eat a lot. We do. It\'s the grief.',
    done: 'Did you break it? Give it here, I want to stand on it.\n\nHe had it all written down, did he? "Chops, 62. Widows, 31." Well. Isn\'t that neat.\n\nI\'ll tell you something. I read that and I thought, there\'s one man who\'s looked at this street in eleven years and seen what was there. If he\'d come to the door I might have told him. I\'m that tired of it. Go on, sit down. Eat. There\'s plenty.',
    goals: [hold('false_light', 'The watcher at False Light stopped')], pay: { gear: ['wrists', 'neck', 'waist'] },
  },
  own_rope: {
    level: 18, name: 'Not My Knot', giver: 'una', after: ['twelve'], minLevel: 16, weight: 1.5, hard: true,
    text: 'They\'ve a fort above the Hard. All rope. They\'ve bought up every fathom on this coast, and what they couldn\'t buy they went and untied.\n\nThere\'s a rope over every roof in this town. You know what\'s on it. One stone for each that lives there. They came down the Lane on Wednesday, with a cart, and they took nine. And the stones went in the harbour.\n\nI\'ve been up there and I had a look. They\'ve used granny knots. On my rope! It\'ll hold till the first real blow, and then it\'ll take somebody\'s arm off. Cordage Fort. Get it back.',
    wait: 'Cut nothing. If you have to cut something, cut it at the end.',
    done: 'Nine. All here. I\'ve had them out along the quay, and I\'ve gone over every yard.\n\nWe went down at low water with buckets, and we found the stones. I say "we". The whole street was in up to the knees, in black, passing them along. And nobody had to say whose was whose. They all just knew.\n\nI counted what went back on. I\'m not going to tell you what it came to. I tied it very tight.',
    goals: [hold('cordage_fort', 'Cordage Fort taken')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  tidy: {
    level: 18, name: 'They Cut It Up', giver: 'keelson', minLevel: 16, weight: 1.3,
    text: 'A boat\'s a house. You turn it over, and you\'re in. I don\'t see what\'s hard about that.\n\nThey\'ve a yard, over by the pines. Mastwood. They build ships there! They take a tree that\'s stood there two hundred years, not doing any harm, and they make it into a thing that floats about. And then they came here. They want the hulls back. Our hulls! They had Joan\'s cousin\'s roof off him, with the kettle on. "It\'s still sound," they said. "Of course it\'s sound," he said, "I live in it."\n\nYou go and tell them that they\'ve got it upside down.',
    wait: 'East a bit, along the beach. Mind the big one on the slip. I\'ve my eye on that. It\'d sleep twelve.',
    done: 'We\'ve got it! It took forty of us, with ropes, and we had it over by dinner time. Listen to that! There\'s not a drip!\n\nIt\'s going to be a school. It\'s got little round windows, all along, just the right height.\n\nThey\'d painted a name on her. "Obedience." We\'ve left it on. Only it\'s upside down now, so nobody can read it.',
    goals: [hold('mastwood_yard', 'Mastwood Yard shut down')], pay: { gear: ['hands', 'legs', 'offhand'] },
  },
  black_hands: {
    level: 19, name: 'It Doesn\'t Come Off', giver: 'crake', after: ['smoke'], minLevel: 17, weight: 1.3,
    text: 'THEY\'RE BOILING PITCH, I shout. Forgive me. They\'re boiling pitch, up behind the chapel. For the ships.\n\nThey came for women. There weren\'t any men, you see. It\'s written down that there are no men, so they took eight of the widows, and they\'ve put them to stirring. I watched them go. I\'d buried all eight of the husbands. I know where those husbands are. I could have said one word.\n\nI stood there with my mouth open and my book in my hand. I\'m no use to God, but you might be some use to them.',
    wait: 'The Pitch Pots. One can see the smoke from my pulpit. I\'ve been preaching at it.',
    done: 'They\'re home. It doesn\'t come off, pitch. They\'ll have black hands until the summer.\n\nI went round to every one of them. I said, "I knew, and I didn\'t speak." And Mrs Cable looked at me, and she said, "Well, of course you didn\'t. We\'d have killed you."\n\nThey sat in the front pew on Sunday. All eight. I\'ve never had anybody in the front pew. I forgot to shout.',
    goals: [hold('pitch_pots', 'The Pitch Pots put out')], pay: { gear: ['chest', 'head', 'feet'] },
  },
  forms: {
    level: 18, name: 'I Outrank Them', giver: 'quince', after: ['twelve'], minLevel: 16, weight: 1.5, hard: true,
    text: 'I\'m the King\'s own Excise on this coast. There\'s nobody else, I\'ve looked. And there\'s a fort in the east, Fort Barnacle, and it\'s landing goods. Night and day! I went over there with my book. I said, "Have you anything to declare?"\n\nThey laughed. I\'m used to that. But then one of them filled out a form, and gave it to me. It was a very good form. It had a box for everything. He said, "We do your job, Mr Quince. We do it better. Go home."\n\nI sat on a rock. I\'ve run out of paper. I\'ve been two years on this coast without one single conviction. I should like Fort Barnacle, please.',
    wait: 'I\'ll be behind you with the book. A fair way behind you. Somebody\'s got to be left to write it up.',
    done: '"One fort. Contents, assorted. Seized." Look at that. That\'s mine. That\'s my handwriting.\n\nThere\'s four hundred reams of paper in there! There\'s a stove, and a stamp with a hand on it. I\'ve put the stamp in the sea.\n\nI used one of their forms, to do it on. I did cross out the top. But he was right, you know. It really is a very good form.',
    goals: [hold('fort_barnacle', 'Fort Barnacle seized')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  torn: {
    level: 19, name: 'For Hands', giver: 'hester', after: ['no_men'], minLevel: 17, weight: 1.2,
    text: 'Hold that. Mind, it\'s hot.\n\nYou know that they fish for them? For runaways. Anybody who goes over the wall from one of the works comes down to the water, because where else is there, and there they are with a net. Torn Net Camp. It\'s on the beach to the south-east. They stand in a row and they walk it in.\n\nThey wanted me to do the hooks for it. For the bottom edge. I said, "What are you catching?" and he looked at me as if I was soft, and he said, "Hands."\n\nI made him one hook. He\'s got it. He\'ll not sit down for a month.',
    wait: 'They\'re mostly in the water, up to the waist. Go in at low tide, when they\'re cold.',
    done: 'Nine of them got off. They\'re in my back shop, under the bellows, where it\'s warm. I\'d got one spare apron, and they\'ve been taking it in turns.\n\nOne of them\'s a smith. From the Downs. He\'s better than me. I\'ve been a widow at that anvil for seven years, doing my own striking, and he picked up the other hammer and he didn\'t ask, he just came in on the beat.\n\nI shan\'t be telling anybody what I\'ve got back there. I\'ve had practice.',
    goals: [hold('torn_net_camp', 'Torn Net Camp cleared')], pay: { gear: ['wrists', 'waist', 'ring'] },
  },
  two_lights: {
    level: 19, name: 'One\'s Got a Hand Behind It', giver: 'merrin', after: ['twelve'], minLevel: 17, weight: 1.3,
    text: 'South-west, six, and there\'s a light where there\'s never been a light.\n\nI do lights. I can\'t help it, I was brought up in one. Dad\'s burns green at the edge. The old one\'s out. And there\'s this new thing up on Kittiwake Head, and it\'s yellow, and it goes on and off, and I thought, that\'s a rhythm. Somebody\'s got a hand behind it.\n\nIt\'s telling the ships where to come in. Theirs. There\'s forty of them lying off, waiting till it\'s all built. I don\'t mind weather. I don\'t mind him up there with his bottles. But that\'s people. Put it out. I\'ll tell you which way the wind is.',
    wait: 'It\'s still south-west. Come up from the lee side. They\'ll have their collars up.',
    done: 'North, four, and it\'s clearing.\n\nThey came in anyway, two of them, last night. They couldn\'t see it, and they went by Dad\'s. You don\'t want to go by Dad\'s. I watched. There was a bit of a green flash.\n\nHe came down to the third stair, this morning. He called out, "Merrin? Was that one of ours?" I said, "No, Dad." He said, "Oh, good," and he went back up. That\'s the most that he\'s said since I was twelve.',
    goals: [hold('kittiwake_beacon', 'The Kittiwake Beacon put out')], pay: { gear: ['back', 'neck', 'offhand'] },
  },
  my_sort: {
    level: 19, name: 'That Sort of Walk', giver: 'jonty', minLevel: 17, weight: 1.3,
    text: 'You\'re not from the Host? No? Only you want to be careful, there\'s a lot of it about.\n\nThey\'re signing up pirates. Did you know that? It\'s all proper. There\'s a tent, and a fellow with a pen, and you get a coat. Windbreak, it\'s called, over at the west end. Half the lads I sailed with have gone in. Regular pay! Dinners! And I thought, Jonty, that\'s you. That\'s warm feet, that is.\n\nSo I went. I\'d got the pen in my hand. And I looked along the line, and it was all the ones that I\'d run away from. Every one. I\'ve come out in a rash. You couldn\'t sort of close it?',
    wait: 'They know my face. They\'ll say, "Where\'s Jonty?" Say that I drowned. Everybody does, round here.',
    done: 'All of it? The tent and all? And the coats?\n\nYou didn\'t bring me a coat. No. No, that\'s right. I\'d only have worn it.\n\nDo you know what, I\'ve never not joined something before. It\'s always been, come on, Jonty, and there I\'d be. It\'s a funny feeling. It\'s sort of draughty. I think I might get to like it.',
    goals: [hold('windbreak', 'The recruiters at Windbreak sent off')], pay: { gear: ['feet', 'shoulders', 'hands'] },
  },
  herring: {
    level: 20, name: 'They Tax the Herring', giver: 'tib', after: ['eggs'], minLevel: 18, weight: 1.2,
    text: 'They\'ve put up a gate for fish.\n\nI\'m not being funny. It\'s on the road, up in the north, the Herring Gate. Every tenth fish. There haven\'t been any herring here since I was a girl! So the fellow says, "Then what are you eating?" and I said, "Eggs." So he\'s got a column for eggs.\n\nOne for me, one for the pot, one for the bird. That\'s how it goes. There isn\'t one for him. I tried it for a week, giving him the bird\'s. And she knew! She knew my hat. I\'ve got eleven stitches.',
    wait: 'If you go under the cliff, take your hat off. She\'s not over it yet.',
    done: 'I took her two. I put them down on the ledge, and I backed off with my hat in my hand, and I said sorry. I said it out loud.\n\nShe looked at me for a good long while. She turned one of them over with her foot. And then she sat on it.\n\nIt\'s boiled. I hadn\'t the heart to tell her.',
    goals: [hold('herring_gate', 'The Herring Gate lifted')], pay: { gear: ['legs', 'waist', 'ring'] },
  },
  harbour_dues: {
    level: 22, name: 'Harbour Dues', giver: 'daw', after: ['too_many_chops', 'own_rope', 'black_hands', 'forms'], minLevel: 20, weight: 2.2, hard: true, group: 3,
    text: 'Orla Vane. I was at school with her. She\'s the Host\'s now, she\'s got Saltjaw, and she writes to me. "Dear Corwen."\n\nShe knows. She grew up on this street, she knows how many chops make a widow. She\'s never told them. She says so. It\'s very friendly. She only says that it\'s eleven years of harbour dues, and she\'d like them by the spring, and she\'s worked out what sixty living men would come to.\n\nI ought to have gone to her. I ought to have done a lot of things. I\'ve rung the bell, and I\'ve told the whole Haven. In the street. Out loud. Agnes Thole fetched her oilskins.',
    wait: 'Take people with you. Take anybody. Half the town\'s gone up there already, in black, with boathooks. I couldn\'t hold them.',
    done: 'She\'d got a list, in her desk. Sixty names. She\'d never sent it. It was dated eleven years ago, and there was a ribbon on it.\n\nI don\'t know what to do with that. I don\'t know if she was keeping it to sell, or if she was just keeping it.\n\nI\'ve put her in the register. "Vane, O. Of this parish. Lost." It\'s the first true one I\'ve written in there for a very long time. There was nobody to give the ribbon to. So I\'ve got it here.',
    goals: [hold('saltjaw', 'Saltjaw taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 23 },
  },
};

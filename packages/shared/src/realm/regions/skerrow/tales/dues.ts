import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does on the Skerrow coast, and to whom. It wants masts, pitch, rope, and one man in ten. Gannet Haven has
 * no men. It says so in the register. For once the lie is a shelter, and everybody has to keep it up. Levels 17 to 22.
 */
export const DUES: Readonly<Record<string, TaleDraft>> = {
  no_men: {
    level: 20, name: 'We\'ve No Men', giver: 'daw', after: ['smoke'], minLevel: 18, weight: 0.8,
    text: 'They want one man in ten. And I wrote back, "Gannet Haven has none."\n\nThey\'re sending somebody tomorrow. Tell Nell, and Hester at the forge, to put away whatever looks like a man. Pipes. The second plate.',
    calls: 'Walk! Don\'t run! If anybody asks, you\'re collecting for a wreath!',
    wait: 'Walk. Don\'t run. If anybody asks, you\'re collecting for a wreath.',
    done: 'He went into every house, and they gave him tea in all of them. He said, "There was a woman there who\'d still laid his place." I said, "Yes. They do that."\n\nI\'ve been sick twice. That lie\'s never done anybody any good before.',
    goals: [[ask('nell', 'Tell Nell to have a look about', 'Tomorrow? Oh, Lord. There\'s his boots. There\'s his other boots. There\'s half a suet pudding with a thumb mark in it. Right. I\'ll put them on the hearth, and I\'ll cry on them. I\'m good at that. I only have to think what he\'ll say about the boots.'), ask('hester', 'Tell Hester at the forge', 'They\'ll want to know who does the striking. I do. I do my own striking. Feel that arm. Go on. What they\'ll want to know is why there\'s two aprons. I\'ll say that one\'s for Sundays.')], [see('Back to the Harbourmaster')]], pay: { goods: { potion: 3, stew: 3 } },
  },
  too_many_chops: {
    level: 20, name: 'Somebody Counts Smoke', giver: 'nell', after: ['no_men'], minLevel: 17, weight: 1.3,
    text: 'There\'s one up at that False Light with a glass. He asked how many chops go up this street of a Friday.\n\nI\'m not losing my husband to somebody who can do sums. Put that light out.',
    calls: 'And break the glass! If he asks, say widows eat a lot! It\'s the grief!',
    wait: 'West, up on the head. If he asks you anything, say that widows eat a lot. We do. It\'s the grief.',
    done: '"Chops, 62. Widows, 31." Well. Isn\'t that neat.\n\nThere\'s one man who\'s looked at this street in eleven years and seen what was there. If he\'d come to the door I might have told him. I\'m that tired of it. Go on, sit down. Eat.',
    goals: [hold('false_light', 'The watcher at False Light stopped')], pay: { gear: ['wrists', 'neck', 'waist'] },
  },
  own_rope: {
    level: 18, name: 'Not My Knot', giver: 'una', after: ['two_sails'], minLevel: 16, weight: 1.5, hard: true,
    text: 'They\'ve a fort above the Hard, all rope. They took nine ropes off our roofs. And the stones went in the harbour.\n\nThey\'ve used granny knots. On my rope! Cordage Fort. Get it back.',
    calls: 'Cut nothing! If you have to cut something, cut it at the end!',
    wait: 'Cut nothing. If you have to cut something, cut it at the end.',
    done: 'Nine. All here.\n\nWe went down at low water, the whole street, in black, and passed the stones along. And nobody had to say whose was whose. I\'m not going to tell you what it came to. I tied it very tight.',
    goals: [hold('cordage_fort', 'Cordage Fort taken')], pay: { gear: ['weapon', 'chest', 'back'], rarity: 'rare' },
  },
  tidy: {
    level: 18, name: 'They Cut It Up', giver: 'keelson', minLevel: 16, weight: 1.3,
    text: 'A boat\'s a house. You turn it over, and you\'re in. And at Mastwood Yard they want them to float about!\n\nThey had Joan\'s cousin\'s roof off with the kettle on. Go and tell them.',
    calls: 'South-west, along the beach! Mind the big one on the slip! It\'d sleep twelve!',
    wait: 'South-west a bit, along the beach. Mind the big one on the slip. I\'ve my eye on that. It\'d sleep twelve.',
    done: 'It took forty of us, with ropes, and we had it over by dinner time. There\'s not a drip! It\'s going to be a school.\n\nThey\'d painted a name on her. "Obedience." It\'s upside down now.',
    goals: [hold('mastwood_yard', 'Mastwood Yard shut down')], pay: { gear: ['hands', 'legs', 'offhand'] },
  },
  black_hands: {
    level: 20, name: 'It Doesn\'t Come Off', giver: 'crake', after: ['smoke'], minLevel: 17, weight: 1.3,
    text: 'THEY\'RE BOILING PITCH. Forgive me. Up behind the chapel, for the ships.\n\nThere are no men, on paper, so they took eight of the widows. I could have said one word. Fetch them back.',
    calls: 'One can see the smoke from my pulpit! I\'ve been preaching at it!',
    wait: 'The Pitch Pots. One can see the smoke from my pulpit. I\'ve been preaching at it.',
    done: 'I went round to every one of them. I said, "I knew, and I didn\'t speak." And Mrs Cable said, "Well, of course you didn\'t. We\'d have killed you."\n\nThey sat in the front pew on Sunday. All eight. I forgot to shout.',
    goals: [hold('pitch_pots', 'The Pitch Pots put out')], pay: { gear: ['chest', 'head', 'feet'] },
  },
  forms: {
    level: 18, name: 'I Outrank Them', giver: 'quince', after: ['twelve'], minLevel: 16, weight: 1.5, hard: true,
    text: 'I went to Fort Barnacle, in the south-east, and asked if they\'d anything to declare.\n\nThey laughed. And one of them filled out a form. It was a very good form. I should like Fort Barnacle, please.',
    calls: 'I\'ll be behind you with the book! A fair way behind you!',
    wait: 'I\'ll be behind you with the book. A fair way behind you. Somebody\'s got to be left to write it up.',
    done: '"One fort. Contents, assorted. Seized." That\'s my handwriting.\n\nThere\'s four hundred reams of paper in there! I used one of their forms, to do it on. I did cross out the top. But it really is a very good form.',
    goals: [hold('fort_barnacle', 'Fort Barnacle seized')], pay: { gear: ['weapon', 'shoulders', 'trinket'], rarity: 'rare' },
  },
  torn: {
    level: 20, name: 'For Hands', giver: 'hester', after: ['no_men'], minLevel: 17, weight: 1.2,
    text: 'They fish for runaways, at Torn Net Camp, on the beach to the south. They walk the net in.\n\nThey wanted me to do the hooks. I said, "What are you catching?" and he said, "Hands."',
    calls: 'Go in at low tide, when they\'re cold! I made him one hook, before I asked! Mind it!',
    wait: 'They\'re mostly in the water, up to the waist. Go in at low tide, when they\'re cold.',
    done: 'Nine got off. They\'re in my back shop, under the bellows.\n\nOne of them\'s a smith. I\'ve done my own striking for seven years, and he picked up the other hammer and came in on the beat. I shan\'t be telling anybody. I\'ve had practice.',
    goals: [hold('torn_net_camp', 'Torn Net Camp cleared')], pay: { gear: ['wrists', 'waist', 'ring'] },
  },
  two_lights: {
    level: 20, name: 'One\'s Got a Hand Behind It', giver: 'merrin', after: ['as_ordered'], minLevel: 17, weight: 1.3,
    text: 'South-west, six, and there\'s a light where there\'s never been one. Up on Kittiwake Head.\n\nIt\'s telling the ships where to come in. Theirs. There\'s forty of them lying off. Put it out.',
    calls: 'Come up from the lee side! They\'ll have their collars up!',
    wait: 'It\'s still south-west. Come up from the lee side. They\'ll have their collars up.',
    done: 'Two of them came in anyway, and they steered by Dad\'s light. You don\'t want to steer by Dad\'s.\n\nHe came down to the third stair. "Merrin? Was that one of ours?" I said, "No, Dad." That\'s the most that he\'s said since I was twelve.',
    goals: [hold('kittiwake_beacon', 'The Kittiwake Beacon put out')], pay: { gear: ['back', 'neck', 'offhand'] },
  },
  my_sort: {
    level: 20, name: 'That Sort of Walk', giver: 'jonty', after: ['date_on_it'], minLevel: 17, weight: 1.3,
    text: 'They\'re signing up pirates! You get a coat. Windbreak, down at the southwest end.\n\nI\'d got the pen in my hand. And I looked along the line, and it was everybody I\'d run away from. You couldn\'t close it?',
    calls: 'They\'ll say, "Where\'s Jonty?" Say that I drowned! Everybody does!',
    wait: 'They know my face. They\'ll say, "Where\'s Jonty?" Say that I drowned. Everybody does, round here.',
    done: 'All of it? And the coats? You didn\'t bring me a coat. No. That\'s right. I\'d only have worn it.\n\nI\'ve never not joined something before. It\'s sort of draughty. I think I might get to like it.',
    goals: [hold('windbreak', 'Windbreak\'s recruiters sent off')], pay: { gear: ['feet', 'shoulders', 'hands'] },
  },
  herring: {
    level: 20, name: 'They Tax the Herring', giver: 'tib', after: ['eggs'], minLevel: 18, weight: 1.2,
    text: 'They\'ve put up a gate for fish, in the north. There haven\'t been any herring since I was a girl! So the man on it taxes eggs.\n\nI gave him the bird\'s. And she knew! I\'ve got eleven stitches.',
    calls: 'Take your hat off under the cliff! She\'s not over it yet!',
    wait: 'If you go under the cliff, take your hat off. She\'s not over it yet.',
    done: 'I took her two, and I said sorry. I said it out loud. She looked at me for a good long while. And then she sat on one.\n\nIt\'s boiled. I hadn\'t the heart to tell her.',
    goals: [hold('herring_gate', 'The Herring Gate lifted')], pay: { gear: ['legs', 'waist', 'ring'] },
  },
  harbour_dues: {
    level: 22, name: 'Harbour Dues', giver: 'daw', after: ['too_many_chops', 'own_rope', 'black_hands', 'forms'], minLevel: 20, weight: 2.2, hard: true, group: 3,
    text: 'Orla Vane. I was at school with her. She\'s got Saltjaw for the Host now, and she wants eleven years of dues by the spring.\n\nSo I\'ve told the whole Haven. In the street. Out loud.',
    calls: 'Half the town\'s gone up there already, in black, with boathooks!',
    wait: 'Take people with you. Take anybody. Half the town\'s gone up there already, in black, with boathooks. I couldn\'t hold them.',
    done: 'She\'d got a list. Sixty names. It was dated eleven years ago, and there was a ribbon on it. She\'d never sent it.\n\nI\'ve put her in the register. "Vane, O. Of this parish. Lost." It\'s the first true one in a very long time.',
    goals: [hold('saltjaw', 'Saltjaw taken')], pay: { gear: ['weapon', 'chest', 'ring'], rarity: 'epic', ilvl: 23 },
  },
};

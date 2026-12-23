import { ask, by, collect, defend, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Reedwick and its one law: what comes to rest belongs to whoever finds it. And who helps it to rest. Levels 12 to 14. */
export const KEEP: Readonly<Record<string, TaleDraft>> = {
  further_down: {
    level: 12, name: 'The Ones I Don\'t Catch', giver: 'hollowdown:joan', ender: 'nib', weight: 0.4,
    text: 'They go past me, you know. The ones I don\'t catch. I\'ve two arms and a boat, and some nights there\'s more of them than that.\n\nI\'ve often thought, where do they fetch up? There\'s a town at the bottom of the river, over the one bridge. Somebody down there must be doing what I do, only more of it. Go and see who. Tell them Joan Keel\'s sorry about the numbers.',
    wait: 'Down the road until it gets wet. Then on until it can\'t get any wetter.',
    done: 'Sorry about the numbers. Ha. That\'s the first anybody\'s ever said.\n\nThey don\'t come over my bridge, they come under it. I count those as well. There\'s a different notebook for them. It\'s got a nicer cover.',
    goals: [see('Find whoever minds the bridge')], pay: { goods: { potion: 2 } },
  },
  arrivals: {
    level: 12, name: 'Number Eleven', giver: 'nib', ender: 'idony', weight: 0.4,
    text: 'Name? No, I don\'t need it. I just like hearing one that isn\'t a piece of furniture.\n\nYou\'ll want the Reeve. Big house on the square, she\'ll be writing. Everything that gets to Reedwick gets written down, and that\'s you now. If she asks did you come down or did you walk, say walk. It matters. If you came down you\'d belong to whoever found you, and that\'d be me, and I share a room.',
    wait: 'Big house. "Walked." Practise it on the way.',
    done: 'Walked. Good. Then you\'re your own, and I needn\'t find you a shelf.\n\nWe\'ve a law here. It\'s one sentence, so you can learn it standing up. What comes to rest belongs to whoever finds it. That\'s how four hundred people eat. Do try not to come to rest.',
    goals: [see('Speak with the Reeve')],
  },
  drift: {
    level: 12, name: 'Company for Bernard', giver: 'wilkin', after: ['arrivals'],
    text: 'Do you know what came down last night? I heard it, I had the window open, there was a bump like a wardrobe and then a smaller bump like something that goes with a wardrobe, and I\'m not allowed to the bend by myself since the business with the log.\n\nWould you bring up what\'s on the Drift? Six pieces, anything with joints in it. The elvers get into the upholstery. And you\'ll want to be quick, because there are people about who are quicker.',
    wait: 'East, inside the bend. If it\'s moving, it isn\'t furniture. That\'s what I\'d tell myself, if I had it over again.',
    done: 'Oh, now, look. That\'s a washstand, and that\'s half a loom, and this is a child\'s high chair. Somebody\'s cut a name in the tray, and somebody\'s sanded it off again, and you can see where they stopped halfway.\n\nI\'ll put it next to Bernard. He\'s good with new ones. They\'ve a year and a day to be asked for, and I always tell them, somebody will.',
    goals: [use('driftwood', 6, 'Pieces carried up', 'drift')], pay: { gear: ['chest', 'legs'] },
  },
  timber: {
    level: 13, name: 'Entered as Timber', giver: 'wilkin', after: ['drift'],
    text: 'I entered nine logs on Monday. I\'m careful, I had them all down, length and girth, and I nailed a brass tag in each, and one of them sighed. On Tuesday there were five logs.\n\nI\'ve had to write "left". In ninety years nobody\'s had to write "left" in that book. Could you get the tags back? They\'ll have them on still, about the shoulder. If the Reeve asks, I\'ve sent them to be polished.',
    wait: 'Look for a log that\'s pointing at you.',
    done: 'Four. And a bit of somebody\'s sleeve. No, you keep it, I don\'t want to have to enter a sleeve.\n\nThere was a fortieth, you know, earlier in the spring. Item forty, one log, oak, very fine, eleven paces. I was so proud of it. I patted it.',
    goals: [collect('driftjaw', 4, 'Brass tags', 'drift', 0.6)], pay: { gear: ['wrists', 'hands'] },
  },
  item_forty: {
    level: 14, name: 'Item Forty', giver: 'wilkin', after: ['timber'], hard: true, weight: 1.6,
    text: 'He\'s back. He\'s lying at the bend where I first found him, same place, same angle, as if nothing had ever happened between us. Yesterday Abel\'s boat went by with Abel\'s cousin in it, and now there\'s only the boat.\n\nI can\'t strike a thing out of the book until it\'s been disposed of. That\'s the rule. I\'ve got the pen here. He has a way of rolling, once he\'s got hold of something, so I shouldn\'t be held, if I were you. I\'d be very much not held.',
    wait: 'It\'s the one with moss on. I think he grows it on purpose.',
    done: 'Struck out. There. "Disposed of, by hand." It\'s the nicest line in the whole book.\n\nThis was in him. It\'s got a year and a day to run, by rights, only I don\'t suppose whoever had it on will be round. You take it. I\'m just going to stand next to Bernard for a bit.',
    goals: [kill('item_forty', 1, 'Item Forty disposed of', 'drift')], pay: { gear: ['weapon', 'trinket'], rarity: 'rare' },
  },
  hurry: {
    level: 13, name: 'Helped to Rest', giver: 'idony', after: ['arrivals'],
    text: 'The law says rest. It doesn\'t say how soon. So there are persons down the Stilts road who stretch a line across the river with a grapple on it, and whatever\'s going by, they help. On Tuesday they helped a ferry.\n\nItem, five grapples, to be cut. Item, the persons on the other end, six, to be discouraged. I\'d enter it as theft, but then I\'d have to say whose it was.',
    wait: 'South over the bridges, where the river doubles back. Look for a rope that\'s tighter than it needs to be.',
    done: 'Five. A raft came through at breakfast with a whole family on it, dry. They waved. I\'ve no column for that.\n\nThey\'ll want feeding, I suppose. That\'s the trouble with people who get here alive.',
    goals: [use('grapple', 5, 'Grapples cut', 'hurry_bend'), kill(['hurrier', 'grappler'], 6, 'Hurriers discouraged', 'hurry_bend')], pay: { gear: ['feet', 'waist'] },
  },
  letters: {
    level: 13, name: 'It\'s Bound to Be Blackmail', giver: 'marget', ender: 'wilkin', after: ['hurry'],
    text: 'There was a hurrier went past my window with a chest on his back, and it had the post-house seal on it. I know because my aunt was very nearly a postmistress. Now what does a robber want with letters? He can\'t read. None of them can read. I expect it\'s love letters. I expect it\'s blackmail!\n\nThey\'ll have more of them down on the bend. You break them open and take Wilkin whatever\'s paper. He\'ll tell me. He can\'t help it.',
    wait: 'Chests, with corners. I said blackmail, didn\'t I? I\'ve got tuppence on it with the cook.',
    done: 'These are all for us. "To the Keep, at Reedwick." This one\'s asking after a cradle. This is a man who\'s lost a cart and a brother and says he\'d come down for either.\n\nThey have been asking. I always say nobody\'s asked. I say it to Bernard.\n\nThere\'s a drawer in the Reeve\'s desk that I\'m told not to dust. I think I should like to go and dust it.',
    goals: [use('hurry_chest', 4, 'Chests broken open', 'hurry_bend')], pay: { gear: ['neck', 'back'] },
  },
  pike: {
    level: 14, name: 'The Same Day', giver: 'idony', after: ['letters'], hard: true, weight: 1.6,
    text: 'So you\'ve been talking to my clerk. Two hundred and eleven. You needn\'t tell me, I\'ve read them. All of them, some of them twice.\n\nIf I give back one chair I must give back four hundred houses. So I\'d like to hang somebody, and I can\'t very well hang myself, there\'s nobody else here who can do the sums. Pike Hurry runs the bend. He comes straight at one, and never waits his turn. I knew his grandmother.',
    wait: 'At the watch post. He\'ll be at you before you\'ve finished your sentence. He used to do it to me in council.',
    done: 'He\'d a receipt book on him. I can see that you\'ve looked in it.\n\nItem, one loom, bought of P. Hurry, the fourth of the month. And in my own book, item, one loom, come to rest, the fourth of the month. That\'s my hand. We paid him sixpence in the shilling, and I never asked how it had rested. One doesn\'t, if one can add.',
    goals: [kill('pike_hurry', 1, 'Pike Hurry stopped', 'hurry_bend')], pay: { gear: ['weapon', 'offhand'], rarity: 'rare' },
  },
  green_door: {
    level: 13, name: 'A Green Door', giver: 'lysbet', after: ['arrivals'], weight: 0.5,
    text: 'You\'ll think it\'s silly. We had a front door, up on Harrow Lane. My husband painted it. He\'d wanted blue, and they sold him green, and he wouldn\'t take it back, and he got it on the step and on the cat.\n\nThe river had the lane, the spring before last. So I\'ve walked down here, looking at doors. And there it is. It\'s the inn\'s kitchen, round the side. There\'s cat hair in the paint, low down. Would you ask her for me? I\'ve been as far as the step four times. I don\'t know what it is one says.',
    wait: 'Green. You wouldn\'t think anybody\'d pick it.',
    done: 'Did she? She said that?\n\nNo, I don\'t want it off. What would I do with it? I\'ve nothing to put it in. I wanted somebody to say it was mine. And then I thought, do you know, I\'d like to knock on it. I\'ll go round there now. I expect I\'ll think of something when it opens. I always did before.',
    goals: [ask('marget', 'Ask Marget about the door', 'That one? That\'s my kitchen door, that came down fair and square, I\'ve had it a year and a half. There\'s hair in it. I\'ve always said badger. Well, what\'s she standing out there for? Does she want it shut?')], pay: { goods: { stew: 3, potion: 1 } },
  },
  folly: {
    level: 14, name: 'The Wrong Window', giver: 'abel', after: ['arrivals'],
    text: 'We\'ve got a lighthouse. People don\'t believe me, so I show them, and then they\'re disappointed. It\'s got the one window, and the window doesn\'t face the sea.\n\nThe first Reeve built it, out of his own pocket. My uncle always said he was up there every night with a glass for thirty years. I\'ve wondered what he was looking at. I\'d go, only things fall on me. Would you stand where the window was, and see what one can see? And there\'s bits of paper about, under the stones. Six would do. I\'m not greedy.',
    wait: 'Over the bridges and south-west, it\'s the tall thing. If a piece comes off, that\'s only because I\'ve been talking about it.',
    done: '"Light out. Light out. Light out." It\'s thirty years of that. So he wasn\'t keeping a light, he was looking for somebody else\'s. And it points straight down the water, to the Mouths.\n\nHere\'s the last. "She has put it out herself, I think, so that I should go to bed."\n\nOh, dear. I\'m sorry I asked. No, I\'m not. I\'m glad it was somebody.',
    goals: [explore('folly', 'Where the window was', { at: by('sallowfen_ruin_3'), r: 20 }), use('folly_page', 6, 'Pages found', 'folly')], pay: { gear: ['head', 'shoulders'] },
  },
  bull: {
    level: 12, name: 'There\'s a Bull in Longreed', giver: 'marget', after: ['arrivals'],
    text: 'There\'s a bull in Longreed. I\'ve heard him, everybody\'s heard him, he goes off at dusk like somebody blowing over a jug. There\'s a reward for a bull up in Wethercross, or there was for a cow, and I\'ve got a cousin with a rope.\n\nSo all I need is somebody to go right into the middle and have a look. And bring me something of his, so I can show the cousin. Don\'t wear red. Or is it that they don\'t mind red? One of those is true.',
    wait: 'West, where it\'s over your head. Follow the bellowing.',
    done: 'A bird. A brown bird, that big, and it makes that noise on its own? What for?\n\nI\'ve told the whole taproom it\'s a bull. I\'ve told them his name. Well, I\'m not going back on it now. If anybody asks you, he was enormous, and he got away.',
    goals: [[explore('longreed', 'The middle of Longreed', { r: 34 })], [collect('bittern', 5, 'Quills, for the cousin', 'longreed', 0.55)]], pay: { gear: ['hands', 'feet'] },
  },
  knee_deep: {
    level: 14, name: 'An Agreement With the Mud', giver: 'hew', classId: 'warrior', after: ['arrivals'], weight: 1.2,
    text: 'Can you swim? Pity. The ones who can\'t swim stand better.\n\nThere\'s a post at the bend that boats used to tie up to. It\'s nobody\'s, so last night in the inn I told the Hurriers it was yours. Put your back to it and set your feet. They\'ll come two or three at a time. When your left boot goes, don\'t pull. Give it the other one. You\'ll find there\'s a bottom, once you stop looking for it.',
    wait: 'You\'re up on your toes. I can see it from the tower. Heels.',
    done: 'How far in? Above the knee? Then you\'ve met it. I was in up to the belt once, nine hours, on a sandbank, with my brother on my shoulders. He says it was six.\n\nEverybody asks him about his back. Here. It\'s for hitting with, or it\'s for keeping your feet dry. You can\'t have both, I never got both.',
    goals: [defend('low_post', [['hurrier', 'hurrier'], ['hurrier', 'grappler'], ['hurrier', 'hurrier', 'hurrier']], 14, 'The post held', 'drift')], pay: { gear: ['weapon', 'feet'], ilvl: 16 },
  },
  lower_voice: {
    level: 14, name: 'A Little Lower', giver: 'olwen', classId: 'mage', after: ['arrivals'], weight: 1.2,
    text: 'Go down to the Folly and say something to a marsh light. It doesn\'t matter what. They answer, that\'s how they get people in over their boots. It will say it back to you in your own voice, a little lower, and a little more certain.\n\nMost of my pupils follow that. One is so seldom agreed with. Put out five of them, and bring me what\'s left of the wick, and please be rude to each one first. You\'ll want the practice for your colleagues.',
    wait: 'If it says anything clever, that was you.',
    done: 'Five. And what did they say?\n\nMine said, "You have done quite enough." I was thirty, I\'d written two books. I walked after it up to here. I\'m told I was smiling. Then somebody got a boathook into my collar. I never found out who it was, so I\'ve been civil to this entire town for twenty years, to be on the safe side.',
    goals: [collect('marsh_light', 5, 'Cold wicks', 'folly', 0.6)], pay: { gear: ['weapon', 'offhand'], ilvl: 16 },
  },
  two_logs: {
    level: 14, name: 'The Other Half', giver: 'kit', classId: 'ranger', after: ['arrivals'], weight: 1.2,
    text: 'Here\'s a stick. It\'s a good stick. I\'ve had four dogs and I\'ve had this, and this has lasted.\n\nGo down the Drift and read me five slides, where something\'s gone in off the bank. A belly and a tail is one thing. A belly, a tail and a pair of boots going in front of it is another. Then find four logs that aren\'t. Get them tired, and lay the stick across the nose. When they sulk, you\'ve got it right.',
    wait: 'A real log doesn\'t mind being looked at.',
    done: 'Five. Which way were they facing? Upstream, all of them. Yes. They lie with their mouths open toward what\'s coming.\n\nI told that to the Reeve once, at a dinner. It went very quiet. I only meant the logs.\n\nI was going to let you keep the stick. I find I can\'t. Have this instead.',
    goals: [[use('slide_mark', 5, 'Slides read', 'drift')], [useOn('Kit\'s Stick', 'Laying it across the nose', 'weak', 'driftjaw', 4, 'Logs that were not', 'drift')]], pay: { gear: ['weapon', 'offhand'], ilvl: 16 },
  },
};

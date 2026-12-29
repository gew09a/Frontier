import type { TaleDef, TaleGoal } from '../../../realm/tale.ts';
import type { Ask, Did } from '../../gear/did.ts';
import { LESSON_LIST, taleOfLesson, type Bring } from '../../gear/learning.ts';
import { frontMaterial } from '../../gear/materials.ts';
import type { Good } from '../../types.ts';
import { ALWAYS, own, place, type Pen } from '../write.ts';
import { COUNTRY, THRESHOLD } from './nodes.ts';

/**
 * Everybody who teaches something, and what he wants for it. What that is, and how much of it, stands in gear/learning.ts and nowhere else: here is
 * only what they say. All of them live at the portal, and none of them is a teacher: each knows one thing, and most would rather not.
 */
interface Words { name: string; text: string; wait: string; done: string; calls?: string; cheers?: string }
const SAID: Readonly<Record<string, Words>> = {
  // ── For whoever stands in front ──
  put_down: {
    name: 'See Whether They Get Up',
    text: 'You hit them until they fall over, then you wait to see whether they get up. That\'s how I lost the ear.\n\nEverything out there falls down differently. Go and look. One of each, not one goat twenty times. None of it has a mother who writes.',
    wait: 'A goat falls sideways. A bear sits down first. I want you to have seen that. One of each, mind, not the same one all day.',
    done: 'Yes. That\'s an arm.\n\nNow. When it goes down on one knee, that isn\'t mercy you\'re feeling, it\'s habit. Step in. Like this. You only have to do it once, that\'s the beauty of it.',
    calls: 'And count honestly! I\'ll see it in your arm!',
  },
  shield_slam: {
    name: 'You Have Been Hiding behind It',
    text: 'What\'s that on your arm? No. It\'s a door, and you\'ve been hiding behind it.\n\nIt\'s got weight, and it\'s got an edge. The big axe is no different, only heavier. Go and stand in front of theirs until you\'ve stopped thinking about your arm.',
    wait: 'Any of theirs. Behind a fence or beside a road, they all push the same.',
    done: 'You\'ve stopped holding it, you\'re carrying it. Good.\n\nNow put your shoulder behind it, and go through him as if he\'d locked you out. With the axe it\'s the same, only downwards.',
  },
  hobble: {
    name: 'He Got Me Here',
    text: 'He got me here. Low. I saw the knife, and I thought, he\'s missed. He hadn\'t missed.\n\nIt was their dogs that held me, mind. See to some, you, not your friends, and I\'ll show you where it goes in. I\'ve had time to look at it.',
    wait: 'Their dogs. They go for the back of the knee. So does this, as it happens.',
    done: 'I\'ve told them all in the tent. One of them clapped. He\'s only got the one hand, but one could hear it.\n\nHere. Not there, there\'s bone. Here. And then he can think about walking for the rest of the day.',
  },
  taunt: {
    name: 'The Face',
    text: 'I can do a face that makes everybody angry. My mother isn\'t allowed to see it. I\'ll show you.\n\nBut I want tails for it. One of everything that\'s got one. I\'ve got four, and one of them is a bit of rope.',
    wait: 'Not two of the same! I\'ve got two goats already. It has to be a different one each time.',
    done: 'That\'s nearly everything! Look! Guess what I am!\n\nNow you. Tongue out. Further. And now think of when somebody took the last piece. That\'s it, that\'s the face! Don\'t do it at supper.',
    cheers: 'Woof! No, that wasn\'t it! Guess again!',
  },
  rouse: {
    name: 'It Cannot Be Read Out',
    text: 'Everybody here does what I say, and nobody does it any faster. You\'ve got a voice. I\'ve heard it from where I sit.\n\nBlow the horn, have some of ours beside you, and stay in front of them. By the end you\'ll know what has to be said.',
    wait: 'Nobody follows a voice that comes from behind. In front, and loud.',
    done: 'That\'s what you shouted? In front of the healer?\n\nGood. I\'ve written down the gist of it. It can\'t be read out. But it works on me, and I\'m sitting down.',
  },
  grit: {
    name: 'A Tooth for the Lever',
    text: 'I dream about a lever. Somebody in the yard would make me one, if I had anything hard enough for the end of it.\n\nThere are beasts out there nobody\'s come home from. Old ones. Bring some of them down, and you\'ll learn something in my chair.',
    wait: 'There\'s an old one in each stretch of country, and it moves about. Ask anybody who\'s running the other way.',
    done: 'Look at that. That\'s a lever. Sit down.\n\nI\'m not going to pull anything. I only want you to think that I am. There! What you did with your jaw just now. Do that before it hurts, and it hurts a third less.',
  },
  split_plate: {
    name: 'Everything Has a Seam',
    text: 'I make these things, so I know. Everything has a seam. Somebody was tired, or it was Friday, and there\'s one ring in it that only looks shut.\n\nBring me iron, and open some that are still being worn. Then come and show me where it gave.',
    wait: 'The ones in mail. Breakers, shields, the ones who shout. And the iron. I\'m not doing this for the conversation.',
    done: 'Show me with the chisel. There. And there. Yes.\n\nIt doesn\'t go in the first time. It goes in the fifth time, in the same place, and after that the whole coat is an apology.',
  },
  // ── For whoever makes it hot or cold ──
  ember_brand: {
    name: 'All Eleven',
    text: 'I light eleven lamps, and something out there doesn\'t like them. I want to know which. They\'ve all got eyes.\n\nTry one of each, would you? And bring me red flax for the wicks. Then I\'ll show you how one carries a coal about without a pan.',
    wait: 'A different one each time, or we\'ll never know. And the flax. It burns slowly. I\'ve tried socks.',
    done: 'It wasn\'t any of them. It was the wind. But all eleven are burning.\n\nNow, a coal. You don\'t throw it. You press it in, from over here, and leave it. That\'s the trick with every fire, people will keep poking them.',
  },
  hush: {
    name: 'The Word before the Fire',
    text: 'Their singers say a word just before it burns. I\'ve got every word round it. I haven\'t got that one.\n\nGo close. Listen to how it begins, and then see to it yourself that it doesn\'t end. I\'ll need to hear it more than once.',
    wait: 'The ones with the bones. When he opens his mouth you\'ve got a second and a half. I\'ve timed it, from behind a cart.',
    done: 'Say it again. No, don\'t! Write it down.\n\nSo that\'s how it starts. And if one puts a finger on it just there, all that\'s left is a man with his mouth open. I\'ll put it under H.',
  },
  rime_lance: {
    name: 'It Has to Be Really Cold',
    text: 'Cold water, for blood. I\'ve stood with my arms in it since we got here, and I\'ve noticed something.\n\nGet me bark cotton, I\'m washing shirts that are mostly hole. And fewer of those who make the holes. Then I\'ll show you what I noticed.',
    wait: 'The cotton hangs off the big trees. The other thing you\'ll find without me.',
    done: 'That\'s good cloth. It\'s a pity what they\'ll do to it.\n\nHand in. Longer. Now, when you can\'t feel it any more, pull, and throw what comes out. I got the washing line with it, and the post. I\'ve told nobody.',
  },
  clear_mind: {
    name: 'Nine Minutes',
    text: 'I slept for nine minutes today. Somebody counted. It was enough. It\'s a thing one can learn.\n\nBring me cotton for bandages. And see to some of those old beasts, half of what\'s lying in here was carried in because of them.',
    wait: 'Soft, and a lot of it. And the beasts. If you come in here on a blanket yourself, I\'ll be cross.',
    done: 'Sit down. Look at the tent pole. Now don\'t think of anything. You\'re thinking of the pole. Stop it.\n\nThere. That was four breaths. You\'ll want it when you\'ve got nothing left, and out there one never has anything left.',
  },
  frost_nova: {
    name: 'The Year It Came All at Once',
    text: 'One year the frost came in a single night, all of it. In the morning the cows stood there as if somebody had told them to wait.\n\nI\'d like to know how it did that. Stay out at night, away from the fires, and be there when it comes.',
    wait: 'Not by the fire. Out there, from when it gets dark until it gets light. Take something warm.',
    done: 'It comes out of the ground, doesn\'t it? Not down from anywhere. I always thought so. She said I was making it up.\n\nPut your foot down. Not hard. As if you\'d just thought of something. And everybody round you waits, like the cows.',
  },
  // ── For whoever does it from further off ──
  poison_arrow: {
    name: 'That Is Not a Bean',
    text: 'My beans are up. Something else is up between them, and it isn\'t a bean. A goat had some.\n\nWhat else has a taste for my field? Get one of each, and bring flax, for a fence. Then I\'ll show you what the goat had.',
    wait: 'Anything with a mouth, but a different mouth each time. And red flax, I\'m tying it from peg to peg.',
    done: 'Nothing\'s been in since. I stood there all night with a spoon, to be sure.\n\nHere. Don\'t touch it. You rub the tip on the stalk, not on the leaf. And then you wash your hands, and you don\'t tell Sister Oda.',
  },
  volley: {
    name: 'You Aim',
    text: 'You aim. It\'s very nice to watch. And while you\'re aiming at one, nine of them are walking.\n\nCut yourself some oak and shoot it at whatever there is out there, one of each. At some point you\'ll stop aiming. That\'s when you come back.',
    wait: 'Something else each time, and as many arrows as there\'s oak for. Rook does the feathers. He says they\'re from a gull.',
    done: 'You looked at the ground and not at them. That\'s the whole secret.\n\nUp, all of it, and let them walk into it. They always do. I\'ve drawn it for Rook, and he wants to know which one of them one is aiming at.',
  },
  rattling_shot: {
    name: 'A Comma',
    text: 'Their singers say a word just before it burns. I\'ve got everything round it. I haven\'t got that one, because each time I get close I\'m on fire.\n\nYou can do it from further off. Put one past his ear, and remember where he stops.',
    wait: 'The ones with the bones. Past the ear. If you hit him, he stops as well, but it\'s no use to me.',
    done: 'He stops there? In the middle? Then it isn\'t a word, it\'s two.\n\nThat\'s four pages I have to do again. Thank you. So, past the ear, just as he breathes in. It doesn\'t have to hit. It\'s only a comma.',
  },
  field_dressing: {
    name: 'Hold This End',
    text: 'People come in here and they\'ve tied it up themselves. With a bootlace. Over the shirt. It\'s very hard to look at.\n\nI\'ll show you how one does it while walking. But I want teeth for it, out of those old beasts. I\'m having a lever made.',
    wait: 'The old ones. There\'s one in each stretch of country. If it\'s looking at you, it\'s that one.',
    done: 'One for each hand, and two for Sunday.\n\nNow. Hold this end in your teeth. Round, and round, and pull, and don\'t stop walking. If you stop you\'ll look at it, and then you\'ll sit down.',
  },
};

const LABELS: Readonly<Partial<Record<Did, string>>> = {
  beast: 'Different kinds of beasts killed', fought: 'Minutes in a fight with the Vhar', hound: 'Dogs of theirs, by your own hand', singer: 'Singers of theirs, by your own hand', mailed: 'Vhar in mail, by your own hand', old: 'Old beasts brought down', night_out: 'Nights outside, from dusk till dawn', horn: 'The horn blown, and answered',
};
const GOODS: Readonly<Record<Bring['family'], Good>> = { metal: 'iron', timber: 'timber', fibre: 'herbs', hide: 'hides' };
const goal = (a: Ask): TaleGoal => own('did', THRESHOLD, LABELS[a.what]!, a.n, { what: a.what, ...(a.kinds ? { kinds: true } : {}) });

export const lessons = ({ quest }: Pen): readonly TaleDef[] => LESSON_LIST.flatMap(({ abil, classId, teacher: t }) => {
  if (!t) return [];
  const m = t.brings && frontMaterial(t.brings.family, t.brings.step, COUNTRY[THRESHOLD]);
  return [quest(THRESHOLD, taleOfLesson(abil), {
    ...SAID[abil]!, giver: t.who, after: [t.after ? taleOfLesson(t.after) : 'muster'], open: ALWAYS, aside: true, deeds: 0, classId, learns: abil,
    ...(m && t.brings ? { takes: { of: [m.id], n: t.brings.n, good: GOODS[t.brings.family] } } : {}),
    goals: [...t.wants.map(goal), ...(m && t.brings ? [{ t: 'gather', of: [m.id], count: t.brings.n, label: m.name, area: place(THRESHOLD) } satisfies TaleGoal] : [])],
  })];
});

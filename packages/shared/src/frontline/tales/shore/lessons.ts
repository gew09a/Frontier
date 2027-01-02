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
    name: 'Training: Put Down',
    text: 'A wounded enemy is still dangerous. I can teach you how to finish one quickly.\n\nFirst go out and hunt different kinds of beasts, so you learn how each of them fights.',
    wait: 'Killing the same kind of beast again won\'t help you. Look for new ones.',
    done: 'Good, you know your enemy now. Watch for the moment when he is weak, then strike with everything you have.',
  },
  shield_slam: {
    name: 'Training: Shield Slam',
    text: 'You only use your weapon when you fight. Your whole body can do damage, and I can show you how.\n\nSpend some time fighting the Vhar first, then come back.',
    wait: 'Any fight with the Vhar will do.',
    done: 'You\'re ready. Put your shoulder behind it and hit him with your full weight.',
  },
  hobble: {
    name: 'Training: Hobble',
    text: 'The Vhar hounds got me in the leg, and I couldn\'t run anymore. You can do the same to your enemies.\n\nKill some of their hounds yourself, then I\'ll show you where to cut.',
    wait: 'The Vhar keep hounds in most of their camps.',
    done: 'Thank you for that. Aim low, just above the heel, and he won\'t get away from you.',
  },
  taunt: {
    name: 'Training: Taunt',
    text: 'I know how to make anybody angry, even the guards. I can teach you, but I want to hear a story first.\n\nHunt lots of different beasts, then come and tell me about them.',
    wait: 'It has to be different beasts, not the same one every time.',
    done: 'That was a great story! Now shout at them like this, and they\'ll all come after you.',
  },
  rouse: {
    name: 'Training: Rouse',
    text: 'A good shout can give tired soldiers new strength. You can learn it, but only in battle.\n\nBlow your war horn, fight the Vhar beside our soldiers, then report back to me.',
    wait: 'Blow the war horn near one of our banners and lead the soldiers into battle.',
    done: 'The soldiers told me they would follow you anywhere. Remember how you did it and do it again.',
  },
  grit: {
    name: 'Training: Gritted Teeth',
    text: 'In my trade you learn a lot about pain. I can show you how to bear it.\n\nFirst kill some of the old beasts that roam this country, and bring back what you learned.',
    wait: 'There is one old beast in each part of the country. They move around.',
    done: 'Then you already know how it feels. Take a breath, clench your teeth and let the blow come.',
  },
  split_plate: {
    name: 'Training: Split Plate',
    text: 'Every armor has a weak spot, even the heavy mail of the Vhar. I can show you where to hit it.\n\nBring me iron and fight some of their armored soldiers.',
    wait: 'Vhar brutes, shieldbearers and warcallers wear heavy mail.',
    done: 'This is good iron. Look for the place where two plates meet and hit it until it breaks.',
  },
  // ── For whoever makes it hot or cold ──
  ember_brand: {
    name: 'Training: Ember Brand',
    text: 'I work with fire every night, and I can teach you to set an enemy on fire from a distance.\n\nBring me flax for my lamps, and hunt different kinds of beasts to practice on.',
    wait: 'Flax grows on open ground. Each beast has to be a different kind.',
    done: 'Good flax. Now hold the fire on your enemy until he burns by himself.',
  },
  hush: {
    name: 'Training: Hush',
    text: 'Vhar shamans say the same word before they cast a spell. If I knew it, I could teach you how to stop them.\n\nKill some of their shamans yourself and listen carefully.',
    wait: 'There are shamans in most Vhar camps.',
    done: 'So that\'s the word. Speak the counter word at the right moment and the spell will fail.',
  },
  rime_lance: {
    name: 'Training: Rime Lance',
    text: 'I wash bandages in ice water all day, and I\'ve learned how to hold the cold in my hands. I can show you.\n\nBring me cotton for new bandages, and help us fight the Vhar.',
    wait: 'Wild cotton grows in the forests farther inland.',
    done: 'This is good cotton. Now gather the cold in your hand, shape it and throw it.',
  },
  clear_mind: {
    name: 'Training: Clear Mind',
    text: 'You use up your strength too quickly. I can teach you to rest in the middle of a battle.\n\nBring me cotton for bandages, and kill some of the old beasts that keep sending me patients.',
    wait: 'Wild cotton grows in the forests farther inland. There is one old beast in each part of the country.',
    done: 'Thank you, we needed these. Now close your eyes, breathe slowly and let your strength come back.',
  },
  frost_nova: {
    name: 'Training: Frost Nova',
    text: 'I was a farmer, and I know how the frost comes out of the ground at night. I can teach you to call it.\n\nSpend a few nights outside, away from our camps.',
    wait: 'Stay outside from dusk till dawn, away from our banners.',
    done: 'You felt it, didn\'t you? Put your foot down, call it, and everybody around you will freeze.',
  },
  // ── For whoever does it from further off ──
  poison_arrow: {
    name: 'Training: Poison Arrow',
    text: 'A plant in my field is so poisonous that a goat died of it. It works on arrows as well.\n\nBring me flax for a fence and hunt different kinds of beasts. Then I\'ll show you how to use it.',
    wait: 'Flax grows on open ground. Each beast has to be a different kind.',
    done: 'Thank you, that\'s enough for the fence. Rub the tip on the stem, and wash your hands afterwards.',
  },
  volley: {
    name: 'Training: Volley',
    text: 'You\'re good against one enemy, but the Vhar never come alone. I can teach you to hit all of them at once.\n\nBring me beech wood for arrows and hunt different kinds of beasts.',
    wait: 'There are beeches in the woods around Portal Camp. Each beast has to be a different kind.',
    done: 'These will make good arrows. Shoot high and let them come down on the whole group.',
  },
  rattling_shot: {
    name: 'Training: Rattling Shot',
    text: 'Vhar shamans can\'t cast a spell if somebody disturbs them at the right moment. You could do that with an arrow.\n\nKill some of their shamans yourself and watch when they start to cast.',
    wait: 'There are shamans in most Vhar camps.',
    done: 'That\'s it. Send the arrow past his head as soon as he starts, and he\'ll lose the spell.',
  },
  field_dressing: {
    name: 'Training: Field Dressing',
    text: 'Many soldiers bleed to death because nobody taught them how to bandage a wound. I\'ll teach you.\n\nFirst kill some of the old beasts out there. They cause the worst wounds I see.',
    wait: 'There is one old beast in each part of the country. They move around.',
    done: 'Good, that will save some lives. Now wrap the bandage tight, and keep moving while you do it.',
  },
};

const LABELS: Readonly<Partial<Record<Did, string>>> = {
  beast: 'Different kinds of beasts killed', fought: 'Minutes in combat with the Vhar', hound: 'Vhar hounds killed by you', singer: 'Vhar shamans killed by you', mailed: 'Armored Vhar killed by you', old: 'Old beasts killed', night_out: 'Nights spent outside, from dusk till dawn', horn: 'Call soldiers with the war horn',
};
const GOODS: Readonly<Record<Bring['family'], Good>> = { metal: 'iron', timber: 'timber', fibre: 'herbs', hide: 'hides' };
const goal = (a: Ask): TaleGoal => own('did', THRESHOLD, LABELS[a.what]!, a.n, { what: a.what, ...(a.kinds ? { kinds: true } : {}) });

/** Two teachers at a time for everybody: each lesson comes after the last but one of his class, in the order of LESSON_LIST. The first after he has hunted for the camp, the second after the night at the lamp. */
const BEGIN = ['pot', 'lamp'] as const;
function before(abil: string): string[] {
  const { classId, teacher } = LESSON_LIST.find((l) => l.abil === abil)!, mine = LESSON_LIST.filter((l) => l.classId === classId && l.teacher), i = mine.findIndex((l) => l.abil === abil);
  return [...new Set([i < 2 ? BEGIN[i]! : taleOfLesson(mine[i - 2]!.abil), ...(teacher!.after ? [taleOfLesson(teacher!.after)] : [])])];
}

export const lessons = ({ quest }: Pen): readonly TaleDef[] => LESSON_LIST.flatMap(({ abil, classId, teacher: t }) => {
  if (!t) return [];
  const m = t.brings && frontMaterial(t.brings.family, t.brings.step, COUNTRY[THRESHOLD]);
  return [quest(THRESHOLD, taleOfLesson(abil), {
    ...SAID[abil]!, giver: t.who, after: before(abil), open: ALWAYS, aside: true, deeds: 0, classId, learns: abil,
    ...(m && t.brings ? { takes: { of: [m.id], n: t.brings.n, good: GOODS[t.brings.family] } } : {}),
    goals: [...t.wants.map(goal), ...(m && t.brings ? [{ t: 'gather', of: [m.id], count: t.brings.n, label: m.name, area: place(THRESHOLD) } satisfies TaleGoal] : [])],
  })];
});

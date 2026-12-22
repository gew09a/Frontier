import type { Rng } from '@frontier/shared';
import type { DMAction } from '@frontier/shared/dm';

/** The voice of the mock dungeon master. `{n}` is the place it is about, `{m}` another one. */

type QuestTemplate = Extract<DMAction, { type: 'spawn_siege_quest' }>['template'];
type Affix = Extract<DMAction, { type: 'set_mob_affix' }>['affix'];

export const pick = <T>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
export const fill = (text: string, n: string, m = ''): string => text.replaceAll('{n}', n).replaceAll('{m}', m);

export const RUMORS = {
  empty: [
    'The roads to {n} are quiet. The innkeeper keeps a lamp lit and the stew warm.',
    'Nothing stirs around {n} but the wind. Even the ash seems to be waiting for somebody.',
    'A peddler in {n} swears the ruins give up better trinkets when nobody is watching.',
  ],
  relief: [
    'Healers have set up a tent near {n}, and scavengers there come home with full packs.',
    'They say the Ashen Legion has overreached at {n} and left its supplies unguarded.',
    'An old sergeant in {n} says it aloud: fight in pairs, fall back early, live to loot.',
  ],
  neglected: [
    'Shepherds near {n} keep finding old armour in the fields. Nobody has come to look.',
    'The elder of {n} asks where all the heroes went. There is work, and good pay for it.',
    'Something glitters in the wells of {n}, and for once nobody is there to haggle over it.',
  ],
  rising: [
    'Smoke in the north, three columns, always at dusk. The hunters of {n} have stopped going out alone.',
    'Riders with ash on their cloaks were seen counting the watchmen of {n}.',
    'The crows have left {m}. Old folk in {n} remember the last time they did that.',
    'At night you can hear hammering from {m}. The people of {n} sleep badly.',
  ],
  siege: [
    'The Ashen banners are moving. By the time you hear this, {n} is counting its arrows.',
    'A deserter reached {n} on foot. He says they march from {m}, and that they brought ladders.',
    'The bell of {n} has not been rung in years. This morning they oiled it.',
  ],
  holding: [
    'The line at {n} holds. Barely, and only because somebody keeps bringing arrows.',
    'They sing on the walls of {n}. Badly, but they sing.',
    'The enemy camp outside {n} is running out of dry wood, and of patience.',
  ],
  losing: [
    'The people of {n} are packing. One good night could still change their minds.',
    '{n} needs hands more than heroes: water, bandages, anyone who can carry a crate.',
    'A child in {n} asked the guard whether the wall will hold. He took too long to answer.',
  ],
  victory: [
    'In {n} they are melting down Ashen helmets for a new bell.',
    'Strangers buy each other drinks in {n}. Nobody has paid for their own since the siege broke.',
    'The fields around {n} are full of what the enemy dropped while running.',
  ],
  defeat: [
    'Ash falls on what was {n}. Those who made it out say the cellars are still full.',
    'Lights were seen in the ruins of {n}. Someone is already digging.',
    'They lost {n}, not the war. In {m} they are sharpening shovels as well as swords.',
  ],
  hunt: [
    'Something large has been dragging cattle away near {n}. It leaves the bones in a neat circle.',
    'The wolves around {n} have fled south. Ask yourself what frightens wolves.',
    'Three hunters went out from {n} for a bounty. One came back, for a bigger party.',
  ],
  breather: [
    'Market day in {n}. For once the loudest noise is the fishmonger.',
    'The snow has washed the ash off the roofs of {n}. It will not last, so enjoy it.',
    'Traders in {n} pay well this week. They expect worse weeks to come.',
  ],
} as const;

export const BOSS_NAMES = ['Vorgath the Cinderbound', 'Old Marrow', 'Ysra, Mother of Embers', 'The Hollow Stag', 'Karrun Gravebell', 'Skarn the Unburied', 'Grelda Ironmaw', 'The Pale Drover'] as const;

export const SIEGE_REASONS = {
  runaway: ['{n} has grown fat and loud. The Cinder Throne has noticed.', 'No town may stand as tall as {n}. An army comes to say so.'],
  busy: ['{n} is where the heroes are, so that is where the war goes.', 'The Ashen Legion wants the crossroads at {n}, and everyone who stands on it.'],
  any: ['Scouts found a weak gate at {n}.', 'The army at {m} has eaten its stores. {n} still has some.'],
} as const;

export const ESCALATIONS = [
  'The defenders of {n} make it look easy. The second wave is less polite.',
  'Humiliated before {n}, the warlord sends for his veterans.',
  'Too many songs about {n} already. The Throne commits its reserve.',
] as const;

export const QUESTS: Readonly<Record<QuestTemplate, readonly { title: string; flavor: string }[]>> = {
  supply: [
    { title: 'Bread for the Wall', flavor: 'The defenders of {n} have not eaten since yesterday. Carry the crates up before the smell of the enemy kitchens does the rest.' },
    { title: 'Every Last Arrow', flavor: 'The archers of {n} are counting shots. Bring them a reason to stop counting.' },
    { title: 'Bandages and Bad Wine', flavor: 'The healers in {n} ask for both and will not say which is for whom.' },
  ],
  sabotage: [
    { title: 'A Fire of Their Own', flavor: 'The engines that threaten {n} are made of dry wood. Somebody should mention that to a torch.' },
    { title: 'Loose Bolts', flavor: 'An engineer from {n} knows exactly which beam to cut. She would rather not go alone.' },
    { title: 'Tear Down the Standard', flavor: 'While their banner stands before {n}, they come back. So it should not stand.' },
  ],
  clear: [
    { title: 'Break the Vanguard', flavor: 'The first ranks before {n} are the ones who sleep closest to the wall. Wake them.' },
    { title: 'No Quiet Night', flavor: 'If {n} cannot sleep, neither should its besiegers. Hit the camp and be gone.' },
    { title: 'Thin the Ranks', flavor: 'The captain of {n} has a simple sum on her slate. Help her with the subtraction.' },
  ],
};

export const AFFIX_WHY: Readonly<Record<Affix, string>> = {
  swift: 'faster enemies punish standing still',
  burning: 'burning enemies punish standing close',
  armored: 'armoured enemies reward working together',
  frenzied: 'frenzied enemies make every pull a small risk',
};

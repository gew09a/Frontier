import type { Doing } from '../data/pastimes.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { Notice, Errand } from '../vale/day.ts';
import type { RegionId } from '../continent/api.ts';
import type { HubPlan } from './hubs.ts';

/**
 * What the people of a town on the continent are about all day. Nobody writes that down for sixty towns: it follows from what
 * stands there. Whoever puts up an inn gets people talking before it, and a market somebody who finds it too dear.
 */
interface Before { doing: Doing; /** Beside the door, and further out. */ dx: number; dz: number; early: number; day: number; late: number; night?: number; home?: true; /** Turned towards the house, or towards the one beside him. */ to?: 'house' | 'mate' }
const HOUSE: readonly Before[] = [{ doing: 'sweep', dx: 0.7, dz: 0, early: 3, day: 1.4, late: 1, home: true }];
const WORK: readonly Before[] = [{ doing: 'watch', dx: 1.5, dz: 0.6, early: 2, day: 3, late: 1, to: 'house' }];
const FRONT: Readonly<Record<string, readonly Before[]>> = {
  cottage: HOUSE, longhouse: HOUSE, townhouse: HOUSE, fine_house: HOUSE, lodge: HOUSE, burrow_hut: HOUSE, tent: HOUSE, stilt_house: HOUSE, yurt: HOUSE,
  inn: [{ doing: 'talk', dx: -1.6, dz: 0.8, early: 0.5, day: 3, late: 7, night: 8, to: 'mate' }, { doing: 'talk', dx: -3, dz: 1.1, early: 0.5, day: 3, late: 7, night: 8, to: 'mate' }, { doing: 'talk', dx: 2, dz: 1.4, early: 0.2, day: 2, late: 6, night: 7, to: 'mate' }, { doing: 'talk', dx: 3.3, dz: 1, early: 0.2, day: 2, late: 6, night: 7, to: 'mate' }],
  market: [{ doing: 'talk', dx: -0.7, dz: 0.5, early: 3, day: 6, late: 2, to: 'house' }, { doing: 'talk', dx: 0.9, dz: 0.9, early: 3, day: 6, late: 2, to: 'house' }],
  well: [{ doing: 'watch', dx: 0.4, dz: 0.4, early: 4, day: 2, late: 2, to: 'house' }], notice_board: [{ doing: 'watch', dx: 0.3, dz: 0.6, early: 2, day: 4, late: 2, to: 'house' }],
  campfire: [{ doing: 'warm', dx: 0.4, dz: 0.8, early: 2, day: 2, late: 6, night: 8, to: 'house' }, { doing: 'sit', dx: -2, dz: 0, early: 1, day: 2, late: 6, night: 8, to: 'house' }],
  field: [{ doing: 'chop', dx: 0, dz: 0, early: 4, day: 4, late: 1, to: 'house' }], barn: [{ doing: 'chop', dx: 2.4, dz: 0.6, early: 2, day: 3, late: 1, to: 'house' }], haystack: [{ doing: 'sit', dx: 0.4, dz: 0, early: 0.3, day: 2, late: 3 }],
  smithy: WORK, armory: WORK, store: WORK, stables: WORK, chapel: WORK, guildhall: WORK, mage_tower: WORK, storehouse: WORK, warehouse: WORK, windmill: WORK,
};
const at = (d: { x: number; z: number; yaw: number }, u: number, v: number): { x: number; z: number } => ({ x: d.x + Math.cos(d.yaw) * u + Math.sin(d.yaw) * v, z: d.z - Math.sin(d.yaw) * u + Math.cos(d.yaw) * v });

/** Every place in this town somebody has business at. */
export function hubErrands(hub: HubPlan): Errand[] {
  const out: Errand[] = [];
  for (const [key, door] of hub.doors) {
    const list = FRONT[key.split('#')[0]!];
    if (!list) continue;
    const spots = list.map((b) => at(door, b.dx, b.dz));
    list.forEach((b, i) => {
      const s = spots[i]!, mate = spots[i ^ 1], yaw = b.to === 'mate' && mate ? Math.atan2(mate.x - s.x, mate.z - s.z) : b.to === 'house' ? door.yaw + Math.PI : door.yaw + 0.5;
      out.push({ ...s, yaw, doing: b.doing, early: b.early, day: b.day, late: b.late, ...(b.night ? { night: b.night } : {}), ...(b.home ? { home: true } : {}) });
    });
  }
  // On the square, in twos: that is where one sees everybody.
  const pairs = hub.r < 25 ? 1 : 3;
  for (let i = 0; i < pairs * 2; i++) {
    const a = (Math.floor(i / 2) / pairs) * Math.PI * 2 + 0.6 + (i % 2) * 0.28, r = hub.r < 25 ? 3.4 : 5.2, b = a + (i % 2 ? -0.28 : 0.28), x = hub.square.x + Math.sin(a) * r, z = hub.square.z + Math.cos(a) * r;
    out.push({ x, z, yaw: Math.atan2(hub.square.x + Math.sin(b) * r - x, hub.square.z + Math.cos(b) * r - z), doing: 'talk', early: 2, day: 5, late: 4, night: 0.5 });
  }
  for (const v of hub.villagers) out.push({ ...v, yaw: Math.atan2(hub.square.x - v.x, hub.square.z - v.z), doing: 'watch', early: 1, day: 2, late: 2 });
  return out;
}

const BODIES = ['villager', 'folk_farmer', 'folk_farmwife', 'folk_carter', 'folk_grocer', 'folk_farmwife', 'folk_miner', 'folk_peddler', 'villager', 'folk_trapper', 'folk_farmwife', 'folk_monk'] as const;
/** In some countries every third one looks as only people there do. */
const LOCALS: Readonly<Partial<Record<RegionId, readonly string[]>>> = { jadewater: ['lizard_hunter', 'lizard_shaman'], sunscar: ['nomad_archer', 'nomad_seer'], skerrow: ['folk_fisher'], frostmere: ['folk_trapper', 'folk_fisher'], sallowfen: ['folk_fisher'], cinderlands: ['folk_miner'], wyrmspine: ['wyrmkin'] };
/** Everybody one may meet there, for whoever has to draw them. */
export const HUB_BODIES: readonly string[] = [...new Set([...BODIES, 'folk_child', ...Object.values(LOCALS).flat()])];
export interface HubPerson { key: string; body: string; /** Which house is his; null: none, or none here. */ home: number | null; /** Out whatever the hour. */ owl: boolean; pace: number }
/** Who lives here, always the same. A camp has three or so, a city thirty. */
export function hubFolk(id: string, region: RegionId, hub: HubPlan): readonly HubPerson[] {
  const homes = hubErrands(hub).filter((q) => q.home).length, n = Math.min(30, Math.max(hub.villagers.length, hub.r < 25 ? 3 : Math.round(hub.r / 3))), own = LOCALS[region];
  return Array.from({ length: n }, (_, i) => {
    const dice = mulberry32(hashString(`${id} folk ${i}`)), child = hub.r > 34 && i > 0 && i % 9 === 0, body = child ? 'folk_child' : own && i % 3 === 1 ? own[Math.floor(dice() * own.length)]! : BODIES[Math.floor(dice() * BODIES.length)]!;
    return { key: `folk ${id} ${i}`, body, home: homes > 0 ? i % homes : null, owl: !child && i % 3 === 0, pace: (child ? 1.9 : 1.1) + dice() * 0.5 };
  });
}

/** What the named ones do at their posts, by what they are dressed for. Whoever is left out only stands there, and mostly has a reason. */
export const TRADE_OF: Readonly<Record<string, Doing>> = {
  folk_smith: 'hammer', folk_armorer: 'hammer', folk_innkeeper: 'sweep', folk_grocer: 'talk', folk_farmer: 'chop', folk_farmwife: 'sweep', folk_child: 'play', folk_knight: 'drill', folk_carter: 'watch', folk_huntress: 'watch', folk_trapper: 'chop', folk_miner: 'chop', folk_peddler: 'talk', folk_warden: 'watch', folk_monk: 'talk',
};

export const ROAD_GREETINGS: readonly string[] = [
  'You\'re not from here. It\'s the way you look at the roofs.', 'Come in or go out. The road\'s for standing on.', 'If you\'re selling, no. If you\'re buying, depends.', 'Morning. Or whatever they have where you come from.', 'Wipe your feet. No, there\'s no door. Wipe them anyway.',
  'We had one like you last week. He didn\'t stay either.', 'There\'s soup. I\'m not saying more than that.', 'Is it far, where you\'re going? It always is.',
];
export const ROAD_TALK: readonly (readonly [string, string])[] = [
  ['Did the cart come?', 'Half of it.'], ['You owe me a hen.', 'I owe you the idea of a hen.'], ['They say it\'s worse further on.', 'They say that everywhere. That\'s how one knows where one is.'], ['My knee says rain.', 'Your knee said that yesterday.', ],
  ['Who\'s that, then?', 'Don\'t stare. They\'re armed.'], ['Is that smoke?', 'It\'s supper. Same thing.'], ['He\'s painted the door again.', 'Somebody has to do something.'], ['How\'s the boy?', 'Hungry. He\'ll live.'], ['I dreamt about the sea.', 'You\'ve never seen it.'], ['Another tax?', 'The same one. They came back for it.'],
];
/** What people greet with in one country and in no other. */
export const COUNTRY_GREETINGS: Readonly<Partial<Record<RegionId, readonly string[]>>> = {
  hollowdown: ['Mind the hedges. They\'re older than the law.', 'A penny for the lane, a penny for the gate. I don\'t make them, I just count them.', 'If a dog looks at you, look back. It\'s only polite.'],
  sallowfen: ['Stay on the boards. The fen keeps what it\'s given.', 'If an old woman offers you tea, you\'ve had some already.', 'Dry feet? You\'ll grow out of that.'],
  elderwood: ['Pay your rent to the trees, or they\'ll send somebody.', 'Don\'t knock on wood here. Something might say come in.', 'That oak was there yesterday, wasn\'t it?'],
  skerrow: ['Wind\'s from the north. It has nowhere else to be from.', 'If you see a light out there, don\'t wave.', 'Everybody here can swim. Everybody who\'s here.'],
  dawnreach: ['Finest city there is. Ask anybody who hasn\'t left.', 'Have you got a paper? You\'ll want a paper.', 'Bread\'s up again. The sun\'s still free, they\'re looking into it.'],
  highmarch: ['Look up now and then. They do look down.', 'It\'s not the fall, it\'s the paperwork after.', 'Thin air, thick walls. You get used to one of them.'],
  amberveldt: ['Hold on to your hat. That\'s advice and also the weather.', 'You can see your troubles coming for three days here.', 'Dry year. They\'re all dry years, we only number them.'],
  jadewater: ['Shake out your boots. Twice.', 'If it\'s bright, don\'t lick it.', 'The river says you may stay. Until it rains.'],
  sunscar: ['Water first. Names after.', 'Walk in the shade of somebody taller.', 'The sand was here before us, and it hasn\'t forgotten.'],
  frostmere: ['Shut the... there\'s no door. Shut the weather.', 'Don\'t stand still. People have.', 'It was colder yesterday. We say that every day.'],
  gloamwood: ['Carry a light, and don\'t let anybody hold it for you.', 'You heard singing? No, you didn\'t.', 'We count ourselves in the evening. Then again.'],
  palewaste: ['You came here on purpose?', 'White\'s a colour. You\'ll see eleven of them by Friday.', 'If your tracks stop behind you, keep walking.'],
  cinderlands: ['Mind the floor, it\'s still deciding.', 'We don\'t need a fire. We need less of one.', 'Ash in the soup is just pepper that\'s seen things.'],
  stormcrown: ['Take off anything pointed.', 'Count to four after the flash. If you get to four, good.', 'It\'s a lovely view. You get about one second of it at a time.'],
  wyrmspine: ['They sleep in the morning. Whisper, and buy something.', 'That wasn\'t thunder. Finish your drink.', 'Is that coat fireproof? Pity.'],
  riven: ['It\'s still Tuesday on that side. Don\'t ask.', 'If you meet yourself, let yourself pass.', 'Whatever you dropped, it hasn\'t landed yet.'],
};
export const ROAD_NOTICED: Readonly<Record<Notice, readonly string[]>> = {
  hurt: ['That wants a bandage, or a priest.', 'You\'re leaking. On my step.', 'Sit down. You\'re making me feel it.'], bare: ['You\'ve come a long way in very little.', 'Is somebody carrying the rest of your clothes?'],
  weapon: ['That\'s a good piece. Who had it before?', 'Point that at the ones out there, will you.', 'My cousin had one like it. For an afternoon.'], whole: ['Somebody\'s been busy. And somebody else has been unlucky.', 'If the Host sees all that, they\'ll want a list.'],
  far: ['You\'ve got the look. The one that\'s been further on.', 'They talk about you two towns back. Mostly well.'], night: ['Get indoors. The night here has regulars.', 'Late. Too late to be early.'], mounted: ['Does it bite? Does it know it could?', 'Keep it off the cabbages.'],
};

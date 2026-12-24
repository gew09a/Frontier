import type { EnemyId } from './enemies.ts';

/**
 * Small things that happen by the road whether anybody comes or not: two of the watch against three who have stopped them, a
 * carter whose ram will not go on. Nobody is asked, nothing is accepted. Whoever helps gets a word and a little; whoever walks
 * past has seen how it ends, one way or the other.
 *
 * All of it is data: who is there, what they shout, how long it lasts, what it is worth. The server knows four plots
 * (world/wayside/plots.ts) and plays any of these on any piece of road, whoever has asked for it: its own dice, `/event`, or one
 * day a director.
 */
export type WaysidePlot =
  /** People hold out against others, on the spot. */ | 'stand'
  /** Somebody cannot go on, and what is in the grass comes nearer. */ | 'siege'
  /** Somebody is taken along the road by others. */ | 'drive'
  /** They carry something home that is not theirs. */ | 'haul'
  /** Somebody is held up and has to talk his way past them. */ | 'stop';
export type WaysideLand = 'briarvale' | 'hollowdown';
export interface WaysideCast { body: string; name: string; n: number; /** Goes after the others instead of before them, and nobody has asked for it. */ behind?: true }
export interface WaysideDef {
  id: string; plot: WaysidePlot;
  /** Those who mean no harm. The first of them speaks. */
  folk: readonly WaysideCast[];
  /** What goes on four legs with them, and stops when it stops. */
  beasts?: WaysideCast;
  /** Something that stands or walks beside them, and has no opinion: a cart, a beast. */
  prop?: { body: string; name: string; /** Where, from the middle: to the side, along the road. */ dx: number; dz: number; /** Goes along with them. */ goes?: true };
  /** Who the others are, by country and by how dangerous it is there. The first row whose `upto` is not below the level counts. */
  foes: Readonly<Partial<Record<WaysideLand, readonly { upto: number; who: readonly EnemyId[] }[]>>>;
  /** Not where it is easier than this. */
  from?: Readonly<Partial<Record<WaysideLand, number>>>;
  /** Seconds it goes on by itself, and how often it ends well then. */
  lasts: number; luck: number;
  says: Readonly<{ /** Now and then, while it goes on. */ on: readonly string[]; /** To whoever has helped; `$` is the name. */ helped: readonly string[]; /** To nobody. */ well: readonly string[]; badly: readonly string[] }>;
  /** What the others say about it, if they can speak. */
  foesSay?: readonly string[];
  /** Shares of what a quest of that level pays. */
  xp: number; coins: number;
}
const WOLVES: WaysideDef['foes'] = { briarvale: [{ upto: 2, who: ['wolf', 'wolf'] }, { upto: 9, who: ['road_wolf', 'road_wolf'] }], hollowdown: [{ upto: 99, who: ['hollowdown:down_wolf', 'hollowdown:down_wolf', 'hollowdown:down_wolf'] as EnemyId[] }] };
const HOST: WaysideDef['foes'] = { briarvale: [{ upto: 9, who: ['levyman', 'levy_bow'] }], hollowdown: [{ upto: 99, who: ['hollowdown:tollman', 'hollowdown:toll_archer'] as EnemyId[] }] };

export const WAYSIDES: readonly WaysideDef[] = [
  {
    id: 'two_of_the_watch', plot: 'stand', folk: [{ body: 'guard', name: 'Town Guard', n: 2 }],
    foes: { briarvale: [{ upto: 2, who: ['wolf', 'wolf', 'wolf'] }, { upto: 3, who: ['burrowkin', 'burrowkin', 'burrowkin'] }, { upto: 4, who: ['levyman', 'levyman', 'levyman'] }, { upto: 9, who: ['cutthroat', 'cutthroat', 'poacher'] }], hollowdown: [{ upto: 10, who: ['hollowdown:tollman', 'hollowdown:tollman', 'hollowdown:toll_archer'] as EnemyId[] }, { upto: 99, who: ['hollowdown:ghoul', 'hollowdown:ghoul', 'hollowdown:ghoul'] as EnemyId[] }] },
    lasts: 55, luck: 0.6,
    says: {
      on: ['Watch! Watch! That\'s us, isn\'t it. We\'re the watch.', 'Stay behind me! No, the other behind me!', 'They said a quiet road!', 'Three of them! I counted twice!'],
      helped: ['Good timing, $. Bad for my nerves, but good.', 'I\'m writing that down as four of us, $. You\'ve been sworn in.', 'Not a word about the wall I was going to climb, $.'],
      well: ['Is that all of them? Is that all of me?', 'Quiet road, he says. Quiet road.'], badly: ['I\'ll just lie here a moment.', 'Tell Hobb it was twelve.'],
    },
    foesSay: ['Only two of you?', 'Lay it down and walk home!'], xp: 0.14, coins: 0.12,
  },
  {
    id: 'the_ram_will_not', plot: 'siege', folk: [{ body: 'folk_carter', name: 'Carter', n: 1 }], beasts: { body: 'ram', name: 'Ram', n: 1 }, prop: { body: 'war_wagon', name: 'Cart', dx: 0, dz: -3.4 }, foes: WOLVES, lasts: 60, luck: 0.5,
    says: {
      on: ['Go on. Go ON. What do you mean, no?', 'There\'s something in the grass. He knows. That\'s why he stands here.', 'I had an ox once. An ox goes.', 'Nice wolves. He\'s all gristle, you know.'],
      helped: ['NOW he walks. Did you see that, $? Now he walks.', 'Take this, $. I\'d give you the ram, but you\'ve been kind to me.'],
      well: ['He goes! Nobody say anything. Nobody breathe.'], badly: ['Keep the turnips! Keep the cart! I never liked it!', 'Take it! Take all of it! Not the hat!'],
    }, xp: 0.12, coins: 0.14,
  },
  {
    id: 'taken_along', plot: 'drive', folk: [{ body: 'folk_farmer', name: 'Farmer', n: 1 }], foes: HOST, from: { briarvale: 4 }, lasts: 75, luck: 0,
    says: {
      on: ['It was eleven sacks. I said eleven sacks.', 'Who\'ll feed the hens? Has anybody thought of the hens?', 'I can walk by myself. I\'ve been doing it for years.'],
      helped: ['They wanted my name for a list, $. I\'ll remember yours without one.', 'Home, then. I left the kettle on, $. This morning.'],
      well: [], badly: ['Tell them at home. Tell them it\'s only for a week.', 'It isn\'t the walking. It\'s not being told how far.'],
    },
    foesSay: ['Keep walking. The ledger closes at dusk.', 'Eleven sacks, was it? We found the twelfth.'], xp: 0.14, coins: 0.12,
  },
  {
    id: 'carried_home', plot: 'haul', folk: [], prop: { body: 'stolen_crate', name: 'Somebody\'s Crate', dx: 0, dz: -0.9, goes: true },
    foes: { briarvale: [{ upto: 2, who: ['bogling', 'bogling'] }, { upto: 4, who: ['burrowkin', 'burrowkin'] }, { upto: 9, who: ['cutthroat', 'poacher'] }], hollowdown: [{ upto: 99, who: ['hollowdown:osier_bogling', 'hollowdown:osier_bogling', 'hollowdown:osier_croaker'] as EnemyId[] }] }, from: { briarvale: 3 }, lasts: 70, luck: 0,
    says: { on: [], helped: [], well: [], badly: [] },
    foesSay: ['Lift! With the legs! You\'ve got legs!', 'Mine. Mine. No, the other end\'s yours.', 'If it rattles it\'s good. If it ticks, drop it.', 'Quiet! It\'s heavy when you talk!'], xp: 0.1, coins: 0.2,
  },
  // Hollowdown's own.
  {
    id: 'penny_for_the_hedge', plot: 'stop', folk: [{ body: 'folk_peddler', name: 'Peddler', n: 1 }], foes: { hollowdown: [{ upto: 99, who: ['hollowdown:tollman', 'hollowdown:toll_archer'] as EnemyId[] }] }, lasts: 45, luck: 0.35,
    says: {
      on: ['Which hedge? Show me the hedge.', 'I paid on the way in. I paid your brother.', 'There\'s no gate. You\'re two men standing in a road.', 'A receipt, then. No? No receipt?'],
      helped: ['Keep the penny, $. It\'s been in every pocket in this county but ours.', 'I had three answers ready, $. Yours was quicker.'],
      well: ['Tradition, is it? Then I\'ll pay you in tradition. Good morning.'], badly: ['There. That was my dinner, and now it\'s your hedge.', 'Not the boots. Fine. The boots.'],
    },
    foesSay: ['It\'s a penny for the hedge.', 'There was a hedge. You should have come sooner.', 'Boots count as a penny.'], xp: 0.13, coins: 0.15,
  },
  {
    id: 'not_her_husband', plot: 'drive', folk: [{ body: 'folk_farmwife', name: 'Widow', n: 1, behind: true }], foes: { hollowdown: [{ upto: 99, who: ['hollowdown:unclaimed'] as EnemyId[] }] }, from: { hollowdown: 9 }, lasts: 70, luck: 0,
    says: {
      on: ['Tom? You\'ve walked past the house, Tom.', 'He always had that way of not answering.', 'You\'ll want your dry socks. I\'ve got them here.', 'It\'s only the cold. Anybody\'d walk like that.'],
      helped: ['Those weren\'t his hands. I looked, at the end. They weren\'t his hands, $.', 'Somebody\'s Tom, $. Not mine. I\'ll see that he\'s written down.'],
      well: [], badly: ['Slower, love. I\'m not as quick as I was.', 'All right. We\'ll go and look at the river, then.'],
    }, xp: 0.13, coins: 0.08,
  },
  {
    id: 'the_last_four', plot: 'siege', folk: [{ body: 'folk_trapper', name: 'Shepherd', n: 1 }], beasts: { body: 'ram', name: 'Sheep', n: 4 },
    foes: { hollowdown: [{ upto: 10, who: ['hollowdown:down_wolf', 'hollowdown:down_wolf', 'hollowdown:down_wolf'] as EnemyId[] }, { upto: 99, who: ['hollowdown:ghoul', 'hollowdown:ghoul'] as EnemyId[] }] }, lasts: 60, luck: 0.4,
    says: {
      on: ['Four. I came out with four, and I\'m going home with four.', 'Stand close. Not you. Them.', 'Count them for me, somebody. Out loud. It keeps me steady.', 'It\'s only grass. It\'s only grass that\'s looking at us.'],
      helped: ['Four out, four in, $. That goes into the post tonight, and I\'ll cut it deep.', 'Some lost ninety, $. I\'d have been the one who lost four.'],
      well: ['They\'ve gone off. Nobody bleat.'], badly: ['Three. Two. No, don\'t count any more.', 'I\'ll tell Maud none. She says that\'s better than a few.'],
    }, xp: 0.14, coins: 0.13,
  },
];
/** What one reads when the loot was carried by nobody one could ask. */
export const WAYSIDE_CRATE = 'Nobody\'s name on it. There was one, and somebody has scratched it out.';

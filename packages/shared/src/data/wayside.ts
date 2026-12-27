import type { EnemyId } from './enemies.ts';
import type { Doing } from './pastimes.ts';

/**
 * Small things that happen by the road whether anybody comes or not: two of the watch against three who have stopped them, a
 * carter whose ram will not go on. Nobody is asked, nothing is accepted. Whoever helps gets a word and a little; whoever walks
 * past has seen how it ends, one way or the other.
 *
 * All of it is data: who is there, what they shout, how long it lasts, what it is worth. The server knows six plots
 * (world/wayside/plots.ts) and plays any of these on any piece of road, whoever has asked for it: its own dice, `/event`, or one
 * day a director.
 */
export type WaysidePlot =
  /** People hold out against others, on the spot. */ | 'stand'
  /** Somebody cannot go on, and what is in the grass comes nearer. */ | 'siege'
  /** Somebody is taken along the road by others. */ | 'drive'
  /** They carry something home that is not theirs. */ | 'haul'
  /** Somebody is held up and has to talk his way past them. */ | 'stop'
  /** Nobody is in trouble. People are at something, and have a word to say to each other about it. */ | 'quiet';
export type WaysideLand = 'briarvale' | 'hollowdown';
export interface WaysideCast { body: string; name: string; n: number; /** Goes after the others instead of before them, and nobody has asked for it. */ behind?: true; /** Where, from the middle: to the side, along the road. */ at?: readonly [dx: number, dz: number]; /** What he is at when one finds him. */ doing?: Doing }
/** One thing after the other in a quiet scene: who says or does it, and how long until the next. */
export interface WaysideBeat { by: number; say?: string; doing?: Doing | null; /** What the beasts do from here on. */ beasts?: Doing | null; ms: number }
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
  /** A quiet one, from the first word to the last. It begins when somebody is near enough to hear it. */
  play?: readonly WaysideBeat[];
  /** To whoever comes right up to them: one of these, once. */
  passer?: readonly string[];
  /** When it has all been said: on along the road, back where they came from, one this way and one that way, or they stay at it. */
  leaves?: 'on' | 'back' | 'apart' | 'stay';
  /** Not at night: they are at home then, if they are wise. */
  byDay?: true;
  /** Shares of what a quest of that level pays. */
  xp: number; coins: number;
}
const WOLVES: WaysideDef['foes'] = { briarvale: [{ upto: 2, who: ['wolf', 'wolf'] }, { upto: 99, who: ['road_wolf', 'road_wolf'] }], hollowdown: [{ upto: 99, who: ['hollowdown:down_wolf', 'hollowdown:down_wolf', 'hollowdown:down_wolf'] as EnemyId[] }] };
const HOST: WaysideDef['foes'] = { briarvale: [{ upto: 99, who: ['levyman', 'levy_bow'] }], hollowdown: [{ upto: 99, who: ['hollowdown:tollman', 'hollowdown:toll_archer'] as EnemyId[] }] };

type Beat = readonly [by: number, say: string, ms: number, doing?: Doing | null, beasts?: Doing | null];
/** One of the quiet ones. `upto`: not where it is more dangerous than this; nobody mends a cart among the Redsash. */
const quiet = (id: string, { upto = 6, ...d }: Pick<WaysideDef, 'folk' | 'beasts' | 'prop' | 'leaves'> & { upto?: number }, play: readonly Beat[], passer: readonly string[]): WaysideDef => ({
  id, plot: 'quiet', ...d, foes: { briarvale: [{ upto, who: [] }] }, play: play.map(([by, say, ms, doing, beasts]) => ({ by, say, ms, ...(doing === undefined ? {} : { doing }), ...(beasts === undefined ? {} : { beasts }) })), passer, byDay: true,
  lasts: Math.round(play.reduce((t, b) => t + b[2], 0) / 1000), luck: 1, says: { on: [], helped: [], well: [], badly: [] }, xp: 0, coins: 0,
});

export const WAYSIDES: readonly WaysideDef[] = [
  {
    id: 'two_of_the_watch', plot: 'stand', folk: [{ body: 'guard', name: 'Town Guard', n: 2 }],
    foes: { briarvale: [{ upto: 2, who: ['wolf', 'wolf', 'wolf'] }, { upto: 4, who: ['burrowkin', 'burrowkin', 'burrowkin'] }, { upto: 5, who: ['bogling', 'bogling', 'bogling'] }, { upto: 7, who: ['levyman', 'levyman', 'levyman'] }, { upto: 99, who: ['cutthroat', 'cutthroat', 'poacher'] }], hollowdown: [{ upto: 10, who: ['hollowdown:tollman', 'hollowdown:tollman', 'hollowdown:toll_archer'] as EnemyId[] }, { upto: 99, who: ['hollowdown:ghoul', 'hollowdown:ghoul', 'hollowdown:ghoul'] as EnemyId[] }] },
    lasts: 55, luck: 0.6,
    says: {
      on: ['Watch! Watch! That\'s us, isn\'t it. We\'re the watch.', 'Stay behind me! No, the other behind me!', 'They said a quiet road!', 'Three of them! I counted twice!'],
      helped: ['Good timing, $. Bad for my nerves, but good.', 'I\'m writing that down as three of us, $. You\'ve been sworn in.', 'Not a word about the wall I was going to climb, $.'],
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
    id: 'taken_along', plot: 'drive', folk: [{ body: 'folk_farmer', name: 'Farmer', n: 1 }], foes: HOST, from: { briarvale: 6 }, lasts: 75, luck: 0,
    says: {
      on: ['It was eleven sacks. I said eleven sacks.', 'Who\'ll feed the hens? Has anybody thought of the hens?', 'I can walk by myself. I\'ve been doing it for years.'],
      helped: ['They wanted my name for a list, $. I\'ll remember yours without one.', 'Home, then. I left the kettle on, $. This morning.'],
      well: [], badly: ['Tell them at home. Tell them it\'s only for a week.', 'It isn\'t the walking. It\'s not being told how far.'],
    },
    foesSay: ['Keep walking. The ledger closes at dusk.', 'Eleven sacks, was it? We found the twelfth.'], xp: 0.14, coins: 0.12,
  },
  {
    id: 'carried_home', plot: 'haul', folk: [], prop: { body: 'stolen_crate', name: 'Somebody\'s Crate', dx: 0, dz: -0.9, goes: true },
    foes: { briarvale: [{ upto: 5, who: ['bogling', 'bogling'] }, { upto: 7, who: ['burrowkin', 'burrowkin'] }, { upto: 99, who: ['cutthroat', 'poacher'] }], hollowdown: [{ upto: 99, who: ['hollowdown:osier_bogling', 'hollowdown:osier_bogling', 'hollowdown:osier_croaker'] as EnemyId[] }] }, from: { briarvale: 3 }, lasts: 70, luck: 0,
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
  // Nobody is in trouble.
  quiet('only_the_pin', { folk: [{ body: 'folk_carter', name: 'Carter', n: 1, at: [-2.1, -0.6], doing: 'hammer' }, { body: 'folk_farmwife', name: 'Carter\'s Wife', n: 1, at: [2.2, 0.9], doing: 'watch' }], beasts: { body: 'ram', name: 'Ram', n: 1, at: [0.4, 4.4], doing: 'graze' }, prop: { body: 'war_wagon', name: 'Cart', dx: 0, dz: -0.4, goes: true }, leaves: 'on' }, [
    [0, 'It\'s only the pin.', 3600], [1, 'It was only the pin at the last hill.', 3800], [0, 'That was a different pin.', 3200], [1, 'It was this one. You beat it straight on a gravestone. I held the lamp.', 5000], [0, 'He didn\'t mind.', 3000],
    [1, 'We don\'t know that he didn\'t mind. We left quickly.', 5600], [0, 'There. That\'ll see us to Larkwell.', 4000, 'talk'], [1, 'You said it would see us to the grave, when you bought it.', 4400], [0, 'That depends how we load it.', 3600],
  ], ['Don\'t stop. He\'ll want to show you the pin.', 'You haven\'t a pin on you? No. Nobody ever has.']),
  quiet('that_post_has_moved', { folk: [{ body: 'folk_farmer', name: 'Farmer', n: 1, at: [-1.6, 0.2], doing: 'squabble' }, { body: 'folk_trapper', name: 'His Neighbour', n: 1, at: [1.6, 0.4], doing: 'squabble' }], prop: { body: 'tally_post', name: 'The Post', dx: 0, dz: -0.6 }, leaves: 'apart' }, [
    [0, 'That post has moved.', 3200], [1, 'Posts don\'t move.', 2800], [0, 'That one does. It\'s been walking towards my beans since my father died.', 4800], [1, 'Your father moved it first.', 3200], [0, 'He moved it BACK.', 3000],
    [1, 'We could go and ask him. They say they\'re up and about again, at the Barrowfield.', 5000], [0, 'You leave him lying.', 3400, 'watch'], [1, 'I\'d like to. That\'s all anybody wants.', 4400, 'watch'], [0, 'Halves?', 2600, 'talk'], [1, 'Halves.', 3400, 'talk'], [0, 'It\'s still in my beans.', 3000],
  ], ['You. You\'ve got eyes. Is that straight?', 'Don\'t touch the post. It\'s the one thing here we both agree is a post.']),
  quiet('barley_was_a_hen', { upto: 4, folk: [{ body: 'folk_child', name: 'Child', n: 1, at: [-0.9, 0.5], doing: 'watch' }, { body: 'folk_child', name: 'Smaller Child', n: 1, at: [0.9, 0.7], doing: 'sit' }], prop: { body: 'damp_bracken', name: 'Barley', dx: 0, dz: -0.7 }, leaves: 'back' }, [
    [0, 'We are gathered here.', 3200], [1, 'There\'s only two of us.', 3200], [0, 'We are gathered here, two of us, for Barley, who was a hen.', 4600], [1, 'She bit.', 2800], [0, 'Only people she knew.', 3400],
    [1, 'Will she get up again? Grandad got up again.', 4400], [0, 'That\'s why there\'s stones.', 3400], [1, 'One more, then.', 3200, 'chop'], [0, 'Now say something nice.', 3200], [1, 'She was very good with eggs.', 4200, 'watch'],
  ], ['Shh. It\'s a funeral. You can stand at the back.', 'Did you know her?']),
  quiet('up_your_ladyship', { upto: 5, folk: [{ body: 'folk_farmer', name: 'Swineherd', n: 1, at: [-1.5, 0.3], doing: 'talk' }], beasts: { body: 'boar', name: 'The Sow', n: 1, at: [0.4, 0], doing: 'sleep' }, leaves: 'back' }, [
    [0, 'Up.', 3000], [0, 'Up, your ladyship.', 4000], [0, 'There\'s a man waiting in Larkwell. He\'s a nice man. He\'s got a garden.', 5400], [0, 'He\'s got a hook, too. I\'m not going to lie to you.', 5600, 'sit'],
    [0, 'You knew. You\'ve been lying there knowing it.', 5200], [0, 'We\'ll say we never found the road.', 4200, 'watch'], [0, 'Oh, NOW you can walk.', 3400, 'talk', 'watch'],
  ], ['She isn\'t for sale. She was, as far as that tree.', 'Don\'t tell her where Larkwell is.']),
  quiet('paid_by_the_foot', { folk: [{ body: 'folk_miner', name: 'Ditcher', n: 1, at: [-1.4, 0.2], doing: 'chop' }, { body: 'folk_miner', name: 'Other Ditcher', n: 1, at: [1.2, 0.9], doing: 'chop' }], prop: { body: 'stone_cart', name: 'Stones', dx: 0.6, dz: -3.2 }, leaves: 'stay' }, [
    [0, 'Deeper, he said.', 3400], [1, 'He isn\'t the one standing in it.', 3600], [0, 'We\'re paid by the foot.', 5200], [1, 'I\'ve got one.', 2600, 'watch'], [0, 'One what?', 2400, 'watch'], [1, 'A foot.', 4200], [0, 'Is there any more of him?', 3400],
    [1, 'I\'m not paid for more of him.', 4000], [0, 'Put it back. The ditch can go round.', 3800, 'chop'], [1, 'It went round the last one.', 3600, 'chop'], [0, 'Then it\'s a long ditch. We\'re paid by the foot.', 4400],
  ], ['Mind the edge. We don\'t know who\'s down there.', 'New ditch, this. The old one was full.']),
  quiet('far_to_dawnhold', { folk: [{ body: 'folk_peddler', name: 'Signwright', n: 1, at: [-0.2, 1.1], doing: 'sweep' }], prop: { body: 'tally_post', name: 'Milestone, More or Less', dx: 0, dz: -0.3 }, leaves: 'on' }, [
    [0, 'Nine miles to Dawnhold, it says.', 4000], [0, 'Nobody\'s come back from the ninth.', 4600, 'watch'], [0, 'Eight, then.', 3600, 'sweep'], [0, 'No. They\'d only walk eight, and stand there.', 4800, 'watch'], [0, 'I\'ll put "far".', 4200, 'sweep'], [0, 'There. That\'s never been wrong yet.', 4200, 'talk'],
  ], ['Can you read? No? Then it\'s perfect.', 'Careful, it\'s wet. It\'s mostly beetroot.']),
  quiet('one_too_many', { folk: [{ body: 'folk_farmwife', name: 'Goosewife', n: 1, at: [-2, 0.4], doing: 'talk' }], beasts: { body: 'goose', name: 'Goose', n: 4, at: [0.9, -0.4], doing: 'graze' }, leaves: 'on' }, [
    [0, 'One. Two. Three. Four.', 4400], [0, 'One, two, three, four.', 4000], [0, 'I left the house with three.', 4800, 'watch'], [0, 'Which of you isn\'t mine?', 5200], [0, 'Nobody? All right. We\'ll all go home, and we\'ll see who can lay.', 5400, 'talk'], [0, 'It had better be good at it.', 4000],
  ], ['You there. Do they all look like geese to you?', 'Walk past slowly. Don\'t look at the second one.']),
];
/** What one reads when the loot was carried by nobody one could ask. */
export const WAYSIDE_CRATE = 'Nobody\'s name on it. There was one, and somebody has scratched it out.';

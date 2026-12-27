import type { Act, BossDef, DungeonDef, FixtureDef, HazardDef, HazardRun, PackDef, PackMember, Rule, TrapDef } from '../types.ts';

/** Who stands where in the harbour, what they do, and what follows from it. */

const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2;
const m = (enemy: PackMember['enemy'], dx = 0, dz = 0, from?: number): PackMember => ({ enemy, dx, dz, ...(from ? { from } : {}) });

export const PACKS: readonly PackDef[] = [
  // The gallery, where the soup was: a mallet to step out of, and a light to put out.
  { id: 'soup_queue', room: 'gallery', x: -6.4, z: 50, yaw: S, members: [m('wreck_hand'), m('wreck_monkey', 1.8, 0.8), m('wreck_monkey', -1.6, 0.8, 2), m('wreck_hauler', 0.2, -1.8, 3), m('wreck_hand', 2.2, -1.2, 3), m('wreck_monkey', 2.8, 1.8, 5), m('wreck_monkey', 0, 2.4, 4)] },
  { id: 'false_lights', room: 'gallery', x: 7.4, z: 47.8, yaw: S, members: [m('wreck_lampman'), m('wreck_hand', -1.6, 1.2, 2), m('wreck_monkey', 1.6, 1.2), m('wreck_hauler', -1.2, -1.4, 3), m('wreck_lampman', 1.8, -1, 3), m('wreck_hand', -2.8, 1.8, 5)] },
  // The Halcyon: lines and swivel guns, down the length of a deck.
  { id: 'halcyon_aft', room: 'halcyon', x: -10, z: 20, yaw: E, members: [m('wreck_hauler'), m('wreck_monkey', 1.4, 1.6), m('wreck_monkey', 1.2, -1.6), m('wreck_gunner', -2, 1, 2), m('wreck_hand', 2, 0, 3), m('wreck_hauler', -1.8, -1.6, 4), m('wreck_monkey', 2.8, -0.2, 5)] },
  { id: 'halcyon_fore', room: 'halcyon', x: 10.4, z: 20.4, yaw: W, members: [m('wreck_gunner'), m('wreck_hand', -1.8, 0.8), m('wreck_monkey', -1.4, -1.6, 2), m('wreck_lampman', 1.8, 1.4, 3), m('wreck_hand', -0.4, 2.6, 4), m('wreck_hauler', -3, 0.4, 5)] },
  // The hold: they have half of her down already.
  { id: 'port_side', room: 'hold', x: 10, z: -38.4, yaw: W, members: [m('wreck_hauler'), m('wreck_lampman', 1.6, -1, 2), m('wreck_monkey', -1, 1.8), m('wreck_hauler', 1.4, 1.6, 3), m('wreck_hand', -1.8, -1.2, 3), m('wreck_monkey', 2.8, 1.8, 5), m('wreck_monkey', 0.4, 3, 4)] },
  { id: 'keel_end', room: 'hold', x: 3.6, z: -48.4, yaw: S, members: [m('wreck_tar'), m('wreck_hauler', 2, 0.4), m('wreck_monkey', -1.8, 0.8, 2), m('wreck_tar', 0.6, 2, 3), m('wreck_gunner', 2.4, -1.4, 3), m('wreck_hand', -2.8, 1.8, 5), m('wreck_monkey', -2.4, -1.4, 4)] },
  { id: 'overseer', room: 'hold', x: -10, z: -44, yaw: E, members: [m('wreck_bosun'), m('wreck_monkey', 1.4, 2, 2), m('wreck_lampman', -1.6, 1.8, 3), m('wreck_monkey', 0.8, -2.2, 4)] },
  // The cable tier: wet, and something in the wet.
  { id: 'bilge', room: 'cable', x: -73.4, z: -33.4, yaw: E, members: [m('wreck_crabling'), m('wreck_crabling', 1.4, 1), m('wreck_crabling', 1.2, -1), m('wreck_tar', -1.6, 0), m('wreck_crabling', -0.4, 1.8, 2), m('wreck_tar', -2, -1.8, 3), m('wreck_tar', 0.2, -2.2, 3), m('wreck_hauler', -3, 0.4, 5), m('wreck_tar', 0.8, 2.8, 4)] },
  { id: 'cable_end', room: 'cable', x: -76.4, z: -43.6, yaw: E, members: [m('wreck_hauler'), m('wreck_gunner', -1.6, 1), m('wreck_monkey', 1.6, 0.8, 2), m('wreck_hand', 1.4, -1.2, 3), m('wreck_lampman', -1.8, -1.4, 3), m('wreck_monkey', 2.8, 1.8, 5), m('wreck_monkey', 0, 2.6, 4)] },
  // The tar walk. One does not smoke here, and they do.
  { id: 'boilers', room: 'tar', x: -24, z: -74, yaw: W, members: [m('wreck_lampman', 0, 0, 2), m('wreck_tar', -1.8, 0.8), m('wreck_monkey', -1.2, -1.4), m('wreck_tar', 1.4, 1.6, 3), m('wreck_gunner', 2, -1, 3), m('wreck_hand', -2.8, 1.8, 5), m('wreck_tar', 0, -3, 4)] },
  { id: 'caulkers', room: 'tar', x: -22, z: -62, yaw: W, members: [m('wreck_hand'), m('wreck_hand', -1.4, 1.8), m('wreck_monkey', 1.8, 0.6), m('wreck_gunner', 1.8, -1.6, 2), m('wreck_hauler', -2, -0.8, 3), m('wreck_lampman', 0.4, 2.4, 3), m('wreck_monkey', 2.8, -0.2, 5)] },
  // The ladies off forty bows, and those who were told to watch them.
  { id: 'ladies_watch', room: 'row', x: 1.4, z: -63, yaw: W, members: [m('wreck_gunner'), m('wreck_hauler', -1.8, -1), m('wreck_monkey', 1.6, 1.2), m('wreck_hand', -1.6, 1.4, 2), m('wreck_lampman', 1.8, -1.2, 3), m('wreck_hand', -0.2, 2.6, 4), m('wreck_hauler', -3, 0.4, 5)] },
  { id: 'last_watch', room: 'row', x: 6.4, z: -75, yaw: S, members: [m('wreck_bosun'), m('wreck_monkey', 2, 0.8), m('wreck_lampman', -2, -0.4, 3), m('wreck_gunner', 0.2, -2.2, 3), m('wreck_monkey', -1.6, 2.2, 4)] },
];

export const FIXTURES: readonly FixtureDef[] = [
  { id: 'exit', kind: 'exit', name: 'The Crack', x: 0.4, z: 77.2, yaw: N, verb: 'Squeeze out again', ms: 0, again: true },
  { id: 'way_out', kind: 'exit', name: 'The Last Boat', x: 62.6, z: -60.6, yaw: -2, verb: 'Get in, there is room', ms: 0, again: true, waits: 'boss:captain_thrice:down' },
  { id: 'long_chain', kind: 'lever', name: 'The Long Chain', x: -14.6, z: -47, yaw: 0.8, verb: 'Knock out the pin', ms: 3200, needs: 'pack:overseer:down', else: 'He is counting them. He would notice.' },
  { id: 'chest_soup', kind: 'chest', name: 'The Blanket Box', x: 11.6, z: 53.4, yaw: W, verb: 'Look under the blankets', ms: 1600, loot: 'chest', needs: 'pack:false_lights:down', else: 'Not with a lamp shining on you.' },
  { id: 'chest_keel', kind: 'chest', name: 'Lost Property', x: 25.4, z: -41, yaw: W, verb: 'Look for what they want you to have', ms: 1600, loot: 'chest', needs: 'pack:overseer:down', else: 'Not with him about.' },
  { id: 'chest_pay', kind: 'chest', name: 'Unclaimed Wages', x: -28, z: -6, yaw: -2.4, verb: 'Count it out', ms: 1600, loot: 'pay_chest', waits: 'boss:purser:down' },
  { id: 'chest_last', kind: 'chest', name: 'What She Went Back For', x: 48, z: -81, yaw: S, verb: 'Open it', ms: 1800, loot: 'hoard', waits: 'boss:captain_thrice:down' },
  { id: 'book_gallery', kind: 'book', name: 'The Night Book', x: -9.6, z: 45, yaw: S, verb: 'Read the night book', ms: 0, again: true, text: 'Halcyon, fourteen off, all dry, one cat. Mercy, nine off, all dry. Constant Heart. There is a blot after that, and then the lines are only cargo.' },
  { id: 'book_hold', kind: 'book', name: 'Chalk on a Rib', x: 14, z: -33, yaw: W, verb: 'Read the chalk', ms: 0, again: true, text: 'We are told a boat will come for us when this one is done. This one is done. We are told the next one.' },
  { id: 'book_pay', kind: 'book', name: 'Table of Fines', x: -45.6, z: -8, yaw: E, verb: 'Read the table', ms: 0, again: true, text: 'For arriving without shoes. For arriving. For soup, two bowls. For asking the date. Balance owed by all hands: all of it.' },
  { id: 'book_row', kind: 'book', name: 'A Card Round Her Neck', x: 15.6, z: -62.6, yaw: W, verb: 'Read the card', ms: 0, again: true, text: 'Please do not turn them to the wall. We tried that. They were all facing the sea again by morning.' },
];

/** The harbour gets in where a plank has gone. */
export const TRAPS: readonly TrapDef[] = ([[-3, -51.6, S, 0], [16, -36.4, W, 1500], [-15.6, -37, E, 3000]] as const).map(([x, z, yaw, offsetMs], i): TrapDef => (
  { id: `leak_${i + 1}`, kind: 'jet', shape: { k: 'line', len: 6, width: 1.8 }, x, z, yaw, everyMs: 4700, warnMs: 1000, onMs: 900, offsetMs, hurt: 0.24, until: 'use:long_chain' }));

export const HAZARDS: readonly HazardDef[] = [
  { id: 'loose_gun', name: 'A Loose Gun', school: 'physical', shape: { k: 'disc', r: 1.7 }, hurt: 0.34, shove: 2.4, look: 'barrel' },
  { id: 'chain', name: 'Her Own Chain', school: 'physical', shape: { k: 'arm', len: 15, thick: 1.1 }, hurt: 0.32, jump: true, look: 'light' },
  { id: 'spoke', name: 'A Spoke of the Wheel', school: 'physical', shape: { k: 'arm', len: 9.6, thick: 1.2 }, hurt: 0.33, look: 'light' },
];

/** The deck leans, and whatever was not lashed comes down it. Two lanes stay clear. */
const guns = (side: 'w' | 'e', free: readonly number[], delayMs = 0): HazardRun[] => [0, 1, 2, 3, 4].filter((i) => !free.includes(i)).map((i) => ({ hazard: 'loose_gun', at: `gun_${side}${i}`, to: `gun_${side === 'w' ? 'e' : 'w'}${i}`, seconds: [4.6, 4.3, 4.1], warnMs: 2100, delayMs }));
const LEAN: Act = { t: 'oneOf', acts: (['w', 'e'] as const).flatMap((s) => [[0, 1], [1, 2], [2, 3], [3, 4]].map((free) => [{ t: 'say', text: s === 'w' ? 'The deck creaks, and leans to the east.' : 'The deck creaks, and leans to the west.' }, { t: 'hazard', runs: guns(s, free) }] as const)) };
const LEAN_TWICE: Act = { t: 'oneOf', acts: ([['w', [0, 1], [2, 3]], ['e', [3, 4], [1, 2]], ['w', [2, 3], [0, 1]], ['e', [1, 2], [3, 4]]] as const).map(([s, a, b]) => [{ t: 'say', text: 'It creaks twice.' }, { t: 'hazard', runs: [...guns(s, a), ...guns(s === 'w' ? 'e' : 'w', b, 3600)] }] as const) };
const net = (count: readonly [number, number, number, number, number]): Act => ({ t: 'warn', abil: 'e_gang_net', at: 'players', count, staggerMs: 350 });
/** The forty below throw something up to whoever stands on her last deck. A script can't heal (what a boss hands out is an enemy's), but this takes a blow. */
const CORK: Act = { t: 'aura', aura: 'wreck_cork_jacket', on: 'players' };
/** One goes to the bars, the next one comes out. */
const relief = (enemy: 'gang_gag' | 'gang_tie', text: string): Act[] => [{ t: 'say', text }, { t: 'aura', aura: 'wreck_gang_bars', on: 'boss' }, { t: 'go', mark: 'bars', ms: 7000 }, { t: 'summon', enemy, count: [1, 1, 2, 2, 2], at: ['gang_w', 'gang_n'] }];
const chain = (turns: number): Act => ({ t: 'hazard', runs: [{ hazard: 'chain', at: 'ring_bolt', turns, seconds: 9, warnMs: 2200 }] });
const bubbles: Act = { t: 'warn', abil: 'e_bower_up', at: 'players', count: [1, 2, 3, 3, 3], staggerMs: 400 };
/** Half a tide. She lets herself sink, and one looks for bubbles. */
const under = (text: string): Act[] => [{ t: 'say', text }, { t: 'water', pool: 'dock', level: 'half', seconds: 2.4 }, { t: 'aura', aura: 'wreck_under_water', on: 'boss' }, { t: 'go', mark: 'ring_bolt', ms: 9000 }, { t: 'wait', ms: 1600 }, bubbles, { t: 'wait', ms: 2600 }, bubbles, { t: 'wait', ms: 2600 }, bubbles, { t: 'wait', ms: 2200 }, { t: 'unaura', aura: 'wreck_under_water' }, { t: 'water', pool: 'dock', level: 'low', seconds: 4 }];
const FINE: Act[] = [{ t: 'say', text: 'There is a fine for that. Pay at the box.' }, { t: 'go', mark: 'box', ms: 4400 }, { t: 'wait', ms: 1000 }, { t: 'warn', abil: 'e_purser_fine', at: ['box'] }];
const spokes = (turns: number, n: 1 | 2 | 3): Act => ({ t: 'hazard', runs: Array.from({ length: n }, (_, i) => ({ hazard: 'spoke', at: `spoke_${i}`, turns, seconds: 10, warnMs: 2300 })) });
/** The deck goes round as fast as the wheel does: whoever stands still between two spokes is carried along between them. */
const hardOver = (way: 1 | -1): Act[] => [{ t: 'say', text: 'Hard over! Stand still, or get off my deck!' }, spokes(0.48 * way, 2), { t: 'wait', ms: 2300 }, { t: 'turn', floor: 'last_deck', speed: way, seconds: 0.4 }, { t: 'wait', ms: 9800 }, { t: 'turn', floor: 'last_deck', speed: 0, seconds: 0.8 }];
/** She goes down with a ship, and there is a moment to breathe in. */
const goesDown = (text: string, banner: string, more: readonly Act[]): Act[] => [{ t: 'say', text }, { t: 'aura', aura: 'wreck_gone_down', on: 'boss' }, { t: 'go', mark: 'wheel', ms: 5200 }, { t: 'banner', text: banner }, CORK, { t: 'wait', ms: 4800 }, { t: 'unaura', aura: 'wreck_gone_down' }, ...more];
const THIRD_TIDE: Act = { t: 'flood', pool: 'sea', abil: 'e_thrice_tide', warn: 'warn', to: 'flood', back: 'low', backSeconds: 2.4 };

export const BOSSES: readonly BossDef[] = [
  {
    // Carved for the Constant Heart, and went on without her.
    id: 'figurehead', enemy: 'figurehead', room: 'constant', x: 0, z: -5.4, yaw: S, seals: ['rail_gate'], pace: [0.7, 0.72, 0.49, 0.5, 0.42], enrageMs: [440_000, 350_000, 310_000], loot: 'figurehead',
    phases: [
      { below: 1, every: [{ ms: [18_000, 14_000, 12_500], first: 8000, do: [LEAN] }] },
      { below: 0.5, enter: [{ t: 'say', text: 'She has begun the second verse.' }], every: [{ ms: [19_000, 15_000, 13_500], first: 6000, do: [LEAN_TWICE] }] },
    ],
  },
  {
    // One hooks, one gags, one ties. Whoever is left does the work of the others as well.
    id: 'press_gang', enemy: 'press_gang', room: 'capstan', x: -34, z: -44, yaw: E, seals: ['press_gate'], pace: [1.08, 0.85, 0.7, 0.38, 0.17], enrageMs: [460_000, 370_000, 330_000], loot: 'press_gang',
    carries: { aura: 'wreck_hooked', abil: 'e_gang_turn', to: ['cap_n', 'cap_e', 'cap_s', 'cap_w'], free: [0.05, 0.04, 0.035], say: 'Come along. It only goes round.' },
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'Look at those shoulders. You will do.' }], every: [{ ms: [16_000, 10_500, 9500], first: 8000, do: [net([1, 2, 3, 3, 3])] }] },
      { below: 0.68, enter: relief('gang_gag', 'My turn at the bars. Mr Gag, if you please.'), abilities: ['e_gang_hook', 'e_gang_cudgel', 'e_gang_gag'], every: [{ ms: [15_000, 10_000, 9000], first: 12_000, do: [net([1, 2, 3, 3, 3])] }] },
      { below: 0.34, enter: relief('gang_tie', 'Mr Tye. It is only you and me now.'), abilities: ['e_gang_hook', 'e_gang_cudgel', 'e_gang_gag', 'e_gang_tie'], every: [{ ms: [14_000, 9500, 8500], first: 12_000, do: [net([1, 2, 3, 4, 4])] }] },
    ],
  },
  {
    // An anchor that was let go, and somebody's hull that moved in round it.
    id: 'bower', enemy: 'bower', room: 'dock', x: -72, z: -69.4, yaw: S, seals: ['sill_gate'], pace: [1.26, 0.85, 0.27, 0.28, 0.24], enrageMs: [480_000, 380_000, 340_000], loot: 'bower',
    crash: { abil: 'e_bower_way', at: ['gate_n', 'gate_e', 'gate_s', 'gate_w'], within: 4.4, aura: 'wreck_stove_in', say: 'The dock gate holds. The hull does not.' },
    phases: [
      { below: 1, enter: [{ t: 'aura', aura: 'wreck_hull', on: 'boss' }], every: [{ ms: [21_000, 14_000, 15_000], first: 9000, do: [chain(1)] }] },
      { below: 0.66, enter: under('The tide comes in over the sill, and she lets it.'), every: [{ ms: [21_000, 14_000, 15_000], first: 15_000, do: [chain(-1)] }] },
      { below: 0.33, enter: under('Half a tide. There are only bubbles.'), every: [{ ms: [19_000, 13_000, 14_000], first: 15_000, do: [chain(1.15)] }] },
    ],
  },
  {
    // He has never stolen a penny. It is all written down.
    id: 'purser', enemy: 'purser', room: 'pay_office', x: -34, z: -11.6, yaw: N, optional: true, seals: ['shutters'], pace: [0.68, 0.72, 0.35, 0.55, 1], enrageMs: [460_000, 370_000, 330_000], loot: 'purser',
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'One at a time. Everybody gets what they are owed.' }], every: [{ ms: [21_000, 17_000, 15_000], first: 10_000, do: FINE }] },
      { below: 0.55, enter: [{ t: 'say', text: 'We are closed. See the clerks.' }, { t: 'aura', aura: 'wreck_shutters', on: 'boss' }, { t: 'summon', enemy: 'purser_mate', count: [1, 3, 4], at: ['clerk_w', 'clerk_e', 'clerk_n'] }], every: [{ ms: [19_000, 15_500, 14_000], first: 13_000, do: FINE }] },
    ],
  },
  {
    // She went down with three ships, and she does it again for whoever asks.
    id: 'captain_thrice', enemy: 'captain_thrice', room: 'lashed', x: 48, z: -68, yaw: W, last: true, seals: ['last_gate'], pace: [0.54, 0.58, 0.45, 0.42, 0.42], enrageMs: [600_000, 470_000, 430_000], loot: 'captain_thrice',
    phases: [
      { below: 1, enter: [{ t: 'say', text: 'You are not on my list. Are you off the Mercy?' }], every: [{ ms: [24_000, 19_000, 17_000], first: 12_000, do: [spokes(0.6, 1)] }] },
      { below: 0.66, enter: goesDown('That is one.', 'She goes down, and comes up with the wheel on her back', []), every: [{ ms: [21_000, 17_000, 15_000], first: 9000, do: [{ t: 'oneOf', acts: [hardOver(1), hardOver(-1)] }] }] },
      { below: 0.33, enter: goesDown('That is two. Somebody hold the boat.', 'Wet through. Behind you somebody is throwing down cork jackets', []), abilities: ['e_thrice_rush', 'e_thrice_sabre', 'e_thrice_puddle', 'e_thrice_again'],
        every: [{ ms: [26_000, 22_000, 20_000], first: 9000, do: [{ t: 'say', text: 'Here it comes. Get up on something dry.' }, THIRD_TIDE] }] },
    ],
  },
];

export const RULES: readonly Rule[] = [
  { on: 'boss:figurehead:down', do: [{ t: 'gate', id: 'hatch_door', open: true }, { t: 'checkpoint', id: 'hold' }, { t: 'banner', text: 'It is quiet. Below, somebody has stopped hammering to listen' }] },
  // For a year they have been told: the next one.
  { on: 'use:long_chain', do: [{ t: 'gate', id: 'her_side', open: true }, { t: 'banner', text: 'The chain runs out. Forty people look at their mallets, and then up' }] },
  // Whoever knocked out the pin has them behind him from then on, every time.
  ...['press_gang', 'purser', 'bower', 'captain_thrice'].map((b): Rule => ({ on: `boss:${b}:start+use:long_chain`, do: [{ t: 'aura', aura: 'wreck_mallets', on: 'players' }] })),
  { on: 'adds:gang_gag:down', do: [{ t: 'unaura', aura: 'wreck_gang_bars' }, { t: 'say', text: 'Then I shall have to do the gagging too.' }] },
  { on: 'adds:gang_tie:down', do: [{ t: 'unaura', aura: 'wreck_gang_bars' }, { t: 'say', text: 'All by myself. Like the old days.' }] },
  { on: 'boss:press_gang:down', do: [{ t: 'gate', id: 'tide_door', open: true }, { t: 'gate', id: 'shutters', open: true }, { t: 'checkpoint', id: 'cable' }, { t: 'banner', text: 'Nobody is at the bars, and the capstan goes on turning a little' }] },
  { on: 'adds:purser_mate:down', do: [{ t: 'unaura', aura: 'wreck_shutters' }, { t: 'say', text: 'This is most irregular.' }] },
  { on: 'boss:purser:down', do: [{ t: 'banner', text: 'Paid. In a drawer there are forty letters home, and the fine for the stamps' }] },
  // Whoever gives up while she is under finds the dock as it was.
  { on: 'boss:bower:reset', do: [{ t: 'water', pool: 'dock', level: 'low', seconds: 2 }] },
  { on: 'boss:bower:down', do: [{ t: 'checkpoint', id: 'tar' }, { t: 'water', pool: 'dock', level: 'high', seconds: 6 }, { t: 'banner', text: 'The tide comes in, all of it, and forty ships get up' }] },
  { on: 'pool:dock:high', do: [{ t: 'gate', id: 'float_gate', open: true }] },
  { on: 'boss:captain_thrice:down', do: [{ t: 'banner', text: '"Did they all get off?" She fell on dry boards. The sea waits a while, and goes out without her' }] },
];

const piecesOf = (...places: readonly string[]): string[] => ['wreck_wool', 'wreck_tarcloth', 'wreck_oak'].flatMap((s) => places.map((p) => `${s}_${p}`));
export const LOOT: DungeonDef['loot'] = {
  dungeon_trash: { kind: 'pack', named: ['bung', 'one_cat', 'chalked_number'], level: 0, coins: [0, 0] },
  figurehead: { kind: 'boss', named: ['second_verse', 'splinter_of_her', 'ear_wax', 'bung', 'one_cat', ...piecesOf('hands', 'waist', 'feet')], level: 19, coins: [470, 740], goods: [['potion', 0.6]] },
  press_gang: { kind: 'boss', named: ['volunteer', 'kings_shilling', 'capstan_bar', 'press_coat', ...piecesOf('legs', 'waist', 'hands')], level: 19, coins: [490, 780], goods: [['potion', 0.6]] },
  bower: { kind: 'boss', named: ['best_bower', 'somebodys_keel', 'bubble_glass', 'press_coat', ...piecesOf('head', 'feet', 'legs')], level: 20, coins: [520, 820], goods: [['potion', 0.7]] },
  purser: { kind: 'boss', named: ['the_deduction', 'burst_purse', 'table_of_fines', 'kings_shilling'], level: 20, coins: [900, 1300], goods: [['pearl', 1], ['might', 0.6], ['bark', 0.6]] },
  captain_thrice: { kind: 'last', named: ['third_ship', 'thrices_wheel', 'soup_ladle', 'false_light', 'list_of_hands', ...piecesOf('head', 'legs', 'chest', 'shoulders')], level: 20, coins: [1080, 1700], goods: [['coinage', 1], ['potion', 1]] },
  chest: { kind: 'chest', level: 18, coins: [220, 460], goods: [['potion', 0.7], ['stew', 0.6], ['trinket', 0.5]] },
  pay_chest: { kind: 'chest', level: 19, coins: [420, 760], goods: [['pearl', 1], ['potion', 0.7]] },
  hoard: { kind: 'hoard', named: ['the_first_blanket', 'one_cat', 'chalked_number', 'kings_shilling'], level: 20, coins: [880, 1500], goods: [['coinage', 1], ['trinket', 1]] },
};

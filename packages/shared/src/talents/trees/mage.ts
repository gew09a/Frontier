import { ability, aura, pc, proc, self, stats, steps, talent, teaches } from '../kit.ts';
import type { TreeDef } from '../types.ts';

const FIRE = { schools: ['fire'] } as const;
const COLD_AND_DARK = { schools: ['arcane', 'frost'] } as const;
const HEALING = { healing: true } as const;

/** Sets things alight and keeps them that way. */
export const CINDERWRIGHT: TreeDef = {
  id: 'cinderwright', classId: 'mage', name: 'Cinderwright', role: 'damage',
  blurb: 'Fire is patient. Light one thing, then the thing beside it, then see what is left.',
  talents: [
    talent('hot_hands', 'Hot Hands', 0, 1, steps(0.03, 5), (v) => `Firebolt takes ${v} sec less to cast.`, (v) => [ability(['firebolt'], { castMs: -Math.round(v * 1000) })]),
    talent('dry_tinder', 'Dry Tinder', 0, 2, steps(1, 5), (v) => `Your fire is ${v}% more likely to land critical hits.`, (v) => [ability(FIRE, { crit: pc(v) })]),

    talent('thrift', 'Thrift', 1, 0, steps(2, 3), (v) => `Fire costs ${v}% less Mana.`, (v) => [ability(FIRE, { cost: -pc(v) })]),
    talent('flint_and_steel', 'Flint and Steel', 1, 1, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('long_burn', 'Long Burn', 1, 2, steps(6, 3), (v) => `Whatever you have set alight burns ${v}% hotter.`, (v) => [aura(['ember_brand', 'ablaze', 'smoulder'], { might: pc(v) })]),

    talent('far_throw', 'Far Throw', 2, 0, steps(2, 2), (v) => `Your fire reaches ${v} m further.`, (v) => [ability(['firebolt', 'meteor', 'ember_brand', 'pyre'], { range: v }), ability(['flashfire'], { radius: v / 2 })]),
    teaches('learn_flashfire', 'Breathe Out', 2, 1, 'flashfire', 'Teaches Flashfire: a sheet of flame right in front of you.'),
    talent('smouldering', 'Smouldering', 2, 2, steps(1, 3), (v) => `Critical hits with fire leave the target smouldering for 6 sec${v === 1 ? '' : v === 2 ? ', twice as hot' : ', three times as hot'}.`, (v) => [proc({ on: 'crit', schools: ['fire'], chance: 1, then: [{ t: 'aura', aura: 'smoulder', on: 'target' }] }), ...(v > 1 ? [aura(['smoulder'], { might: v - 1 })] : [])], 'long_burn'),

    talent('heap_it_on', 'Heap It On', 3, 0, steps(1.5, 3), (v) => `Your fire does ${v}% more damage to anything that is burning already.`, (v) => [{ t: 'vs', state: 'burning', share: pc(v), of: FIRE }]),
    talent('cauterise', 'Cauterise', 3, 2, steps(12, 2), (v) => `When you fall below 35% health, the wound closes: ${v}% of your health back. Not more often than every 90 sec.`, (v) => [proc({ on: 'low', chance: 1, everyMs: 90_000, then: [{ t: 'recover', share: pc(v) }] })]),
    talent('bigger_rock', 'A Bigger Rock', 3, 3, steps(6, 2), (v) => `Meteor does ${v}% more damage and reaches ${v / 12} m further.`, (v) => [ability(['meteor'], { might: pc(v), radius: v / 12 })]),

    teaches('learn_stoke', 'Poker and Bellows', 4, 0, 'stoke', 'Teaches Stoke the Coals: two fires without the waiting.', 'heap_it_on'),
    talent('it_spreads', 'It Spreads', 4, 1, [1], () => 'Flashfire leaves an Ember Brand on everything it touches.', () => [{ t: 'also', of: 'flashfire', effects: [{ t: 'aura', aura: 'ember_brand', on: 'target' }] }], 'learn_flashfire'),
    talent('kindling', 'Kindling', 4, 2, steps(1, 3), (v) => `Every critical Firebolt brings Meteor and Flashfire ${v} sec closer.`, (v) => [proc({ on: 'crit', of: ['firebolt'], chance: 1, then: [{ t: 'cooldown', of: ['meteor', 'flashfire'], ms: v * 1000 }] })]),

    talent('white_heat', 'White Heat', 5, 1, steps(3, 3), (v) => `Critical hits with fire do ${v}% more.`, (v) => [ability(FIRE, { critDamage: pc(v) })]),
    talent('chimney', 'Chimney', 5, 2, steps(2, 2), (v) => `Meteor is ready ${v} sec sooner.`, (v) => [ability(['meteor'], { cooldownMs: -v * 1000 })]),
    talent('sooty_glass', 'Sooty Glass', 5, 3, steps(15, 2), (v) => `Glass Ward swallows ${v}% more.`, (v) => [aura(['glass_ward'], { might: pc(v) })]),

    talent('backdraft', 'Backdraft', 6, 0, steps(4, 3), (v) => `Firebolt has a ${v}% chance to make your next Flashfire free, ready at once and 20% stronger.`, (v) => [proc({ on: 'hit', of: ['firebolt'], chance: pc(v), then: [{ t: 'aura', aura: 'backdraft', on: 'self' }, { t: 'cooldown', of: ['flashfire'] }] })]),
    talent('burn_bright', 'Burn Bright', 6, 2, steps(1, 3), (v) => `Your fire does ${v}% more damage.`, (v) => [ability(FIRE, { might: pc(v) })]),
    talent('all_of_it_is_fuel', 'All of It Is Fuel', 6, 3, steps(10, 2), (v) => `Whatever you kill gives you ${v} Mana.`, (v) => [proc({ on: 'kill', chance: 1, then: [{ t: 'resource', amount: v }] })]),

    teaches('learn_pyre', 'Somewhere to Stand', 7, 1, 'pyre', 'Teaches The Pyre.', 'white_heat'),
  ],
};

/** Slows them, stops them, and uses the time. Arcane and frost. */
export const STARLESS: TreeDef = {
  id: 'starless', classId: 'mage', name: 'Starless', role: 'damage',
  blurb: 'Between two stars there is mostly nothing. You have learned to use it. Arcane and frost.',
  talents: [
    talent('cold_nerves', 'Cold Nerves', 0, 1, steps(1, 5), (v) => `Arcane and frost are ${v}% more likely to land critical hits.`, (v) => [ability(COLD_AND_DARK, { crit: pc(v) })]),
    talent('sharp_ice', 'Sharp Ice', 0, 2, steps(4, 5), (v) => `Rime Lance does ${v}% more damage.`, (v) => [ability(['rime_lance'], { might: pc(v) })]),

    talent('quick_step', 'Quick Step', 1, 0, steps(2, 2), (v) => `Blink is ready ${v} sec sooner.`, (v) => [ability(['blink'], { cooldownMs: -v * 1000 })]),
    talent('studied', 'Too Many Books', 1, 1, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('to_the_bone', 'To the Bone', 1, 2, steps(1, 2), (v) => `Frost Nova and Rime Lance slow for ${v} sec longer, and by another ${v * 5}%.`, (v) => [aura(['frost_nova', 'rimed'], { ms: v * 1000, speed: -pc(v * 5) })]),

    talent('deep_well', 'Deep Well', 2, 0, steps(8, 3), (v) => `You can hold ${v} more Mana.`, (v) => [self({ maxResource: v })]),
    teaches('learn_splinters', 'Broken Sky', 2, 1, 'splinters', 'Teaches Splinters: five small holes in quick succession.'),
    talent('brittle', 'Brittle', 2, 2, steps(4, 3), (v) => `Arcane and frost do ${v}% more damage to anything that is slowed.`, (v) => [{ t: 'vs', state: 'slowed', share: pc(v), of: COLD_AND_DARK }], 'to_the_bone'),

    talent('slipped_away', 'Slipped Away', 3, 0, [1], () => 'After Blink your next Rime Lance needs no casting.', () => [{ t: 'also', of: 'blink', effects: [{ t: 'aura', aura: 'slipped', on: 'self' }] }]),
    talent('fault_line', 'Fault Line', 3, 1, steps(0.8, 3), (v) => `Arcane Blast is ready ${v} sec sooner.`, (v) => [ability(['arcane_blast'], { cooldownMs: -Math.round(v * 1000) })]),
    talent('cold_snap', 'Cold Snap', 3, 2, steps(1.5, 2), (v) => `Frost Nova is ready ${v} sec sooner and reaches ${v / 3} m further.`, (v) => [ability(['frost_nova'], { cooldownMs: -v * 1000, radius: v / 3 })]),

    talent('loose_threads', 'Loose Threads', 4, 0, steps(8, 3), (v) => `Rime Lance has a ${v}% chance to make your next Arcane Blast free, ready at once and 30% stronger.`, (v) => [proc({ on: 'hit', of: ['rime_lance'], chance: pc(v), then: [{ t: 'aura', aura: 'loose_thread', on: 'self' }, { t: 'cooldown', of: ['arcane_blast'] }] })]),
    teaches('learn_stillness', 'Hold That Thought', 4, 2, 'stillness', 'Teaches Stillness: it stands there and thinks about it.', 'cold_snap'),
    talent('thick_glass', 'Thick Glass', 4, 3, steps(15, 2), (v) => `Glass Ward swallows ${v}% more and is ready ${v / 5} sec sooner.`, (v) => [aura(['glass_ward'], { might: pc(v) }), ability(['glass_ward'], { cooldownMs: -v * 200 })]),

    talent('shatterpoint', 'Shatterpoint', 5, 1, steps(10, 3), (v) => `Critical hits with arcane and frost do ${v}% more.`, (v) => [ability(COLD_AND_DARK, { critDamage: pc(v) })]),
    talent('borrowed_time', 'Borrowed Time', 5, 2, steps(4, 2), (v) => `Stillness is ready ${v} sec sooner.`, (v) => [ability(['stillness'], { cooldownMs: -v * 1000 })], 'learn_stillness'),
    talent('resonance', 'Resonance', 5, 3, steps(2, 3), (v) => `Critical hits with arcane and frost give back ${v} Mana.`, (v) => [proc({ on: 'crit', schools: ['arcane', 'frost'], chance: 1, everyMs: 300, then: [{ t: 'resource', amount: v }] })]),

    talent('long_night', 'Long Night', 6, 0, steps(8, 2), (v) => `Hoarfrost does ${v}% more damage and reaches ${v / 16} m further.`, (v) => [ability(['hoarfrost'], { might: pc(v), radius: v / 16 })]),
    talent('more_of_them', 'More of Them', 6, 2, [1, 2], (v) => `Splinters come in ${5 + v}s.`, (v) => [ability(['splinters'], { times: v })]),
    talent('hollow_places', 'Hollow Places', 6, 3, steps(1, 3), (v) => `Arcane and frost do ${v}% more damage.`, (v) => [ability(COLD_AND_DARK, { might: pc(v) })]),

    teaches('learn_hollow_star', 'The One That Went Out', 7, 1, 'hollow_star', 'Teaches Hollow Star.', 'shatterpoint'),
  ],
};

/** Keeps others alive. The only place where a mage learns to mend. */
export const HEARTHKEEPER: TreeDef = {
  id: 'hearthkeeper', classId: 'mage', name: 'Hearthkeeper', role: 'healer',
  blurb: 'The same fire, kept small and handed round. Mending, wards, and somebody who stays up.',
  talents: [
    teaches('learn_mend', 'Mending Hands', 0, 0, 'arcane_mend', 'Teaches Arcane Mend: a wound closed for good.'),
    talent('warm_light', 'Warm Light', 0, 1, steps(2, 5), (v) => `All your healing and warding is ${v}% stronger.`, (v) => [ability(HEALING, { might: pc(v) })]),
    talent('kindly_fire', 'Kindly Fire', 0, 2, steps(12, 3), (v) => `Your Firebolt, Arcane Blast and Rime Lance warm whoever nearby is hurt most, you included, for ${v}% of the damage they do.`, (v) => ['firebolt', 'arcane_blast', 'rime_lance'].map((of) => ({ t: 'also', of, effects: [{ t: 'kindle', share: pc(v), r: 24 }] }) as const)),

    talent('steady_flame', 'Steady Flame', 1, 0, steps(0.08, 3), (v) => `Arcane Mend takes ${v} sec less to cast.`, (v) => [ability(['arcane_mend'], { castMs: -Math.round(v * 1000) })], 'learn_mend'),
    teaches('learn_embers', 'Something for Later', 1, 1, 'banked_embers', 'Teaches Banked Embers: healing that goes on by itself.'),
    talent('calm_breath', 'Calm Breath', 1, 3, steps(0.3, 3), (v) => `You regain another ${v} Mana every second.`, (v) => [self({ regen: v })]),

    talent('bedside_manner', 'Bedside Manner', 2, 0, steps(6, 3), (v) => `Whoever is below 35% health is healed for ${v}% more.`, (v) => [{ t: 'vs', state: 'weak', share: pc(v), of: HEALING }]),
    talent('slow_coals', 'Slow Coals', 2, 1, steps(8, 3), (v) => `Banked Embers give ${v}% more.`, (v) => [aura(['banked_embers'], { might: pc(v) })], 'learn_embers'),
    talent('singed_fingers', 'Singed Fingers', 2, 2, steps(2, 3), (v) => `Firebolt, Arcane Blast and Rime Lance do ${v}% more damage.`, (v) => [ability(['firebolt', 'arcane_blast', 'rime_lance'], { might: pc(v) })], 'kindly_fire'),

    teaches('learn_hearthward', 'Four Walls', 3, 1, 'hearthward', 'Teaches Hearthward: blows that never arrive.'),
    talent('thrifty_hands', 'Thrifty Hands', 3, 2, steps(4, 3), (v) => `Healing and warding costs ${v}% less Mana.`, (v) => [ability(HEALING, { cost: -pc(v) })]),
    talent('wool_blanket', 'Wool Blanket', 3, 3, steps(2, 3), (v) => `Whoever you mend takes ${v}% less damage for 8 sec.`, (_v, rank) => [{ t: 'also', of: 'arcane_mend', effects: [{ t: 'aura', aura: 'wool_blanket', on: 'target' }] }, ...(rank > 1 ? [aura(['wool_blanket'], { taken: -pc(2 * (rank - 1)) })] : [])]),

    talent('second_helping', 'Second Helping', 4, 0, steps(1, 3), (v) => `Critical healing goes on for another 6 sec${v === 1 ? '' : v === 2 ? ', twice as warm' : ', three times as warm'}.`, (v) => [proc({ on: 'healCrit', chance: 1, then: [{ t: 'aura', aura: 'second_helping', on: 'target' }] }), ...(v > 1 ? [aura(['second_helping'], { might: v - 1 })] : [])]),
    talent('thick_walls', 'Thick Walls', 4, 1, steps(10, 2), (v) => `Hearthward swallows ${v}% more.`, (v) => [aura(['hearthward'], { might: pc(v) })], 'learn_hearthward'),
    teaches('learn_gather', 'Shift Up a Little', 4, 2, 'gather_round', 'Teaches Gather Round: enough for five.'),

    talent('small_mercies', 'Small Mercies', 5, 0, steps(2, 3), (v) => `Your healing is ${v}% more likely to be critical.`, (v) => [ability(HEALING, { crit: pc(v) })]),
    talent('quiet_house', 'Quiet House', 5, 1, steps(12, 2), (v) => `Nobody notices: what you do draws ${v}% less attention.`, (v) => [self({ threat: -pc(v) })]),
    talent('kettles_on', 'Kettle\'s On', 5, 2, steps(0.2, 2), (v) => `Gather Round takes ${v} sec less to cast and reaches ${v * 5} m further.`, (v) => [ability(['gather_round'], { castMs: -Math.round(v * 1000), radius: Math.round(v * 5) })], 'learn_gather'),

    talent('keeper', 'Keeper', 6, 0, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('open_door', 'Open Door', 6, 1, steps(1, 2), (v) => `Hearthward is ready ${v} sec sooner.`, (v) => [ability(['hearthward'], { cooldownMs: -v * 1000 })]),
    talent('nothing_wasted', 'Nothing Wasted', 6, 3, steps(6, 3), (v) => `${v}% of whatever you heal directly stays on the target as a ward for 10 sec.`, (v) => [proc({ on: 'heal', chance: 1, then: [{ t: 'ward', aura: 'nothing_wasted', share: pc(v) }] })]),

    teaches('learn_lantern', 'Somebody Has to Stay Up', 7, 2, 'last_lantern', 'Teaches The Last Lantern.', 'kettles_on'),
  ],
};

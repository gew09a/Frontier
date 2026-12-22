import { ability, aura, pc, pet, proc, self, stats, steps, talent, teaches } from '../kit.ts';
import type { TreeDef } from '../types.ts';

const KNIVES = ['long_knife', 'flense', 'knife_dance'] as const;

/** One arrow at a time, and each of them meant. */
export const DEADEYE: TreeDef = {
  id: 'deadeye', classId: 'ranger', name: 'Deadeye', role: 'damage',
  blurb: 'Far away, standing still, breathing out. One arrow at a time, and each of them meant.',
  talents: [
    talent('good_eye', 'Good Eye', 0, 1, steps(1, 5), (v) => `${v}% more chance to land a critical hit.`, (v) => [stats({ crit: pc(v) })]),
    talent('dry_string', 'Dry String', 0, 2, steps(2, 5), (v) => `Aimed Shot does ${v}% more damage.`, (v) => [ability(['aimed_shot'], { might: pc(v) })]),

    talent('long_arm', 'Long Arm', 1, 0, steps(2, 2), (v) => `Your shots carry ${v} m further.`, (v) => [ability(['quick_shot', 'aimed_shot', 'poison_arrow', 'volley', 'pinning_shot', 'rattling_shot', 'last_word', 'through'], { range: v })]),
    talent('bodkin_points', 'Bodkin Points', 1, 1, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('quick_nock', 'Quick Nock', 1, 2, steps(0.07, 3), (v) => `Aimed Shot is drawn ${v} sec faster.`, (v) => [ability(['aimed_shot'], { castMs: -Math.round(v * 1000) })], 'dry_string'),

    talent('patience', 'Patience', 2, 0, steps(0.4, 3), (v) => `You regain another ${v} Focus every second.`, (v) => [self({ regen: v })]),
    talent('easy_prey', 'Easy Prey', 2, 1, steps(1, 3), (v) => `You do ${v}% more damage to whatever is marked.`, (v) => [{ t: 'vs', state: 'marked', share: pc(v) }]),
    teaches('learn_last_word', 'And Another Thing', 2, 3, 'last_word', 'Teaches Last Word: for those who are nearly done.'),

    talent('mark_it_well', 'Mark It Well', 3, 1, steps(1, 2), (v) => `Marked prey takes another ${v}% more damage from everybody, and stays marked ${v * 5} sec longer.`, (v) => [aura(['marked'], { taken: pc(v), ms: v * 5000 })], 'easy_prey'),
    talent('heavy_draw', 'Heavy Draw', 3, 2, steps(6, 3), (v) => `Critical hits with Aimed Shot, Last Word and Through and Through do ${v}% more.`, (v) => [ability(['aimed_shot', 'last_word', 'through'], { critDamage: pc(v) })]),
    talent('aim_small', 'Aim Small', 3, 0, steps(5, 3), (v) => `Quick Shot has a ${v}% chance to show you a clear line: the next Aimed Shot is drawn twice as fast and costs half.`, (v) => [proc({ on: 'hit', of: ['quick_shot'], chance: pc(v), then: [{ t: 'aura', aura: 'clear_line', on: 'self' }] })]),

    talent('out_of_reach', 'Out of Reach', 4, 0, steps(1.5, 2), (v) => `Disengage is ready ${v} sec sooner.`, (v) => [ability(['disengage'], { cooldownMs: -v * 1000 })]),
    teaches('learn_held_breath', 'Between Two Heartbeats', 4, 2, 'held_breath', 'Teaches Held Breath: the shot that needs no time.', 'heavy_draw'),
    talent('full_quiver', 'Full Quiver', 4, 3, steps(10, 2), (v) => `You can hold ${v} more Focus.`, (v) => [self({ maxResource: v })]),

    talent('windage', 'Windage', 5, 0, steps(8, 2), (v) => `Volley does ${v}% more damage and covers another ${v / 16} m.`, (v) => [ability(['volley'], { might: pc(v), radius: v / 16 })]),
    talent('through_the_gap', 'Through the Gap', 5, 1, steps(1, 3), (v) => `Critical Aimed Shots find the gap: the target bleeds for 6 sec${v === 1 ? '' : v === 2 ? ', twice as much' : ', three times as much'}.`, (v) => [proc({ on: 'crit', of: ['aimed_shot', 'last_word', 'through'], chance: 1, then: [{ t: 'aura', aura: 'through_the_gap', on: 'target' }] }), ...(v > 1 ? [aura(['through_the_gap'], { might: v - 1 })] : [])]),
    talent('one_arrow_one_grave', 'One Arrow, One Grave', 5, 3, steps(15, 2), (v) => `A kill gives back ${v} Focus, and Last Word is ready again.`, (v) => [proc({ on: 'kill', chance: 1, then: [{ t: 'resource', amount: v }, { t: 'cooldown', of: ['last_word'] }] })]),

    talent('cull_the_herd', 'Cull the Herd', 6, 0, steps(2, 3), (v) => `You do ${v}% more damage to anything below 35% health.`, (v) => [{ t: 'vs', state: 'weak', share: pc(v) }]),
    talent('slow_heart', 'Slow Heart', 6, 2, steps(4, 2), (v) => `Held Breath is ready ${v} sec sooner.`, (v) => [ability(['held_breath'], { cooldownMs: -v * 1000 })]),
    talent('calm_hands', 'Calm Hands', 6, 3, steps(1, 3), (v) => `All your damage is ${v}% higher.`, (v) => [self({ done: pc(v) })]),

    teaches('learn_through', 'Two for One', 7, 1, 'through', 'Teaches Through and Through.', 'through_the_gap'),
  ],
};

/** A ranger who has run out of patience with distance: knives, poison, traps. */
export const BRIARFOOT: TreeDef = {
  id: 'briarfoot', classId: 'ranger', name: 'Briarfoot', role: 'damage',
  blurb: 'Knives, thorns, and things that grow in ditches. In, out, and gone before it hurts.',
  talents: [
    teaches('learn_long_knife', 'The Other End of the Bow', 0, 0, 'long_knife', 'Teaches Long Knife: for when it is too close to shoot.'),
    talent('bad_berries', 'Bad Berries', 0, 1, steps(4, 5), (v) => `Your poisons do ${v}% more damage.`, (v) => [aura(['poison_arrow', 'nettle_poison'], { might: pc(v) }), ability(['poison_arrow'], { might: pc(v / 2) })]),
    talent('nettle_skin', 'Nettle Skin', 0, 2, steps(2, 3), (v) => `You take ${v}% less physical damage.`, (v) => [self({ takenPhysical: -pc(v) })]),

    talent('close_work', 'Close Work', 1, 0, steps(3, 3), (v) => `Your knives do ${v}% more damage.`, (v) => [ability(KNIVES, { might: pc(v) })], 'learn_long_knife'),
    talent('trapper', 'Trapper', 1, 1, steps(3, 2), (v) => `Jaw Trap and Thornbed are ready ${v} sec sooner.`, (v) => [ability(['jaw_trap', 'thornbed'], { cooldownMs: -v * 1000 })]),
    talent('light_feet', 'Light Feet', 1, 2, steps(3, 3), (v) => `${v}% chance to step out of an ordinary attack altogether.`, (v) => [self({ dodge: pc(v) })]),

    teaches('learn_flense', 'Like Skinning, but Faster', 2, 0, 'flense', 'Teaches Flense: two cuts for the price of a deep breath.'),
    talent('sickly', 'Sickly', 2, 1, steps(1.5, 3), (v) => `You do ${v}% more damage to anything that is poisoned.`, (v) => [{ t: 'vs', state: 'poisoned', share: pc(v) }]),
    talent('slip_away', 'Slip the Collar', 2, 3, steps(2, 2), (v) => `Disengage is ready ${v} sec sooner.`, (v) => [ability(['disengage'], { cooldownMs: -v * 1000 })]),

    talent('festering', 'Festering', 3, 1, steps(1, 3), (v) => `Long Knife leaves nettle poison in the wound for 9 sec${v === 1 ? '' : v === 2 ? ', twice as strong' : ', three times as strong'}.`, (v) => [{ t: 'also', of: 'long_knife', effects: [{ t: 'aura', aura: 'nettle_poison', on: 'target' }] }, ...(v > 1 ? [aura(['nettle_poison'], { might: v - 1 })] : [])], 'sickly'),
    talent('barbs', 'Barbs', 3, 2, steps(10, 2), (v) => `Jaw Trap and Thornbed do ${v}% more damage.`, (v) => [ability(['jaw_trap', 'thornbed'], { might: pc(v) })]),
    talent('wiry', 'Wiry', 3, 3, steps(3, 3), (v) => `${v}% more health.`, (v) => [stats({ hp: pc(v) })]),

    talent('between_the_ribs', 'Between the Ribs', 4, 0, steps(3, 3), (v) => `Your knives are ${v}% more likely to land critical hits.`, (v) => [ability(KNIVES, { crit: pc(v) })], 'learn_flense'),
    teaches('learn_thornbed', 'Green Thumb', 4, 2, 'thornbed', 'Teaches Thornbed: ground nobody wants to stand on.', 'barbs'),
    talent('bitter_sap', 'Bitter Sap', 4, 3, [1], () => 'Pinning Shot is dipped in the same thing as Poison Arrow.', () => [{ t: 'also', of: 'pinning_shot', effects: [{ t: 'aura', aura: 'poison_arrow', on: 'target' }] }]),

    talent('rot', 'Rot', 5, 1, steps(6, 3), (v) => `Whenever your poison bites, there is a ${v}% chance that Long Knife is ready at once and you have 10 more Focus.`, (v) => [proc({ on: 'tick', of: ['poison_arrow', 'nettle_poison'], chance: pc(v), everyMs: 1000, then: [{ t: 'cooldown', of: ['long_knife'] }, { t: 'resource', amount: 10 }] })], 'festering'),
    talent('spare_bandage', 'Spare Bandage', 5, 3, steps(20, 2), (v) => `Field Dressing gives back ${v}% more and is ready ${v / 2} sec sooner.`, (v) => [aura(['field_dressing'], { might: pc(v) }), ability(['field_dressing'], { cooldownMs: -v * 500 })]),
    talent('ambush', 'Out of the Hedge', 5, 0, steps(6, 3), (v) => `Critical hits with your knives do ${v}% more.`, (v) => [ability(KNIVES, { critDamage: pc(v) })]),

    talent('both_hands', 'Both Hands', 6, 0, steps(1, 3), (v) => `All your damage is ${v}% higher.`, (v) => [self({ done: pc(v) })]),
    talent('overgrown', 'Overgrown', 6, 2, steps(0.5, 2), (v) => `Thornbed is ${v} m wider all round and lasts ${v * 2} sec longer.`, (v) => [ability(['thornbed'], { radius: v, fieldMs: v * 2000 })], 'learn_thornbed'),
    talent('never_there', 'Never There', 6, 3, steps(6, 2), (v) => `Whenever you step out of an attack you gain ${v} Focus.`, (v) => [proc({ on: 'dodge', chance: 1, then: [{ t: 'resource', amount: v }] })]),

    teaches('learn_knife_dance', 'No Room to Swing', 7, 1, 'knife_dance', 'Teaches Knife Dance.', 'rot'),
  ],
};

/** Not alone. */
export const PACKBOND: TreeDef = {
  id: 'packbond', classId: 'ranger', name: 'Packbond', role: 'damage',
  blurb: 'There are two of you. The other one has better teeth, and never asks where you are going.',
  talents: [
    teaches('learn_call_hound', 'A Dog\'s Loyalty', 0, 1, 'call_hound', 'Teaches Call the Hound. It has been following you for a week anyway.'),
    talent('good_dog', 'Good Dog', 0, 2, steps(4, 5), (v) => `The hound bites ${v}% harder.`, (v) => [pet({ damage: pc(v) })]),
    talent('shared_meals', 'Shared Meals', 0, 3, steps(2, 3), (v) => `${v}% more health.`, (v) => [stats({ hp: pc(v) })]),

    talent('trail_legs', 'Trail Legs', 1, 0, steps(3, 2), (v) => `You walk ${v}% faster.`, (v) => [self({ speed: pc(v) })]),
    talent('eager', 'Eager', 1, 1, steps(5, 3), (v) => `The hound bites ${v}% faster.`, (v) => [pet({ haste: pc(v) })], 'learn_call_hound'),
    talent('sharp_teeth', 'Sharp Teeth', 1, 2, steps(3, 3), (v) => `The hound is ${v}% more likely to land a critical bite.`, (v) => [pet({ crit: pc(v) })]),

    talent('one_scent', 'One Scent', 2, 0, steps(1, 3), (v) => `You and the hound do ${v}% more damage to whatever is marked.`, (v) => [{ t: 'vs', state: 'marked', share: pc(v) }]),
    teaches('learn_sic_em', 'The Only Word It Needs', 2, 1, 'sic_em', 'Teaches Sic \'Em.', 'eager'),
    talent('whistling_arrows', 'Whistling Arrows', 2, 2, steps(4, 3), (v) => `Quick Shot does ${v}% more damage.`, (v) => [ability(['quick_shot'], { might: pc(v) })]),

    talent('in_step', 'In Step', 3, 0, steps(3, 3), (v) => `Whenever the hound lands a critical bite you gain ${v} Focus.`, (v) => [proc({ on: 'petCrit', chance: 1, then: [{ t: 'resource', amount: v }] })]),
    talent('old_tricks', 'Old Tricks', 3, 1, steps(1, 2), (v) => `Sic 'Em is ready ${v} sec sooner.`, (v) => [ability(['sic_em'], { cooldownMs: -v * 1000 })], 'learn_sic_em'),
    talent('off_the_leash', 'Off the Leash', 3, 2, steps(6, 3), (v) => `Your critical hits set the hound off: it bites ${v}% faster for 6 sec.`, (v) => [proc({ on: 'crit', chance: 1, then: [{ t: 'aura', aura: 'riled', on: 'self' }] }), aura(['riled'], { petHaste: pc(v - 10) })]),

    talent('hold_on', 'Hold On', 4, 1, steps(15, 2), (v) => `Sic 'Em and the bite it leaves do ${v}% more damage.`, (v) => [ability(['sic_em'], { might: pc(v) })], 'old_tricks'),
    teaches('learn_worry_heels', 'By the Trouser Leg', 4, 2, 'worry_heels', 'Teaches Worry the Heels: it will not get far, nor hit hard.'),
    talent('warm_fur', 'Warm Fur', 4, 3, steps(1, 2), (v) => `Every so often a bite of the hound gives you ${v}% of your health back. Not more often than every 3 sec.`, (v) => [proc({ on: 'petHit', chance: 1, everyMs: 3000, then: [{ t: 'recover', share: pc(v) }] })]),

    talent('ringleader', 'Ringleader', 5, 0, steps(1, 3), (v) => `${v}% more Power, for both of you.`, (v) => [stats({ power: pc(v) })]),
    teaches('learn_both', 'Back to Back', 5, 1, 'both_of_us', 'Teaches Both of Us.'),
    talent('long_teeth', 'Long Teeth', 5, 2, steps(5, 2), (v) => `Whoever has the hound at their heels hits another ${v}% less hard, for ${v / 5} sec longer.`, (v) => [aura(['worried'], { done: -pc(v), ms: v * 200 })], 'learn_worry_heels'),

    talent('answering_howl', 'Answering Howl', 6, 1, steps(8, 2), (v) => `Both of Us is ready ${v} sec sooner.`, (v) => [ability(['both_of_us'], { cooldownMs: -v * 1000 })], 'learn_both'),
    talent('half_wild', 'Half Wild', 6, 2, steps(10, 3), (v) => `Critical bites of the hound do ${v}% more.`, (v) => [pet({ critDamage: pc(v) })]),
    talent('one_mind', 'One Mind', 6, 3, steps(1, 3), (v) => `You and the hound do ${v}% more damage.`, (v) => [self({ done: pc(v) }), pet({ damage: pc(v) })]),

    teaches('learn_old_pack', 'They Never Left', 7, 1, 'old_pack', 'Teaches The Old Pack.', 'answering_howl'),
  ],
};

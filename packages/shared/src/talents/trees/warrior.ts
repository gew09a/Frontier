import { ability, aura, pc, proc, self, stats, steps, talent, teaches } from '../kit.ts';
import type { TreeDef } from '../types.ts';

/** Stands there and is hit. Holds what others may not be bitten by; gives some of it back. */
export const BULWARK: TreeDef = {
  id: 'bulwark', classId: 'warrior', name: 'Bulwark', role: 'tank',
  blurb: 'Stand where the blows land, so that nobody else has to. Shield, stance, and a grudge.',
  talents: [
    talent('thick_skin', 'Thick Skin', 0, 1, steps(3, 5), (v) => `Your armor is worth ${v}% more.`, (v) => [stats({ armor: pc(v) })]),
    talent('shield_arm', 'Shield Arm', 0, 2, steps(2, 5), (v) => `${v}% chance to catch a physical blow on the shield. What you catch hurts 40% less.`, (v) => [self({ block: pc(v) })]),

    talent('loud_mouth', 'Loud Mouth', 1, 0, steps(1.5, 2), (v) => `Taunt is ready ${v} sec sooner, and Defensive Stance draws ${v * 20}% more attention.`, (v) => [ability(['taunt'], { cooldownMs: -v * 1000 }), aura(['defensive_stance'], { threat: v * 0.4 })]),
    talent('iron_ribs', 'Iron Ribs', 1, 1, steps(2, 5), (v) => `${v}% more health.`, (v) => [stats({ hp: pc(v) })]),
    talent('heavy_rim', 'Heavy Rim', 1, 2, steps(12, 3), (v) => `Shield Slam and Shield Bash hit ${v}% harder.`, (v) => [ability(['shield_slam', 'shield_bash'], { might: pc(v) })]),

    teaches('learn_brace', 'Behind the Door', 2, 1, 'brace', 'Teaches Brace: the shield swallows the next blows for you.', 'iron_ribs'),
    talent('short_answer', 'Short Answer', 2, 0, steps(1.5, 2), (v) => `Shield Bash is ready ${v} sec sooner, and its stun lasts ${v / 3} sec longer.`, (v) => [ability(['shield_bash'], { cooldownMs: -v * 1000 }), aura(['shield_bash_stun'], { ms: Math.round((v / 3) * 1000) })]),
    talent('settled_feet', 'Settled Feet', 2, 3, steps(1, 3), (v) => `Defensive Stance spares you another ${v}% of all damage.`, (v) => [aura(['defensive_stance'], { taken: -pc(v) })]),

    talent('long_memory', 'Long Memory', 3, 0, steps(8, 3), (v) => `Being hurt builds more Rage: ${v} more for a full bar of health.`, (v) => [self({ gainWhenHurt: v })]),
    talent('give_it_back', 'Give It Back', 3, 2, [35, 70], (v) => `When the shield catches a blow, there is a ${v}% chance that Shield Slam is ready at once. Not more often than every 4 sec.`, (v) => [proc({ on: 'block', chance: pc(v), everyMs: 4000, then: [{ t: 'cooldown', of: ['shield_slam'] }] })], 'heavy_rim'),
    talent('rough_edges', 'Rough Edges', 3, 3, [1], () => 'Shield Slam splits the target\'s plate as well.', () => [{ t: 'also', of: 'shield_slam', effects: [{ t: 'aura', aura: 'split_plate', on: 'target' }] }]),

    teaches('learn_no_one', 'Here, Not There', 4, 0, 'no_one_passes', 'Teaches No One Passes: everything around you has to go through you first.', 'long_memory'),
    talent('stubborn', 'Stubborn', 4, 1, steps(5, 3), (v) => `Below 35% health you take ${v}% less damage.`, (v) => [self({ takenWeak: -pc(v) })]),
    talent('elbow_room', 'Elbow Room', 4, 2, steps(12, 2), (v) => `Cleave hits ${v}% harder and draws ${v * 2}% more attention.`, (v) => [ability(['cleave'], { might: pc(v), threat: pc(v * 2) })]),

    talent('cracked_molars', 'Cracked Molars', 5, 0, steps(15, 2), (v) => `Grit Your Teeth is ready ${v} sec sooner.`, (v) => [ability(['grit'], { cooldownMs: -v * 1000 })]),
    talent('hard_lesson', 'Hard Lesson', 5, 2, steps(5, 3), (v) => `Defensive Stance costs you less: you deal ${v}% more damage in it.`, (v) => [aura(['defensive_stance'], { done: pc(v) })]),
    talent('what_does_not_break', 'What Does Not Break', 5, 1, steps(0.4, 3), (v) => `Every blow the shield catches gives back ${v}% of your health.`, (v) => [proc({ on: 'block', chance: 1, everyMs: 1000, then: [{ t: 'recover', share: pc(v) }] })], 'stubborn'),

    talent('unbowed', 'Unbowed', 6, 0, steps(4, 3), (v) => `Magic does ${v}% less to you.`, (v) => [self({ takenMagic: -pc(v) })]),
    talent('thicker_door', 'Thicker Door', 6, 1, steps(10, 3), (v) => `Brace swallows ${v}% more.`, (v) => [aura(['braced'], { might: pc(v) })]),
    talent('ringing_ears', 'Ringing Ears', 6, 2, steps(3, 3), (v) => `Whoever meets your Shield Slam hits ${v}% less hard for 8 sec.`, (_v, rank) => [{ t: 'also', of: 'shield_slam', effects: [{ t: 'aura', aura: 'ringing_ears', on: 'target' }] }, ...(rank > 1 ? [aura(['ringing_ears'], { done: -pc(3 * (rank - 1)) })] : [])]),

    teaches('learn_last_stone', 'The Wall Fell. You Did Not', 7, 2, 'last_stone', 'Teaches The Last Stone Standing.', 'ringing_ears'),
  ],
};

/** Opens things up and lets time do the rest. Comes into its own when the other is nearly dead. */
export const RED_HARVEST: TreeDef = {
  id: 'red_harvest', classId: 'warrior', name: 'Red Harvest', role: 'damage',
  blurb: 'One target, many wounds. What does not fall at once bleeds until it does.',
  talents: [
    talent('butchers_eye', 'Butcher\'s Eye', 0, 1, steps(1, 5), (v) => `${v}% more chance to land a critical hit.`, (v) => [stats({ crit: pc(v) })]),
    talent('deep_cuts', 'Deep Cuts', 0, 2, steps(1.5, 5), (v) => `Savage Strike and the wound it leaves do ${v}% more damage.`, (v) => [ability(['savage_strike'], { might: pc(v) })]),

    talent('follow_through', 'Follow Through', 1, 0, steps(2, 2), (v) => `Savage Strike builds ${v} more Rage.`, (v) => [{ t: 'also', of: 'savage_strike', effects: [{ t: 'resource', amount: v }] }]),
    talent('whetstone', 'Whetstone', 1, 1, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('wet_work', 'Wet Work', 1, 2, steps(5, 3), (v) => `Your wounds bleed ${v}% more.`, (v) => [aura(['deep_wound', 'gutted', 'open_vein'], { might: pc(v) })], 'deep_cuts'),

    talent('long_strides', 'Long Strides', 2, 0, steps(1, 2), (v) => `Headlong Rush is ready ${v} sec sooner and stuns ${v / 5} sec longer.`, (v) => [ability(['rush'], { cooldownMs: -v * 1000 }), aura(['bowled_over'], { ms: v * 200 })]),
    talent('the_smell_of_it', 'The Smell of It', 2, 1, steps(1, 3), (v) => `You do ${v}% more damage to anything that bleeds.`, (v) => [{ t: 'vs', state: 'bleeding', share: pc(v) }]),
    teaches('learn_gut', 'Below the Ribs', 2, 2, 'gut', 'Teaches Gut: a wound that will not close.'),

    talent('practised_hand', 'Practised Hand', 3, 0, steps(5, 2), (v) => `Cleave, Gut and Put Down cost ${v}% less Rage.`, (v) => [ability(['cleave', 'gut', 'put_down'], { cost: -pc(v) })]),
    talent('open_vein', 'Open Vein', 3, 1, steps(1, 3), (v) => `Critical hits with your abilities open another vein: ${v === 1 ? 'a small wound' : v === 2 ? 'twice the wound' : 'three times the wound'}, bleeding for 6 sec.`, (v) => [proc({ on: 'crit', chance: 1, then: [{ t: 'aura', aura: 'open_vein', on: 'target' }] }), ...(v > 1 ? [aura(['open_vein'], { might: v - 1 })] : [])], 'the_smell_of_it'),
    talent('no_kindness', 'No Kindness', 3, 3, steps(6, 2), (v) => `Put Down is ${v}% more likely to be a critical hit.`, (v) => [ability(['put_down'], { crit: pc(v) })]),

    talent('last_breath', 'Last Breath', 4, 1, steps(1.5, 3), (v) => `You do ${v}% more damage to anything below 35% health.`, (v) => [{ t: 'vs', state: 'weak', share: pc(v) }]),
    teaches('learn_harvest', 'Scythe Work', 4, 2, 'harvest', 'Teaches Bring In the Harvest: all your wounds at once.', 'learn_gut'),
    talent('no_hurry', 'No Hurry at All', 4, 3, steps(0.3, 2), (v) => `Savage Strike is ready ${v} sec sooner.`, (v) => [ability(['savage_strike'], { cooldownMs: -v * 1000 })]),

    talent('red_mist', 'Red Mist', 5, 1, steps(3, 3), (v) => `Whenever one of your wounds bleeds, there is a ${v}% chance that Savage Strike is ready at once.`, (v) => [proc({ on: 'tick', of: ['deep_wound', 'gutted', 'open_vein'], chance: pc(v), everyMs: 1000, then: [{ t: 'cooldown', of: ['savage_strike'] }] })], 'last_breath'),
    talent('waste_nothing', 'Waste Nothing', 5, 2, steps(1.5, 2), (v) => `Bring In the Harvest is ready ${v} sec sooner and costs nothing.`, (v) => [ability(['harvest'], { cooldownMs: -v * 1000, cost: -1 })], 'learn_harvest'),
    talent('heavy_hand', 'Heavy Hand', 5, 3, steps(5, 3), (v) => `Critical hits with Savage Strike, Gut and Put Down do ${v}% more.`, (v) => [ability(['savage_strike', 'gut', 'put_down'], { critDamage: pc(v) })]),

    talent('nowhere_to_go', 'Nowhere to Go', 6, 0, steps(15, 2), (v) => `Gut doubles them over: the target walks ${v + 15}% slower for 6 sec.`, (_v, rank) => [{ t: 'also', of: 'gut', effects: [{ t: 'aura', aura: 'gut_wound', on: 'target' }] }, ...(rank > 1 ? [aura(['gut_wound'], { speed: -0.15 })] : [])]),
    talent('butchers_bill', 'The Butcher\'s Bill', 6, 2, steps(4, 3), (v) => `Whatever you kill pays for it: ${v}% of your health back.`, (v) => [proc({ on: 'kill', chance: 1, then: [{ t: 'recover', share: pc(v) }] })]),
    talent('bad_blood', 'Bad Blood', 6, 3, steps(3, 2), (v) => `Gut bleeds ${v} sec longer.`, (v) => [aura(['gutted'], { ms: v * 1000 })]),

    teaches('learn_red_work', 'Red to the Elbows', 7, 1, 'red_work', 'Teaches Red Work.', 'red_mist'),
  ],
};

/** Fast, loud, in the middle of too many of them. Rage is not a cost but a weather. */
export const STORMBLOOD: TreeDef = {
  id: 'stormblood', classId: 'warrior', name: 'Stormblood', role: 'damage',
  blurb: 'The more of them the better. Swing first, swing often, and do not stop to count.',
  talents: [
    talent('quick_hands', 'Quick Hands', 0, 1, steps(2, 5), (v) => `Your weapon swings ${v}% faster.`, (v) => [self({ autoHaste: pc(v) })]),
    talent('broad_shoulders', 'Broad Shoulders', 0, 2, steps(1.5, 5), (v) => `Cleave and Reaping Wheel do ${v}% more damage.`, (v) => [ability(['cleave', 'reaping_wheel'], { might: pc(v) })]),

    talent('foul_temper', 'Foul Temper', 1, 0, steps(0.5, 3), (v) => `Each hit with your weapon builds ${v} more Rage.`, (v) => [self({ autoGain: v })]),
    talent('farmhands_arms', 'Farmhand\'s Arms', 1, 1, steps(1, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })]),
    talent('too_angry_to_die', 'Too Angry to Die', 1, 2, steps(4, 2), (v) => `Cleave and Reaping Wheel give you back ${v}% of the damage they do as health.`, (v) => [{ t: 'also', of: 'cleave', effects: [{ t: 'leech', share: pc(v) }] }, { t: 'also', of: 'reaping_wheel', effects: [{ t: 'leech', share: pc(v) }] }], 'broad_shoulders'),

    talent('contagious', 'Contagious', 2, 0, steps(8, 2), (v) => `Rouse is ready ${v} sec sooner and gives another ${v / 8}% damage.`, (v) => [ability(['rouse'], { cooldownMs: -v * 1000 }), aura(['roused'], { done: pc(v / 8) })]),
    teaches('learn_hail', 'Again and Again', 2, 1, 'hail', 'Teaches Hail of Blows: four hits before they have counted to one.'),
    talent('in_the_rhythm', 'In the Rhythm', 2, 2, steps(4, 3), (v) => `Each hit with your weapon has a ${v}% chance to make your next Cleave cost nothing and do 20% more damage.`, (v) => [proc({ on: 'auto', chance: pc(v), then: [{ t: 'aura', aura: 'rhythm', on: 'self' }] })]),

    talent('red_fist', 'Red Fist', 3, 0, steps(4, 3), (v) => `After a critical hit your weapon swings ${v}% faster for 8 sec.`, (v) => [proc({ on: 'crit', chance: 1, then: [{ t: 'aura', aura: 'red_fist', on: 'self' }] }), ...(v > 4 ? [aura(['red_fist'], { haste: pc(v - 4) })] : [])]),
    talent('weight_behind_it', 'Weight Behind It', 3, 3, steps(4, 3), (v) => `Your weapon itself hits ${v}% harder.`, (v) => [self({ autoDamage: pc(v) })]),
    talent('crowd_work', 'Crowd Work', 3, 2, steps(0.4, 2), (v) => `Cleave and Reaping Wheel reach ${v} m further.`, (v) => [ability(['cleave', 'reaping_wheel'], { radius: v })]),

    teaches('learn_blood_up', 'The Sound in the Ears', 4, 0, 'blood_up', 'Teaches Blood Up.', 'red_fist'),
    talent('one_more', 'One More', 4, 1, [1, 2], (v) => `Hail of Blows hits ${v === 1 ? 'once' : 'twice'} more.`, (v) => [ability(['hail'], { times: v })], 'learn_hail'),
    talent('keep_turning', 'Keep Turning', 4, 2, steps(1, 2), (v) => `Reaping Wheel is ready ${v} sec sooner.`, (v) => [ability(['reaping_wheel'], { cooldownMs: -v * 1000 })]),

    talent('thunder_in_the_arms', 'Thunder in the Arms', 5, 1, steps(5, 3), (v) => `Hail of Blows is ${v}% more likely to land critical hits.`, (v) => [ability(['hail'], { crit: pc(v) })], 'one_more'),
    talent('never_tired', 'Never Tired', 5, 2, steps(10, 2), (v) => `You can hold ${v} more Rage.`, (v) => [self({ maxResource: v })]),
    talent('on_to_the_next', 'On to the Next', 5, 3, steps(15, 2), (v) => `After a kill you run ${v}% faster for 5 sec and have 10 more Rage.`, (v) => [proc({ on: 'kill', chance: 1, then: [{ t: 'aura', aura: 'next_one', on: 'self' }, { t: 'resource', amount: 10 }] }), ...(v > 15 ? [aura(['next_one'], { speed: pc(v - 15) })] : [])]),

    talent('storm_inside', 'The Storm Inside', 6, 0, steps(2, 3), (v) => `Blood Up lasts ${v} sec longer.`, (v) => [aura(['blood_up'], { ms: v * 1000 })], 'learn_blood_up'),
    talent('ox', 'Ox', 6, 3, steps(3, 3), (v) => `${v}% more health.`, (v) => [stats({ hp: pc(v) })]),
    talent('every_blow_counts', 'Every Blow Counts', 6, 2, steps(1, 3), (v) => `All your damage is ${v}% higher.`, (v) => [self({ done: pc(v) })]),

    teaches('learn_eye', 'It Was Quiet for a Moment', 7, 1, 'eye_of_storm', 'Teaches Eye of the Storm.', 'thunder_in_the_arms'),
  ],
};

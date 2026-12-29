import { HOST_SOUNDS } from './host.ts';
import { AT_HOME, ENEMIES, THINGS, type AbilityDef, type School, type ThingId } from '@frontier/shared';
import { ABBEY_SOUNDS } from './abbey.ts';
import { MILL_SOUNDS } from './sunken_mill.ts';
import { GALE_SOUNDS } from './stormglass_light.ts';
import type { SoundName } from './bank.ts';
import { BEAST_VOICES, type Voice } from './beasts.ts';
import { MONSTER_VOICES } from './bestiary.ts';

/** What each ability sounds like. Same beats as the effect table: release, swing, contact, hit, land. */
export interface AbilitySound {
  /** Looped while casting; level and pitch follow the bar. */
  castLoop?: SoundName;
  /** Played once, stretched so it ends with the bar. */
  castOnce?: SoundName;
  release?: SoundName;
  /** Second layer on release, delayed (seconds). */
  after?: readonly [SoundName, number];
  swing?: SoundName;
  /** At the attacker, with the first damage. */
  contact?: SoundName;
  hit?: SoundName;
  /** Also let the victim's own material be heard under `hit`. */
  material?: boolean;
  /** When its telegraph ends. */
  land?: SoundName;
  /** Heard on the way down, this long before it lands (ms). */
  incoming?: readonly [SoundName, number];
}

export const ABILITY_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  ...HOST_SOUNDS, ...(AT_HOME ? {} : { h_quarrel: { castOnce: 'swing_light', release: 'swing_light', hit: 'rock_hit' } satisfies AbilitySound }),
  // Weapons of the second world, and its spell of many voices.
  use_speaking_circle: { castLoop: 'heal_cast' }, chorus_word: { release: 'arcane_release' }, chorus_last: { release: 'meteor_hit' }, drum_burst: { release: 'slam' },
  cold_needles: { release: 'arcane_release', hit: 'ice_hit' }, slow_moon: { release: 'arcane_release', hit: 'ice_hit' }, crank_bolt: { castOnce: 'bow_draw', release: 'bow_heavy', hit: 'arrow_heavy', material: true }, through_the_lot: { castOnce: 'bow_draw', swing: 'through_shot', hit: 'arrow_heavy', material: true },
  hook_and_haul: { swing: 'swing_huge', contact: 'deflect', material: true }, maul_crush: { release: 'swing_heavy', swing: 'swing_huge', contact: 'slam', material: true }, maul_hurl: { release: 'swing_huge', hit: 'boulder_hit' }, fell: { release: 'swing_heavy', swing: 'swing_huge', contact: 'slam', material: true },
  ...ABBEY_SOUNDS,
  ...MILL_SOUNDS,
  ...GALE_SOUNDS,
  savage_strike: { swing: 'swing_heavy', contact: 'tear', material: true },
  shield_slam: { swing: 'swing_heavy', contact: 'shield_slam', material: true },
  cleave: { swing: 'swing_huge', material: true },
  shield_bash: { swing: 'swing_light', contact: 'shield_bash' },
  taunt: { release: 'taunt' },
  defensive_stance: {},
  firebolt: { castLoop: 'fire_cast', release: 'fire_release', hit: 'fire_hit' },
  arcane_blast: { release: 'arcane_release', hit: 'arcane_hit', incoming: ['arcane_suck', 115] },
  frost_nova: { swing: 'ice_nova', after: ['ice_shatter', 0.66], hit: 'ice_hit' },
  arcane_mend: { castLoop: 'heal_cast' },
  blink: { release: 'blink' },
  meteor: { castLoop: 'fire_cast', release: 'fire_release', incoming: ['meteor_air', 580], land: 'meteor_hit', hit: 'fire_hit' },
  quick_shot: { release: 'bow_loose', hit: 'arrow_hit' },
  aimed_shot: { castOnce: 'bow_draw', release: 'bow_heavy', hit: 'arrow_heavy' },
  poison_arrow: { release: 'bow_loose', hit: 'poison_hit' },
  volley: { release: 'bow_volley', after: ['volley_rain', 0.12], hit: 'arrow_hit' },
  disengage: { release: 'dash' },
  // Later lessons and talents.
  rush: { release: 'charge', contact: 'hit_heavy', material: true },
  rouse: { release: 'war_cry' }, split_plate: { swing: 'swing_heavy', contact: 'shield_bash', material: true },
  put_down: { swing: 'swing_huge', contact: 'rip', material: true }, grit: { release: 'brace' }, hobble: { swing: 'swing_light', contact: 'tear' }, reaping_wheel: { swing: 'swing_huge', material: true },
  brace: { release: 'brace' }, no_one_passes: { release: 'taunt', after: ['slam', 0.02] }, last_stone: { release: 'stone_rise' },
  gut: { swing: 'swing_light', contact: 'tear', material: true }, harvest: { swing: 'swing_huge', contact: 'rip' }, red_work: { release: 'war_cry' },
  hail: { swing: 'swing_light', material: true }, blood_up: { release: 'war_cry' }, eye_of_storm: { release: 'swing_huge', material: true },
  hush: { release: 'hush' }, rime_lance: { castLoop: 'shadow_cast', release: 'arcane_release', hit: 'ice_hit' }, ember_brand: { release: 'fire_release', hit: 'fire_hit' },
  glass_ward: { release: 'ward_up' }, clear_mind: { release: 'clear_mind' }, hoarfrost: { release: 'arcane_release', hit: 'ice_hit' }, lull: { castLoop: 'heal_cast', release: 'lullaby' },
  flashfire: { swing: 'flame_breath' }, stoke: { release: 'stoke' }, pyre: { release: 'fire_release', hit: 'dot_tick' },
  splinters: { release: 'arcane_release', hit: 'arcane_tap_hit' }, stillness: { release: 'arcane_release', hit: 'freeze' }, hollow_star: { release: 'arcane_release', hit: 'dot_tick' },
  mount_up: { release: 'horse_snort' }, banked_embers: { release: 'renew' }, hearthward: { release: 'ward_up' }, gather_round: { castLoop: 'heal_cast', release: 'renew' }, last_lantern: { release: 'lantern' },
  pinning_shot: { release: 'bow_loose', hit: 'arrow_heavy' }, rattling_shot: { release: 'bow_loose', hit: 'deflect' }, mark_prey: { release: 'call_dog' }, jaw_trap: { release: 'trap_set', hit: 'trap_snap', material: true },
  field_dressing: { release: 'goods_take' }, smoke_pot: { release: 'smoke' }, last_word: { release: 'bow_heavy', hit: 'arrow_heavy' }, held_breath: { release: 'breath_in' }, through: { castOnce: 'bow_draw', swing: 'through_shot', hit: 'arrow_heavy' },
  long_knife: { swing: 'knife', material: true }, flense: { swing: 'knife', hit: 'tear' }, thornbed: { release: 'swing_light', hit: 'dot_tick' }, knife_dance: { swing: 'whirl', material: true },
  call_hound: { release: 'call_dog', after: ['hound', 0.5] }, sic_em: { release: 'call_dog', hit: 'bite', material: true }, worry_heels: { release: 'call_dog', after: ['hound', 0.35] }, both_of_us: { release: 'call_dog', after: ['hound', 0.35] }, old_pack: { release: 'pale_hounds' },
  e_lunge: { release: 'lunge', swing: 'swing_light', material: true },
  e_ash_bolt: { castLoop: 'shadow_cast', release: 'shadow_release', hit: 'shadow_hit' },
  e_ground_slam: { land: 'slam' },
  e_hurl_rock: { land: 'boulder_hit', incoming: ['boulder_air', 460] },
  e_sweeping_blade: { land: 'blade_sweep' },
  e_cinderfall: { land: 'meteor_hit', incoming: ['meteor_air', 560] },
  e_dread_bolt: { castOnce: 'dread_charge', release: 'dread_release', hit: 'dread_hit' },
  e_call_cinders: { release: 'summon' },

  // Briarvale. Wind-ups are throats, not magic, wherever a throat is doing the work.
  e_boar_charge: { castOnce: 'hoof_scrape', release: 'charge', hit: 'hit_heavy' },
  e_hamstring: { swing: 'bite', hit: 'tear' },
  e_pounce: { release: 'pounce', land: 'pounce_land' },
  e_call_pack: { castOnce: 'howl', release: 'howl_answer' },
  // The same call from people (shared dungeons/calls.ts): each lasts as long as there is time to stop it, and breaks off when it is stopped.
  e_shout: { castOnce: 'man_calls' }, e_whistle: { castOnce: 'whistle' }, e_horn: { castOnce: 'horn_call' }, e_ring_alarm: { castOnce: 'alarm_bell' },
  e_maul_swipe: { castOnce: 'bear_wind', land: 'maul' },
  e_bog_leap: { release: 'splash_leap', hit: 'splat' },
  e_brine_bolt: { castLoop: 'brine_cast', release: 'brine_release', hit: 'brine_hit' },
  e_geyser: { castLoop: 'brine_cast', land: 'geyser' },
  e_mudwave: { castOnce: 'mud_gather', land: 'mudwave' },
  e_candle_flick: { swing: 'swing_light', hit: 'wax_hit' },
  e_rock_toss: { release: 'swing_light', hit: 'rock_hit' },
  e_toss_keg: { castLoop: 'fuse', land: 'keg_blast', incoming: ['fuse_air', 460] },
  e_keg_rain: { castLoop: 'fuse', land: 'keg_blast', incoming: ['fuse_air', 460] },
  e_venom_bite: { swing: 'bite', hit: 'venom_hit' },
  e_web_shot: { castOnce: 'web_spin', release: 'web_shot', hit: 'web_hit' },
  e_venom_spray: { castOnce: 'spider_rear', land: 'venom_spray' },
  e_call_brood: { castOnce: 'spider_rear', release: 'brood' },
  e_dirty_cut: { swing: 'swing_light', hit: 'tear' },
  e_loose: { castOnce: 'bow_draw', release: 'bow_loose', hit: 'arrow_hit' },
  e_piercing_shot: { castOnce: 'bow_draw', land: 'pierce' },
  e_sabre_rush: { castOnce: 'sabre_draw', land: 'sabre_rush' },
  e_call_sashes: { release: 'whistle' },
  e_call_levy: { release: 'whistle' },
  e_exact_change: { release: 'swing_light', land: 'rock_hit' },
  e_bone_cleave: { castOnce: 'bone_creak', land: 'bone_cleave' },
  e_grave_bolt: { castLoop: 'grave_cast', release: 'grave_release', hit: 'grave_hit' },
  e_grave_grasp: { castLoop: 'grave_cast', land: 'grasp' },
  e_kings_ring: { castOnce: 'king_charge', land: 'thorns' },
  e_call_dead: { castOnce: 'bark_king', release: 'call_dead' },
};

const SCHOOL_HIT: Readonly<Record<School, SoundName | null>> = { physical: null, fire: 'fire_hit', frost: 'ice_hit', arcane: 'arcane_tap_hit', nature: 'poison_hit', holy: 'renew', shadow: 'shadow_hit' };
export const schoolHit = (s: School): SoundName | null => SCHOOL_HIT[s];

/** New abilities get a voice from their school and tier until someone gives them their own. */
export function soundsFor(abil: string | null, def: AbilityDef | null): AbilitySound {
  if (abil === null || !def) return NONE;
  const own = ABILITY_SOUNDS[abil] ?? ABILITY_SOUNDS[(def as { like?: string }).like ?? ''];
  if (own) return own;
  const magic = def.school !== 'physical', hit = schoolHit(def.school);
  if (!magic) return def.projectileSpeed > 0 ? ABILITY_SOUNDS.quick_shot! : GENERIC_SWING;
  const release: SoundName = def.school === 'fire' ? 'fire_release' : def.school === 'shadow' ? 'shadow_release' : 'arcane_release';
  return { ...(def.castMs > 0 ? { castLoop: def.school === 'fire' ? 'fire_cast' : def.school === 'holy' ? 'heal_cast' : 'shadow_cast' } as const : {}), release, ...(hit ? { hit } : {}), ...('telegraph' in def ? { land: 'meteor_hit' } as const : {}) };
}
const NONE: AbilitySound = {};
const GENERIC_SWING: AbilitySound = { swing: 'swing_heavy', material: true, land: 'slam' };

const flesh = (bark: SoundName, death: SoundName, swing: SoundName = 'swing_light', step?: SoundName): Voice => ({ hit: 'hit_flesh', bark, death, swing, ...(step ? { step } : {}) });
const BODIES: Readonly<Record<string, Voice>> = {
  hound: flesh('hound', 'death_beast', 'bite', 'step_paw'), hound_pale: flesh('hound', 'death_beast', 'bite', 'step_paw'),
  ...MONSTER_VOICES,
  ...BEAST_VOICES,
  warrior: { hit: 'hit_armor', bark: null, death: 'death_enemy', swing: 'swing_light' },
  skirmisher: flesh('bark_skirmisher', 'death_enemy'), cultist: flesh('bark_cultist', 'death_enemy'),
  brute: { hit: 'hit_stone', bark: 'bark_brute', death: 'death_big', swing: 'swing_heavy' }, worldboss: { hit: 'hit_stone', bark: 'bark_brute', death: 'death_big', swing: 'swing_huge' }, cinderling: { hit: 'hit_stone', bark: 'bark_cinder', death: 'death_enemy', swing: 'swing_light' },
  champion: { hit: 'hit_armor', bark: 'bark_champion', death: 'death_big', swing: 'swing_heavy' }, commander: { hit: 'hit_armor', bark: 'bark_champion', death: 'death_big', swing: 'swing_heavy' },
  boar: flesh('bark_boar', 'death_beast', 'swing_light', 'step_paw'), wolf: flesh('bark_wolf', 'death_beast', 'bite', 'step_paw'), greymaw: flesh('bark_wolf', 'death_big', 'bite', 'step_paw'), bear: flesh('bark_bear', 'death_big', 'swing_heavy'),
  bogling: flesh('bark_bogling', 'death_frog', 'swing_light', 'step_wet'), bogling_caller: flesh('bark_bogling', 'death_frog', 'swing_light', 'step_wet'), mudwallow: flesh('bark_mudwallow', 'death_big', 'swing_huge'),
  burrowkin: flesh('bark_burrowkin', 'death_small'), fusetosser: flesh('bark_burrowkin', 'death_small'), tallowick: flesh('bark_tallowick', 'death_big', 'swing_heavy'),
  spinner: flesh('bark_spider', 'death_spider', 'bite', 'step_skitter'), spiderling: flesh('bark_spider', 'death_spider', 'bite', 'step_skitter'), silkmother: flesh('bark_silkmother', 'death_big', 'bite', 'step_skitter'),
  guard: flesh('bark_bandit', 'death_enemy'), cutthroat: flesh('bark_bandit', 'death_enemy'), poacher: flesh('bark_bandit', 'death_enemy'), rusk: flesh('bark_rusk', 'death_big', 'swing_heavy'),
  // Bones knock like slate; the guard and the king wear plate over nothing.
  skeleton: { hit: 'hit_slate', bark: 'bark_skeleton', death: 'death_bones', swing: 'swing_heavy', step: 'step_bone' }, wight: { hit: 'hit_slate', bark: 'bark_wight', death: 'death_bones', swing: 'swing_light', step: 'step_bone' },
  barrow_guard: { hit: 'hit_armor', bark: 'bark_skeleton', death: 'death_big', swing: 'swing_huge' }, hollow_king: { hit: 'hit_armor', bark: 'bark_king', death: 'death_king', swing: 'swing_huge' },
};
const ANYBODY: Voice = { hit: 'hit_flesh', bark: null, death: 'death_enemy', swing: 'swing_light' };
/** By its own name, or by the body it borrows (EnemyDef.body), so that content may add enemies without coming here. */
const bodyOf = (def: string): Voice => BODIES[def] ?? BODIES[(ENEMIES as Readonly<Record<string, { body?: string }>>)[def]?.body ?? ''] ?? ANYBODY;
/** What a body is made of. */
export const material = (def: string): SoundName => bodyOf(def).hit;
/** Townsfolk keep quiet. The same body as somebody's enemy shouts. */
export const barkOf = (def: string): SoundName | null => bodyOf(def).bark ?? (def in ENEMIES ? 'bark_bandit' : null);
export const deathOf = (def: string): SoundName => bodyOf(def).death;
/** Basic attacks: the passing blade, or the jaw. */
export const autoSwing = (def: string): SoundName => bodyOf(def).swing;
/** Null: whatever is underfoot decides. */
export const stepOf = (def: string): SoundName | null => bodyOf(def).step ?? null;
/** Bodies whose bark has to come from a bigger, or a smaller, chest than the one it was made for. */
export const pitchOf = (def: string): number => (def === 'greymaw' ? 0.78 : def === 'spiderling' ? 1.35 : def === 'bogling_caller' ? 1.12 : def === 'barrow_guard' ? 0.7 : def === 'fusetosser' ? 1.12 : def === 'poacher' ? 1.08 : bodyOf(def).pitch ?? 1);
/** What is heard of it when a blow lands, now and then; and with every beat of its wings. */
export const painOf = (def: string): SoundName | null => bodyOf(def).pain ?? null;
export const wingOf = (def: string): SoundName | null => bodyOf(def).wing ?? null;

/** What is heard when an aura comes or goes, beyond the ability that brought it. */
export const AURA_SOUNDS: Readonly<Record<string, { on?: SoundName; off?: SoundName }>> = {
  // Off the battlefields of the second world, and nowhere else.
  ...(AT_HOME ? {} : { arms_brutes_maul: { on: 'crate', off: 'boulder_hit' }, mark_candle: { on: 'hot_tick', off: 'ward_break' }, mark_unseen: { on: 'smoke' } } as const),
  defensive_stance: { on: 'stance' }, glass_ward: { off: 'ward_break' }, hearthward: { off: 'ward_break' }, stillness: { off: 'ice_shatter' }, lulled: { on: 'lullaby' },
};
/** What lies on the ground: when it is put there, and when it ends. */
export const FIELD_SOUNDS: Readonly<Record<string, { on: SoundName; off?: SoundName; loop?: SoundName }>> = {
  ...(AT_HOME ? {} : { slow_moon: { on: 'star_open', off: 'ice_shatter' }, mark_ice: { on: 'frost_fall', off: 'ice_shatter' }, mark_silence: { on: 'star_close' } } as const),
  hoarfrost: { on: 'frost_fall', off: 'ice_shatter' }, pyre: { on: 'meteor_hit', loop: 'fire_cast' }, hollow_star: { on: 'star_open', off: 'star_close' },
  last_lantern: { on: 'hot_tick', loop: 'heal_cast' }, jaw_trap: { on: 'trap_set' }, thornbed: { on: 'grow' },
};

/** Something a tale asked for, done with. */
const THING_SOUNDS: Readonly<Record<string, SoundName>> = {
  seed_sack: 'goods_take', carters_coat: 'crate', supper_pot: 'far_bell', heavy_net: 'splat', damp_bracken: 'petal', pay_bag: 'goods_take', lost_hen: 'hen', wolf_snare: 'snare', fishing_net: 'splat', powder_keg: 'douse', moonpetal: 'petal', egg_sac: 'eggs_burn', stolen_crate: 'crate', restless_grave: 'grave_rest',
  supply_crate: 'crate', sheep: 'goods_take', march_cow: 'goods_take', march_cow_green: 'goods_take', tally_post: 'crate', quest_board: 'goods_take',
};
/** By its own name, or by what it looks like. */
export const thingSound = (id: ThingId): SoundName => THING_SOUNDS[id] ?? THING_SOUNDS[THINGS[id]?.look ?? ''] ?? 'goods_take';

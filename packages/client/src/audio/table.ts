import type { AbilityDef, School } from '@frontier/shared';
import type { SoundName } from './bank.ts';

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
  shield_slam: { swing: 'swing_heavy', contact: 'shield_slam', material: true },
  cleave: { swing: 'swing_huge', material: true },
  shield_bash: { swing: 'swing_light', contact: 'shield_bash' },
  taunt: { release: 'taunt' },
  defensive_stance: {},
  firebolt: { castLoop: 'fire_cast', release: 'fire_release', hit: 'fire_hit' },
  arcane_blast: { release: 'arcane_release', hit: 'arcane_hit', incoming: ['arcane_suck', 115] },
  frost_nova: { swing: 'ice_nova', after: ['ice_shatter', 0.66], hit: 'ice_hit' },
  arcane_mend: { castLoop: 'heal_cast' },
  renewing_light: {},
  group_mend: { castLoop: 'heal_cast', contact: 'heal_group' },
  quick_shot: { release: 'bow_loose', hit: 'arrow_hit' },
  aimed_shot: { castOnce: 'bow_draw', release: 'bow_heavy', hit: 'arrow_heavy' },
  poison_arrow: { release: 'bow_loose', hit: 'poison_hit' },
  volley: { release: 'bow_volley', after: ['volley_rain', 0.12], hit: 'arrow_hit' },
  disengage: { release: 'dash' },
  e_lunge: { release: 'lunge', swing: 'swing_light', material: true },
  e_ash_bolt: { castLoop: 'shadow_cast', release: 'shadow_release', hit: 'shadow_hit' },
  e_ground_slam: { land: 'slam' },
  e_hurl_rock: { land: 'boulder_hit', incoming: ['boulder_air', 460] },
  e_sweeping_blade: { land: 'blade_sweep' },
  e_cinderfall: { land: 'meteor_hit', incoming: ['meteor_air', 560] },
  e_dread_bolt: { castOnce: 'dread_charge', release: 'dread_release', hit: 'dread_hit' },
  e_call_cinders: { release: 'summon' },
};

const SCHOOL_HIT: Readonly<Record<School, SoundName | null>> = { physical: null, fire: 'fire_hit', frost: 'ice_hit', arcane: 'arcane_tap_hit', nature: 'poison_hit', holy: 'renew', shadow: 'shadow_hit' };
export const schoolHit = (s: School): SoundName | null => SCHOOL_HIT[s];

/** New abilities get a voice from their school and tier until someone gives them their own. */
export function soundsFor(abil: string | null, def: AbilityDef | null): AbilitySound {
  if (abil === null || !def) return NONE;
  const own = ABILITY_SOUNDS[abil];
  if (own) return own;
  const magic = def.school !== 'physical', hit = schoolHit(def.school);
  if (!magic) return def.projectileSpeed > 0 ? ABILITY_SOUNDS.quick_shot! : GENERIC_SWING;
  const release: SoundName = def.school === 'fire' ? 'fire_release' : def.school === 'shadow' ? 'shadow_release' : 'arcane_release';
  return { ...(def.castMs > 0 ? { castLoop: def.school === 'fire' ? 'fire_cast' : def.school === 'holy' ? 'heal_cast' : 'shadow_cast' } as const : {}), release, ...(hit ? { hit } : {}), ...('telegraph' in def ? { land: 'meteor_hit' } as const : {}) };
}
const NONE: AbilitySound = {};
const GENERIC_SWING: AbilitySound = { swing: 'swing_heavy', material: true, land: 'slam' };

/** What a body is made of. */
export function material(def: string): SoundName {
  switch (def) {
    case 'warrior': case 'champion': case 'commander': return 'hit_armor';
    case 'brute': case 'worldboss': case 'cinderling': return 'hit_stone';
    default: return 'hit_flesh';
  }
}
export const barkOf = (def: string): SoundName | null => {
  switch (def) {
    case 'skirmisher': return 'bark_skirmisher';
    case 'cultist': return 'bark_cultist';
    case 'brute': case 'worldboss': return 'bark_brute';
    case 'champion': case 'commander': return 'bark_champion';
    case 'cinderling': return 'bark_cinder';
    default: return null;
  }
};
/** Basic attacks: [passing blade, extra weight on contact]. */
export const autoSwing = (def: string): SoundName => (def === 'brute' || def === 'champion' || def === 'commander' ? 'swing_heavy' : def === 'worldboss' ? 'swing_huge' : 'swing_light');

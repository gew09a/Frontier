import { GATHER, GATHER_MS } from '../crafts/nodes.ts';
import { TRADES } from '../crafts/trades.ts';
import type { Family, TradeId } from '../crafts/types.ts';
import { FIND_KINDS, FIND_KIND_IDS } from '../finds/kinds.ts';
import type { FindKindId } from '../finds/types.ts';
import { THINGS } from '../realm/things.ts';
import { RIDE } from '../riding.ts';
import type { ThingId } from '../vale/things.ts';
import type { JobWork } from '../frontline/jobs/types.ts';
import { KIT_ABILITIES, schooled } from '../frontline/gear/abilities.ts';
import { AT_HOME } from '../which.ts';
import { MAGE } from './abilities/mage.ts';
import { RANGER } from './abilities/ranger.ts';
import { WARRIOR } from './abilities/warrior.ts';
import { AURAS } from './auras.ts';
import { FIELDS } from './fields.ts';
import type { AbilityDef, ClassId, PlayerAbilityDef } from './types.ts';

/**
 * Player abilities as they are written down. Everything about timing, cost and power is in there; the
 * engine only interprets. Tuning intent: a button does something every GCD, and each kit has one "big" moment.
 *
 * How somebody USES an ability, with their rank and their talents in it, is `resolveAbility`
 * (talents/resolve.ts). Server, prediction and tooltips ask there. Look things up in here only for
 * what never changes: names, pictures, sounds.
 */
/** In the second world they are learned by rank, and weapons bring some of their own. */
function listed(all: readonly PlayerAbilityDef[]): readonly PlayerAbilityDef[] { return AT_HOME ? all : [...schooled(all), ...KIT_ABILITIES]; }
export const ABILITIES: Readonly<Record<string, PlayerAbilityDef>> = Object.fromEntries(listed([...WARRIOR, ...MAGE, ...RANGER]).map((a) => [a.id, a]));

const of = (c: ClassId): PlayerAbilityDef[] => Object.values(ABILITIES).filter((a) => a.classId === c && !a.anyone);
const byClass: Readonly<Record<ClassId, PlayerAbilityDef[]>> = { warrior: of('warrior'), mage: of('mage'), ranger: of('ranger') };
for (const list of Object.values(byClass)) list.sort((a, b) => a.slot - b.slot);
/** In the order of the book. Those that come from talents last. */
export function abilitiesForClass(classId: ClassId): readonly PlayerAbilityDef[] { return byClass[classId]; }

/**
 * Casts the server starts for a player who uses something in the world. They are on no hotbar and
 * are never requested by id: the client learns of them through `castStart` and its own entity's `cast`.
 */
const work = (id: string, name: string, castMs: number, cast: AbilityDef['fx']['cast'] = 'channel'): AbilityDef => ({
  id, name, desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs, cooldownMs: 0, gcd: false, cost: 0,
  projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast, tier: 'small' },
});
/** Working on a thing for a tale: `use_` and its ThingId (see vale/things.ts). */
const THING_WORK = Object.fromEntries(Object.values(THINGS).map((t) => [`use_${t.id}`, t.steady ? { ...work(`use_${t.id}`, t.doing, t.ms), breaksOnDamage: false, school: 'arcane' as const } : work(`use_${t.id}`, t.doing, t.ms)])) as Record<`use_${ThingId}`, AbilityDef>;
/** The same for finds, by their kind (finds/kinds.ts). */
const FIND_WORK = Object.fromEntries(FIND_KIND_IDS.map((k) => [`use_find_${k}`, work(`use_find_${k}`, FIND_KINDS[k].doing, FIND_KINDS[k].ms)])) as Record<`use_find_${FindKindId}`, AbilityDef>;
const HOW: Readonly<Record<Family, AbilityDef['fx']['cast']>> = { metal: 'mine', timber: 'hew', hide: 'flay', fibre: 'reap', herb: 'reap' };
/** Taking materials, by family, and working at a station, by trade (crafts/). */
const CRAFT_WORK = Object.fromEntries([...Object.entries(GATHER).map(([f, g]) => work(`use_gather_${f}`, g.doing, GATHER_MS, HOW[f as Family])), ...Object.values(TRADES).map((t) => work(`use_craft_${t.id}`, t.doing, t.ms, t.id === 'smith' ? 'forge' : 'stitch'))].map((a) => [a.id, a])) as Record<`use_gather_${Family}` | `use_craft_${TradeId}`, AbilityDef>;
export const WORLD_ABILITIES: Readonly<Record<`use_gather_${Family}` | `use_craft_${TradeId}` | 'mount_up' | 'use_crate' | 'use_engine' | 'use_fixture' | 'use_host_fire' | 'use_host_wagon' | 'use_front_banner' | 'use_front_load' | 'use_front_help' | 'use_front_build' | 'use_front_tip' | 'use_front_burn' | 'use_front_cut' | JobWork | 'use_camp_cook' | 'use_camp_fire' | 'use_camp_pack' | `use_find_${FindKindId}` | `use_${ThingId}`, AbilityDef>> = {
  ...THING_WORK, ...CRAFT_WORK,
  mount_up: work('mount_up', 'Getting on', RIDE.climbMs),
  /** In the holds of the Host (server/src/world/war/hands.ts). A blow in between, and it burns on. */
  use_host_fire: work('use_host_fire', 'Putting out the fire', 5000), use_host_wagon: work('use_host_wagon', 'Going through the wagon', 2600), ...FIND_WORK,
  /** On the Far Shore (server/src/world/frontline/war/hands.ts). */
  use_front_banner: work('use_front_banner', 'Planting the banner', 5000), use_front_load: work('use_front_load', 'Loading', 3000), use_front_help: work('use_front_help', 'Getting him on his feet', 2500), use_front_build: work('use_front_build', 'Building', 3000),
  /** In the streets of a town of theirs (shared/src/frontline/places/streets.ts). */
  use_front_tip: work('use_front_tip', 'Tipping it over', 3000), use_front_burn: work('use_front_burn', 'Setting fire to it', 4000), use_front_cut: work('use_front_cut', 'Cutting the rope', 4000),
  /** What a quest wants done by hand (shared/src/frontline/jobs). */
  use_job_open: work('use_job_open', 'Opening', 3000), use_job_untie: work('use_job_untie', 'Cutting the ropes', 2500), use_job_burn: work('use_job_burn', 'Setting it on fire', 3000), use_job_light: work('use_job_light', 'Lighting it', 3000), use_job_tend: work('use_job_tend', 'Working', 3000), use_job_track: work('use_job_track', 'Looking at the tracks', 1600),
  /** At a camp of one's own (server/src/world/frontline/wild/camp.ts). */
  use_camp_cook: work('use_camp_cook', 'Turning the spit', 3500), use_camp_fire: work('use_camp_fire', 'Seeing to the fire', 1800), use_camp_pack: work('use_camp_pack', 'Packing up', 3000),
  /** Levers, wheels and chests in dungeons: how long it takes stands in the FixtureDef. */
  use_fixture: {
    id: 'use_fixture', name: 'Using', desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs: 2000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'small' },
  },
  use_crate: {
    id: 'use_crate', name: 'Lifting a crate', desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs: 2000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'small' },
  },
  use_engine: {
    id: 'use_engine', name: 'Setting fire', desc: '', school: 'fire', target: 'none', area: { k: 'single' }, range: 0, castMs: 3000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'medium' },
  },
};

/** Abilities whose damage comes from what they leave on the ground, or from the body itself, again and again. Each time it is a small thing. */
const STEADY = new Set(Object.values(ABILITIES).filter((a) => a.effects.some((f) => (f.t === 'field' && !FIELDS[f.field]!.trap) || (f.t === 'aura' && AURAS[f.aura]?.pulse !== undefined))).map((a) => a.id));
export const isSteady = (abil: string | null): boolean => abil !== null && STEADY.has(abil);

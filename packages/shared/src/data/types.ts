export type ClassId = 'warrior' | 'mage' | 'ranger';
export type School = 'physical' | 'fire' | 'frost' | 'arcane' | 'nature' | 'holy' | 'shadow';
export type ResourceId = 'rage' | 'mana' | 'focus';

export type TelegraphShape =
  | { k: 'circle'; r: number }
  | { k: 'cone'; r: number; /** Full angle in radians. */ angle: number }
  | { k: 'ring'; inner: number; r: number }
  | { k: 'line'; len: number; width: number };

/** What may be true of a target and make a blow worth more. `weak`: below WEAK_BELOW of its health. The rest comes from the tags of the auras on it. */
export type TargetState = 'stunned' | 'slowed' | 'bleeding' | 'burning' | 'poisoned' | 'marked' | 'weak';
export const WEAK_BELOW = 0.35;

/** What an ability does when it lands. Executed in order by the server's effect runner. */
export type Effect =
  /** `life`: inside a dungeon it takes this share of a dressed player's life instead (dressedLife), the same from cloth as from mail. For what one can see coming; see docs/danger.md. */
  | { t: 'damage'; base: number; coeff: number; life?: number; threat?: number; /** Extra multiplier against interrupted/stunned targets. */ vsStunned?: number; /** The same for other states. */ vs?: Readonly<Partial<Record<TargetState, number>>> }
  | { t: 'heal'; base: number; coeff: number; vs?: Readonly<Partial<Record<TargetState, number>>> }
  | { t: 'aura'; aura: string; on: 'target' | 'self' }
  | { t: 'toggleAura'; aura: string }
  | { t: 'taunt'; ms: number }
  | { t: 'interrupt'; lockoutMs: number }
  | { t: 'resource'; amount: number }
  /** The target comes to the caster, up to their skin, but no further than this; below nothing: it is thrown back so far. Whatever is too big or has roots stays where it is. */
  | { t: 'haul'; distance: number; seconds: number; hop: number }
  /** `heading`: where the newest movement command walks, or straight ahead without one. `target`: up to it, however far that is; `seconds` is for the whole distance. */
  | { t: 'dash'; dir: 'back' | 'forward' | 'heading' | 'target'; distance: number; seconds: number; hop: number }
  | { t: 'summon'; enemy: string; count: number }
  // What follows is only ever used by players and their talents.
  /** Something that stays on the ground (see fields.ts): under the target, or under the caster without one. */
  | { t: 'field'; field: string }
  /** The caster gets back a share of full health. */
  | { t: 'recover'; share: number }
  /** Takes time off the caster's cooldowns; without `ms` they are simply over. */
  | { t: 'cooldown'; of: readonly string[]; ms?: number }
  /** Whoever is angry at the caster forgets all but this share of it. */
  | { t: 'calm'; share: number }
  /** What the caster's own auras would still have done to the target happens at once, times `mult`, and they are gone. */
  | { t: 'reap'; auras: readonly string[]; mult: number }
  /** A share of the damage just dealt: to others near the target, back to the caster, or to the most hurt friend nearby. */
  | { t: 'splash'; share: number; r: number; max: number }
  | { t: 'leech'; share: number }
  | { t: 'kindle'; share: number; r: number; /** What the caster himself gets of it, if he is the one: this much of the share. */ own?: number }
  /** A ward worth a share of the healing just done. */
  | { t: 'ward'; aura: string; share: number }
  /** The companion: come here, go for the target, or bring friends for a while. */
  | { t: 'pet'; order: 'call' }
  | { t: 'pet'; order: 'strike'; base: number; coeff: number; aura?: string }
  | { t: 'pet'; order: 'pack'; count: number; ms: number };

/** Who the effects hit. */
export type Area =
  | { k: 'single' }
  | { k: 'aroundSelf'; r: number; maxTargets: number }
  | { k: 'aroundTarget'; r: number; maxTargets: number }
  | { k: 'frontCone'; r: number; angle: number; maxTargets: number }
  /** From the caster through the target and on. */
  | { k: 'line'; r: number; width: number; maxTargets: number };

export interface AbilityDef {
  id: string;
  name: string;
  /** Tooltip. {dmg}/{heal} are filled in by the client from current stats. */
  desc: string;
  school: School;
  /** enemy: needs a hostile target. ally: friendly target, falls back to self. self/none: no target. */
  target: 'enemy' | 'ally' | 'self' | 'none';
  area: Area;
  range: number;
  castMs: number;
  cooldownMs: number;
  /** false = off the global cooldown. */
  gcd: boolean;
  cost: number;
  /** m/s. 0 = lands instantly. */
  projectileSpeed: number;
  /** Delay between firing and landing when there is no projectile (swing wind-up, arrow rain). */
  impactDelayMs: number;
  effects: Effect[];
  /** Taking damage ends the cast (picking things up, burning engines). */
  breaksOnDamage?: boolean;
  /** The area gathers friends instead of enemies, the caster included. */
  allies?: boolean;
  /** Lands several times, this far apart. One cast, one cost. */
  repeat?: { readonly times: number; readonly everyMs: number };
  /** Of no use without a companion at one's side. */
  needsPet?: boolean;
  /** Presentation hints. Server ignores these. */
  fx: { cast: 'cut' | 'swing' | 'bash' | 'slam' | 'shout' | 'channel' | 'throw' | 'shoot' | 'nova' | 'dash' | 'bless' | /** Work with the hands (crafts/). */ 'mine' | 'hew' | 'reap' | 'flay' | 'forge' | 'stitch'; tier: 'small' | 'medium' | 'large' };
}

export interface PlayerAbilityDef extends AbilityDef {
  classId: ClassId;
  levelReq: number;
  /** Order in the book. The first six also name the place on the bar where it first lands. */
  slot: number;
  /** Comes from a talent, never from a trainer. */
  talent?: boolean;
  /** The ability it takes the place of when something else is held: talents and boons that are for that one are for this one, too. */
  standsFor?: string;
  /** Not a matter of class: it belongs to something anybody can hold. */
  anyone?: boolean;
}

export interface EnemyAbilityDef extends AbilityDef {
  interruptible: boolean;
  /** Ground warning. Damage lands on whoever is inside when castMs elapses. */
  /** Another ability it was made from: it looks and sounds like that one. */
  like?: string;
  telegraph?: {
    shape: TelegraphShape;
    /** Where it is drawn: on the caster, under the target, or scattered around several players. */
    at: 'self' | 'target' | 'scatter';
    count?: number;
    /** Delay between scattered circles. */
    staggerMs?: number;
  };
  /** AI usage: minimum/maximum distance to the target and relative weight. */
  ai: { minRange: number; maxRange: number; weight: number; /** Only below this HP fraction. */ belowHp?: number; oncePerFight?: boolean; /** Only when at least so many are fighting them. */ minFoes?: number };
}

export interface AuraDef {
  id: string;
  name: string;
  desc: string;
  school: School;
  harmful: boolean;
  /** 0 = until cancelled. */
  durationMs: number;
  maxStacks: number;
  speedMult?: number;
  damageTakenMult?: number;
  damageDoneMult?: number;
  threatMult?: number;
  stun?: boolean;
  /** Comes with all its stacks at once. */
  whole?: boolean;
  /** Of physical damage only, on top of damageTakenMult. */
  physicalTakenMult?: number;
  /** Auto-attacks come this much faster. */
  attackSpeedMult?: number;
  /** Part of what the bearer is: it survives giving up a fight. */
  innate?: boolean;
  /** Aura put on whoever the bearer hits with an auto-attack. */
  onHit?: string;
  /** Enemy ability that goes off where the bearer dies. */
  onDeath?: string;
  /** Aura the bearer gains when its health falls below this share. */
  whenHurt?: { below: number; aura: string };
  /** Removed as soon as the bearer deals or takes damage. */
  endsInCombat?: boolean;
  /** Experience from kills. */
  xpMult?: number;
  /** Removed as soon as the bearer does something hostile (respawn protection). */
  dropsOnAttack?: boolean;
  /** Periodic damage or healing per tick, snapshotting the caster's power on application. */
  tick?: { everyMs: number; kind: 'damage' | 'heal'; base: number; coeff: number };
  /** What the bearer counts as while it lasts. Being slowed or stunned needs no tag. */
  tag?: 'bleeding' | 'burning' | 'poisoned' | 'marked';
  /** Swallows this much damage, then breaks. Strength of the caster when applied, plus a share of the bearer's full health. */
  absorb?: { base: number; coeff: number; hp?: number };
  /** Beats out from the bearer: everything around takes this much, every so often. */
  pulse?: { everyMs: number; r: number; max: number; base: number; coeff: number };
  /** Added per second to what the bearer's resource regains. */
  regen?: number;
  /** Added to the chance to land a critical hit. */
  crit?: number;
  /** The first damage wakes the bearer. */
  fragile?: boolean;
  /** Speed of the bearer's companion. */
  petHaste?: number;
  /** What the next abilities get out of it (see talents/resolve.ts). */
  empowers?: Empowerment;
}

/**
 * An aura that changes abilities instead of its bearer. What changes a cast bar, a price or a
 * cooldown has to be agreed on: the client says which of these it counted on (`using` of a cast),
 * and the server either has them too or refuses. The rest the server decides alone.
 */
export interface Empowerment {
  of: readonly string[];
  /** Cast time times this: 0 = at once. */
  cast?: number;
  cost?: number;
  cooldown?: number;
  /** Share added to whatever the ability does. */
  might?: number;
  crit?: number;
  /** Used up, one stack at a time, by the ability that got something out of it. */
  spent: boolean;
}

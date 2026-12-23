export type ClassId = 'warrior' | 'mage' | 'ranger';
export type School = 'physical' | 'fire' | 'frost' | 'arcane' | 'nature' | 'holy' | 'shadow';
export type ResourceId = 'rage' | 'mana' | 'focus';

export type TelegraphShape =
  | { k: 'circle'; r: number }
  | { k: 'cone'; r: number; /** Full angle in radians. */ angle: number }
  | { k: 'ring'; inner: number; r: number }
  | { k: 'line'; len: number; width: number };

/** What an ability does when it lands. Executed in order by the server's effect runner. */
export type Effect =
  | { t: 'damage'; base: number; coeff: number; threat?: number; /** Extra multiplier against interrupted/stunned targets. */ vsStunned?: number }
  | { t: 'heal'; base: number; coeff: number }
  | { t: 'aura'; aura: string; on: 'target' | 'self' }
  | { t: 'toggleAura'; aura: string }
  | { t: 'taunt'; ms: number }
  | { t: 'interrupt'; lockoutMs: number }
  | { t: 'resource'; amount: number }
  /** `heading`: where the newest movement command walks, or straight ahead without one. */
  | { t: 'dash'; dir: 'back' | 'forward' | 'heading'; distance: number; seconds: number; hop: number }
  | { t: 'summon'; enemy: string; count: number };

/** Who the effects hit. */
export type Area =
  | { k: 'single' }
  | { k: 'aroundSelf'; r: number; maxTargets: number }
  | { k: 'aroundTarget'; r: number; maxTargets: number }
  | { k: 'frontCone'; r: number; angle: number; maxTargets: number };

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
  /** Presentation hints. Server ignores these. */
  fx: { cast: 'cut' | 'swing' | 'bash' | 'slam' | 'shout' | 'channel' | 'throw' | 'shoot' | 'nova' | 'dash' | 'bless'; tier: 'small' | 'medium' | 'large' };
}

export interface PlayerAbilityDef extends AbilityDef {
  classId: ClassId;
  levelReq: number;
  slot: number;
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
  ai: { minRange: number; maxRange: number; weight: number; /** Only below this HP fraction. */ belowHp?: number; oncePerFight?: boolean };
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
}

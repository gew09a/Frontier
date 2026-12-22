import { finish, seamless, track, type Track } from './dsp.ts';
import * as B from './recipes/bow.ts';
import * as E from './recipes/enemy.ts';
import * as M from './recipes/magic.ts';
import * as H from './recipes/melee.ts';
import * as W from './recipes/world.ts';

export type BusName = 'sfx' | 'ui' | 'ambience';
export interface SoundDef {
  make(t: Track): void;
  /** Seconds rendered; silence at the end is trimmed. */
  len: number;
  /** Peak of the finished take, dBFS. This is the mix: change loudness here, nowhere else. */
  peak: number;
  /** Different takes, so repeats never machine-gun. */
  takes: number;
  /** 0 filler … 5 must be heard. Decides who is cut when voices run out. */
  prio: number;
  bus?: BusName;
  /** Seconds of overlap for seamless looping. */
  loop?: number;
  /** Distance in metres at which it has lost half its level. */
  reach?: number;
}

const def = (make: SoundDef['make'], len: number, peak: number, prio: number, o: Partial<SoundDef> = {}): SoundDef => ({ make, len, peak, prio, takes: 3, ...o });
const one = { takes: 1 }, ui = { bus: 'ui', takes: 1 } as const;

export const BANK = {
  // Steel
  swing_light: def(H.swingLight, 0.26, -23, 1, { takes: 4 }), swing_heavy: def(H.swingHeavy, 0.4, -19, 2, { takes: 3 }), swing_huge: def(H.swingHuge, 0.6, -17, 2, { reach: 14 }),
  hit_armor: def(H.hitArmor, 0.4, -14, 3, { takes: 4 }), hit_flesh: def(H.hitFlesh, 0.35, -14, 3, { takes: 4 }), hit_stone: def(H.hitStone, 0.45, -13.5, 3, { takes: 4 }), hit_slate: def(H.hitSlate, 0.36, -13.5, 3, { takes: 4 }), hit_heavy: def(H.hitHeavy, 0.5, -12, 4),
  shield_slam: def(H.shieldSlam, 1.0, -11, 4), shield_bash: def(H.shieldBash, 0.6, -12, 4), stance: def(H.stanceUp, 0.6, -18, 3, one), gear: def(H.gear, 0.14, -30, 0, { takes: 4 }),
  crit: def(H.crit, 0.55, -13.5, 4), hurt: def(H.hurt, 0.4, -14, 4), deflect: def(H.deflect, 0.22, -21, 1),
  // Bow
  bow_loose: def(B.bowLoose, 0.42, -16, 3, { takes: 4 }), bow_heavy: def(B.bowHeavy, 0.6, -12.5, 4), bow_volley: def(B.bowVolley, 0.45, -15, 3), bow_draw: def(B.bowDraw, 1.4, -23, 2, { takes: 2 }),
  arrow_hit: def(B.arrowHit, 0.35, -15, 3, { takes: 4 }), arrow_heavy: def(B.arrowHeavy, 0.7, -11, 4), arrow_air: def(B.arrowAir, 0.36, -27, 1), volley_rain: def(B.volleyRain, 0.85, -14, 3, { takes: 2, reach: 16 }), poison_hit: def(B.poisonHit, 0.42, -16, 3),
  // Spells
  fire_cast: def(M.fireCast, 2.4, -22, 2, { takes: 1, loop: 0.25 }), fire_release: def(M.fireRelease, 0.6, -15, 3), fire_hit: def(M.fireHit, 0.8, -12, 4, { reach: 14 }),
  arcane_release: def(M.arcaneRelease, 0.4, -14.5, 3), arcane_suck: def(M.arcaneSuck, 0.12, -19, 3, one), arcane_hit: def(M.arcaneHit, 0.95, -11.5, 5, { reach: 15 }), arcane_tap: def(M.arcaneTap, 0.18, -21, 2, { takes: 4 }), arcane_tap_hit: def(M.arcaneTapHit, 0.24, -18, 2, { takes: 4 }),
  ice_nova: def(M.iceNova, 1.2, -11, 5, { takes: 2 }), ice_shatter: def(M.iceShatter, 0.8, -21, 2, { takes: 2 }), ice_hit: def(M.iceHit, 0.35, -18, 2),
  heal_cast: def(M.healCast, 2.4, -26, 2, { takes: 1, loop: 0.3 }), heal: def(M.heal, 1.3, -17, 3), heal_group: def(M.healGroup, 1.9, -15, 4, { takes: 1, reach: 18 }), renew: def(M.renew, 0.9, -20, 2, one), hot_tick: def(M.hotTick, 0.5, -32, 0, { takes: 5 }), dot_tick: def(M.dotTick, 0.16, -31, 0),
  interrupt: def(M.interrupt, 1.2, -11.5, 5, one), interrupt_far: def(M.interruptFar, 0.5, -17, 3), fizzle: def(M.fizzle, 0.2, -25, 1),
  // Enemies
  bark_skirmisher: def(E.barkSkirmisher, 0.4, -17, 2, { takes: 4 }), bark_cultist: def(E.barkCultist, 0.5, -19, 2), bark_brute: def(E.barkBrute, 0.95, -13.5, 3, { reach: 15 }), bark_champion: def(E.barkChampion, 1.2, -12.5, 4, { takes: 2, reach: 18 }), bark_cinder: def(E.barkCinder, 0.24, -20, 1),
  taunt: def(E.tauntRoar, 0.7, -14, 4), slam: def(E.slam, 1.5, -10, 5, { takes: 2, reach: 18 }), boulder_air: def(E.boulderAir, 0.46, -18, 3, { takes: 1, reach: 14 }), boulder_hit: def(E.boulderHit, 1.2, -11, 5, { takes: 2, reach: 16 }),
  meteor_air: def(E.meteorAir, 0.56, -19, 2, { takes: 2, reach: 12 }), meteor_hit: def(E.meteorHit, 0.95, -12, 4, { reach: 14 }), warn: def(E.warnRiser, 1.6, -18, 4, one),
  dread_charge: def(E.dreadCharge, 2.6, -13, 5, { takes: 1, reach: 26 }), dread_release: def(E.dreadRelease, 0.7, -13, 4, { takes: 1, reach: 20 }), dread_hit: def(E.dreadHit, 1.4, -10.5, 5, { takes: 1, reach: 18 }),
  shadow_cast: def(E.shadowCast, 2.4, -24, 2, { takes: 1, loop: 0.3 }), shadow_release: def(E.shadowRelease, 0.45, -17, 3), shadow_hit: def(E.shadowHit, 0.6, -13, 4),
  lunge: def(E.lunge, 0.4, -17, 2), blade_sweep: def(E.bladeSweep, 1.0, -11, 5, { takes: 2, reach: 16 }), summon: def(E.summon, 1.3, -11.5, 5, { takes: 1, reach: 24 }), death_enemy: def(E.deathEnemy, 1.3, -16, 3), death_big: def(E.deathBig, 2.0, -11, 5, { takes: 1, reach: 20 }),
  // World and body
  step_grass: def(W.stepGrass, 0.16, -27, 0, { takes: 6, reach: 6 }), step_ash: def(W.stepAsh, 0.16, -26, 0, { takes: 6, reach: 6 }), step_stone: def(W.stepStone, 0.14, -22.5, 0, { takes: 6, reach: 7 }), step_dirt: def(W.stepDirt, 0.15, -23.5, 0, { takes: 6, reach: 6 }), step_heavy: def(W.stepHeavy, 0.3, -21, 1, { takes: 4, reach: 9 }),
  jump: def(W.jump, 0.2, -26, 1), land: def(W.land, 0.24, -21, 1), dash: def(W.dash, 0.5, -17, 3, { takes: 2 }), heartbeat: def(W.heartbeat, 0.55, -17, 4, one), death_player: def(W.deathPlayer, 2.8, -12, 5, one), respawn: def(W.respawn, 1.9, -17, 4, one),
  level_up: def(W.levelUp, 1.9, -11.5, 5, one), loot_common: def(W.lootCommon, 0.6, -21, 3, one), loot_uncommon: def(W.lootUncommon, 0.8, -19, 3, one), loot_rare: def(W.lootRare, 1.1, -17, 4, one), loot_epic: def(W.lootEpic, 2.2, -14.5, 5, one),
  ui_click: def(W.uiClick, 0.06, -27, 2, ui), ui_error: def(W.uiError, 0.2, -25, 3, ui), ui_ready: def(W.uiReady, 0.3, -27, 2, ui), ui_target: def(W.uiTarget, 0.09, -29, 1, ui),
  wind: def(W.windLoop, 9, -30, 1, { takes: 1, loop: 1.2, bus: 'ambience' }), volcano: def(W.volcanoLoop, 11, -25, 1, { takes: 1, loop: 1.5, bus: 'ambience' }),
} as const satisfies Record<string, SoundDef>;

export type SoundName = keyof typeof BANK;
export const SOUND_NAMES = Object.keys(BANK) as SoundName[];
export const soundDef = (n: SoundName): SoundDef => BANK[n];

/** Render one take. Pure: the same name and take give the same samples everywhere. */
export function renderTake(name: SoundName, take: number): Float32Array {
  const d = soundDef(name);
  let seed = 2166136261;
  for (let i = 0; i < name.length; i++) seed = Math.imul(seed ^ name.charCodeAt(i), 16777619);
  const t = track(d.len, (seed ^ (take * 7919)) >>> 0);
  d.make(t);
  return finish(d.loop ? seamless(t.data, d.loop) : t.data, d.peak, d.loop !== undefined);
}

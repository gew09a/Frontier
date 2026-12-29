import { ABBEY_BANK } from './abbeyBank.ts';
import { BEAST_BANK } from './beasts.ts';
import { MONSTER_BANK } from './bestiary.ts';
import type { Track } from './dsp.ts';
import type { FrontSound } from './frontline/bank.ts';
import { takeOf } from './take.ts';
import * as B from './recipes/bow.ts';
import * as E from './recipes/enemy.ts';
import * as I from './recipes/hall.ts';
import * as L from './recipes/land.ts';
import * as M from './recipes/magic.ts';
import * as H from './recipes/melee.ts';
import * as S from './recipes/skills.ts';
import * as T from './recipes/throats.ts';
import * as V from './recipes/vale.ts';
import * as D from './recipes/water.ts';
import * as G from './recipes/wear.ts';
import * as K from './recipes/work.ts';
import * as W from './recipes/world.ts';
import { WEATHER_BANK } from './weather.ts';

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
  /** Only heard in one place: rendered when it is first asked for there, and not for everybody at the start. */
  late?: boolean;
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
  blink: def(M.blink, 0.5, -15.5, 3),
  arcane_release: def(M.arcaneRelease, 0.4, -14.5, 3), arcane_suck: def(M.arcaneSuck, 0.12, -19, 3, one), arcane_hit: def(M.arcaneHit, 0.95, -11.5, 5, { reach: 15 }), arcane_tap: def(M.arcaneTap, 0.18, -21, 2, { takes: 4 }), arcane_tap_hit: def(M.arcaneTapHit, 0.24, -18, 2, { takes: 4 }),
  ice_nova: def(M.iceNova, 1.2, -11, 5, { takes: 2 }), ice_shatter: def(M.iceShatter, 0.8, -21, 2, { takes: 2 }), ice_hit: def(M.iceHit, 0.35, -18, 2),
  heal_cast: def(M.healCast, 2.4, -26, 2, { takes: 1, loop: 0.3 }), heal: def(M.heal, 1.3, -17, 3), renew: def(M.renew, 0.9, -20, 2, one), hot_tick: def(M.hotTick, 0.5, -32, 0, { takes: 5 }), dot_tick: def(M.dotTick, 0.16, -31, 0),
  interrupt: def(M.interrupt, 1.2, -11.5, 5, one), interrupt_far: def(M.interruptFar, 0.5, -17, 3), fizzle: def(M.fizzle, 0.2, -25, 1),
  // What comes with later lessons and talents
  war_cry: def(S.warCry, 0.85, -13.5, 4, { reach: 15 }), brace: def(S.brace, 0.6, -16, 3), stone_rise: def(S.stoneRise, 1.2, -11.5, 5, { takes: 1, reach: 16 }), whirl: def(S.whirl, 0.5, -18, 2, { takes: 4 }), rip: def(S.ripOpen, 0.6, -11.5, 4),
  ward_up: def(S.wardUp, 0.9, -18, 3, { takes: 2 }), ward_break: def(S.wardBreak, 0.7, -14.5, 4, { takes: 2 }), hush: def(S.hush, 0.36, -14.5, 4, one), lullaby: def(S.lullaby, 1.3, -18, 3, one), clear_mind: def(S.clearMind, 1.3, -19, 3, one),
  flame_breath: def(S.flameBreath, 0.9, -11.5, 5, { takes: 2, reach: 15 }), stoke: def(S.stoke, 0.8, -15.5, 3, one), frost_fall: def(S.frostFall, 1.3, -14, 4, { takes: 1, reach: 14 }), freeze: def(S.freeze, 0.95, -12, 4, { takes: 2 }),
  star_open: def(S.starOpen, 1.2, -12.5, 5, { takes: 1, reach: 18 }), star_close: def(S.starClose, 1.3, -10.5, 5, { takes: 1, reach: 20 }), lantern: def(S.lantern, 1.5, -14.5, 4, { takes: 1, reach: 16 }),
  trap_set: def(S.trapSet, 0.3, -18, 3, one), trap_snap: def(S.trapSnap, 0.5, -12, 4), smoke: def(S.smoke, 1.05, -15.5, 3, one), breath_in: def(S.breathIn, 0.75, -17, 3, one), through_shot: def(S.throughShot, 0.85, -10.8, 5, { takes: 2, reach: 18 }),
  knife: def(S.knife, 0.2, -20, 2, { takes: 5 }), grow: def(S.grow, 0.9, -15.5, 3, { takes: 2, reach: 14 }), call_dog: def(S.callDog, 0.42, -16.5, 3, { takes: 2, reach: 18 }), hound: def(S.hound, 0.24, -16, 3, { takes: 5 }), pale_hounds: def(S.paleHounds, 1.8, -13.5, 5, { takes: 1, reach: 22 }),
  // Enemies
  bark_skirmisher: def(E.barkSkirmisher, 0.4, -17, 2, { takes: 4 }), bark_cultist: def(E.barkCultist, 0.5, -19, 2), bark_brute: def(E.barkBrute, 0.95, -13.5, 3, { reach: 15 }), bark_champion: def(E.barkChampion, 1.2, -12.5, 4, { takes: 2, reach: 18 }), bark_cinder: def(E.barkCinder, 0.24, -20, 1),
  taunt: def(E.tauntRoar, 0.7, -14, 4), slam: def(E.slam, 1.5, -10, 5, { takes: 2, reach: 18 }), boulder_air: def(E.boulderAir, 0.46, -18, 3, { takes: 1, reach: 14 }), boulder_hit: def(E.boulderHit, 1.2, -11, 5, { takes: 2, reach: 16 }),
  meteor_air: def(E.meteorAir, 0.56, -19, 2, { takes: 2, reach: 12 }), meteor_hit: def(E.meteorHit, 0.95, -12, 4, { reach: 14 }), warn: def(E.warnRiser, 1.6, -18, 4, one),
  dread_charge: def(E.dreadCharge, 2.6, -13, 5, { takes: 1, reach: 26 }), dread_release: def(E.dreadRelease, 0.7, -13, 4, { takes: 1, reach: 20 }), dread_hit: def(E.dreadHit, 1.4, -10.5, 5, { takes: 1, reach: 18 }),
  shadow_cast: def(E.shadowCast, 2.4, -24, 2, { takes: 1, loop: 0.3 }), shadow_release: def(E.shadowRelease, 0.45, -17, 3), shadow_hit: def(E.shadowHit, 0.6, -13, 4),
  lunge: def(E.lunge, 0.4, -17, 2), blade_sweep: def(E.bladeSweep, 1.0, -11, 5, { takes: 2, reach: 16 }), summon: def(E.summon, 1.3, -11.5, 5, { takes: 1, reach: 24 }), death_enemy: def(E.deathEnemy, 1.3, -16, 3), death_big: def(E.deathBig, 2.0, -11, 5, { takes: 1, reach: 20 }),
  // Briarvale: throats
  bark_boar: def(T.barkBoar, 0.42, -16.5, 2), bark_wolf: def(T.barkWolf, 0.6, -18, 2), bark_bear: def(T.barkBear, 0.95, -13.5, 3, { takes: 2, reach: 15 }), bark_bogling: def(T.barkBogling, 0.42, -18.5, 2), bark_mudwallow: def(T.barkMudwallow, 1.0, -13, 4, { takes: 2, reach: 17 }),
  bark_burrowkin: def(T.barkBurrowkin, 0.4, -19.5, 2, { takes: 4 }), bark_tallowick: def(T.barkTallowick, 0.8, -13.5, 4, { takes: 2, reach: 17 }), bark_spider: def(T.barkSpider, 0.4, -16, 2), bark_silkmother: def(T.barkSilkmother, 1.0, -13, 4, { takes: 2, reach: 18 }),
  bark_bandit: def(T.barkBandit, 0.34, -18, 2, { takes: 4 }), bark_rusk: def(T.barkRusk, 0.66, -14, 4, { takes: 2, reach: 17 }), bark_skeleton: def(T.barkSkeleton, 0.6, -13.5, 2), bark_wight: def(T.barkWight, 0.9, -15, 2, { takes: 2 }), bark_king: def(T.barkKing, 1.5, -12.5, 5, { takes: 2, reach: 20 }),
  death_beast: def(T.deathBeast, 0.9, -16, 3), death_frog: def(T.deathFrog, 0.85, -16.5, 3, { takes: 2 }), death_small: def(T.deathSmall, 0.75, -17, 3), death_spider: def(T.deathSpider, 0.85, -16.5, 3), death_bones: def(T.deathBones, 1.1, -14, 3), death_king: def(T.deathKing, 2.9, -11, 5, { takes: 1, reach: 24 }),
  howl: def(T.howl, 1.34, -14, 4, { takes: 1, reach: 26 }), howl_answer: def(T.howlAnswer, 2.0, -18, 3, { takes: 1, reach: 26 }), bear_wind: def(T.bearWind, 1.4, -16.5, 3, { takes: 2, reach: 14 }), mud_gather: def(T.mudGather, 1.6, -15.5, 3, { takes: 1, reach: 15 }), spider_rear: def(T.spiderRear, 1.5, -16.5, 3, { takes: 1, reach: 15 }), brood: def(T.brood, 1.2, -13, 4, { takes: 1, reach: 18 }), bite: def(T.bite, 0.18, -13.5, 2),
  // Briarvale: what they do
  hoof_scrape: def(V.hoofScrape, 0.76, -20, 2, { takes: 2 }), charge: def(V.charge, 0.5, -14.5, 3, { takes: 2 }), pounce: def(V.pounce, 0.46, -17, 3, { takes: 2 }), pounce_land: def(V.pounceLand, 1.3, -11.5, 5, { takes: 2, reach: 16 }), maul: def(V.maul, 1.1, -11, 5, { takes: 2, reach: 16 }), tear: def(V.tear, 0.24, -14.5, 3),
  splash_leap: def(V.splashLeap, 0.4, -16, 2), splat: def(V.splat, 0.3, -15, 3), brine_cast: def(V.brineCast, 2.4, -24, 2, { takes: 1, loop: 0.25 }), brine_release: def(V.brineRelease, 0.42, -16.5, 3, { takes: 2 }), brine_hit: def(V.brineHit, 0.5, -14, 4), geyser: def(V.geyser, 1.35, -11.5, 5, { takes: 2, reach: 16 }), mudwave: def(V.mudwave, 1.5, -10.5, 5, { takes: 2, reach: 18 }),
  wax_hit: def(V.waxHit, 0.5, -16, 3, { takes: 2 }), rock_hit: def(V.rockHit, 0.3, -14.5, 3), fuse: def(V.fuse, 2.0, -21, 3, { takes: 1, loop: 0.2, reach: 14 }), fuse_air: def(V.fuseAir, 0.46, -18, 3, { takes: 1, reach: 14 }), keg_blast: def(V.kegBlast, 1.5, -10, 5, { takes: 3, reach: 18 }),
  web_spin: def(V.webSpin, 1.5, -15.5, 3, one), web_shot: def(V.webShot, 0.4, -16.5, 3, { takes: 2 }), web_hit: def(V.webHit, 0.4, -14.5, 4, { takes: 2 }), venom_hit: def(V.venomHit, 0.46, -15.5, 3), venom_spray: def(V.venomSpray, 1.3, -11.5, 5, { takes: 2, reach: 16 }),
  pierce: def(V.pierce, 0.9, -11, 5, { takes: 2, reach: 18 }), sabre_draw: def(V.sabreDraw, 1.3, -18, 3, { takes: 1, reach: 14 }), sabre_rush: def(V.sabreRush, 0.95, -11.5, 5, { takes: 2, reach: 16 }), whistle: def(V.whistle, 1.05, -15.5, 4, { takes: 1, reach: 24 }),
  bone_creak: def(V.boneCreak, 1.2, -13, 2, { takes: 2 }), bone_cleave: def(V.boneCleave, 0.9, -12, 4, { takes: 2, reach: 14 }), grave_cast: def(V.graveCast, 2.4, -20, 2, { takes: 1, loop: 0.3 }), grave_release: def(V.graveRelease, 0.5, -16.5, 3, { takes: 2 }), grave_hit: def(V.graveHit, 0.8, -13, 4, { takes: 2 }), grasp: def(V.grasp, 1.2, -12, 5, { takes: 2, reach: 16 }),
  king_charge: def(V.kingCharge, 2.0, -13, 5, { takes: 1, reach: 26 }), thorns: def(V.thorns, 1.8, -10, 5, { takes: 1, reach: 22 }), call_dead: def(V.callDead, 1.8, -11.5, 5, { takes: 1, reach: 24 }),
  // Hands and things
  coin_clink: def(L.coinClink, 0.36, -21, 3), goods_take: def(L.goodsTake, 0.24, -19, 2), eat: def(L.eat, 0.85, -18.5, 2, { takes: 2, reach: 7 }), drink: def(L.drink, 0.7, -19, 3, { takes: 2, reach: 7 }), learned: def(L.learned, 2.0, -15, 5, one), discovered: def(L.discovered, 2.2, -16, 4, one), tale_paid: def(L.talePaid, 1.4, -15.5, 5, one),
  hen: def(L.hen, 0.6, -20, 3, { takes: 2 }), snare: def(L.snare, 0.4, -14.5, 3, one), douse: def(L.douse, 1.1, -19, 3, one), petal: def(L.petal, 1.1, -22, 3, one), eggs_burn: def(L.eggsBurn, 1.0, -17, 3, { takes: 2 }), crate: def(L.crate, 0.45, -15, 3, { takes: 2 }), grave_rest: def(L.graveRest, 1.9, -18, 4, one),
  // People at work, and after it; and one's own hands
  pick: def(K.pick, 0.42, -15, 3, { takes: 4 }), pick_last: def(K.pickLast, 0.78, -14, 3, { takes: 3 }), axe_last: def(K.axeLast, 0.7, -14.5, 3, { takes: 3 }), reap: def(K.reap, 0.42, -18.5, 3, { takes: 4 }), flay: def(K.flay, 0.28, -19, 3, { takes: 4 }),
  forge: def(K.forge, 0.95, -14, 3, { takes: 4, reach: 24 }), stitch: def(K.stitch, 0.42, -19.5, 3, { takes: 4 }), quench: def(K.quench, 1.3, -15.5, 4, { takes: 1 }), mastered: def(K.mastered, 1.7, -14.5, 4, { takes: 1 }),
  anvil: def(K.anvil, 0.9, -17, 1, { takes: 4, reach: 24 }), axe: def(K.axe, 0.45, -18, 1, { takes: 4, reach: 18 }), broom: def(K.broom, 0.42, -27, 0, { takes: 4, reach: 8 }), inn_song: def(K.innSong, K.INN_SONG_S, -21, 1, { takes: 1, loop: 0.12, bus: 'ambience' }),
  // Putting things on
  wear_cloth: def(G.wearCloth, 0.5, -24, 2), wear_leather: def(G.wearLeather, 0.45, -21.5, 2), wear_mail: def(G.wearMail, 0.5, -20.5, 2), wear_blade: def(G.wearBlade, 0.75, -20.5, 2, { takes: 2 }), wear_wood: def(G.wearWood, 0.3, -20, 2), wear_jewel: def(G.wearJewel, 0.5, -24, 2, { takes: 2 }), wear_off: def(G.wearOff, 0.35, -24, 1),
  // World and body
  step_grass: def(W.stepGrass, 0.16, -27, 0, { takes: 6, reach: 6 }), step_ash: def(W.stepAsh, 0.16, -26, 0, { takes: 6, reach: 6 }), step_stone: def(W.stepStone, 0.14, -22.5, 0, { takes: 6, reach: 7 }), step_dirt: def(W.stepDirt, 0.15, -23.5, 0, { takes: 6, reach: 6 }), step_heavy: def(W.stepHeavy, 0.3, -21, 1, { takes: 4, reach: 9 }),
  step_skitter: def(L.stepSkitter, 0.12, -29, 0, { takes: 5, reach: 7 }), step_paw: def(L.stepPaw, 0.13, -26, 0, { takes: 5, reach: 6 }), step_wet: def(L.stepWet, 0.13, -26, 0, { takes: 5, reach: 6 }), step_bone: def(L.stepBone, 0.12, -26, 0, { takes: 5, reach: 7 }), step_hoof: def(L.stepHoof, 0.12, -23, 0, { takes: 6, reach: 9 }), horse_snort: def(L.horseSnort, 0.64, -21, 2, { takes: 3 }),
  jump: def(W.jump, 0.2, -26, 1), land: def(W.land, 0.24, -21, 1), dash: def(W.dash, 0.5, -17, 3, { takes: 2 }), heartbeat: def(W.heartbeat, 0.55, -17, 4, one), death_player: def(W.deathPlayer, 2.8, -12, 5, one), respawn: def(W.respawn, 1.9, -17, 4, one),
  level_up: def(W.levelUp, 1.9, -11.5, 5, one), loot_common: def(W.lootCommon, 0.6, -21, 3, one), loot_uncommon: def(W.lootUncommon, 0.8, -19, 3, one), loot_rare: def(W.lootRare, 1.1, -17, 4, one), loot_epic: def(W.lootEpic, 2.2, -14.5, 5, one),
  ui_click: def(W.uiClick, 0.06, -27, 2, ui), ui_error: def(W.uiError, 0.2, -25, 3, ui), ui_ready: def(W.uiReady, 0.3, -27, 2, ui), ui_target: def(W.uiTarget, 0.09, -29, 1, ui),
  cold_wind: def(L.coldWind, 12, -25, 1, { takes: 1, loop: 1.5, bus: 'ambience' }), tree_wind: def(L.treeWind, 9, -30, 1, { takes: 1, loop: 1.2, bus: 'ambience' }), hearth: def(L.hearth, 10, -22, 1, { takes: 1, loop: 1, bus: 'ambience' }), lake_lap: def(L.lakeLap, 9, -28, 1, { takes: 1, loop: 1.2, bus: 'ambience' }),
  crow: def(L.crow, 1.4, -23, 1, { takes: 4, bus: 'ambience', reach: 30 }), honk: def(L.honk, 0.9, -15, 3, { takes: 4, reach: 46 }), owl: def(L.owl, 1.0, -26, 1, { takes: 2, bus: 'ambience', reach: 30 }), creak: def(L.creak, 1.0, -26, 1, { bus: 'ambience', reach: 22 }), far_bell: def(L.farBell, 3.8, -24, 1, { takes: 1, bus: 'ambience', reach: 60 }), far_frog: def(L.farFrog, 0.9, -26, 1, { bus: 'ambience', reach: 26 }), whisper: def(L.whisper, 1.7, -26, 1, { bus: 'ambience', reach: 20 }), drip: def(L.drip, 0.4, -27, 1, { bus: 'ambience', reach: 18 }),
  // Indoors
  // Deep water
  plunge: def(D.plunge, 1.1, -13, 3, { takes: 2 }), surfacing: def(D.surfacing, 0.8, -18, 3, { takes: 2 }), stroke_top: def(D.strokeTop, 0.5, -24, 1), stroke_under: def(D.strokeUnder, 0.65, -23, 1), exhale: def(D.exhale, 0.95, -24, 1),
  deep_water: def(D.deepWater, 14, -21, 2, { takes: 1, loop: 1.4, bus: 'ambience' }),
  hall_air: def(I.hallAir, 12, -27, 1, { takes: 1, loop: 1.5, bus: 'ambience' }), rain_in: def(I.rainIn, 9, -27, 1, { takes: 1, loop: 1, bus: 'ambience' }), water_in: def(I.waterIn, 10, -27, 1, { takes: 1, loop: 1.2, bus: 'ambience' }), dread: def(I.dread, 10, -19, 2, { takes: 1, loop: 0.6, bus: 'ambience' }),
  horn_call: def(I.hornCall, 2.5, -14.5, 5, { takes: 2, reach: 44 }), alarm_bell: def(I.alarmBell, 3.2, -12.5, 5, { takes: 2, reach: 48 }), man_calls: def(I.manCalls, 1.5, -13.5, 5, { reach: 30 }),
  toll: def(I.toll, 4.6, -12, 5, { takes: 2, reach: 40 }), gate_iron: def(I.gateIron, 1.3, -13, 4, { takes: 2, reach: 22 }), gate_stone: def(I.gateStone, 1.9, -14, 4, { takes: 2, reach: 22 }), lever_throw: def(I.leverThrow, 0.7, -16, 3, { takes: 2 }), water_rush: def(I.waterRush, 4.4, -13, 4, { takes: 2, reach: 30 }),
  jet_hiss: def(I.jetHiss, 0.95, -19, 2, { takes: 3, reach: 9 }), barrel_roll: def(I.barrelRoll, 1.7, -17, 3, { takes: 3, reach: 14 }), bell_rest: def(I.bellRest, 5.2, -14, 5, one),
  wind: def(W.windLoop, 9, -30, 1, { takes: 1, loop: 1.2, bus: 'ambience' }), volcano: def(W.volcanoLoop, 11, -25, 1, { takes: 1, loop: 1.5, bus: 'ambience' }),
  ...BEAST_BANK,
  ...MONSTER_BANK,
  ...ABBEY_BANK, ...WEATHER_BANK,
} as const satisfies Record<string, SoundDef>;

export type SoundName = keyof typeof BANK | FrontSound;
/** Those of every world. What only the second one has is brought along by whoever plays it, and made by a helper of its own (frontline/), so that nobody else fetches a line of it. */
export const SOUND_NAMES = Object.keys(BANK) as (keyof typeof BANK)[];
const MORE: Record<string, SoundDef> = {};
export const addSounds = (more: Readonly<Record<string, SoundDef>>): void => { Object.assign(MORE, more); };
export const isMore = (n: SoundName): boolean => !(n in BANK);
export const soundDef = (n: SoundName): SoundDef => (BANK as Readonly<Record<string, SoundDef>>)[n] ?? MORE[n]!;

/** Render one take. Pure: the same name and take give the same samples everywhere. */
export const renderTake = (name: SoundName, take: number): Float32Array => takeOf(name, soundDef(name), take);

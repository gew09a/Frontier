import { kitScenarios } from './kits.ts';
import { skillScenarios } from './skills.ts';
import { valeScenarios } from './vale.ts';
import type { Actor, FakeWorld } from './world.ts';

/** One staged moment per effect. `times` are the six frames of its contact sheet, in seconds. */
export interface Scenario { times: readonly number[]; run(w: FakeWorld, o: Options): void; yaw?: number; pitch?: number; zoom?: number }
export interface Options { crit: boolean; ash: boolean }

/** Where the hero stands: green ground by default, scorched ground with ?ash=1. */
const base = (o: Options) => (o.ash ? -4 : 9);
const hero = (w: FakeWorld, cls: string, o: Options, x = 0): Actor => { const a = w.spawn(cls, x, base(o), Math.PI); w.me(a); return a; };
const foe = (w: FakeWorld, def: string, dx: number, dist: number, o: Options, h: Actor): Actor => { const a = w.spawn(def, h.x + dx, base(o) - dist, 0); w.face(a, h); return a; };

const PRE = 0.1;
/** A hero pressing one button at a target `dist` metres away. */
const shot = (cls: string, abil: string, dist: number, times: readonly number[], extra?: (w: FakeWorld, h: Actor, t: Actor, o: Options) => void, target = 'skirmisher'): Scenario => ({
  times: times.map((t) => t + PRE),
  run(w, o) {
    const h = hero(w, cls, o), t = foe(w, target, 0, dist, o, h);
    w.face(h, t);
    extra?.(w, h, t, o);
    w.after(PRE * 1000, () => w.press(h, abil, t, { crit: o.crit }));
  },
});
export type EnemyStage = (def: string, abil: string, dist: number, times: readonly number[], x?: { yaw?: number; pitch?: number; hero?: string; stop?: number; interrupt?: boolean }) => Scenario;
const enemy: EnemyStage = (def, abil, dist, times, x = {}) => ({
  times: times.map((t) => t + PRE), yaw: x.yaw ?? 0, ...(x.pitch === undefined ? {} : { pitch: x.pitch }),
  run(w, o) {
    const h = hero(w, x.hero ?? 'warrior', o), e = foe(w, def, 0, dist, o, h);
    w.face(h, e);
    w.after(PRE * 1000, () => w.enemyCast(e, abil, h, x.stop === undefined ? {} : { stopAt: x.stop, by: h, interrupted: x.interrupt ?? false }));
    if (x.interrupt && x.stop !== undefined) w.after(PRE * 1000 + x.stop - 130, () => w.press(h, 'shield_bash', e));
  },
});
const ally = (abil: string, times: readonly number[], later?: (w: FakeWorld, h: Actor, a: Actor) => void): Scenario => ({
  times,
  run(w, o) { const h = hero(w, 'mage', o), a = w.spawn('warrior', 1.5, base(o) - 6, Math.PI); w.face(h, a); w.after(PRE * 1000, () => w.press(h, abil, a, { crit: o.crit })); later?.(w, h, a); },
});

export const SCENARIOS: Readonly<Record<string, Scenario>> = {
  ...valeScenarios({ enemy, hero, foe, base }),
  ...skillScenarios({ shot, hero, foe, base }), ...kitScenarios({ shot, hero, foe, base }),
  savage_strike: shot('warrior', 'savage_strike', 2.3, [0.06, 0.13, 0.17, 0.21, 0.3, 0.6]),
  shield_slam: shot('warrior', 'shield_slam', 2.3, [0.05, 0.16, 0.21, 0.25, 0.33, 0.5]),
  cleave: shot('warrior', 'cleave', 2.6, [0.08, 0.17, 0.2, 0.24, 0.32, 0.5], (w, h, _t, o) => { foe(w, 'skirmisher', 2.4, 2.0, o, h); foe(w, 'cultist', -2.7, 1.8, o, h); }),
  shield_bash: shot('warrior', 'shield_bash', 2.2, [0.06, 0.14, 0.18, 0.26, 0.6, 1.6]),
  taunt: shot('warrior', 'taunt', 11, [0.03, 0.12, 0.2, 0.3, 0.4, 0.55], undefined, 'brute'),
  defensive_stance: { times: [0.13, 0.2, 0.28, 0.4, 0.6, 1.3], run(w, o) { const h = hero(w, 'warrior', o); w.after(PRE * 1000, () => { w.press(h, 'defensive_stance', h); w.after(70, () => w.aura(h, h, 'defensive_stance', 0)); }); } },
  firebolt: shot('mage', 'firebolt', 13, [0.25, 1.3, 1.55, 1.8, 2.1, 2.2]),
  arcane_blast: shot('mage', 'arcane_blast', 13, [0.03, 0.15, 0.31, 0.38, 0.44, 0.56]),
  frost_nova: shot('mage', 'frost_nova', 3.4, [0.03, 0.1, 0.18, 0.4, 0.74, 1.1], (w, h, _t, o) => { foe(w, 'skirmisher', 3, 3.6, o, h); foe(w, 'skirmisher', -4, 1, o, h); }),
  arcane_mend: ally('arcane_mend', [0.4, 1.2, 1.33, 1.42, 1.6, 1.95]),
  blink: { times: [0.1, 0.14, 0.2, 0.28, 0.36, 0.55], yaw: 1.2, zoom: 4, run(w, o) { const h = hero(w, 'mage', o); foe(w, 'skirmisher', 0, 2.2, o, h); w.after(PRE * 1000, () => w.press(h, 'blink', null)); } },
  meteor: shot('mage', 'meteor', 13, [1.2, 2.2, 2.45, 2.66, 2.74, 3.0], (w, h, _t, o) => { foe(w, 'skirmisher', 2.6, 12, o, h); foe(w, 'cultist', -2.4, 14.5, o, h); }),
  quick_shot: shot('ranger', 'quick_shot', 13, [0.02, 0.1, 0.2, 0.3, 0.37, 0.45]),
  aimed_shot: shot('ranger', 'aimed_shot', 15, [0.4, 1.35, 1.42, 1.55, 1.74, 1.84], undefined, 'brute'),
  poison_arrow: shot('ranger', 'poison_arrow', 12, [0.05, 0.2, 0.34, 0.45, 0.8, 1.6]),
  volley: shot('ranger', 'volley', 12, [0.05, 0.3, 0.5, 0.7, 0.8, 1.15], (w, h, _t, o) => { foe(w, 'skirmisher', 3, 10, o, h); foe(w, 'cultist', -2.5, 14, o, h); }),
  disengage: { ...shot('ranger', 'disengage', 2.6, [0.03, 0.12, 0.22, 0.34, 0.45, 0.6]), yaw: 0.9 },
  rollback: { times: [0.12, 0.15, 0.18, 0.2, 0.25, 0.3], run(w, o) { const h = hero(w, 'ranger', o), t = foe(w, 'skirmisher', 0, 13, o, h); w.after(PRE * 1000, () => w.press(h, 'quick_shot', t, { rollback: true })); } },

  auto_warrior: { times: [0.15, 0.2, 0.25, 0.29, 0.36, 0.45], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', 0, 2.2, o, h); w.after(100, () => w.auto(h, t, o.crit)); } },
  auto_mage: { times: [0.12, 0.2, 0.3, 0.4, 0.45, 0.52], run(w, o) { const h = hero(w, 'mage', o), t = foe(w, 'skirmisher', 0, 10, o, h); w.after(100, () => w.auto(h, t, o.crit)); } },
  auto_enemy: { times: [0.2, 0.32, 0.38, 0.42, 0.46, 0.6], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', -1, 2.2, o, h), b = foe(w, 'brute', 2.2, 2.8, o, h); w.after(100, () => w.auto(t, h, o.crit)); w.after(10, () => w.auto(b, h)); } },

  lunge: enemy('skirmisher', 'e_lunge', 6.5, [0.04, 0.12, 0.2, 0.28, 0.34, 0.46], { yaw: 0.6 }),
  ash_bolt: enemy('cultist', 'e_ash_bolt', 11, [0.4, 1.4, 2.0, 2.2, 2.45, 2.75]),
  ground_slam: enemy('brute', 'e_ground_slam', 4, [0.15, 0.8, 1.5, 1.68, 1.76, 2.1]),
  hurl_rock: enemy('brute', 'e_hurl_rock', 13, [0.4, 1.0, 1.2, 1.38, 1.48, 1.7]),
  sweeping_blade: enemy('champion', 'e_sweeping_blade', 4.5, [0.2, 0.8, 1.35, 1.48, 1.54, 1.75]),
  cinderfall: enemy('champion', 'e_cinderfall', 9, [0.3, 1.3, 1.72, 1.8, 2.3, 2.85], { pitch: 0.42 }),
  dread_bolt: enemy('champion', 'e_dread_bolt', 11, [0.4, 1.4, 2.4, 2.6, 2.95, 3.2]),
  call_cinders: enemy('champion', 'e_call_cinders', 9, [0.3, 0.9, 1.15, 1.22, 1.5, 1.9]),
  interrupt: enemy('cultist', 'e_ash_bolt', 2.6, [1.0, 1.16, 1.22, 1.27, 1.38, 1.6], { stop: 1200, interrupt: true }),
  tele_stop: enemy('brute', 'e_ground_slam', 4, [0.8, 1.02, 1.08, 1.14, 1.2, 1.3], { stop: 1000 }),

  // The two big ones at true scale. Morghul stands 2.8 people tall: these check what a melee player sees.
  boss_sweep: enemy('worldboss', 'e_sweeping_blade', 5, [0.2, 0.8, 1.35, 1.48, 1.56, 1.8]),
  boss_slam: enemy('worldboss', 'e_ground_slam', 4.6, [0.2, 0.9, 1.5, 1.7, 1.78, 2.2]),
  boss_cinderfall: enemy('worldboss', 'e_cinderfall', 10, [0.3, 1.3, 1.72, 1.82, 2.3, 2.85], { pitch: 0.42 }),
  boss_dread: enemy('worldboss', 'e_dread_bolt', 14, [0.4, 1.4, 2.4, 2.65, 3.0, 3.25], { hero: 'ranger' }),
  boss_call: enemy('worldboss', 'e_call_cinders', 9, [0.3, 0.9, 1.15, 1.25, 1.5, 1.9]),
  boss_auto: { times: [0.12, 0.42, 0.53, 0.58, 0.64, 0.75], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'worldboss', 0, 5, o, h); w.after(100, () => w.auto(t, h, o.crit)); } },
  boss_death: { times: [0.15, 0.5, 1.0, 1.5, 2.1, 3.2], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'worldboss', 0, 6, o, h); w.after(100, () => { w.hurt(h, t, 'shield_slam', 'physical', true); w.kill(t, h, true); }); } },
  cold_hands: enemy('drowned_brother', 'e_cold_hands', 2.4, [0.2, 0.7, 1.08, 1.16, 1.3, 1.6]),
  hot_tallow: enemy('vigil_flame', 'e_wick_spit', 9, [0.3, 0.9, 1.28, 1.36, 1.5, 1.9], { pitch: 0.42 }),
  corked: enemy('cellarer', 'e_corked', 9, [0.3, 1.2, 1.62, 1.8, 2.2, 2.7], { pitch: 0.42 }),
  cmd_sweep: enemy('commander', 'e_sweeping_blade', 4.5, [0.2, 0.8, 1.35, 1.48, 1.54, 1.75]),
  cmd_slam: enemy('commander', 'e_ground_slam', 3.6, [0.2, 0.9, 1.5, 1.7, 1.78, 2.1]),
  cmd_dread: enemy('commander', 'e_dread_bolt', 11, [0.4, 1.4, 2.4, 2.6, 2.95, 3.2], { hero: 'ranger' }),
  cmd_auto: { times: [0.12, 0.28, 0.4, 0.48, 0.55, 0.75], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'commander', 0, 3.4, o, h); w.after(100, () => w.auto(t, h, o.crit)); } },
  cmd_death: { times: [0.15, 0.4, 0.8, 1.2, 1.7, 2.6], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'commander', 0, 4, o, h); w.after(100, () => { w.hurt(h, t, 'shield_slam', 'physical', true); w.kill(t, h, true); }); } },

  /** All four affixes side by side, then blows on them; the last one is roused. */
  affixes: { times: [0.8, 1.32, 1.4, 2.8], zoom: 0.62, run(w, o) {
    const h = hero(w, 'warrior', o);
    (['swift', 'burning', 'armored', 'frenzied', 'frenzied'] as const).forEach((affix, i) => { const t = foe(w, ['skirmisher', 'brute', 'skirmisher', 'cultist', 'skirmisher'][i]!, (i - 2) * 2.5, 4.5 + (i % 2) * 1.2, o, h); t.meta.affix = affix; w.after(10, () => { w.aura(t, t, `affix_${affix}`, 0); if (i === 4) w.aura(t, t, 'frenzy', 0); }); w.after(1200 + PRE * 1000, () => w.hurt(h, t, null, 'physical')); });
  } },
  burning_death: { times: [0.3, 0.9, 1.45, 1.54, 1.62, 2.0], pitch: 0.42, run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'brute', 0, 4.5, o, h); t.meta.affix = 'burning'; w.after(10, () => w.aura(t, t, 'affix_burning', 0)); w.after(100, () => { w.kill(t, h, false); w.emit({ e: 'tele', id: 9001, src: t.id, abil: 'e_burning_death', shape: { k: 'circle', r: 3 }, x: t.x, z: t.z, yaw: 0, start: w.ctx.state.serverNow(), end: w.ctx.state.serverNow() + 1400 }); }); } },

  death: { times: [0.12, 0.25, 0.5, 0.9, 1.4, 2.2], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', 0, 3, o, h); w.after(100, () => { w.hurt(h, t, 'shield_slam', 'physical', true); w.kill(t, h, true); }); } },
  corpse: { times: [23.6, 24.0, 24.3, 24.6, 24.9, 25.2], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', 0, 3, o, h); w.after(50, () => w.kill(t, h, false)); } },
  loot: { times: [1.5, 2.0, 2.5, 3.0, 3.5, 4.0], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', 0, 5, o, h), b = foe(w, 'brute', 4, 9, o, h); w.after(50, () => { w.kill(t, h, true); w.kill(b, h, true); }); } },
  level_up: { times: [0.12, 0.2, 0.35, 0.7, 1.1, 1.6], run(w, o) { const h = hero(w, 'warrior', o); w.after(100, () => w.emit({ e: 'level', id: h.id, lvl: 2 })); } },
  respawn: { times: [0.15, 0.25, 0.4, 0.6, 0.9, 1.3], run(w, o) { const h = hero(w, 'ranger', o), t = foe(w, 'skirmisher', 2.5, 5, o, h); w.after(100, () => { w.emit({ e: 'respawn', id: h.id }); w.aura(h, h, 'spawn_shield', 3000); w.emit({ e: 'respawn', id: t.id }); }); } },
  evade: { times: [0.12, 0.2, 0.3, 0.45, 0.6, 0.8], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'skirmisher', 0, 5, o, h); w.after(100, () => { t.state = 'evade'; w.emit({ e: 'evade', id: t.id }); }); } },
  auras: { times: [0.4, 0.8, 1.2, 1.6, 2.0, 2.4], run(w, o) {
    const h = hero(w, 'warrior', o), list = ['poison_arrow', 'frost_nova', 'champion_enrage', 'shield_bash_stun', 'crippling_ash'];
    w.aura(h, h, 'defensive_stance', 0);
    list.forEach((id, i) => { const t = foe(w, i === 2 ? 'champion' : 'skirmisher', (i - 2) * 2.3, 4 + (i % 2) * 1.5, o, h); w.after(50, () => w.aura(t, h, id, 5000)); });
    const a = w.spawn('mage', -2.2, base(o) - 0.5, Math.PI); w.after(50, () => w.aura(a, a, 'might', 12000));
  } },

  /** Ten bodies and everything at once: the readability and budget check. */
  brawl: { times: [1.0, 1.5, 1.9, 2.2, 2.5, 2.9], zoom: 1.5, run(w, o) {
    const h = hero(w, 'warrior', o), z = base(o), m = w.spawn('mage', -3, z + 2, Math.PI), r = w.spawn('ranger', 3.2, z + 1.5, Math.PI);
    const s1 = foe(w, 'skirmisher', -1, 2.2, o, h), s2 = foe(w, 'skirmisher', 1.4, 2.4, o, h), s3 = foe(w, 'skirmisher', 3, 3.6, o, h), b = foe(w, 'brute', -2.8, 4.2, o, h), c = foe(w, 'champion', 2, 8, o, h), k = foe(w, 'cultist', 6, 9, o, h), k2 = foe(w, 'cultist', -7, 9, o, h);
    w.aura(h, h, 'defensive_stance', 0); w.aura(s3, r, 'poison_arrow', 9000); w.aura(s2, m, 'ablaze', 6000);
    w.after(100, () => w.enemyCast(k, 'e_ash_bolt', r)); w.after(300, () => w.enemyCast(k2, 'e_ash_bolt', m));
    w.after(400, () => w.enemyCast(b, 'e_ground_slam', h)); w.after(600, () => w.enemyCast(c, 'e_cinderfall', h));
    for (let t = 200; t < 3000; t += 850) { w.after(t, () => w.auto(s1, h)); w.after(t + 220, () => w.auto(s2, h)); w.after(t + 400, () => w.auto(r, s3)); w.after(t + 520, () => w.auto(m, s2)); w.after(t + 640, () => w.auto(h, s1, true)); }
    w.after(500, () => w.press(m, 'firebolt', s2)); w.after(1300, () => w.press(h, 'cleave', null)); w.after(1750, () => w.press(h, 'shield_slam', s1, { crit: true })); w.after(2150, () => w.press(h, 'cleave', null)); w.after(1500, () => w.press(r, 'volley', s3));
  } },
};

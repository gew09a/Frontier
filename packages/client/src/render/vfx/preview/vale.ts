import { THINGS, type ThingId } from '@frontier/shared';
import type { EnemyStage, Options, Scenario } from './scenarios.ts';
import type { Actor, FakeWorld } from './world.ts';

/** Briarvale on stage: every ability of its creatures, its auras, and what happens to people there. */
interface Kit { enemy: EnemyStage; hero(w: FakeWorld, cls: string, o: Options, x?: number): Actor; foe(w: FakeWorld, def: string, dx: number, dist: number, o: Options, h: Actor): Actor; base(o: Options): number }

export function valeScenarios({ enemy, hero, foe, base }: Kit): Record<string, Scenario> {
  const auto = (def: string, dist: number): Scenario => ({ times: [0.16, 0.3, 0.38, 0.44], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, def, 0, dist, o, h); w.after(100, () => w.auto(t, h, o.crit)); } });
  const row = (list: readonly string[], act: (w: FakeWorld, h: Actor, t: Actor, i: number) => void, times: readonly number[], gap = 2.4, cls = 'warrior'): Scenario => ({
    times, zoom: 0.8, run(w, o) { const h = hero(w, 'warrior', o); list.forEach((id, i) => { const t = cls === '' ? foe(w, id, (i - (list.length - 1) / 2) * gap, 4.5 + (i % 2) * 0.8, o, h) : w.spawn(cls, (i - (list.length - 1) / 2) * gap, base(o) - 4 - (i % 2), 0); w.after(60, () => act(w, h, t, i)); }); },
  });
  const self = (times: readonly number[], fire: (w: FakeWorld, h: Actor) => void): Scenario => ({ times, run(w, o) { const h = hero(w, 'warrior', o); w.after(100, () => fire(w, h)); } });
  const bindings = ['webbed', 'soaked', 'hot_wax', 'spider_venom', 'bleeding', 'hamstrung', 'grasped'], boons = ['eating', 'swiftness', 'barkskin', 'might'];
  const kinds = ['wolf', 'spinner', 'skeleton', 'cutthroat'];
  return {
    boar_charge: enemy('boar', 'e_boar_charge', 8, [0.5, 0.78, 0.88, 0.98, 1.06, 1.2], { yaw: 0.7 }),
    hamstring: enemy('wolf', 'e_hamstring', 2.4, [0.08, 0.16, 0.22, 0.28]),
    pounce: enemy('greymaw', 'e_pounce', 8, [0.5, 1.0, 1.12, 1.2, 1.3, 1.5]),
    howl: enemy('greymaw', 'e_call_pack', 6, [0.6, 1.2, 1.36, 1.5, 1.7, 2.0]),
    maul: enemy('bear', 'e_maul_swipe', 3.6, [0.5, 1.2, 1.38, 1.44, 1.52, 1.7]),
    bog_leap: enemy('bogling', 'e_bog_leap', 7, [0.05, 0.16, 0.3, 0.4, 0.48, 0.6], { yaw: 0.7 }),
    brine_bolt: enemy('bogling_caller', 'e_brine_bolt', 11, [0.8, 1.8, 2.15, 2.35, 2.55, 2.8]),
    geyser: enemy('bogling_caller', 'e_geyser', 9, [0.4, 1.2, 1.5, 1.58, 1.72, 2.1], { pitch: 0.42 }),
    mudwave: enemy('mudwallow', 'e_mudwave', 5, [0.6, 1.4, 1.6, 1.7, 1.82, 2.2], { pitch: 0.42 }),
    candle: enemy('burrowkin', 'e_candle_flick', 2.6, [0.1, 0.18, 0.24, 0.32]),
    rock: enemy('fusetosser', 'e_rock_toss', 11, [0.5, 0.95, 1.1, 1.3, 1.44, 1.56]),
    keg: enemy('fusetosser', 'e_toss_keg', 10, [0.8, 1.26, 1.44, 1.6, 1.68, 1.82, 2.1, 2.7, 3.4], { pitch: 0.42 }),
    keg_rain: enemy('tallowick', 'e_keg_rain', 9, [0.6, 1.2, 1.6, 1.82, 2.1, 2.6], { pitch: 0.42 }),
    venom_bite: enemy('spinner', 'e_venom_bite', 2.4, [0.1, 0.18, 0.24, 0.32]),
    web: enemy('spinner', 'e_web_shot', 10, [0.8, 1.45, 1.6, 1.8, 2.0, 2.4]),
    spray: enemy('silkmother', 'e_venom_spray', 6, [0.6, 1.3, 1.5, 1.6, 1.75, 2.2], { pitch: 0.42 }),
    brood: enemy('silkmother', 'e_call_brood', 7, [0.8, 1.3, 1.45, 1.7]),
    dirty_cut: enemy('cutthroat', 'e_dirty_cut', 2.2, [0.1, 0.16, 0.22, 0.3]),
    loose: enemy('poacher', 'e_loose', 12, [0.6, 1.26, 1.36, 1.5, 1.6, 1.7]),
    piercing: enemy('poacher', 'e_piercing_shot', 11, [0.8, 1.6, 1.68, 1.74, 1.84, 2.1], { pitch: 0.42 }),
    sabre_rush: enemy('rusk', 'e_sabre_rush', 8, [0.6, 1.26, 1.32, 1.4, 1.5, 1.7], { pitch: 0.42 }),
    sashes: enemy('rusk', 'e_call_sashes', 6, [0.6, 1.2, 1.35, 1.6]),
    bone_cleave: enemy('skeleton', 'e_bone_cleave', 3, [0.6, 1.1, 1.18, 1.24, 1.32, 1.5]),
    grave_bolt: enemy('wight', 'e_grave_bolt', 11, [0.8, 1.9, 2.2, 2.45, 2.62, 2.9]),
    grasp: enemy('wight', 'e_grave_grasp', 9, [0.5, 1.4, 1.6, 1.68, 1.9, 2.3], { pitch: 0.42 }),
    kings_ring: enemy('hollow_king', 'e_kings_ring', 6, [0.8, 1.8, 2.0, 2.1, 2.3, 2.9], { pitch: 0.5 }),
    call_dead: enemy('hollow_king', 'e_call_dead', 8, [0.8, 1.35, 1.5, 1.8]),
    vale_auto_wolf: auto('wolf', 2.2), vale_auto_bear: auto('bear', 2.8), vale_auto_king: auto('hollow_king', 3.6), vale_auto_mother: auto('silkmother', 3.6),
    bindings: row(bindings, (w, h, t, i) => w.aura(t, h, bindings[i]!, 9000), [0.5, 1.1, 1.7, 2.4], 2.0, 'ranger'),
    boons: row(boons, (w, h, t, i) => w.aura(t, h, boons[i]!, i > 1 ? 600_000 : 10_000), [0.5, 1.1, 1.7, 2.4], 2.2, 'mage'),
    wounds: row(kinds, (w, h, t) => w.hurt(h, t, 'quick_shot', 'physical'), [0.1, 0.16, 0.24, 0.36], 2.4, ''),
    vale_deaths: row(kinds, (w, h, t) => w.kill(t, h), [0.15, 0.4, 0.7, 1.2, 1.8, 3], 2.6, ''),
    king_death: { times: [0.2, 0.6, 1.0, 1.3, 1.9, 3], run(w, o) { const h = hero(w, 'warrior', o), t = foe(w, 'hollow_king', 0, 5, o, h); w.after(100, () => w.kill(t, h)); } },
    drinks: row(['potion', 'swift', 'bark', 'might', 'bread'], (w, _h, t, i) => w.emit({ e: 'consume', id: t.id, good: ['potion', 'swift', 'bark', 'might', 'bread'][i]! }), [0.1, 0.25, 0.5, 0.8], 2.2, 'mage'),
    learned: self([0.3, 0.6, 0.72, 0.85, 1.1, 1.6], (w) => w.emit({ e: 'learned', abil: 'cleave', rank: 2 })),
    discovered: self([0.3, 0.7, 1.1, 1.6], (w) => w.emit({ e: 'discovered', area: 'stillmere' })),
    purse: self([0.2, 0.35, 0.5, 0.7], (w) => w.emit({ e: 'loot', items: [], coins: 14, goods: { fang: 1 }, from: 'corpse' })),
    tale_paid: self([0.2, 0.35, 0.6, 0.9], (w) => w.emit({ e: 'loot', items: [], coins: 60, from: 'quest' })),
    things_done: { times: [0.4, 1.12, 1.25, 1.5, 1.9, 2.4], zoom: 0.8, run(w, o) {
      hero(w, 'warrior', o);
      (Object.keys(THINGS) as ThingId[]).forEach((id, i) => { const t = w.prop(id, (i - 4) * 1.5, base(o) - 4 - (i % 2) * 1.6); w.after(1000, () => { t.state = 'dead'; t.meta.usable = false; t.view.setDead(true); }); });
    } },
  };
}

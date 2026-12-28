import { AT_HOME } from '@frontier/shared';
import type { skillScenarios } from './skills.ts';
import type { Options, Scenario } from './scenarios.ts';
import type { Actor, FakeWorld } from './world.ts';

/** What the weapons of the second world do, in the hands that can do it: ?world=frontline&fx=fell */
export function kitScenarios(s: Parameters<typeof skillScenarios>[0]): Record<string, Scenario> {
  if (AT_HOME) return {};
  const row = (w: FakeWorld, h: Actor, _t: Actor, o: Options): void => { s.foe(w, 'cultist', 0.5, 4.9, o, h); s.foe(w, 'skirmisher', 2.9, 3.4, o, h); };
  const holding = (sc: Scenario, looks: Record<string, string>): Scenario => ({ ...sc, run(w, o) { sc.run(w, o); w.hero.view.setGear(looks, true); } });
  const axe = { mainhand: 'mainhand/greataxe_plain/iron' };
  const maul = { mainhand: 'mainhand/maul_brute/iron' };
  const orb = { mainhand: 'mainhand/wand_plain/walnut', offhand: 'offhand/orb_fine/frost' }, xbow = { mainhand: 'mainhand/crossbow_fine/steel', offhand: 'offhand/quiver_plain/walnut' };
  return {
    cold_needles: holding({ ...s.shot('mage', 'cold_needles', 11, [0.04, 0.14, 0.24, 0.34, 0.44, 0.6]), yaw: 0.5 }, orb),
    slow_moon: holding({ ...s.shot('mage', 'slow_moon', 10, [0.1, 0.4, 1.2, 3, 6.05, 6.25], row), yaw: 0.4, pitch: 0.4 }, orb),
    crank_bolt: holding({ ...s.shot('ranger', 'crank_bolt', 9, [0.3, 0.8, 0.93, 0.98, 1.06, 1.25]), yaw: 0.6 }, xbow),
    through_the_lot: holding({ ...s.shot('ranger', 'through_the_lot', 7, [0.4, 1.2, 1.36, 1.44, 1.52, 1.75], row), yaw: 0.6 }, xbow),
    maul_crush: holding({ ...s.shot('warrior', 'maul_crush', 2.8, [0.2, 0.56, 0.64, 0.7, 0.8, 1.1], row), yaw: 0.55 }, maul),
    maul_hurl: holding({ ...s.shot('mage', 'maul_hurl', 11, [0.05, 0.12, 0.3, 0.46, 0.52, 0.8], row), yaw: 0.5 }, maul),
    chorus: { times: [0.32, 0.5, 1.32, 2.06, 2.2, 2.6], yaw: 0.5, pitch: 0.24, run(w, o) {
      const h = s.hero(w, 'mage', o), all = [h, w.spawn('folk_monk', h.x - 2.4, h.z + 0.6, Math.PI), w.spawn('folk_monk', h.x + 2.4, h.z + 0.4, Math.PI)], ward = w.prop('hung_ward', h.x, h.z - 11);
      w.prop('speaking_circle', h.x, h.z - 0.4);
      const say = (abil: string, src: Actor, target: number | null, ms: number): void => { const t = w.ctx.state.serverNow(); w.emit({ e: 'fire', src: src.id, abil, target, x: src.x, z: src.z, yaw: Math.PI, at: t, hitAt: t + ms }); };
      for (const at of [200, 1150]) w.after(at, () => { for (const a of all) say('chorus_word', a, ward.id, 320); });
      w.after(1950, () => { say('chorus_last', ward, null, 0); });
    } },
    arms: { times: [0.12, 0.6, 1.18, 1.25, 1.4, 1.8], yaw: 0.5, run(w, o) { const h = s.hero(w, 'ranger', o); w.prop('brutes_maul', h.x + 2, h.z - 1.4); h.view.setGear(maul, true); w.after(100, () => w.aura(h, h, 'arms_brutes_maul', 0)); w.after(1150, () => { h.view.setGear(null, true); w.emit({ e: 'aura', dst: h.id, src: h.id, aura: 'arms_brutes_maul', on: false }); }); } },
    fell: holding({ ...s.shot('warrior', 'fell', 2.8, [0.12, 0.34, 0.5, 0.56, 0.66, 1], row), yaw: 0.55 }, axe),
    hook_and_haul: holding({ ...s.shot('warrior', 'hook_and_haul', 10, [0.08, 0.17, 0.26, 0.4, 0.6, 0.9]), yaw: 0.6 }, axe),
  };
}

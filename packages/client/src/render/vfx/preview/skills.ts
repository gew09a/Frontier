import { ABILITIES, type PlayerAbilityDef } from '@frontier/shared';
import type { Options, Scenario } from './scenarios.ts';
import type { Actor, FakeWorld } from './world.ts';

interface Stage {
  shot(cls: string, abil: string, dist: number, times: readonly number[], extra?: (w: FakeWorld, h: Actor, t: Actor, o: Options) => void, target?: string): Scenario;
  hero(w: FakeWorld, cls: string, o: Options, x?: number): Actor;
  foe(w: FakeWorld, def: string, dx: number, dist: number, o: Options, h: Actor): Actor;
  base(o: Options): number;
}

/** Everything taught later or by talents, one stage each: ?fx=<ability>. Times count from the moment it goes off. */
export function skillScenarios(s: Stage): Record<string, Scenario> {
  const crowd = (w: FakeWorld, h: Actor, _t: Actor, o: Options): void => { s.foe(w, 'skirmisher', 2.7, 2.4, o, h); s.foe(w, 'cultist', -2.6, 2.2, o, h); s.foe(w, 'skirmisher', 0.6, -2.6, o, h); };
  const far = (w: FakeWorld, h: Actor, _t: Actor, o: Options): void => { s.foe(w, 'skirmisher', 2.8, 9, o, h); s.foe(w, 'cultist', -2.6, 12, o, h); };
  const friends = (w: FakeWorld, h: Actor, _t: Actor, o: Options): void => { for (const [c, x, z] of [['warrior', 2.6, 1.5], ['ranger', -2.6, 2.2]] as const) w.face(w.spawn(c, h.x + x, s.base(o) + z, Math.PI), h); };
  const dog = (w: FakeWorld, h: Actor): void => { const d = w.spawn('hound', h.x - 1.7, h.z + 0.3, h.yaw); d.kind = 'npc'; d.hostile = false; d.meta = { owner: h.id }; };
  const cast = (d: PlayerAbilityDef, times: readonly number[]): number[] => times.map((t) => d.castMs / 1000 + t);
  const out: Record<string, Scenario> = {};
  const add = (abil: string, dist: number, times: readonly number[], extra?: Parameters<Stage['shot']>[4], more: Partial<Scenario> = {}, target?: string): void => { const d = ABILITIES[abil]!; out[abil] = { ...s.shot(d.classId, abil, dist, cast(d, times), extra, target), ...more }; };

  add('rush', 12, [0.05, 0.25, 0.45, 0.6, 0.68, 0.85], undefined, { yaw: 0.5 });
  for (const a of ['split_plate', 'hobble', 'gut']) add(a, 2.3, [0.06, 0.13, 0.18, 0.24, 0.4, 1.2]);
  add('put_down', 2.3, [0.06, 0.14, 0.2, 0.25, 0.36, 0.7]);
  add('harvest', 2.4, [0.08, 0.16, 0.24, 0.3, 0.42, 0.9], undefined, {}, 'brute');
  add('hail', 2.3, [0.1, 0.2, 0.36, 0.52, 0.7, 0.9]);
  add('reaping_wheel', 2.5, [0.1, 0.18, 0.24, 0.3, 0.42, 0.7], crowd, { pitch: 0.55 });
  for (const a of ['rouse', 'red_work', 'blood_up', 'grit', 'brace', 'last_stone']) add(a, 6, [0.05, 0.14, 0.26, 0.42, 0.8, 1.8], a === 'rouse' ? friends : undefined);
  add('no_one_passes', 4, [0.05, 0.14, 0.24, 0.36, 0.55, 0.9], crowd, { pitch: 0.55 });
  add('eye_of_storm', 2.6, [0.06, 0.16, 0.4, 0.62, 1.1, 1.9], crowd, { pitch: 0.55 });

  add('hush', 12, [0.05, 0.12, 0.2, 0.28, 0.36, 0.5]);
  add('rime_lance', 13, [-1, -0.1, 0.1, 0.3, 0.46, 0.7]);
  add('ember_brand', 12, [0.04, 0.1, 0.18, 0.26, 0.6, 2]);
  for (const a of ['glass_ward', 'clear_mind', 'stoke']) add(a, 9, [0.05, 0.16, 0.26, 0.4, 0.8, 1.8]);
  add('hoarfrost', 11, [0.05, 0.2, 0.4, 1.2, 3, 6.1], far, { pitch: 0.45 });
  add('lull', 11, [-0.8, 0.1, 0.3, 0.5, 1.2, 3]);
  add('flashfire', 5, [0.08, 0.16, 0.22, 0.3, 0.44, 0.7], (w, h, _t, o) => { s.foe(w, 'skirmisher', 2.8, 6, o, h); s.foe(w, 'cultist', -2.4, 7, o, h); });
  add('pyre', 11, [0.1, 0.24, 0.45, 1.3, 4, 9.2], far, { pitch: 0.45 });
  add('splinters', 12, [0.1, 0.24, 0.36, 0.5, 0.7, 1]);
  add('stillness', 11, [0.06, 0.14, 0.2, 0.32, 1.4, 4.3]);
  add('hollow_star', 11, [0.1, 0.3, 0.7, 2.4, 5.12, 5.3], far, { pitch: 0.4 });
  add('banked_embers', 9, [0.04, 0.12, 0.24, 0.5, 1.2, 2.1]); add('hearthward', 9, [0.04, 0.12, 0.24, 0.5, 1.2, 2.1]);
  add('gather_round', 9, [-0.8, 0.05, 0.15, 0.3, 0.5, 0.9], friends); add('last_lantern', 9, [0.05, 0.2, 0.4, 1.2, 3, 10.2], friends, { pitch: 0.45 });

  for (const a of ['pinning_shot', 'rattling_shot', 'last_word']) add(a, 13, [0.03, 0.12, 0.24, 0.3, 0.38, 0.7]);
  add('mark_prey', 13, [0.05, 0.12, 0.22, 0.3, 0.5, 1.2]);
  out.jaw_trap = { ...s.shot('ranger', 'jaw_trap', 7, [0.1, 0.5, 0.9, 1.5, 1.72, 2.6], (w, h, t) => { let at = h.z - 7; const walk = (): void => { at += 0.09; t.z = at; if (at < h.z - 1.4) w.after(20, walk); }; w.after(500, walk); }), pitch: 0.55, yaw: 0.7 };
  for (const a of ['field_dressing', 'smoke_pot', 'held_breath', 'both_of_us']) add(a, 9, [0.05, 0.16, 0.3, 0.45, 0.9, 2], a === 'both_of_us' ? dog : undefined);
  add('through', 14, [-0.9, -0.05, 0.12, 0.17, 0.24, 0.5], (w, h, _t, o) => { s.foe(w, 'cultist', 0.3, 9, o, h); s.foe(w, 'brute', -0.4, 20, o, h); });
  add('long_knife', 2.2, [0.05, 0.1, 0.14, 0.2, 0.3, 0.5]); add('flense', 2.2, [0.05, 0.11, 0.18, 0.26, 0.33, 0.5]);
  add('thornbed', 11, [0.1, 0.3, 0.5, 1.4, 4, 8.1], far, { pitch: 0.45 });
  add('knife_dance', 2.4, [0.08, 0.15, 0.3, 0.42, 0.62, 0.9], crowd, { pitch: 0.55 });
  add('call_hound', 9, [-0.5, 0.05, 0.15, 0.3, 0.6, 1.4]); add('sic_em', 10, [0.05, 0.3, 0.42, 0.62, 0.68, 0.9], dog, { yaw: 0.4 }); add('worry_heels', 9, [0.05, 0.15, 0.3, 0.5, 1, 2], dog);
  add('old_pack', 9, [0.05, 0.15, 0.3, 0.5, 1, 1.8], dog);
  return out;
}

import { appendFileSync } from 'node:fs';
import { CLASS_IDS, playerStats } from '@frontier/shared';
import { createArena, emptyField } from './arena.ts';
import { dress } from './balance.ts';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { GOOD, PLAY } from './rotations.ts';
const OLD: any = { warrior: { p: 1.5, h: 9 }, mage: { p: 2, h: 6 }, ranger: { p: 1.6, h: 6.5 } };
function dpsOf(c: any, L: number, st: any, runs: number): number {
  let sum = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0, level: L }]), seed), e = a.enemy('skirmisher');
    e.stats = { ...e.stats, maxHp: 1e9 }; e.hp = 1e9; e.def = { ...e.def, abilities: [], speed: 0, auto: { ...e.def.auto, range: 50, intervalMs: 1700 }, leashRadius: 1e9 };
    const s = a.join(c, 0, c === 'warrior' ? 2.4 : 16); s.p.god = true; setLevel(a.zone, s.p, L); s.p.stats = { ...s.p.stats, ...st };
    a.run(60_000, () => { PLAY[c as 'mage'](a, s, { target: () => e }, GOOD); return false; });
    sum += (1e9 - e.hp) / 60;
  }
  return sum / runs;
}
const f = '/tmp/w-logs/gear/probe4.txt', ar = createArena(emptyField([]), 1);
for (const L of [5, 11, 20, 50]) for (const c of CLASS_IDS) {
  const k = (L + 1) * 1.35, bare = playerStats(c, L), s = ar.join(c, 0, 0); dress(s.p, L);
  const now = playerStats(c, L, { gear: Object.values(s.p.inv.gear) }), was = { ...bare, power: bare.power + Math.round(OLD[c].p * k), crit: bare.crit + (c === 'ranger' ? 0.0012 * k : 0), maxHp: bare.maxHp + Math.round(OLD[c].h * k) };
  const strip = (x: any) => ({ power: x.power, crit: x.crit, haste: x.haste, guard: x.guard, spirit: x.spirit });
  appendFileSync(f, `${c} ${L}: damage ${(dpsOf(c, L, strip(now), 16) / dpsOf(c, L, strip(was), 16)).toFixed(3)}, all health ${(now.maxHp / was.maxHp).toFixed(3)}, armor ${now.armor}\n`);
}
appendFileSync(f, 'end\n');

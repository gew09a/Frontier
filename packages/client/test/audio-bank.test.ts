import { describe, expect, it } from 'vitest';
import { ABILITIES, ENEMIES, ENEMY_ABILITIES } from '@frontier/shared';
import { BANK, renderTake, SOUND_NAMES, soundDef, type SoundName } from '../src/audio/bank.ts';
import { measure, type Measure } from '../src/audio/dsp.ts';
import { autoSwing, barkOf, material, soundsFor } from '../src/audio/table.ts';

const takes = new Map<SoundName, Float32Array>(), stats = new Map<SoundName, Measure>();
const take = (n: SoundName) => { let d = takes.get(n); if (!d) { d = renderTake(n, 0); takes.set(n, d); } return d; };
const stat = (n: SoundName) => { let m = stats.get(n); if (!m) { m = measure(take(n)); stats.set(n, m); } return m; };

describe('sound bank', () => {
  it('renders every sound clean: finite, centred, at its mix level, no dead air in front', () => {
    for (const n of SOUND_NAMES) {
      const d = take(n), m = stat(n), def = soundDef(n);
      expect(d.every(Number.isFinite), n).toBe(true);
      expect(Math.abs(m.dc), `${n} dc`).toBeLessThan(0.002);
      expect(m.peakDb, `${n} peak`).toBeLessThanOrEqual(def.peak + 0.1);
      expect(m.peakDb, `${n} peak`).toBeGreaterThan(def.peak - 3.5);
      expect(m.peakDb, `${n} headroom`).toBeLessThanOrEqual(-10);
      expect(m.seconds, `${n} length`).toBeGreaterThan(0.02);
      if (!def.loop) expect(Math.abs(d.at(-1)!), `${n} ends in silence`).toBeLessThan(0.0005);
    }
  });

  it('answers within a frame: hits speak in their first 12 ms', () => {
    for (const n of ['hit_armor', 'hit_flesh', 'hit_stone', 'shield_slam', 'shield_bash', 'bow_loose', 'arrow_hit', 'arcane_release', 'interrupt', 'slam', 'crit'] as const) {
      const d = take(n), peak = 10 ** (soundDef(n).peak / 20);
      let first = 0;
      while (first < d.length && Math.abs(d[first]!) < peak * 0.25) first++;
      expect(first / 44.1, n).toBeLessThan(12);
    }
  });

  it('gives repeats different takes and the same take twice the same samples', () => {
    for (const n of ['hit_armor', 'swing_light', 'step_grass'] as const) {
      expect(renderTake(n, 0)).toEqual(renderTake(n, 0));
      expect(renderTake(n, 1)).not.toEqual(renderTake(n, 0));
      expect(soundDef(n).takes).toBeGreaterThanOrEqual(4);
    }
  });

  it('loops without a click at the seam', () => {
    for (const n of SOUND_NAMES) {
      if (!soundDef(n).loop) continue;
      const d = take(n);
      let biggest = 0;
      for (let i = 1; i < d.length; i++) biggest = Math.max(biggest, Math.abs(d[i]! - d[i - 1]!));
      expect(Math.abs(d[0]! - d.at(-1)!), n).toBeLessThanOrEqual(biggest);
    }
  });

  it('keeps the hierarchy: big moments over hits over ticks over feet', () => {
    const loud = (n: SoundName) => stat(n).loudDb;
    for (const big of ['slam', 'interrupt', 'dread_hit', 'arcane_hit', 'shield_slam'] as const) for (const hit of ['hit_armor', 'hit_flesh', 'arrow_hit'] as const) expect(loud(big), `${big} > ${hit}`).toBeGreaterThan(loud(hit) + 3);
    for (const quiet of ['hot_tick', 'dot_tick', 'step_grass', 'step_ash', 'ui_click'] as const) expect(loud(quiet), quiet).toBeLessThan(loud('hit_flesh') - 9);
    expect(loud('arrow_heavy')).toBeGreaterThan(loud('arrow_hit') + 3);
    // Nothing important may live only in the sub bass, where a laptop has no speaker.
    for (const n of ['hit_armor', 'hit_flesh', 'shield_slam', 'fire_hit', 'arcane_hit', 'interrupt', 'dread_charge'] as const) expect(stat(n).centroidHz, n).toBeGreaterThan(230);
  });

  it('has a voice for every ability, enemy and body', () => {
    for (const def of [...Object.values(ABILITIES), ...Object.values(ENEMY_ABILITIES)]) {
      const s = soundsFor(def.id, def);
      if (def.id !== 'defensive_stance' && def.id !== 'renewing_light') expect(Object.keys(s).length, def.id).toBeGreaterThan(0);
      if ('telegraph' in def) expect(s.land, def.id).toBeDefined();
      if (def.projectileSpeed > 0) expect(s.hit, def.id).toBeDefined();
    }
    for (const id of Object.keys(ENEMIES)) for (const n of [barkOf(id), material(id), autoSwing(id)]) expect(n && n in BANK, id).toBe(true);
    const fresh = { ...ABILITIES.firebolt!, id: 'new_spell' };
    expect(soundsFor('new_spell', fresh)).toMatchObject({ castLoop: 'fire_cast', release: 'fire_release', hit: 'fire_hit' });
  });
});

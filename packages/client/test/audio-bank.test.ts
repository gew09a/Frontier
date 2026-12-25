import { describe, expect, it } from 'vitest';
import { BROOK, ABILITIES, AREAS, ENEMIES, ENEMY_ABILITIES, GALLERY, PEOPLE, REALM_ABILITIES, THINGS } from '@frontier/shared';
import { wading } from '../src/audio/world.ts';
import { BEDS, bedsAt, bedsOnLand, type BedName } from '../src/audio/ambience.ts';
import { BANK, renderTake, SOUND_NAMES, soundDef, type SoundName } from '../src/audio/bank.ts';
import { measure, type Measure } from '../src/audio/dsp.ts';
import { LAND_SOUNDS, createEar } from '../src/audio/lands.ts';
import { VALE_SOUNDS, callsInVale } from '../src/audio/vale.ts';
import { ABILITY_SOUNDS, thingSound, autoSwing, barkOf, deathOf, material, soundsFor, stepOf } from '../src/audio/table.ts';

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
  }, 240_000); // It renders all there are. On a busy machine that takes more than a minute.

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
      if (def.id !== 'defensive_stance') expect(Object.keys(s).length, def.id).toBeGreaterThan(0);
      if ('telegraph' in def) expect(s.land, def.id).toBeDefined();
      if (def.projectileSpeed > 0) expect(s.hit, def.id).toBeDefined();
    }
    for (const id of Object.keys(ENEMIES)) for (const n of [barkOf(id), material(id), autoSwing(id)]) expect(n && n in BANK, id).toBe(true);
    const fresh = { ...ABILITIES.firebolt!, id: 'new_spell' };
    expect(soundsFor('new_spell', fresh)).toMatchObject({ castLoop: 'fire_cast', release: 'fire_release', hit: 'fire_hit' });
  });

  it('leaves no creature and no thing of Briarvale to a stand-in', () => {
    for (const id of Object.keys(ENEMY_ABILITIES)) if (id !== 'e_burning_death' && !(id in REALM_ABILITIES) && !id.includes(':') && !id.startsWith('h_')) expect(ABILITY_SOUNDS[id] ?? ABILITY_SOUNDS[ENEMY_ABILITIES[id]!.like ?? ''], id).toBeDefined();
    for (const id of Object.keys(ENEMIES)) { expect(deathOf(id) in BANK, id).toBe(true); const step = stepOf(id); if (step) expect(step in BANK, id).toBe(true); }
    for (const id of Object.keys(THINGS)) expect(thingSound(id as keyof typeof THINGS) in BANK, id).toBe(true);
    // Throats: eleven kinds of creature, eleven kinds of noise.
    const barks = ['boar', 'wolf', 'bear', 'bogling', 'mudwallow', 'burrowkin', 'tallowick', 'spinner', 'silkmother', 'cutthroat', 'rusk', 'skeleton', 'wight', 'hollow_king'].map(barkOf);
    expect(new Set(barks).size).toBe(barks.length);
  });

  it('does not stretch a wind-up into another creature to fit its cast bar', () => {
    for (const def of [...Object.values(ABILITIES), ...Object.values(ENEMY_ABILITIES)]) {
      const once = soundsFor(def.id, def).castOnce;
      if (!once) continue;
      const rate = soundDef(once).len / (def.castMs / 1000);
      expect(rate, `${def.id} ${once}`).toBeGreaterThan(0.7);
      expect(rate, `${def.id} ${once}`).toBeLessThan(1.35);
    }
  });

  it('keeps creatures below blows, feet below everything, and blasts on top', () => {
    const loud = (n: SoundName) => stat(n).loudDb;
    for (const n of ['bark_boar', 'bark_wolf', 'bark_bogling', 'bark_burrowkin', 'bark_spider', 'bark_bandit', 'bark_skeleton', 'bark_wight'] as const) { expect(stat(n).seconds, `${n} is short`).toBeLessThan(1); expect(loud(n), n).toBeLessThan(loud('keg_blast') - 6); }
    for (const n of ['step_skitter', 'step_paw', 'step_wet', 'step_bone'] as const) expect(loud(n), n).toBeLessThan(loud('hit_flesh') - 9);
    for (const n of ['keg_blast', 'mudwave', 'geyser', 'thorns', 'maul'] as const) expect(loud(n), n).toBeGreaterThan(loud('hit_flesh') + 3);
    for (const n of ['learned', 'tale_paid', 'discovered'] as const) expect(loud(n), `${n} is smaller than a level`).toBeLessThan(loud('level_up') - 3);
  });
});

describe('the land', () => {
  const at = (zone: string, x: number, z: number) => { const out = Object.fromEntries(BEDS.map((b) => [b, 0])) as Record<BedName, number>; bedsAt(zone, x, z, out); return out; };
  const inn = Object.values(PEOPLE).find((p) => p.inn)!;

  it('is cold everywhere but by the fire', () => {
    const fire = at('briarvale', inn.x, inn.z), keep = at('briarvale', AREAS.thornkeep.x, AREAS.thornkeep.z);
    expect(fire.hearth).toBeGreaterThan(1);
    expect(keep.hearth).toBe(0);
    expect(keep.cold_wind).toBeGreaterThan(fire.cold_wind * 2);
    expect(at('briarvale', AREAS.southwood.x, AREAS.southwood.z).tree_wind).toBeGreaterThan(0.8);
    expect(at('briarvale', AREAS.stillmere.x, AREAS.stillmere.z).lake_lap).toBeGreaterThan(0.8);
  });

  it('has no place in the vale without a sound of its own, by day or after dark', () => {
    const ids = Object.keys(AREAS) as (keyof typeof AREAS)[], signs = new Map<string, string>();
    for (const id of ids) {
      const p = VALE_SOUNDS[id], { x, z } = AREAS[id];
      expect(callsInVale(x, z, 0), id).toBe(p.day);
      for (const n of [...p.day, ...p.night ?? []]) expect(n[0] in BANK, `${id} ${n[0]}`).toBe(true);
      // Whoever sings, circles or caws by day does not do it in the dark.
      for (const [n] of p.night ?? p.day) expect(['crow', 'songbird', 'hawk', 'gull_far', 'hen'], `${id} by night`).not.toContain(n);
      const sign = JSON.stringify([p.day, p.beds]); expect(signs.get(sign), `${id} sounds like another place`).toBeUndefined(); signs.set(sign, id);
    }
    // Between the places as well: birds in the fields, other ones towards the castle.
    expect(callsInVale(60, 150, 0)).not.toBe(callsInVale(60, -60, 0)); expect(callsInVale(60, 150, 1)).not.toBe(callsInVale(60, 150, 0));
  });

  it('keeps bees in the hives, crickets in the grass after dark, and the wind out of the mine', () => {
    const hives = at('briarvale', AREAS.hives.x, AREAS.hives.z), out = Object.fromEntries(BEDS.map((b) => [b, 0])) as Record<BedName, number>;
    expect(hives.bees).toBeGreaterThan(0.8); expect(at('briarvale', AREAS.larkwell.x, AREAS.larkwell.z).bees).toBe(0);
    bedsAt('briarvale', AREAS.hives.x, AREAS.hives.z, out, 1); expect(out.bees).toBeLessThan(0.5);
    bedsAt('briarvale', AREAS.goldmeadow.x, AREAS.goldmeadow.z, out, 1); expect(out.insects).toBeGreaterThan(at('briarvale', AREAS.goldmeadow.x, AREAS.goldmeadow.z).insects);
    const mine = at('briarvale', GALLERY.chamber.x, GALLERY.chamber.z); expect(mine.hall_air).toBeGreaterThan(0.4); expect(mine.cold_wind).toBeLessThan(0.6);
    // Nothing of it is ever loud: all beds together stay under what a single blow has.
    const db = (b: BedName): number => 10 ** (stat(b).loudDb / 20), hit = 10 ** (stat('hit_flesh').loudDb / 20);
    for (const a of Object.values(AREAS)) for (const night of [0, 1]) { bedsAt('briarvale', a.x, a.z, out, night); expect(Math.hypot(...BEDS.map((b) => out[b] * db(b))), a.id).toBeLessThan(hit * 0.4); }
  }, 60_000);

  it('has a brook one hears before one sees it, and wet feet in it but not on its bridge', () => {
    const p = BROOK[40]!, q = BROOK[41]!, l = Math.hypot(q.x - p.x, q.z - p.z), off = (m: number): number => at('briarvale', p.x - ((q.z - p.z) / l) * m, p.z + ((q.x - p.x) / l) * m).stream;
    expect(off(0)).toBeGreaterThan(0.9); expect(off(12)).toBeLessThan(off(4)); expect(off(12)).toBeGreaterThan(0.1); expect(at('briarvale', AREAS.thornkeep.x, AREAS.thornkeep.z).stream).toBe(0);
    expect(wading({ x: p.x, y: p.y - 0.5, z: p.z })).toBe(true); expect(wading({ x: p.x, y: p.y + 1, z: p.z })).toBe(false); expect(wading({ x: AREAS.larkwell.x, y: 5, z: AREAS.larkwell.z })).toBe(false);
  });

  it('leaves the volcano to the frontier', () => {
    expect(at('briarvale', 0, 120).volcano).toBe(0);
    expect(at('frontier', 0, 0).volcano).toBeGreaterThan(0);
    expect(at('frontier', 0, 0).hearth).toBe(0);
  });

  it('has a sound for every land of the continent, and no volcano where there is none', () => {
    for (const [biome, l] of Object.entries(LAND_SOUNDS)) {
      expect(l.calls.length, biome).toBeGreaterThan(0);
      for (const [name] of l.calls) expect(name in BANK, `${biome}: ${name}`).toBe(true);
      expect((l.cold ?? 0) + (l.wind ?? 0) + (l.trees ?? 0) + (l.insects ?? 0) + (l.sand ?? 0) + (l.fire ?? 0), biome).toBeGreaterThan(0.6);
      expect(l.fire === undefined, biome).toBe(!['ashland', 'lavafield', 'rift'].includes(biome));
    }
    const ear = createEar(), out = Object.fromEntries(BEDS.map((b) => [b, 0])) as Record<BedName, number>;
    // The whole look around at once the first time, then piece by piece.
    ear.listen(0, 0, 0); bedsOnLand(ear, out);
    expect(Object.values(out).some((v) => v > 0)).toBe(true);
    ear.listen(0, 400, 0);
    const before = ear.wind;
    for (let i = 0; i < 40; i++) ear.listen(0, 400, 0);
    expect(ear.wind, 'on wings there is only wind').toBeGreaterThan(before);
    expect(ear.insects + ear.trees + ear.surf + ear.stream + ear.lap).toBe(0);
  });
});

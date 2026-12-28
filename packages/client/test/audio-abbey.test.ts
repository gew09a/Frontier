import { describe, expect, it } from 'vitest';
import { DUNGEONS, groundOf, mulberry32, type RoomDef } from '@frontier/shared';
import { VALLEY_ROOMS, createValley, valleyBeds, workHere, type Around } from '../src/audio/abbeyValley.ts';
import { BANK, renderTake, soundDef, type SoundName } from '../src/audio/bank.ts';
import { measure } from '../src/audio/dsp.ts';
import type { Mixer } from '../src/audio/mixer.ts';

/** The abbey with one's eyes shut: does one hear where one is, how far one has come, and who has fallen? */
const def = DUNGEONS.drowned_abbey, g = groundOf(def.id), room = (id: string): RoomDef => def.rooms.find((r) => r.id === id)!, NOTHING = Object.fromEntries(['river_over', 'fall_near', 'fall_far', 'choir_near', 'choir_far', 'wet_wind', 'murmur', 'press_run', 'hearth', 'surf'].map((k) => [k, 0])) as ReturnType<typeof valleyBeds>;
const hear = (id: string, x: number, z: number, o: Partial<Around> = {}): ReturnType<typeof valleyBeds> => valleyBeds({ x, y: 5, z, room: room(id), still: false, down: new Set(), choked: false, fires: [{ x: 83, z: 128 }], out: { x: 80.4, z: 130.4 }, ...o }, { ...NOTHING });

describe('the valley by ear', () => {
  it('one hears from the first step out of the rock what one finds an hour later, and it comes nearer', () => {
    const sight = hear('sight', 58, 88), court = hear('court', 27, -56), nave = hear('nave', -18, -88);
    expect(sight.fall_far).toBeGreaterThan(0.1); expect(sight.choir_far).toBeGreaterThan(0); expect(sight.river_over).toBe(1);
    expect(court.fall_far + court.fall_near).toBeGreaterThan(sight.fall_far * 2); expect(court.choir_far).toBeGreaterThan(sight.choir_far * 2);
    expect(nave.choir_near).toBeGreaterThan(0.9); expect(nave.choir_far).toBe(0); expect(nave.river_over).toBeLessThan(0.5);
    // In the lodge there is still the sea of the other side of the door.
    expect(hear('lodge', 82, 130.6).surf).toBeGreaterThan(0.2); expect(sight.surf).toBe(0); expect(hear('lodge', 83, 129).hearth).toBeGreaterThan(0.5);
  });
  it('at the stroke everybody is quiet, and whoever has fallen takes his noise with him', () => {
    const at = (o: Partial<Around>) => [hear('town', -30, 45, o).murmur, hear('vines', -34, 100, o).press_run, hear('nave', -18, -88, o).choir_near];
    const [talk, press, song] = at({}), [t2, p2, s2] = at({ still: true });
    expect(talk).toBeGreaterThan(0.9); expect(t2).toBe(0); expect(p2).toBeLessThan(press! * 0.5); expect(s2).toBeLessThan(song! * 0.2);
    expect(at({ down: new Set(['precentor', 'cellarer']) }).slice(1)).toEqual([0, 0]);
    expect(hear('nave', -18, -88, { choked: true }).fall_near).toBeLessThan(hear('nave', -18, -88).fall_near * 0.5);
  });
  it('every room has something to say, and a boot knows wood from stone and stone from mud', () => {
    for (const r of def.rooms) for (const n of VALLEY_ROOMS[r.sound ?? '']?.calls ?? []) expect(n in BANK, `${r.id} ${n}`).toBe(true);
    const played: string[] = [], mix = { play: (n: string) => { played.push(n); return null; }, listen() {}, voices: 0 } as unknown as Mixer, v = createValley(mix, mulberry32(4)), met = new Set<SoundName>();
    for (const t of g.tiers) for (let x = Math.ceil(t.bounds.minX); x < t.bounds.maxX; x += 3) for (let z = Math.ceil(t.bounds.minZ); z < t.bounds.maxZ; z += 3) if (t.inside(x, z)) met.add(v.step(x, z, t.sheet));
    expect([...met].sort()).toEqual(['step_dirt', 'step_stone', 'step_wood']);
    // The bell is heard in the vines, once each round, and the rope before it.
    const d = { id: def.id, bosses: {}, used: [], open: [], clocks: { bell: { from: 0 } }, pools: {} } as never, me = { x: 0, y: 32, z: 126, sheet: 0 };
    for (let now = 0; now < 180_000; now += 100) v.update(0.1, d, me, false, now);
    expect(played.filter((n) => n === 'bell_under')).toHaveLength(2); expect(played.filter((n) => n === 'rope_run')).toHaveLength(2); expect(played).toContain('snip'); expect(played).not.toContain('knock');
  });
  it('nobody works in a smithy', () => {
    const at = (id: string, doing: string) => { const p = def.packs.find((q) => q.id === id)!; return workHere(doing, p.x, p.z, p.tier ? 2 : 0)?.name; };
    expect([at('pruners', 'chop'), at('carters', 'hammer'), at('knockers', 'hammer'), at('lead_men', 'hammer')]).toEqual(['snip', 'axe', 'knock', 'anvil']); expect(workHere('talk', 0, 0, 0)).toBeNull();
  });
  it('is never as loud as a blow, wherever one stands', () => {
    const loud = new Map<string, number>(), of = (n: string): number => { let v = loud.get(n); if (v === undefined) loud.set(n, v = 10 ** (measure(renderTake(n as SoundName, 0)).loudDb / 20)); return v; }, hit = of('hit_flesh');
    let worst = 0, where = '';
    for (let x = -112; x < 96; x += 8) for (let z = -205; z < 136; z += 8) { const r = g.tiers[0]!.at(x, z)?.room; if (!r) continue; const b = hear(r.id, x, z), sum = Math.hypot(...Object.entries(b).map(([n, v]) => v * of(n))); if (sum > worst) { worst = sum; where = `${r.id} ${x},${z}`; } }
    console.log('loudest', where, (20 * Math.log10(worst / hit)).toFixed(1), 'dB against a blow', [...loud].map(([n, v]) => `${n} ${(20 * Math.log10(v)).toFixed(0)}`).join(' '), 'long', soundDef('choir_near').len.toFixed(1));
    expect(worst, where).toBeLessThan(hit * 0.6);
  }, 60_000);
});

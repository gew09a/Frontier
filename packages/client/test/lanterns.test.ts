import { describe, expect, it } from 'vitest';
import { BOOKS, FOOTPRINTS, VALE_STRUCTURES, installLand, landInstalled, planOf, townOf, valeSmall, valeVillages, type Land, type StructureKind } from '@frontier/shared';
import { beyond, far, seenFrom, withinRim, type Town } from '@frontier/shared/town';
import { lanternsIn } from '../src/render/env/continent/lanterns.ts';
import { shineOf } from '../src/render/env/continent/lamps.ts';
import { valeLamps, valeLanterns } from '../src/render/env/vale/lanterns.ts';

const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(): Land };
if (!landInstalled()) installLand(readLand());

/** Light where people walk after dark: enough of it, and none of it in anybody's way. */
type Pt = { x: number; z: number };
const lampsOf = (things: readonly { kind: string; x: number; z: number; yaw: number }[]): { x: number; z: number; r: number }[] => things.flatMap((s) => { const l = shineOf(s.kind); if (!l) return []; const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [{ x: s.x + l.x * c + l.z * n, z: s.z - l.x * n + l.z * c, r: l.r }]; });
/** As bright as one needs it to see where one treads. */
const lit = (lamps: readonly { x: number; z: number; r: number }[], p: Pt): boolean => lamps.some((l) => far(l, p) < l.r * 0.72);
const along = (t: Town, kind: string): Pt[] => t.streets.filter((s) => s.kind === kind).flatMap((s) => Array.from({ length: Math.floor(s.line.length / 2) }, (_, i) => s.line.on(i * 2)));

describe('lanterns', () => {
  it('stand against something solid, in no street and before no door, and leave no high street of a town in the dark', () => {
    const wrong: string[] = [], bright: number[] = [], before: number[] = [];
    for (const b of BOOKS.filter((_, i) => i % 3 === 0)) for (const p of planOf(b.id)!.places.values()) {
      const t = p.hub?.town ? townOf(p.hub) : null; if (!t) continue; const all = lanternsIn(t), things = [...t.structures, ...t.small];
      for (const l of all) {
        const say = (what: string): void => { wrong.push(`${t.input.id}: a lantern ${what} at ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`); };
        const near = Math.min(...things.map((s) => { const f = FOOTPRINTS[s.kind]; return f.k === 'none' ? 9 : f.k === 'circle' ? far(s, l) - f.r * s.s : beyond({ x: s.x, z: s.z, yaw: s.yaw, hx: f.hx * s.s, hz: f.hz * s.s }, l); }), ...t.trees.map((q) => far(q, l) - q.r));
        // Round a fountain it stands a step away from the rim people sit on.
        if (near > (t.structures.some((s) => s.kind === 'fountain' && far(s, l) < 4) ? 0.5 : 0.3)) say(`leans on nothing (${near.toFixed(2)} m)`);
        if (near < -0.05) say('stands inside something');
        for (const s of t.streets) if (s.line.near(l).d < s.half * 0.75) say(`stands in a ${s.kind}`);
        for (const [k, d] of t.doors) if (far(d, l) < 1) say(`stands before the door of ${k}`);
      }
      if (t.input.stage < 5) continue; const main = along(t, 'main'), old = lampsOf(things), now = lampsOf([...things, ...all]); before.push(main.filter((q) => lit(old, q)).length / main.length); bright.push(main.filter((q) => lit(now, q)).length / main.length);
    }
    expect(wrong.slice(0, 20), `${wrong.length} mistakes`).toEqual([]);
    expect(Math.min(...bright)).toBeGreaterThan(0.75); expect(Math.min(...bright)).toBeGreaterThan(Math.min(...before));
  }, 300_000);

  it('light Larkwell: its square, the ground before the old gate, and the ways between', () => {
    const lamps = valeLamps(), town = valeVillages().find((v) => v.town.input.stage >= 5)!.town, rim = town.market!.rim; let all = 0, on = 0;
    for (let x = -40; x <= 40; x += 2) for (let z = -40; z <= 40; z += 2) { const p = { x: town.x + x, z: town.z + z }; if (withinRim(rim, p.x, p.z)) { all++; if (lit(lamps, p)) on++; } }
    expect(on / all).toBeGreaterThan(0.6);
    // Nobody leans a lantern into a house, or where a hand's breadth of it would hang in a wall.
    const solid = [...VALE_STRUCTURES, ...valeSmall()].filter((s) => FOOTPRINTS[s.kind as StructureKind]?.k === 'box'); for (const l of valeLanterns()) for (const s of solid) { const f = FOOTPRINTS[s.kind] as { hx: number; hz: number }, [u, v] = seenFrom(s, l); expect(Math.abs(u) < f.hx * s.s - 0.05 && Math.abs(v) < f.hz * s.s - 0.05, `${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBe(false); }
  }, 120_000);
});

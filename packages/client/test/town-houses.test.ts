import { describe, expect, it } from 'vitest';
import { STYLES } from '../src/render/env/kit/city/culture.ts';
import { hasEyes } from '../src/render/env/kit/eyes.ts';
import { KIT, type KitId } from '../src/render/env/kit/structures.ts';
import { FOOTPRINTS, installLand, landInstalled, type Land, type Structure } from '@frontier/shared';
import { foundingSites, layoutOf, newSettlement, setStage } from '@frontier/shared/settlements';
import { scenery } from '../src/render/env/settlements/source.ts';
import { passageOf } from '../src/render/env/showers.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(): Land };
if (!landInstalled()) installLand(readLand());

/** Fronts that are gates, and tents: they have an opening there and no window. */
const FRONT_IS_A_GATE = /(tolbooth|storehouse|smithy|tithe_barn|barn|byre|stables|warehouse|lodge)(_open)?$/, TENT = /^steppe\./;
/** The desert builds of clay, with models of its own; the other countries only paint and roof the same houses. */
const OWN_SHAPE = /^(desert\.)?[^.]+$/;

describe('the houses of a town', () => {
  it('turn no wall without a window to anybody', () => {
    const blank: string[] = []; let seen = 0;
    for (const id of (Object.keys(KIT) as KitId[]).filter((k) => hasEyes(k) && OWN_SHAPE.test(k) && !TENT.test(k))) {
      for (let v = 0; v < KIT[id].variants; v++) {
        // Where its walls are, at the height of a head: some models do not stand on their own middle.
        const prop = KIT[id].build(v, 0), box = [Infinity, -Infinity, Infinity, -Infinity], got = [0, 0, 0, 0]; seen++;
        // Cut through at the height of a face: a wall in one piece has no corner there, only edges that go past.
        for (const { poly: { p, f } } of prop) for (let t = 0; t < f.length; t += 3) for (let e = 0; e < 3; e++) {
          const a = f[t + e]! * 3, b = f[t + ((e + 1) % 3)]! * 3, ya = p[a + 1]! - 1.6, yb = p[b + 1]! - 1.6; if (ya * yb >= 0) continue;
          const k = ya / (ya - yb), x = p[a]! + (p[b]! - p[a]!) * k, z = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * k;
          box[0] = Math.min(box[0]!, x); box[1] = Math.max(box[1]!, x); box[2] = Math.min(box[2]!, z); box[3] = Math.max(box[3]!, z);
        }
        const cx = (box[0]! + box[1]!) / 2, cz = (box[2]! + box[3]!) / 2, hx = (box[1]! - box[0]!) / 2, hz = (box[3]! - box[2]!) / 2;
        // The front, the right, the back and the left, as one sees them from outside.
        for (const { poly, paint } of prop) if (paint.glow !== undefined) for (let i = 0; i < poly.p.length; i += 3) {
          const x = poly.p[i]! - cx, z = poly.p[i + 2]! - cz, along = Math.abs(x) < hx * 0.95, deep = Math.abs(z) < hz * 0.9;
          if (z > hz * 0.45 && along) got[0]!++;
          if (x > hx * 0.66 && deep) got[1]!++;
          if (z < -hz * 0.45 && along) got[2]!++;
          if (x < -hx * 0.66 && deep) got[3]!++;
        }
        const names = ['front', 'right', 'back', 'left'].filter((_, i) => !got[i] && !(i === 0 && FRONT_IS_A_GATE.test(id))); if (names.length) blank.push(`${id} ${v}: ${names.join(', ')}`);
      }
    }
    expect(seen).toBeGreaterThan(60);
    expect(blank).toEqual([]);
  });
  it('wear the colours of their country, walls and roof', () => {
    const colours = (id: KitId, v: number, surf: string): Set<string> => new Set(KIT[id].build(v, 1).flatMap(({ paint }) => (paint.surf === surf && typeof paint.c === 'string' ? [paint.c] : []))), foreign: string[] = [];
    // Those that have no carpenters of their own and only paint what everybody builds.
    for (const [land, st] of Object.entries(STYLES)) if (land !== 'desert') for (const kind of ['gable_house', 'high_house', 'cottage', 'fine_house'] as const) for (let v = 0; v < KIT[kind].variants; v++) {
      const id = `${land}.${kind}` as KitId; if (KIT[id].variants !== KIT[kind].variants) continue;
      const own = new Set<string>([...st.wall, ...st.roof, ...st.thatch]), plain = new Set([...colours(kind, v, 'plaster'), ...colours(kind, v, 'slate')]), now = new Set([...colours(id, v, st.wallSurf), ...colours(id, v, st.roofSurf)]);
      for (const c of now) if (plain.has(c) && !own.has(c)) foreign.push(`${id} ${v}: ${c}`);
    }
    expect([...new Set(foreign)]).toEqual([]);
  });
  it('of a town that grew are asked for a roof overhead like all others, and the trees among them give none', () => {
    const site = foundingSites().find((q) => q.id === 'hollowdown_founding')!, s = newSettlement({ ...site, origin: 'site', name: 'Testing' }); setStage(s, 6); s.built = [{ kind: 'bulwark', lot: 'ring' }];
    const { cells } = scenery(layoutOf(s)), all = [...cells.values()].flat(); expect(all.some((q) => (q.kind as string) in FOOTPRINTS === false), 'trees come along with the houses').toBe(true);
    expect(all.filter((q) => passageOf(q as unknown as Structure)).length).toBeGreaterThan(0);
  });
});

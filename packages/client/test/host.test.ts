import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ENEMIES, HOST_ENEMIES, HOST_FOOTPRINTS, HOST_KINDS, type HostStructureKind } from '@frontier/shared';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { HOST_KIT, HOST_MADE } from '../src/render/env/kit/host/index.ts';
import { HOST_LIT } from '../src/render/env/kit/host/lit.ts';
import { KNOWN_CHARACTERS } from '../src/render/characters/registry.ts';
import { FRONTIER_KINDS } from '../src/render/env/kit/structures.ts';

const told = (list: string[]): string[] => (list.length ? [`${list.length}:\n${list.join('\n')}`] : []);
const each = (check: (k: HostStructureKind, v: number) => (string | false)[]): string[] => HOST_MADE.flatMap((k) => Array.from({ length: HOST_KIT[k].variants }, (_, v) => check(k, v).filter((x): x is string => x !== false).map((x) => `${k}:${v} ${x}`)).flat());
const made = new Map<string, THREE.BufferGeometry>();
const of = (k: HostStructureKind, v: number, d: 0 | 1): THREE.BufferGeometry => { const key = `${k}:${v}:${d}`; let g = made.get(key); if (!g) { g = propGeometry(HOST_KIT[k].build(v, d)); made.set(key, g); } return g; };
const tris = (g: THREE.BufferGeometry): number => g.index!.count / 3;
const GREAT = (k: string): boolean => k.startsWith('kiln_');
/** How far it reaches between knee and head: that is what one bumps into. Leaves give way. */
function reach(g: THREE.BufferGeometry, from = 0.5, to = 1.7): { x: number; z: number; r: number; clear: number } {
  const p = g.getAttribute('position'), t = g.getAttribute('aTexN'), idx = g.index!.array, out = { x: 0, z: 0, r: 0, clear: Infinity };
  for (let q = 0; q < idx.length; q += 3) { const v = [idx[q]!, idx[q + 1]!, idx[q + 2]!]; if (t.getW(v[0]!) > 23) continue; for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const ya = p.getY(v[a]!), yb = p.getY(v[b]!); if (Math.max(ya, yb) < from || Math.min(ya, yb) > to) continue; for (const y of [Math.max(from, Math.min(ya, yb)), Math.min(to, Math.max(ya, yb))]) { const k = Math.abs(yb - ya) < 1e-6 ? 0 : (y - ya) / (yb - ya), x = Math.abs(p.getX(v[a]!) + (p.getX(v[b]!) - p.getX(v[a]!)) * k), z = Math.abs(p.getZ(v[a]!) + (p.getZ(v[b]!) - p.getZ(v[a]!)) * k); out.x = Math.max(out.x, x); out.z = Math.max(out.z, z); out.r = Math.max(out.r, Math.hypot(x, z)); out.clear = Math.min(out.clear, x); } } }
  return out;
}

describe('what the Host builds', () => {
  it('costs little, and less from afar', () => {
    expect(told(each((k, v) => { const near = tris(of(k, v, 0)), far = tris(of(k, v, 1)), most = GREAT(k) ? [16_000, 4_500] : [6_500, 1_300]; return [!of(k, v, 0).getAttribute('position').array.every(Number.isFinite) && 'has a corner that is nowhere', near > most[0]! && `near ${near}`, (far > most[1]! || far > near) && `far ${near}/${far}`]; }))).toEqual([]);
  });
  it('stands where one bumps into it', () => {
    expect(told(each((k, v) => {
      const f = HOST_FOOTPRINTS[k], m = reach(of(k, v, 0)), slack = GREAT(k) ? 3 : 0;
      if (f.k === 'none') return [];
      if (f.k === 'gate') return [m.clear < f.open * 0.8 && `leaves ${m.clear.toFixed(2)} m, not ${f.open}`, m.x > f.hx + 1.2 + slack && `is ${m.x.toFixed(2)} wide, footprint ${f.hx}`];
      if (f.k === 'circle') return [(m.r > f.r * 1.35 + 0.8 + slack || m.r < f.r * 0.5 - 0.1) && `reaches ${m.r.toFixed(2)}, footprint ${f.r}`];
      return [(m.x > f.hx + 1.2 + slack || m.x < f.hx * 0.6 - 0.2) && `is ${m.x.toFixed(2)} wide, footprint ${f.hx}`, (m.z > f.hz + 1.7 + slack || m.z < f.hz * 0.45 - 0.2) && `is ${m.z.toFixed(2)} deep, footprint ${f.hz}`];
    }))).toEqual([]);
  });
  it('burdens nobody else, and shines only where there is something', () => { for (const k of HOST_KINDS) expect(FRONTIER_KINDS).not.toContain(k); for (const k of Object.keys(HOST_LIT)) expect(HOST_KINDS, k).toContain(k); });
  it('has bodies for its soldiers', () => {
    const known = new Set(KNOWN_CHARACTERS), missing = Object.values(HOST_ENEMIES).map((e) => ENEMIES[e.id].body!).filter((b) => !known.has(b));
    // The Potter comes last; until he does, a golem stands in for him.
    expect([...new Set(missing)].filter((b) => b !== 'the_potter')).toEqual([]);
  });
});

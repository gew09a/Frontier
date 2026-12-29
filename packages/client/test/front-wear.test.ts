import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { CharacterAction, CharacterDesc } from '../src/contracts.ts';

/** What people wear in the second world: that everybody is dressed, that one knows each by his outline and each side by its light and dark, and that nobody breaks in it. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), c: await import('../src/render/characters/index.ts'), wear: await import('../src/render/frontline/wear/index.ts'), hues: await import('../src/render/frontline/wear/hues.ts'), lords: await import('../src/render/frontline/wear/lords.ts'), ranks: await import('../src/render/frontline/wear/vhar.ts'), ink: await import('../src/preview/ink/raster.ts'), t: await import('three') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); }, 60_000);

const still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
type View = ReturnType<(typeof m)['c']['createCharacter']>;
const make = (def: string, kit?: string, level = 14): View => m.c.createCharacter({ kind: def.startsWith('ours.') ? 'npc' : 'enemy', def, seed: 5, scale: 1, level, ...(kit ? { gear: { kit } } : {}) } as CharacterDesc);
const run = (v: View, s: number, o = still): void => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, o); };
const heights = (v: View): number[] => { const p = m.ink.posed(v).pos, y: number[] = []; for (let i = 1; i < p.length; i += 3) y.push(p[i]!); return y.sort((a, b) => a - b); };
const at = (y: readonly number[], k: number): number => y[Math.floor((y.length - 1) * k)]!;
/** As he stands on guard, 96 points high: which of them he covers, how light he is there, and how cold: blue against yellow, which is what those have left who see red and green alike. */
const W = 96, H = 96;
function shape(v: View): { on: Uint8Array; light: number; cold: number } {
  v.setCombat(true); run(v, 1.2); v.object.rotation.y = 0.5;
  const posed = m.ink.posed(v), eye = { cam: new m.t.Vector3(0, 1.6, 12), at: new m.t.Vector3(0, 1.35, 0), fov: 15.5 }, pic = m.ink.picture(W, H), dark = m.ink.picture(W, H);
  m.ink.draw(pic, [posed], eye); m.ink.draw(dark, [posed], { ...eye, sil: true });
  const on = new Uint8Array(W * H); let sum = 0, n = 0, cold = 0;
  for (let i = 0; i < on.length; i++) if (dark.rgb[i * 3 + 1]! < 0.2) { on[i] = 1; const l = 0.21 * pic.rgb[i * 3]! + 0.72 * pic.rgb[i * 3 + 1]! + 0.07 * pic.rgb[i * 3 + 2]!; sum += l; n++; cold += (pic.rgb[i * 3 + 2]! - (pic.rgb[i * 3]! + pic.rgb[i * 3 + 1]!) / 2) / (l + 0.02); }
  return { on, light: sum / n, cold: cold / n };
}
const alike = (a: Uint8Array, b: Uint8Array): number => { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { both += a[i]! & b[i]!; any += a[i]! | b[i]!; } return both / any; };

describe('the Vhar', () => {
  it('are all dressed in their own things, and nobody else is', () => {
    const { ENEMIES } = m.s, bodies = ENEMIES as Readonly<Record<string, { body?: string; name: string }>>, host = /^(skirmisher|cutthroat|poacher|cultist|brute|champion|commander)$/;
    for (const id of Object.keys(ENEMIES)) {
      const worn = m.wear.wornOf({ def: id, level: 14 });
      if (id.startsWith('front:') && !id.startsWith('front:outlaw_') && (host.test(bodies[id]!.body ?? '') || id === 'front:hound' || id === 'front:dog')) expect(worn, `${id} still wears the old Host's`).not.toBeNull(); else expect(worn, id).toBeNull();
    }
    expect(m.wear.wornOf({ def: 'villager', level: 1 })).toBeNull(); expect(m.wear.wornOf({ def: 'guard', level: 1 })).toBeNull();
  });

  it('are told apart by their outline alone, rank by rank', () => {
    const ids = Object.keys(m.ranks.RANKS), seen = new Map(ids.map((r) => [r, shape(make(`front:${r}`, 'shore/1')).on]));
    for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) expect(alike(seen.get(a)!, seen.get(b)!), `${a} and ${b}`).toBeLessThan(0.8);
  });

  it('have more on the graver it is, and other colours in another land', () => {
    for (const r of ['militia', 'spear', 'axe', 'slinger', 'breaker', 'singer', 'caller', 'shield']) { const [a, b, c] = [0, 1, 2].map((k) => make(`front:${r}`, `shore/${k}`).triangles) as [number, number, number]; expect(b, r).toBeGreaterThan(a); expect(c, r).toBeGreaterThan(b); }
    // Light against dark, for whoever does not see red.
    for (const r of ['hand', 'militia', 'spear', 'axe', 'slinger']) expect(shape(make(`front:${r}`, 'larder/1')).light / shape(make(`front:${r}`, 'shore/1')).light, r).toBeGreaterThan(1.12);
    expect(m.wear.wornOf({ def: 'front:spear', level: 14, gear: { kit: 'shore/1' } })).toBe(m.wear.wornOf({ def: 'front:spear', level: 18, gear: { kit: 'shore/1' } }));
  });

  it('are dressed in a land nobody has thought of yet, captains included', () => {
    const h = m.hues.huesOf('nowhere'); for (const [k, v] of Object.entries(h)) if (k !== 'sign') expect(v, k).toMatch(/^#[0-9a-f]{6}$/);
    expect(m.hues.huesOf('nowhere')).toBe(h); expect(m.lords.lordOf('somebody', 'axe')).toEqual(m.lords.lordOf('somebody', 'axe'));
    for (const way of ['axe', 'knives', 'staff', 'sling', 'big'] as const) for (const name of ['a', 'bb', 'ccc', 'dddd']) expect(m.lords.lordOf(name, way).way).toBe(way);
  });
});

describe('our soldiers', () => {
  it('are known from every Vhar by his outline, and cold against warm', () => {
    const foes = Object.keys(m.ranks.RANKS).flatMap((r) => ['shore', 'larder', 'beyond'].map((l) => shape(make(`front:${r}`, `${l}/1`))));
    for (const b of new Set(m.f.SOLDIER_BODIES)) for (const k of [0, 1, 2]) { const o = shape(make(b, `ours/${k}`)); for (const q of foes) { expect(alike(o.on, q.on), `${b} ${k}`).toBeLessThan(0.82); expect(o.cold - q.cold, `${b} ${k}`).toBeGreaterThan(0.12); } }
  });
  it('show what has been brought to their barracks', () => { for (const b of new Set(m.f.SOLDIER_BODIES)) { const [a, c, d] = [0, 1, 2].map((k) => shape(make(b, `ours/${k}`))); expect(c!.light, b).not.toBeCloseTo(a!.light, 3); expect(d!.light, b).toBeGreaterThan(a!.light); expect(alike(a!.on, d!.on), b).toBeLessThan(0.97); } });
});

describe('everybody in his clothes', () => {
  const everybody = (): [string, string, number][] => [['front:hound', 'shore/2', 3400], ['front:dog', 'larder/1', 3400], ...Object.keys(m.ranks.RANKS).flatMap((r): [string, string, number][] => [0, 1, 2].map((k) => [`front:${r}`, `larder/${k}`, r === 'caller' || r === 'breaker' ? 6300 : 5300])), ...Object.keys(m.lords.LORDS).map((l): [string, string, number] => [`front:${l}`, 'shore/2', 7100]), ...[...new Set(m.f.SOLDIER_BODIES)].flatMap((b): [string, string, number][] => [0, 1, 2].map((k) => [b, `ours/${k}`, 4700]))];
  it('stays within what a body may cost, and says how tall he is', () => {
    for (const [def, kit, most] of everybody()) { const v = make(def, kit), y = (run(v, 0.7), heights(v)); expect(v.triangles, `${def} ${kit}`).toBeLessThanOrEqual(most); expect(v.height, `${def} ${kit}`).toBeGreaterThan(at(y, 0.93) * 0.86); expect(v.height, `${def} ${kit}`).toBeLessThan(at(y, 1) * 1.25 + 0.1); v.dispose(); }
  });
  it('fights, falls and lies on the ground without a broken bone', () => {
    for (const [def, kit] of everybody().filter(([, k]) => !k.endsWith('/0'))) {
      const v = make(def, kit); run(v, 1); v.setCombat(true); run(v, 0.6, { ...still, speed: 5 });
      for (const kind of ['slam', 'throw', 'shoot', 'swing', 'dash', 'nova', 'shout', 'channel'] as const) { v.setCasting({ school: 'physical', kind }, 0.6); run(v, 0.1); v.setCasting(null); v.strike((kind === 'channel' ? 'throw' : kind) as CharacterAction, 0.2); run(v, 0.4); }
      const broken = m.ink.posed(v).pos.some((n) => !Number.isFinite(n)); expect(broken, def).toBe(false);
      v.setDead(true); run(v, 4); const y = heights(v), h = v.height; expect(at(y, 0.02), `${def} is not buried`).toBeGreaterThan(-0.17 * h); expect(at(y, 0.02), `${def} does not float`).toBeLessThan(0.07 * h + 0.04); expect(at(y, 0.9), `${def} does not stand`).toBeLessThan(0.66 * h); v.dispose();
    }
  }, 120_000);
});

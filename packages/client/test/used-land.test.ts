import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** The colours of the second world (materials/used.ts): land, ground and the light on models. Never in the first world, and to be switched off by the address for a look at how it was. */
interface Shader { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }
const lit = (THREE.ShaderLib as unknown as Record<string, { vertexShader: string; fragmentShader: string }>).toon!;
async function open(world: string, address: string): Promise<{ land: Shader; ground: Shader; water: Shader; model: Shader; own: Shader; used: typeof import('../src/render/materials/used.ts') }> {
  vi.resetModules(); vi.stubGlobal('frontierWorld', world); vi.stubGlobal('location', { search: address, pathname: '/', href: `http://x/${address}` });
  const { createWorldMaterial } = await import('../src/render/materials/index.ts'), { createCharacterMaterial } = await import('../src/render/materials/toon.ts'), { createLandMaterial } = await import('../src/render/env/continent/ground.ts');
  const of = (m: THREE.Material): Shader => { const s: Shader = { uniforms: {}, vertexShader: lit.vertexShader, fragmentShader: lit.fragmentShader }; m.onBeforeCompile(s as never, null as never); return s; };
  const by = { name: 'x', uniforms: {}, vertexPars: '', vertex: '', pars: '', colour: '', normal: '', ramp: '', light: 'float shone = 1.0;' };
  return { land: of(createWorldMaterial({ key: 'a', seeThrough: true })), ground: of(createLandMaterial()), water: of(createWorldMaterial({ key: 'b', pall: false })), model: of(createCharacterMaterial(by)), own: of(createCharacterMaterial()), used: await import('../src/render/materials/used.ts') };
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const NEW = /usedLand|uZone|uUsed|petals/;

describe('a land that is used', () => {
  it('is never in the first world, and can be switched off', async () => {
    for (const [world, address] of [['frontline', '?palette=0'], ['aldermark', ''], ['aldermark', '?palette=2']] as const) {
      const p = await open(world, address); expect(p.used.ZONED).toBe(false);
      for (const s of [p.land, p.ground, p.water, p.model, p.own]) { expect(s.fragmentShader).not.toMatch(NEW); expect(Object.keys(s.uniforms).join()).not.toMatch(/uZone|uUsed|uEarth/); }
    }
  }, 60_000);
  it('takes ground and everything that stands on it, not water, and opens the dark places of models only', async () => {
    const p = await open('frontline', ''); expect(p.used.ZONED).toBe(true);
    for (const s of [p.land, p.ground]) { expect(s.fragmentShader).toContain('diffuseColor.rgb = usedLand('); expect(s.uniforms.uEarth).toBeDefined(); }
    expect(p.ground.fragmentShader).toContain('deadGrass( n, wide'); expect(p.water.fragmentShader).toContain('#define NO_PALL'); expect(p.land.fragmentShader).not.toContain('#define NO_PALL');
    expect(p.model.fragmentShader).toContain('uZoneShade.rgb'); expect(p.model.uniforms.uZoneShade).toBeDefined(); expect(p.own.fragmentShader).not.toContain('uZoneShade');
  }, 60_000);
  it('goes further with the second strength, and stays gentle on people', async () => {
    const at = async (a: string) => { const { used } = await open('frontline', a), u = used.zoneUniforms; return { earth: u.uEarth.value.w, light: u.uLight.value.x, leaf: u.uLeafy.value.w, shade: u.uZoneShade.value.w, bounce: u.uZoneBounce.value.w }; };
    const one = await at(''), two = await at('?palette=2');
    expect(two.earth).toBeGreaterThan(one.earth); expect(two.leaf).toBeGreaterThan(one.leaf); expect(two.light).toBeLessThan(one.light); expect(two.light).toBeGreaterThan(0.35);
    // At the golden hour earth keeps more of its own, and by day it is what it was.
    const { used } = await open('frontline', ''), u = used.zoneUniforms; used.zoneHour(1); expect(u.uEarth.value.w).toBeLessThan(one.earth * 0.6); expect(u.uLight.value.x).toBeGreaterThan(one.light); used.zoneHour(0); expect(u.uEarth.value.w).toBeCloseTo(one.earth); expect(u.uLight.value.x).toBeCloseTo(one.light);
    for (const s of [one, two]) { expect(s.shade).toBeLessThanOrEqual(1); expect(s.bounce).toBeLessThanOrEqual(0.2); }
  }, 60_000);
  it('leaves what one looks for its own colours, and tells enemies from the ground as it looks now', async () => {
    const p = await open('frontline', ''), m = await import('../src/render/materials/toon.ts'), of = (x: THREE.Material): Shader => { const s: Shader = { uniforms: {}, vertexShader: lit.vertexShader, fragmentShader: lit.fragmentShader }; x.onBeforeCompile(s as never, null as never); return s; };
    expect(m.toonSoughtMaterial()).not.toBe(m.toonStructureMaterial()); expect(of(m.toonSoughtMaterial()).fragmentShader).toContain('#define SOUGHT'); expect(of(m.toonStructureMaterial()).fragmentShader).not.toContain('#define SOUGHT');
    expect(p.model.fragmentShader).toContain('uZoneFoe'); expect(p.model.uniforms.uZoneFoe!.value).toBeGreaterThan(0);
    const light = (c: readonly number[]): number => 0.3 * c[0]! + 0.56 * c[1]! + 0.14 * c[2]!, sand = p.used.usedTone(0.45, 0.33, 0.12), lime = p.used.usedTone(0.16, 0.24, 0.04), soil = p.used.usedTone(0.1, 0.08, 0.04), snow = p.used.usedTone(0.8, 0.82, 0.85), red = p.used.usedTone(0.4, 0.05, 0.04);
    expect(light(sand)).toBeLessThan(light([0.45, 0.33, 0.12]) * 0.62); expect(light(lime)).toBeLessThan(light([0.16, 0.24, 0.04]) * 0.9); expect(light(soil)).toBeGreaterThan(light([0.1, 0.08, 0.04]) * 0.93); expect(snow).toEqual([0.8, 0.82, 0.85]); expect(red[0]).toBeCloseTo(0.4);
    const old = await open('frontline', '?palette=0'), n = await import('../src/render/materials/toon.ts'); expect(n.toonSoughtMaterial()).toBe(n.toonStructureMaterial()); expect(old.used.usedTone(0.45, 0.33, 0.12)).toEqual([0.45, 0.33, 0.12]);
  }, 60_000);
});

import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** The trial palette of the second world (materials/used.ts): on only when the address asks for it, never in the first world, and then for land and models alike. */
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
const NEW = /usedLand|landTo|uZone|uUsed|petals/;

describe('a land that is used', () => {
  it('is not there unless the address asks for it, and never in the first world', async () => {
    for (const [world, address] of [['frontline', ''], ['frontline', '?palette=0'], ['aldermark', '?palette=1']] as const) {
      const p = await open(world, address); expect(p.used.ZONED).toBe(false);
      for (const s of [p.land, p.ground, p.water, p.model, p.own]) { expect(s.fragmentShader).not.toMatch(NEW); expect(Object.keys(s.uniforms).join()).not.toMatch(/uZone|uUsed|uEarth/); }
    }
  }, 60_000);
  it('takes ground and everything that stands on it, not water, and opens the dark places of models only', async () => {
    const p = await open('frontline', '?palette=1'); expect(p.used.ZONED).toBe(true);
    for (const s of [p.land, p.ground]) { expect(s.fragmentShader).toContain('landTo = usedLand('); expect(s.fragmentShader).toContain('float sunny'); expect(s.uniforms.uEarth).toBeDefined(); }
    expect(p.ground.fragmentShader).toContain('deadGrass( n, wide'); expect(p.water.fragmentShader).not.toContain('float sunny');
    expect(p.model.fragmentShader).toContain('uZoneShade.rgb'); expect(p.model.uniforms.uZoneShade).toBeDefined(); expect(p.own.fragmentShader).not.toContain('uZoneShade');
  }, 60_000);
  it('goes further with the second strength, and stays gentle on people', async () => {
    const at = async (a: string) => { const { used } = await open('frontline', a), u = used.zoneUniforms; return { earth: u.uEarth.value.w, light: u.uLight.value.x, leaf: u.uLeafy.value.w, shade: u.uZoneShade.value.w, bounce: u.uZoneBounce.value.w }; };
    const one = await at('?palette=1'), two = await at('?palette=2');
    expect(two.earth).toBeGreaterThan(one.earth); expect(two.leaf).toBeGreaterThan(one.leaf); expect(two.light).toBeLessThan(one.light); expect(two.light).toBeGreaterThan(0.35);
    for (const s of [one, two]) { expect(s.shade).toBeLessThanOrEqual(1); expect(s.bounce).toBeLessThanOrEqual(0.2); }
  }, 60_000);
});

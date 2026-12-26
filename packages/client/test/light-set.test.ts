import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { filmic, folkLights, folkUniforms, kindle, light, LIGHTS, LIGHT_IDS, RICH_EXPOSURE, richUniforms, tellFires, tellLight } from '../src/render/materials/lightSet.ts';
import { setLight, setStyle, style, STYLES, styleUniforms, USUAL } from '../src/render/materials/look.ts';
import { withFar } from '../src/render/materials/sunShade.ts';
import { styled } from '../src/render/env/styled.ts';
import { createScales, richBook, scales, tryLight } from '../src/render/rich.ts';
import { beforePicture } from '../src/render/richLight.ts';

afterEach(() => { setLight(null); tellFires([], [], 0); });
const lum = (r: number, g: number, b: number): number => 0.30 * r + 0.56 * g + 0.14 * b;

describe('sets of light', () => {
  it('take over what is light and air, leave what things are made of, and go without a trace', () => {
    const before = JSON.stringify(style), numbers = styleUniforms.uPaint.value.toArray();
    for (const id of LIGHT_IDS) { setLight(id); expect(style.light[0]).toBe(LIGHTS[id].sun[0]); expect(style.grass).toEqual(STYLES[USUAL as 'f'].grass); expect(style.paint[0]).toBe(STYLES[USUAL as 'f'].paint[0]); expect(style.paint[1]).toBeLessThan(STYLES[USUAL as 'f'].paint[1]); }
    // Another look meanwhile keeps the light, and the light does not add up.
    setStyle('a'); const once = JSON.stringify(style); setStyle('a'); expect(JSON.stringify(style)).toBe(once); setStyle(USUAL);
    setLight(null); expect(JSON.stringify(style)).toBe(before); expect(styleUniforms.uPaint.value.toArray()).toEqual(numbers);
  });
  it('bend bright colours and leave the others alone, evenly and without ever turning back', () => {
    let was = 0; for (let v = 0; v < 6; v += 0.02) { const q = filmic(new THREE.Color(v, v * 0.9, v * 0.8)); if (v < 0.5) expect(q.r).toBeCloseTo(v, 6); expect(q.r).toBeGreaterThanOrEqual(was); expect(q.r).toBeLessThanOrEqual(1); was = q.r; }
    expect(was).toBeGreaterThan(0.98);
    // The shader does the same, and only when the exposure says so.
    const glsl = THREE.ShaderChunk.tonemapping_pars_fragment; expect(glsl).toContain('toneMappingExposure < 8.0'); expect(glsl).toContain(`toneMappingExposure - ${RICH_EXPOSURE.toFixed(1)}`);
  });
  it('keep the shade open: by day it is never less than a fifth of what the sun lights', () => {
    const sun = new THREE.DirectionalLight('#ffe8b4', 4.3 * 1), hemi = new THREE.HemisphereLight('#bdd8f0', '#8f9a5c', 2.5); sun.position.set(-40, 55, 30);
    for (const id of LIGHT_IDS) {
      setLight(id); sun.intensity = 4.3 * light.set.sun[0]; hemi.intensity = 2.5 * light.set.sky[0]; tellLight(sun, hemi, new THREE.Color('#c6d6d4'), new THREE.Vector4(0.16, 0.18, 0.07, 1));
      const { uSkyTop: { value: t }, uSkyRim: { value: r }, uBack: { value: b } } = richUniforms, up = lum(t.x, t.y, t.z), side = 0.7 * lum(r.x, r.y, r.z) + 0.3 * lum(b.x, b.y, b.z), lit = lum(sun.color.r, sun.color.g, sun.color.b) * sun.intensity * 0.7;
      for (const v of [up, side]) { expect(v / (v + lit)).toBeGreaterThan(0.2); expect(v / (v + lit)).toBeLessThan(0.5); }
      // Blue overhead, warmer from below.
      expect(t.z / t.x).toBeGreaterThan(1.2); expect(b.z / b.x).toBeLessThan(0.9);
    }
  });
  it('bend the air like everything that is drawn into it, once', () => {
    const rig = new THREE.Group(), sun = new THREE.DirectionalLight('#ffffff', 4), hemi = new THREE.HemisphereLight('#ffffff', '#888888', 2), fog = new THREE.Fog(0xf0f0f0, 1, 2); rig.add(sun, sun.target, hemi); sun.position.set(0, 50, 20); sun.shadow.intensity = 0.7;
    const o = { sun, open: true, fog, exposure: 1, time: 0 }, raw = fog.color.clone();
    expect(beforePicture(o)).toBe(1); expect(fog.color.equals(raw)).toBe(true); expect(sun.shadow.intensity).toBe(0.7);
    setLight('painterly'); expect(beforePicture(o)).toBe(1 + RICH_EXPOSURE); const bent = fog.color.clone(); expect(bent.r).toBeLessThan(raw.r); beforePicture(o); expect(fog.color.equals(bent)).toBe(true); expect(sun.shadow.intensity).toBe(LIGHTS.painterly.shade);
    setLight(null); sun.shadow.intensity = 0.7; expect(beforePicture(o)).toBe(1); expect(sun.shadow.intensity).toBe(0.7);
  });
  it('leave people and beasts in the light they always had, by day and at night', () => {
    const rig = new THREE.Group(), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(), fog = new THREE.Fog(0x9ab0c0, 1, 2); rig.add(sun, sun.target, hemi); sun.position.set(0, 50, 20);
    /** Sun, sky and ground as three.js hands them on: colour times strength. */
    const lit = (night: number, share: number): THREE.Color[] => {
      sun.color.set('#ffe9c8'); sun.intensity = 4.1; hemi.color.set('#bcd2ee'); hemi.groundColor.set('#8f9a5c'); hemi.intensity = 2.4;
      styled({ fog: new THREE.Color(), mid: new THREE.Color(), high: new THREE.Color() }, sun, hemi, night, share); beforePicture({ sun, open: true, fog, exposure: 1, time: 0 });
      const { uOwnSun: { value: a }, uOwnSky: { value: b }, uOwnSoil: { value: c } } = folkUniforms, by = (q: THREE.Color, k: number, v: THREE.Vector3): THREE.Color => new THREE.Color(q.r * k * v.x, q.g * k * v.y, q.b * k * v.z);
      return [by(sun.color, sun.intensity, a), by(hemi.color, hemi.intensity, b), by(hemi.groundColor, hemi.intensity, new THREE.Vector3(c, c, c))];
    };
    for (const [night, share] of [[0, 1], [0.5, 1], [1, 1], [0, 0.3]] as const) {
      setLight(null); const was = lit(night, share), raw = sun.intensity;
      for (const id of LIGHT_IDS) { setLight(id); const now = lit(night, share); expect(sun.intensity).not.toBeCloseTo(raw, 2); now.forEach((q, i) => { for (const k of ['r', 'g', 'b'] as const) expect(q[k] / was[i]![k]).toBeCloseTo(1, 4); }); }
    }
    // Under a vault nobody has changed the light, so nothing is to be taken back.
    beforePicture({ sun, open: false, fog, exposure: 1, time: 0 }); expect(folkUniforms.uOwnSun.value.toArray()).toEqual([1, 1, 1]); expect(folkUniforms.uOwnSoil.value).toBe(1);
    const glsl = folkLights(withFar(THREE.ShaderChunk.lights_fragment_begin).replace(/\) : 1\.0;/g, ') : 1.0;\nlitBySun = directLight.color;')); expect(glsl).not.toContain('litBySun'); expect(glsl).not.toContain('getHemisphereLightIrradiance');
  });
  it('say what they cost the card, from its own answers, and leave the switch as it was', async () => {
    let t = 0, wish = true; const s = createScales(() => t), said: string[] = [];
    for (let i = 0; i < 400; i++) { t += 200; const lit = (i % 50) < 25, late = (i % 25) < 2; s.weigh(late ? (lit ? 5 : 8) : lit ? 8 + (i % 3) : 5 + (i % 3), lit); if (i === 10) expect(s.answer).toBeNull(); }
    expect(s.answer).toEqual({ on: 9, off: 6 }); s.weigh(0, true); s.empty(); expect(s.answer).toBeNull();
    richBook({ get: () => wish, set: (v) => { wish = v; } }); const seen: boolean[] = [];
    await tryLight((x) => said.push(x), async () => { seen.push(wish); for (let i = 0; i < 30; i++) scales.weigh(wish ? 7.5 : 6, wish); });
    expect(seen).toEqual([true, false, true, false, true, false, true, false]); expect(wish).toBe(true); expect(said).toHaveLength(2);
  });
  it('let the six nearest fires shine, and none of them comes or goes at once', () => {
    const at: number[] = [], what: number[] = []; for (let i = 0; i < 40; i++) { at.push(i * 5, 1, (i % 3) * 4); what.push(1, i / 40, 1, 1); }
    tellFires(at, what, 40); setLight('painterly');
    const { uFire, uFireHue } = richUniforms, seen = (): Map<string, number> => new Map(uFire.value.flatMap((f, i) => (f.w > 0 ? [[`${f.x}`, uFireHue.value[i]!.x] as const] : [])));
    let was: Map<string, number> | null = null;
    for (let x = 20; x < 170; x += 0.1) { kindle(x, 2, 1, 3); const now = seen(); expect(now.size).toBe(6); if (was) for (const [k, v] of [...now, ...was]) expect(Math.abs((now.get(k) ?? 0) - (was.get(k) ?? 0))).toBeLessThan(0.25 * 14); was = now; }
    // Under a vault there are none of them, and by day they hardly count.
    kindle(50, 2, -1, 3); expect(seen().size).toBe(0); kindle(50, 2, 0, 3); expect(Math.max(...seen().values())).toBeLessThan(1);
  });
});

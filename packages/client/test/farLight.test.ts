import { describe, expect, it } from 'vitest';
import { createFarLight, farLights, heldUp } from '../src/render/env/continent/farLight.ts';
import { siteById } from '@frontier/shared';

const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void };
installRealLand();

const shown = (o: { object: { visible: boolean; geometry: { drawRange: { count: number } } } }): number => (o.object.visible ? o.object.geometry.drawRange.count : 0);
/** At any minute of the day: how many lights there are to be seen from here. */
function most(eye: { x: number; z: number }, day: number): number { const l = createFarLight(), real = Date.now; let n = 0; try { for (let s = 0; s < 100; s += 2) { Date.now = () => real() + s * 1000; l.update(eye, day); n = Math.max(n, shown(l)); } } finally { Date.now = real; l.dispose(); } return n; }

describe('the light in the south', () => {
  const at = siteById('hagmother_mound')!, town = siteById('sallowfen_town')!;
  it('goes up, stays for as long as it takes to say one thing, and goes down', () => {
    const l = { up: 6, hold: 11 }; expect(heldUp(l, 0)).toBe(0); expect(heldUp(l, 3)).toBeCloseTo(0.5); expect(heldUp(l, 6)).toBe(1); expect(heldUp(l, 17)).toBe(1); expect(heldUp(l, 23)).toBe(0); expect(heldUp(l, 60)).toBe(0);
  });
  it('is seen from the bridge of Reedwick at night and not by day, not from another country, and not from right under it', () => {
    farLights.done = new Set();
    expect(most(town, 0)).toBe(1); expect(most(town, 1)).toBe(0); expect(most({ x: at.x, z: at.z - 40 }, 0)).toBe(0); expect(most({ x: 2000, z: -2000 }, 0)).toBe(0);
  });
  it('stands clear of the wood the further away one is, and no higher than a lamp for whoever comes near', () => {
    farLights.done = new Set(); const real = Date.now, l = createFarLight();
    const above = (m: number): number => { let top = 0; try { for (let s = 0; s < 100; s += 2) { Date.now = () => real() + s * 1000; l.update({ x: at.x, z: at.z - m }, 0); if (shown(l)) top = Math.max(top, l.object.geometry.getAttribute('position').getY(0)); } } finally { Date.now = real; } return top; };
    const near = above(300), far = above(1300); expect(near).toBeGreaterThan(34); expect(near).toBeLessThan(60); expect(far - near).toBeGreaterThan(35); expect(Math.atan2(far, 1300) * 180 / Math.PI).toBeGreaterThan(3);
  });
  it('is answered from every village for whoever has lit the Folly', () => {
    farLights.done = new Set(['tale:sallowfen:answer']); expect(most({ x: town.x + 300, z: town.z + 300 }, 0)).toBeGreaterThan(6); expect(most({ x: town.x + 300, z: town.z + 300 }, 1), 'at noon as well: that is when he has lit it').toBeGreaterThan(6); farLights.done = new Set();
  });
});

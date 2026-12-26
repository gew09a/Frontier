import { describe, expect, it } from 'vitest';
import {
  CAVES, CONTINENT, UNDER_M, before, beside, behind, buildNav, caveFloor, caveRoof, collisionForZone, contHeight, createMoveState, installLand, landInstalled, livesBelow, liesBelow, navField, sheetOf, stepMovement, trueX, underlandOf, wayLength, type Land,
} from '@frontier/shared';
import { DRESS } from '../src/render/env/caves/dress.ts';
import { createCaves } from '../src/render/env/caves/index.ts';
import { alongRock, caveOf, edge } from './closedEdge.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(): Land };
if (!landInstalled()) installLand(readLand());
const under = underlandOf('continent', contHeight)!, world = collisionForZone(CONTINENT);

/** docs/CAVES.md, asked of every cave there is. */
describe.each(CAVES.filter((c) => c.zone === 'continent').map((c) => [c.id, c] as const))('the cave %s', (id, def) => {
  const cave = under.caves.find((c) => c.def.id === id)!, { sheet } = cave, off = def.sheet * UNDER_M, mouths = cave.mouths.filter((m) => m.from === 0), high = (x: number, z: number): number => caveRoof(sheet, x, z) - caveFloor(sheet, x, z), out = (x: number, z: number): boolean => mouths.some((m) => before(m, x, z));
  const each = (fn: (x: number, z: number) => void): void => { for (let j = 1; j < sheet.rows - 1; j++) for (let i = 1; i < sheet.cols - 1; i++) { const x = sheet.minX + i / 2, z = sheet.minZ + j / 2; if (!out(x, z)) fn(x, z); } };

  it('lies east of everything, where nothing else is', () => {
    expect(CONTINENT.bounds.maxX).toBeLessThan(UNDER_M / 2); expect(-CONTINENT.bounds.minX).toBeLessThan(UNDER_M / 2);
    expect(sheet.minX).toBeGreaterThan(CONTINENT.bounds.minX); expect(sheet.minX + sheet.cols / 2).toBeLessThan(CONTINENT.bounds.maxX);
  });
  it('has rock over its roof everywhere but in its mouths', () => {
    let least = Infinity, where = '';
    each((x, z) => { if (high(x, z) <= 0.2 || mouths.some((m) => Math.hypot(x - m.x, z - m.z) < 9)) return; const rock = contHeight(x, z) - caveRoof(sheet, x, z); if (rock < least) { least = rock; where = `${x},${z}`; } });
    expect(least, where).toBeGreaterThan(2.5);
  });
  it('opens into a bank, wide enough and with the same ground before the line and behind it', () => {
    for (const m of mouths) {
      const s = Math.sin(m.yaw), c = Math.cos(m.yaw);
      expect(contHeight(m.x + s * 2.6, m.z + c * 2.6), 'the hill closes over it').toBeGreaterThan(caveRoof(sheet, m.x + s * 2.6, m.z + c * 2.6));
      expect(Math.abs(contHeight(m.x, m.z) - caveFloor(sheet, m.x, m.z)), 'sill').toBeLessThan(0.4);
      expect(m.half).toBeGreaterThanOrEqual(1.5);
      for (const n of mouths) if (n !== m) expect(Math.hypot(n.x - m.x, n.z - m.z)).toBeGreaterThan(60);
    }
  });
  it('shows nobody on the grass more than thirty metres of itself', () => {
    for (const m of mouths) for (let side = -3; side <= 3; side += 0.5) for (const d of [3, 7, 14, 25]) {
      const s = Math.sin(m.yaw), c = Math.cos(m.yaw), x = m.x - s * d + c * side, z = m.z - c * d - s * side;
      for (let a = -0.6; a <= 0.6; a += 0.02) {
        const dx = Math.sin(m.yaw + a), dz = Math.cos(m.yaw + a); let far = 0;
        for (let t = 0; t < 90; t += 0.25) { const px = x + dx * t, pz = z + dz * t, b = behind(m, px, pz); if (b < 0) continue; if ((b < 0.5 && Math.abs(beside(m, px, pz)) > m.half + 0.6) || high(px, pz) < 0.5) break; far = Math.hypot(px - m.x, pz - m.z); }
        expect(far, `from ${d} before, ${side} beside, ${a}`).toBeLessThan(30);
      }
    }
  });
  it('has rooms in it and not only passages', () => {
    // How far it is to the rock from every place in it. (That none of them is a circle somebody has to look at.)
    const wide: number[] = [];
    each((x, z) => { if (world.rock!(x + off, z) || (Math.round(x * 2) + Math.round(z * 2)) % 7) return; let r = 0; while (r < 14 && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => high(x + Math.sin((k * Math.PI) / 4) * r, z + Math.cos((k * Math.PI) / 4) * r) > 0.3)) r += 0.25; wide.push(r); });
    wide.sort((a, b) => a - b);
    expect(wide.at(-1)! / wide[wide.length >> 1]!, 'a room is more than a wide passage').toBeGreaterThan(2);
  });
  it('has everybody and everything on its floor, away from the mouth, and a way out for each of them', () => {
    const bounds = { minX: sheet.minX + off, maxX: sheet.minX + sheet.cols / 2 + off, minZ: sheet.minZ, maxZ: sheet.minZ + sheet.rows / 2 }, m = mouths[0]!, field = navField(buildNav({ ...world, bounds, height: world.height, query: world.query } as typeof world, (x, z) => !world.rock!(x, z)), m.x + Math.sin(m.yaw) * 5 + off, m.z + Math.cos(m.yaw) * 5, 600);
    const all = [...livesBelow.filter((s) => sheetOf(s.x) === def.sheet).map((s) => ({ ...s, who: s.enemy })), ...liesBelow.filter((t) => sheetOf(t.x) === def.sheet).map((t) => ({ ...t, who: t.id })), ...(def.life?.people ?? []).map((p) => ({ ...p, x: p.x + off, who: p.id }))].filter((s) => under.caveAt(s.x, s.z) === cave);
    expect(all.length).toBeGreaterThan(5);
    for (const s of all) { expect(world.rock!(s.x, s.z), `${s.who} at ${trueX(s.x)},${s.z}`).toBe(false); expect(wayLength(field, s.x, s.z), `${s.who} at ${trueX(s.x)},${s.z} finds out`).toBeLessThan(400); }
    for (const s of livesBelow) if (under.caveAt(s.x, s.z) === cave) expect(Math.hypot(trueX(s.x) - m.x, s.z - m.z), s.enemy).toBeGreaterThan(10);
  });
  it('is left by its mouth in the picture as on the server: the step over the line changes x by the sheet and nothing else', () => {
    const m = mouths[0]!, s = createMoveState(m.x - Math.sin(m.yaw) * 3, m.z - Math.cos(m.yaw) * 3, m.yaw, world); let last = { x: s.x, y: s.y, z: s.z }, crossed = 0;
    for (let i = 0; i < 60; i++) {
      stepMovement(s, { seq: i, mx: Math.sin(m.yaw), mz: Math.cos(m.yaw), yaw: m.yaw, jump: false }, 6.6, world);
      if (sheetOf(s.x) !== sheetOf(last.x)) crossed++;
      expect(Math.abs(trueX(s.x) - trueX(last.x))).toBeLessThan(0.3); expect(Math.abs(s.y - last.y)).toBeLessThan(0.25); last = { x: s.x, y: s.y, z: s.z };
    }
    expect(crossed).toBe(1);
  });
  it('is there in the end also where nobody has any time for it: whoever arrives beside one waits for that', () => {
    const view = createCaves(contHeight), m = mouths[0]!; view.look(m.x, m.z); expect(view.wants(m.x, m.z)).toBe(true);
    let n = 0; while (view.work(0) && n < 20_000) n++;
    expect(n).toBeGreaterThan(50); expect(view.wants(m.x, m.z)).toBe(false); view.dispose();
  });
  it('has a flame in sight wherever somebody is meant to go on, and all of them in the open', () => {
    const flames = (DRESS[id]?.things ?? []).filter((t) => t.glim); expect(flames.length).toBeGreaterThan(5);
    for (const f of flames) expect(high(f.x, f.z), `${f.x},${f.z}`).toBeGreaterThan(1);
  });
  it('takes no picture from outside its rock, however somebody turns with his back to it', () => {
    const h = caveOf(id), all = alongRock(h, 0.9), r = edge(h, all.filter((_, i) => i % 9 === 0), 30);
    expect(r.pictures).toBeGreaterThan(3000); expect(r.outside, r.where.slice(0, 3).join('\n')).toBe(0);
  }, 240_000);
});

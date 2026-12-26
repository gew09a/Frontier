import { describe, expect, it } from 'vitest';
import {
  CAVES, CONTINENT, UNDER_M, before, beside, behind, buildNav, caveFloor, caveRoof, collisionForZone, contHeight, createMoveState, installLand, landInstalled, livesBelow, liesBelow, navField, sheetOf, stepMovement, trueX, underlandOf, wayLength, wayPoint, type Land,
} from '@frontier/shared';
import { nodesNear } from '@frontier/shared/crafts';
import * as THREE from 'three';
import { createOrbitCamera } from '../src/render/camera.ts';
import { SETTINGS } from './closedWalk.ts';
import { DRESS } from '../src/render/env/caves/dress.ts';
import { createCaves } from '../src/render/env/caves/index.ts';
import { alongRock, caveOf, edge, throughCave } from './closedEdge.ts';
import { focus, share } from './closedFocus.ts';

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
      // Nothing stands in it or right before it, and nobody has anything to gather there.
      for (let b = -7; b < 5; b++) for (const x of [m.x + s * b, m.x + s * b + c, m.x + s * b - c]) expect(world.query(x, m.z + c * b, 1).filter((q) => q.tag !== 'cave_mouth' && Math.hypot(q.x - x, q.z - m.z - c * b) < 2.4).map((q) => q.tag), `${b} behind the line`).toEqual([]);
      expect(nodesNear('continent', m.x, m.z, 8)).toEqual([]);
      for (const n of mouths) if (n !== m) expect(Math.hypot(n.x - m.x, n.z - m.z)).toBeGreaterThan(60);
    }
    // The land round it has to be planted for that, and on a busy machine that takes its time.
  }, 240_000);
  it('can be walked everywhere: no floor in it, and no way up to it, is steeper than forty degrees', () => {
    const e = 0.35, slope = (x: number, z: number): number => Math.hypot(world.height(x + e, z) - world.height(x - e, z), world.height(x, z + e) - world.height(x, z - e)) / (2 * e), free = (x: number, z: number): boolean => [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]].every(([a, b]) => !world.rock!(x + a!, z + b!));
    let most = 0, where = ''; each((x, z) => { if (!free(x + off, z)) return; const s = slope(x + off, z); if (s > most) { most = s; where = `${x},${z}`; } });
    expect(most, where).toBeLessThan(0.84);
    for (const m of mouths) for (let b = 1; b < 26; b++) expect(slope(m.x - Math.sin(m.yaw) * b, m.z - Math.cos(m.yaw) * b), `${b} before the mouth`).toBeLessThan(0.6);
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
  it('can be run through with the game\'s own feet and lens to its far end and out on the grass again: nobody is held by the rock, and he stays the middle of the picture', () => {
    const view = createCaves(contHeight), m = mouths[0]!, s = Math.sin(m.yaw), c = Math.cos(m.yaw), cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), orbit = createOrbitCamera(cam, SETTINGS), bounds = { minX: sheet.minX + off, maxX: sheet.minX + sheet.cols / 2 + off, minZ: sheet.minZ, maxZ: sheet.minZ + sheet.rows / 2 };
    const grid = buildNav({ ...world, bounds, height: world.height, query: world.query } as typeof world, (x, z) => !world.rock!(x, z)), home = navField(grid, m.x + s * 5 + off, m.z + c * 5, 600), end = [...livesBelow].filter((l) => under.caveAt(l.x, l.z) === cave).sort((a, b) => wayLength(home, b.x, b.z) - wayLength(home, a.x, a.z))[0]!, there = navField(grid, end.x, end.z, 600);
    view.look(m.x, m.z); orbit.setWorld(world); orbit.setClosed((x, z) => view.closed(x, z));
    const me = createMoveState(m.x - s * 14, m.z - c * 14, m.yaw, world), neck = new THREE.Vector3(), ahead = new THREE.Vector3(), before2 = { x: 0, z: 0 }; let a = m.yaw, held = 0, aside = 0, grows = 0, where = '', long = 9, inRock = false; orbit.snap(a); orbit.pitch = 0.24; orbit.update(1 / 60, m.x - s * 14, me.y, m.z - c * 14); long = orbit.distance;
    /** Towards a place, turning no faster than a hand turns the mouse. */
    const run = (goal: () => { x: number; z: number }, done: () => boolean): boolean => {
      for (let i = 0; i < 60 * 70; i++) {
        if (done()) return true;
        const g = goal(), dx = trueX(g.x) - trueX(me.x), dz = g.z - me.z, d = Math.hypot(dx, dz) || 1; let e = Math.atan2(dx, dz) - a; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2; a += Math.max(-0.07, Math.min(0.07, e * 0.09));
        before2.x = trueX(me.x); before2.z = me.z; stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: a, jump: false }, 6.6, world); view.sheet = sheetOf(me.x);
        if (i > 20 && Math.hypot(trueX(me.x) - before2.x, me.z - before2.z) < 0.01) held++;
        orbit.yaw = a; orbit.update(1 / 60, trueX(me.x), me.y, me.z);
        // His neck in the middle of the picture, and the picture looking where the hand points; the rod may get shorter at once, but not longer.
        neck.set(trueX(me.x), me.y + 1.65, me.z).applyMatrix4(cam.matrixWorldInverse); cam.getWorldDirection(ahead); let off = Math.atan2(ahead.x, ahead.z) - a; off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
        const beside = Math.max(orbit.distance > 0.95 ? Math.abs(Math.atan2(neck.x, -neck.z)) : 0, Math.abs(off)); if (beside > aside) { aside = beside; where = `${trueX(me.x).toFixed(1)},${me.z.toFixed(1)}, sheet ${sheetOf(me.x)}, ${orbit.distance.toFixed(1)} back`; }
        if (i > 0 && orbit.closed && inRock) grows = Math.max(grows, (orbit.distance - long) * 60); long = orbit.distance; inRock = orbit.closed;
      }
      return false;
    };
    const on = (f: typeof home) => () => wayPoint(f, me.x, me.z) ?? { x: f === home ? m.x + s * 5 : end.x, z: f === home ? m.z + c * 5 : end.z };
    expect(run(() => ({ x: m.x + s * 5, z: m.z + c * 5 }), () => behind(m, trueX(me.x), me.z) > 4 && sheetOf(me.x) > 0), 'in').toBe(true);
    expect(run(on(there), () => Math.hypot(me.x - end.x, me.z - end.z) < 3), 'to the end').toBe(true);
    expect(run(on(home), () => behind(m, trueX(me.x), me.z) < 6 && Math.hypot(trueX(me.x) - m.x, me.z - m.z) < 8), 'back').toBe(true);
    expect(run(() => ({ x: m.x - s * 30, z: m.z - c * 30 }), () => behind(m, trueX(me.x), me.z) < -24), 'out').toBe(true);
    expect(sheetOf(me.x)).toBe(0); expect(held).toBeLessThan(5); expect(aside, where).toBeLessThan(0.02); expect(grows).toBeLessThan(12);
    view.dispose();
  }, 120_000);
  it('keeps him the middle everything turns round, whoever runs, looks about or fights in it', () => {
    const space = throughCave(id);
    for (const who of ['runs', 'looks', 'fights'] as const) {
      const f = focus(space, createOrbitCamera, who), body = (v: number[]): number[] => v.filter((_, i) => f.boom[i]! > 0.95); expect(f.pictures).toBeGreaterThan(1000);
      expect(share(body(f.aside), 0.99), `${who}: beside the middle, degrees`).toBeLessThan(0.5); expect(share(body(f.updown), 0.99), `${who}: over or under his place`).toBeLessThan(2.5); expect(share(f.swerve, 0.97), `${who}: the picture turns of itself`).toBeLessThan(3);
      // Under a low roof the rod lies flatter: that is what one sees as nodding, and why passages are higher than they would have to be.
      expect(share(f.tilt, who === 'runs' ? 0.9 : 0.75), `${who}: tilts of itself`).toBeLessThan(who === 'runs' ? 5 : 11);
      expect(share(f.boom, 0.5), `${who}: metres back`).toBeGreaterThan(who === 'fights' ? 1.8 : 3);
    }
  }, 240_000);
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

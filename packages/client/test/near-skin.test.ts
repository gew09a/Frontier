import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { asked, halved, skinSteps, type Block } from '../src/render/frontline/near/skin.ts';
import { finish } from '../src/steps.ts';

/** A ball of five metres, as scripts/worldgen/sculpt/clay.py would write it down. */
const ball = (): Block => { const n = 17, v = new Uint8Array(n ** 3); for (let z = 0, k = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) v[k] = 128 + Math.max(-127, Math.min(127, Math.round(((Math.hypot(x - 8, y - 8, z - 8) - 5) / 2) * 127))); return { n: [n, n, n], low: [-8, -8, -8], step: 1, v }; };
describe('the skin over a block of stone', () => {
  for (const [name, b] of [['as it is', ball()], ['half as fine', halved(ball())]] as const) it(`lies where the stone ends and looks outwards, ${name}`, () => {
    const g = finish(skinSteps(b, halved(ball()))), p = g.getAttribute('position'), n = g.getAttribute('normal'), i = g.index!; expect(i.count / 3).toBeGreaterThan(100);
    for (let k = 0; k < p.count; k++) { expect(Math.abs(Math.hypot(p.getX(k), p.getY(k), p.getZ(k)) - 5)).toBeLessThan(0.7); expect(p.getX(k) * n.getX(k) + p.getY(k) * n.getY(k) + p.getZ(k) * n.getZ(k)).toBeGreaterThan(3); }
    for (let k = 0; k < i.count; k += 3) { const [a, c, d] = [0, 1, 2].map((q) => { const o = i.getX(k + q); return [p.getX(o), p.getY(o), p.getZ(o)] as const; }) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; expect((u[1]! * w[2]! - u[2]! * w[1]!) * a[0] + (u[2]! * w[0]! - u[0]! * w[2]!) * a[1] + (u[0]! * w[1]! - u[1]! * w[0]!) * a[2]).toBeGreaterThan(-1e-6); }
    expect(asked(ball())(0, 0, 0)).toBeLessThan(10);
  });
  it('has sound blocks to be laid over', () => {
    const dir = fileURLToPath(new URL('../src/render/frontline/near/blocks/', import.meta.url)), all = readdirSync(dir).filter((f) => f.endsWith('.bin')); expect(all.length).toBeGreaterThanOrEqual(8);
    for (const f of all) { const b = readFileSync(dir + f), k = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + k).toString()) as Block; expect(inflateSync(b.subarray(4 + k)).length, f).toBe(head.n[0] * head.n[1] * head.n[2]); expect(b.length, f).toBeLessThan(260_000); }
  });
});

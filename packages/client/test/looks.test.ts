import { describe, expect, it } from 'vitest';
import { LOOKS, lookCalled, WORLD_NAME, worldCalled, worldNow, WORLDS } from '../src/game/looks.ts';
import { readSlash } from '../src/game/slash.ts';
import { LOOK, PAINTED, STYLES } from '../src/render/materials/look.ts';
import { WAY_NAME } from '../src/render/materials/way.ts';
import { feetTexture, footDistance, footOf } from '../src/render/env/feet.ts';

/** Run as WORLD=rich (rich.setup.ts), these are the checks of the other world. */
const RICH = (globalThis as { location?: { search: string } }).location?.search === '?look=p';
describe('the two worlds', () => {
  it('are the classic one unless somebody asks for the other, and are told apart by name', () => {
    expect([worldNow(), WORLD_NAME]).toEqual(RICH ? ['rich', 'rich'] : ['classic', 'classic']);
    expect(WORLDS.map((w) => w.id)).toEqual(['classic', 'rich']);
    expect([worldCalled(' Rich '), worldCalled('classic'), worldCalled('grey')]).toEqual(['rich', 'classic', null]);
  });
  it('change from the chat, on any server', () => {
    expect(readSlash('/style rich')).toEqual({ t: 'style', to: 'rich' });
    expect(readSlash('/style')).toMatchObject({ t: 'say', error: true });
  });
  it('are told to the helper thread by its name', () => { expect(WAY_NAME).toBe(RICH ? ' way=paint,paint,paint' : ' way=today,today,today'); });
});

describe('looks', () => {
  it('begin with the one everybody knows, and every other can be called by letter and by name', () => {
    expect([LOOK, PAINTED]).toEqual([RICH ? 'p' : 'f', true]);
    expect(LOOKS.map((l) => l.id).sort()).toEqual(['a', 'b', 'c', 'classic', 'd', 'e', 'f']);
    for (const { id } of LOOKS) if (id !== 'classic') for (const word of [id, id.toUpperCase(), STYLES[id].name, STYLES[id].name.slice(0, 4)]) expect(lookCalled(word)).toBe(id);
    for (const word of ['today', 'before', 'classic', '1']) expect(lookCalled(word)).toBe('classic');
    expect(lookCalled('neon')).toBeNull(); expect(lookCalled('')).toBeNull();
  });
  it('change from the chat, on any server', () => {
    expect(readSlash('/look b')).toEqual({ t: 'look', to: 'b' });
    expect(readSlash('/look ink')).toEqual({ t: 'look', to: 'e' });
    expect(readSlash('/look')).toMatchObject({ t: 'say', error: true });
  });
});

describe('where things meet the ground', () => {
  it('a wall is measured from its face, whichever way it is turned, and a gate leaves its way open', () => {
    const [wall] = footOf({ kind: 'cottage', x: 10, z: 20, yaw: Math.PI / 2, s: 1 });
    // Three metres to either side, two and a half deep; turned by a quarter, the long side looks along z.
    expect(footDistance(wall!, 10 + 2.5 + 1, 20)).toBeCloseTo(1, 5); expect(footDistance(wall!, 10, 20 + 3 + 1)).toBeCloseTo(1, 5); expect(footDistance(wall!, 10, 20)).toBeLessThan(-2);
    const gate = footOf({ kind: 'palisade_gate', x: 0, z: 0, yaw: 0, s: 1 });
    expect(gate).toHaveLength(2); expect(Math.min(...gate.map((g) => footDistance(g, 0, 0)))).toBeGreaterThan(2);
  });
  it('the picture of it says the same', () => {
    const feet = footOf({ kind: 'well', x: 10, z: 10, yaw: 0, s: 1 }), t = feetTexture({ minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, feet), data = t.image.data as Uint8Array;
    const at = (x: number, z: number): number => (data[(Math.floor(z / 0.5) * 40 + Math.floor(x / 0.5)) * 4]! / 255) * 4 - 0.5;
    expect(at(12.75, 10.25)).toBeCloseTo(footDistance(feet[0]!, 12.75, 10.25), 1); expect(at(1, 1)).toBeCloseTo(3.5, 1);
  });
});

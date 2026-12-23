import { describe, expect, it } from 'vitest';
import { clientMsgSchema } from '../src/validation.ts';

const ok = (m: unknown): boolean => clientMsgSchema.safeParse(m).success;

describe('clientMsgSchema', () => {
  it('accepts every intent the client sends', () => {
    const good: unknown[] = [
      { t: 'join', name: 'Asta', classId: 'mage' },
      { t: 'join', name: "D'Arvit Élan", classId: 'ranger' },
      { t: 'input', c: [[1, 0.7071, -0.7071, 3.14, 0], [2, 0, 0, -3.14, 1]] },
      { t: 'target', id: 4 }, { t: 'target', id: null },
      { t: 'cast', req: 1, abil: 'shield_slam', target: 4, seq: 10 },
      { t: 'stopCast' }, { t: 'auto', on: true }, { t: 'loot', id: 3 }, { t: 'equip', uid: 'i-1' }, { t: 'unequip', slot: 'mainhand' }, { t: 'equip', uid: 'i-1', place: 'finger2' }, { t: 'unequip', slot: 'head', at: 3 }, { t: 'swapWorn', a: 'finger1', b: 'finger2' }, { t: 'moveItem', uid: 'i-1', to: 7 }, { t: 'sortBag' }, { t: 'quest', action: 'turnin', questId: 'tale:boars', rewardChoice: 2 },
      { t: 'chat', text: 'hello' }, { t: 'ping', c: 12.5 }, { t: 'dev', cmd: { k: 'teleport', x: 1, z: 2 } },
    ];
    for (const m of good) expect(ok(m), JSON.stringify(m)).toBe(true);
  });

  it('rejects malformed, out-of-range and extended messages', () => {
    const bad: unknown[] = [
      null, 5, 'x', [], {}, { t: 'nope' }, { t: 'constructor' },
      { t: 'input' }, { t: 'input', c: [] }, { t: 'input', c: Array.from({ length: 31 }, (_, i) => [i, 0, 0, 0, 0]) },
      { t: 'input', c: [[1, 2, 0, 0, 0]] }, { t: 'input', c: [[1, 0, 0, 0]] }, { t: 'input', c: [[1.5, 0, 0, 0, 0]] },
      { t: 'input', c: [[-1, 0, 0, 0, 0]] }, { t: 'input', c: [[1, null, 0, 0, 0]] }, { t: 'input', c: [[1, 0, 0, 1e9, 0]] },
      { t: 'input', c: [[1, 0, 0, 0, 0]], x: 1 },
      { t: 'target', id: '4' }, { t: 'target', id: Infinity }, { t: 'cast', req: 1, abil: '../x', target: null, seq: 1 },
      { t: 'join', name: '<img src=x>' }, { t: 'join', name: 'a' }, { t: 'join', name: 'x'.repeat(17) }, { t: 'join', classId: 'admin' },
      { t: 'chat', text: '   ' }, { t: 'chat', text: 'x'.repeat(201) }, { t: 'ping', c: NaN },
      { t: 'dev', cmd: { k: 'teleport', x: 1, z: 2, y: 3 } }, { t: 'dev', cmd: { k: 'eval', code: '1' } },
      JSON.parse('{"t":"stopCast","__proto__":{"admin":true}}'),
    ];
    for (const m of bad) expect(ok(m), JSON.stringify(m)).toBe(false);
  });
});

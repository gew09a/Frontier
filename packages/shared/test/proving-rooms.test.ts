import { describe, expect, it } from 'vitest';
import { freeRoomName, properRoomName, sameRoom } from '../src/proving/index.ts';
import { clientMsgSchema } from '../src/validation.ts';

describe('the name of a room', () => {
  it('is something one can read and type', () => {
    expect(properRoomName('  the   old   mill ')).toBe('the old mill'); expect(properRoomName('Käse 3')).toBe('Käse 3'); expect(properRoomName('7')).toBeNull();
    for (const bad of ['', ' ', 'a', '<b>x</b>', 'a\u202Eb', 'x'.repeat(21), '-abc', 'a/b']) expect(properRoomName(bad), bad).toBeNull();
  });
  it('is the same however it is written', () => { expect(sameRoom('The Mill', 'the mill')).toBe(true); });
  it('is found for whoever gives none', () => { expect(freeRoomName(['room 1', 'x', 'Room 3'])).toBe('Room 2'); });
  it('comes with whoever wants in, and is no longer than it has to be', () => {
    expect(clientMsgSchema.safeParse({ t: 'join', name: 'Ann', classId: 'mage', room: 'mill' }).success).toBe(true);
    expect(clientMsgSchema.safeParse({ t: 'join', name: 'Ann', classId: 'mage', room: 'x'.repeat(65) }).success).toBe(false);
  });
});

import type { DevPerson } from '@frontier/shared';
import { expect, it } from 'vitest';
import type { ClientState } from '../src/contracts.ts';
import { ACTION_IDS, ALL_ACTIONS, createBindings, isTold } from '../src/input/bindings.ts';
import { labelOfPerson, spotOfPerson, strangers } from '../src/ui/map/crowd.ts';

const person = (o: Partial<DevPerson> = {}): DevPerson => ({ id: 7, name: 'Isolde', classId: 'mage', level: 12, zone: 'briarvale', here: true, x: 10, z: 20, at: 'Larkwell, Briarvale', since: 60, ping: 30, dead: false, muted: 0, ...o });
const state = (o: object): ClientState => ({ zone: 'briarvale', party: null, entities: new Map(), desk: null, ...o }) as unknown as ClientState;

it('shows nobody to whoever has no desk, and to him all but his party, which has marks of its own', () => {
  expect(strangers(state({}))).toEqual([]);
  const people = [person(), person({ id: 8, name: 'Bram' })];
  expect(strangers(state({ desk: { self: { people: true }, people } })).map((p) => p.id)).toEqual([7, 8]);
  expect(strangers(state({ desk: { self: { people: true }, people }, party: { members: [{ id: 8 }] } })).map((p) => p.id)).toEqual([7]);
  expect(strangers(state({ desk: { self: { people: false }, people } }))).toEqual([]);
});

it('puts somebody where he stands, as I see him if I see him, and says who he is and that he is inside', () => {
  expect(spotOfPerson(state({}), person(), 'briarvale')).toEqual({ x: 10, z: 20, exact: true });
  expect(spotOfPerson(state({ entities: new Map([[7, { x: 11, z: 21 }]]) }), person(), 'briarvale')).toEqual({ x: 11, z: 21, exact: true });
  expect(spotOfPerson(state({}), person({ zone: 'frontier' }), 'briarvale')).toBeNull();
  // Another copy of the same dungeon is another place.
  expect(spotOfPerson(state({ zone: 'drowned_abbey' }), person({ zone: 'drowned_abbey', here: false }), 'drowned_abbey')).toBeNull();
  expect(labelOfPerson(person(), true)).toBe('Isolde, mage 12');
  expect(labelOfPerson(person({ zone: 'drowned_abbey', dead: true }), false)).toMatch(/^Isolde, mage 12, in .+, dead$/);
});

it('has a key of its own, which nobody else is told of', () => {
  expect(createBindings(null).lookup('F10', false, false, false)).toBe('dev');
  expect(ACTION_IDS.filter((a) => ALL_ACTIONS[a].keys.includes('F10'))).toEqual(['dev']);
  expect(isTold('dev', { dev: true, desk: null })).toBe(false);
  expect(isTold('dev', { dev: true, desk: {} })).toBe(true);
  expect(isTold('fly', { dev: false, desk: null })).toBe(false);
  expect(isTold('map', { dev: false, desk: null })).toBe(true);
});

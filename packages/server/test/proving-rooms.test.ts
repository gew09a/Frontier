import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { TICK_MS, type ClassId, type ProvingClientMsg, type ServerMsg } from '@frontier/shared';
import { COUNTDOWN_MS, FIELD_ORDER, PIT, ROOMS_MOST, ROOM_HOLDS, USUAL_FOES, USUAL_LINE_UP, usualKit } from '@frontier/shared/proving';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { createWorld, despawnPlayer, spawnPlayer, tickWorld, uniqueName, zoneOf } from '../src/sim/world.ts';
import { ANEW_MS } from '../src/world/proving/mode.ts';
import { openRooms } from '../src/world/proving/rooms.ts';

function bench() {
  const world = createWorld([PIT], 5, 1000, { start: 'proving_pit' }), rooms = world.rooms = openRooms(world), heard = new Map<string, ServerMsg[]>(), now = new Map<string, PlayerEntity>();
  world.onBecame = (_old, p) => { now.set(p.name, p); };
  const run = (ms: number): void => { for (let i = 0; i < ms / TICK_MS; i++) { tickWorld(world, world.now + TICK_MS); for (const z of world.zones.values()) { for (const f of z.faults.splice(0)) throw new Error(f.what, { cause: f.err }); z.events.length = 0; for (const p of z.players.values()) heard.set(p.name, [...heard.get(p.name) ?? [], ...p.outbox.splice(0)]); } } };
  /** As the gateway does it. Null: not let in. */
  const join = (name: string, room: string | null, classId: ClassId = 'warrior'): string | null => { const to = rooms.open(room); if (!to.ok) return to.why; const p = spawnPlayer(to.ground, uniqueName(world, name), classId); to.ground.proving!.enter(p); now.set(p.name, p); return null; };
  const leave = (name: string): void => { const p = now.get(name)!, z = zoneOf(world, p); z.proving!.leave(p); despawnPlayer(z, p); now.delete(name); };
  const ask = (name: string, ...m: ProvingClientMsg[]): void => { for (const x of m) zoneOf(world, now.get(name)!).proving!.ask(now.get(name)!, x); run(2 * TICK_MS); };
  const match = (name: string) => zoneOf(world, now.get(name)!).proving!;
  const notices = (name: string): string[] => (heard.get(name) ?? []).flatMap((m) => (m.t === 'notice' ? [m.text] : []));
  return { world, rooms, run, join, leave, ask, match, heard, notices, who: (n: string) => now.get(n)! };
}
const settings = { mode: 'pit_3', fill: true, skill: 'good', lineUp: USUAL_LINE_UP, foes: USUAL_FOES } as const;

describe('rooms', () => {
  it('has a match of its own in each, and friends find each other by its name', () => {
    const b = bench(); b.join('ann', 'the mill'); b.join('bob', 'quarry'); b.join('cat', 'The  Mill'); b.run(500);
    expect(b.rooms.list.map((r) => [r.name, r.people])).toEqual([['the mill', 2], ['quarry', 1]]);
    b.ask('bob', { t: 'proving', do: 'mode', mode: 'pit_5' }); b.ask('bob', { t: 'proving', do: 'start' }); b.run(COUNTDOWN_MS);
    expect(b.match('bob').match.phase).toBe('fighting'); expect(b.match('ann').match.phase).toBe('waiting'); expect(b.match('ann').state.mode).toBe('pit_1');
    b.run(500); const last = b.heard.get('ann')!.filter((m) => m.t === 'provingRooms').at(-1);
    expect(last).toMatchObject({ rooms: [{ name: 'the mill', people: 2, phase: 'waiting' }, { name: 'quarry', people: 1, mode: 'pit_5', phase: 'fighting' }] });
  });
  it('puts whoever names none where there are people already', () => { const b = bench(); b.join('ann', null); b.join('bob', null); expect(b.rooms.list).toMatchObject([{ name: 'Room 1', people: 2 }]); });
  it('opens no more than it should, lets nobody into a full one, and says why', () => {
    const b = bench(); for (let i = 0; i < ROOMS_MOST; i++) expect(b.join(`p${i}`, `nr ${i}`)).toBeNull();
    expect(b.join('late', 'one more')).toContain('no more can be opened'); expect(b.join('late', '<i>')).toContain('letters');
    for (let i = 1; i < ROOM_HOLDS; i++) expect(b.join(`q${i}`, 'nr 0')).toBeNull();
    expect(b.join('late', 'nr 0')).toContain('full'); expect(b.join('late', null)).toBeNull(); expect(b.match('late').state.room).toBe('nr 1');
  });
  it('closes an empty one, with everything that was in it', () => {
    const b = bench(); b.join('ann', 'mill'); b.ask('ann', { t: 'proving', do: 'mode', mode: 'pit_5' }); b.ask('ann', { t: 'proving', do: 'start' }); b.run(1000);
    expect(b.world.zones.size).toBe(3); b.leave('ann'); b.run(TICK_MS); expect(b.world.zones.size).toBe(1); expect(b.rooms.list).toEqual([]);
    b.join('ann', 'mill'); b.run(TICK_MS); expect(b.match('ann').state).toMatchObject({ mode: 'pit_1', phase: 'waiting' });
  });
  it('lets whoever has been there longest decide, also as another class and on the other ground, and then the next', () => {
    const b = bench(); for (const n of ['ann', 'bob', 'cat']) b.join(n, 'mill'); b.run(TICK_MS);
    b.ask('bob', { t: 'proving', do: 'mode', mode: 'pit_5' }); expect(b.match('bob').state.mode).toBe('pit_1'); expect(b.notices('bob').at(-1)).toContain('ann');
    b.ask('ann', { t: 'proving', do: 'kit', kit: usualKit('mage') }, { t: 'proving', do: 'mode', mode: 'boss_5' });
    expect(b.match('bob').state.mode).toBe('boss_5'); expect(b.match('cat').state.host).toBe(b.who('ann').id); expect(b.who('ann').classId).toBe('mage');
    b.leave('ann'); b.run(TICK_MS); expect(b.match('cat').state.host).toBe(b.who('bob').id);
    b.ask('bob', { t: 'proving', do: 'mode', mode: 'pit_3' }); expect(b.match('cat').state).toMatchObject({ mode: 'pit_3', host: b.who('bob').id });
  });
  it('lets anybody begin when nothing is fought, and nobody else stop or begin anew', () => {
    const b = bench(); b.join('ann', 'mill'); b.join('bob', 'mill'); b.ask('bob', { t: 'proving', do: 'start' }); b.run(COUNTDOWN_MS); expect(b.match('ann').match.phase).toBe('fighting');
    const { since } = b.match('ann').match; b.ask('bob', { t: 'proving', do: 'start' }); b.ask('bob', { t: 'proving', do: 'stop' }); expect(b.match('ann').match).toMatchObject({ phase: 'fighting', since });
    b.ask('ann', { t: 'proving', do: 'stop' }); expect(b.match('bob').match.phase).toBe('waiting');
  });
  it('takes one into another room as what he is, and leaves the old match to the others', () => {
    const b = bench(); b.join('ann', 'mill'); b.join('bob', 'mill'); b.join('cat', 'quarry'); b.ask('ann', { t: 'proving', do: 'mode', mode: 'pit_3' }, { t: 'proving', do: 'kit', kit: { ...usualKit('mage', 'hearthkeeper'), rank: 7 } }, { t: 'proving', do: 'start' }); b.run(COUNTDOWN_MS);
    b.ask('ann', { t: 'proving', do: 'room', room: 'quarry' }); b.run(500);
    const s = b.match('cat').state; expect(s.people.map((p) => [p.name, p.side])).toEqual([['cat', 0], ['ann', 1]]); expect(s.people[1]!.kit).toMatchObject({ tree: 'hearthkeeper', rank: 7 }); expect(s.host).toBe(b.who('cat').id);
    expect(b.match('bob').match.phase).toBe('fighting'); expect(b.match('bob').state.host).toBe(b.who('bob').id);
    b.ask('ann', { t: 'proving', do: 'room', room: '??' }); expect(b.match('ann').state.room).toBe('quarry'); expect(b.notices('ann').at(-1)).toContain('letters');
    b.ask('ann', { t: 'proving', do: 'room', room: 'new place' }); expect(b.match('ann').state).toMatchObject({ room: 'new place', host: b.who('ann').id });
  });
  it('begins a match anew for whoever is back first after the server was renewed, in a moment, with those who are back by then', () => {
    const b = bench(); b.join('bob', 'mill', 'mage'); b.ask('bob', { t: 'proving', do: 'side', side: 1 }, { t: 'proving', do: 'anew', ...settings, go: true }); b.join('ann', 'mill'); b.ask('ann', { t: 'proving', do: 'anew', ...settings, mode: 'pit_5', go: true });
    expect(b.match('ann').state).toMatchObject({ mode: 'pit_3', skill: 'good', phase: 'waiting' });
    b.run(ANEW_MS); expect(b.match('ann').match.phase).toBe('countdown'); expect(b.match('ann').state.people.filter((p) => !p.bot).every((p) => p.in)).toBe(true);
  });
  it('does so on the field as well, with whom they were fighting', () => {
    const b = bench(); b.join('ann', 'mill'); b.ask('ann', { t: 'proving', do: 'anew', ...settings, mode: 'boss_3', lineUp: [FIELD_ORDER, FIELD_ORDER], foes: { ...USUAL_FOES, power: 120 }, go: true }); b.run(ANEW_MS + 100);
    expect(b.match('ann').state).toMatchObject({ mode: 'boss_3', phase: 'countdown', foes: { power: 120 } });
  });
  it('does not begin by itself what had not begun, and not when somebody stops it', () => {
    const b = bench(); b.join('ann', 'mill'); b.ask('ann', { t: 'proving', do: 'anew', ...settings, go: false }); b.run(ANEW_MS * 2); expect(b.match('ann').match.phase).toBe('waiting');
    b.ask('ann', { t: 'proving', do: 'anew', ...settings, go: true }); b.ask('ann', { t: 'proving', do: 'stop' }); b.run(ANEW_MS * 2); expect(b.match('ann').match.phase).toBe('waiting');
  });
});

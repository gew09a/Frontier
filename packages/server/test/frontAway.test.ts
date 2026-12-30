import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { AWAY, FRONT_PLAN, frontRuns, newWar, whileAway, type BookLine, say } from '@frontier/shared/frontline';

const HOUR = 3_600_000, NOW = 1_800_000_000_000;
const line = (hoursAgo: number, kind: string, node: string | null = null, text = kind): BookLine => ({ at: NOW - hoursAgo * HOUR, kind, node: node as BookLine['node'], text });
const name = (id: string): string => FRONT_PLAN.nodes.find((n) => n.id === id)!.name;
const said = (book: BookLine[], hours = 24): string[] => whileAway(FRONT_PLAN, book, hours * HOUR, NOW).map((l) => l.text);

describe('what somebody reads who has been away', () => {
  it('says once what has become of a place, however often it has changed hands', () => {
    expect(said([line(9, 'lost', 'shore.1'), line(5, 'front', 'shore.1')])).toEqual([`We lost ${name('shore.1')} and took it back.`]);
    expect(said([line(9, 'front', 'shore.2'), line(5, 'lost', 'shore.2')])).toEqual([`We took ${name('shore.2')} and lost it again.`]);
    expect(said([line(9, 'lost', 'shore.1'), line(8, 'front', 'shore.1'), line(2, 'lost', 'shore.1')])).toEqual([`We took ${name('shore.1')} and lost it again.`]);
    expect(said([line(9, 'kept', 'shore.1'), line(5, 'kept', 'shore.1')])).toEqual([`The Vhar attacked ${name('shore.1')} twice. We defended it.`]);
    expect(said([line(9, 'front', 'shore.1')])).toEqual([`We took ${name('shore.1')}.`]);
    expect(said([line(9, 'front', 'shore.1'), line(5, 'kept', 'shore.1')])).toEqual([`We took ${name('shore.1')} and have defended it.`]);
    expect(said([line(9, 'lost', 'shore.1'), line(8, 'front', 'shore.1'), line(5, 'kept', 'shore.1'), line(4, 'kept', 'shore.1')])).toEqual([`We lost ${name('shore.1')}, took it back and have defended it twice since.`]);
  });
  it('leaves out what was before he went, and what nobody has to know', () => {
    expect(said([line(30, 'lost', 'shore.1'), line(3, 'rolling', 'shore.1'), line(2, 'marching', null)])).toEqual([]);
    expect(whileAway(FRONT_PLAN, [line(24 * 20, 'lost', 'shore.1')], 24 * 30 * HOUR, NOW)).toEqual([]);
  });
  it('is short, keeps what weighs most, and tells it in the order in which it happened', () => {
    const many = [line(20, 'won', null, 'The Saltmouth Coast is ours.'), ...Array.from({ length: 9 }, (_, i) => line(19 - i, 'grown', `shore.${i}`, `wall ${i}`)), line(3, 'lost', 'shore.4'), line(2, 'wagonLost'), line(1, 'wagonLost')];
    const l = said(many);
    expect(l).toHaveLength(AWAY.lines); expect(l[0]).toBe('The Saltmouth Coast is ours.'); expect(l.at(-1)).toBe(`We lost ${name('shore.4')}.`);
    expect(said([line(2, 'wagonLost'), line(1, 'wagonLost')])).toEqual(['We lost 2 wagons on the road.']);
  });
  it('says who stands before the gate now', () => {
    const w = newWar(FRONT_PLAN, 0, 1); w.nodes['shore.1'].phase = 'front';
    w.convoys.push({ ...({} as (typeof w.convoys)[number]), id: 1, kind: 'warband', ours: false, hostile: true, halted: true, from: 'shore.3', via: ['shore.1'], count: 6 });
    expect(whileAway(FRONT_PLAN, [], HOUR, NOW, w)).toEqual([{ text: `6 Vhar soldiers have set up camp near ${name('shore.1')}.`, node: 'shore.1', ago: 0, bad: true }]);
  });
  it('knows where the front runs', () => {
    const w = newWar(FRONT_PLAN, 0, 1);
    expect(frontRuns(FRONT_PLAN, w)).toBe(`The front runs at ${name('shore.0')}.`);
    // Northwatch has a road of theirs only as long as Greenfield is not ours.
    for (const id of ['shore.1', 'shore.9'] as const) w.nodes[id].phase = 'front'; expect(frontRuns(FRONT_PLAN, w)).toBe(`The front runs at ${name('shore.0')}, ${name('shore.1')} and ${name('shore.9')}.`); w.nodes['shore.2'].phase = 'front';
    expect(frontRuns(FRONT_PLAN, w)).toBe(`The front runs at ${name('shore.2')} and ${name('shore.9')}.`);
  });
});
describe('what is called out when the head of a place falls', () => {
  it('sends nobody to plant a banner where the whole land falls with its lord', () => {
    const dead = (node: 'shore.2' | 'shore.8'): string => say(FRONT_PLAN, { t: 'captainDead', node })!.text;
    expect(dead('shore.2')).toBe(`The captain of ${name('shore.2')} has been killed. Plant the banner now.`);
    expect(dead('shore.8')).toBe(`The warlord of ${name('shore.8')} has been killed.`);
    expect(say(FRONT_PLAN, { t: 'captainOut', node: 'shore.8' })!.text).toBe(`The Vhar warlord of ${name('shore.8')} has appeared.`);
  });
});

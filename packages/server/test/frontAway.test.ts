import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { AWAY, FRONT_PLAN, frontRuns, newWar, whileAway, type BookLine, say } from '@frontier/shared/frontline';

const HOUR = 3_600_000, NOW = 1_800_000_000_000;
const line = (hoursAgo: number, kind: string, node: string | null = null, text = kind): BookLine => ({ at: NOW - hoursAgo * HOUR, kind, node: node as BookLine['node'], text });
const said = (book: BookLine[], hours = 24): string[] => whileAway(FRONT_PLAN, book, hours * HOUR, NOW).map((l) => l.text);

describe('what somebody reads who has been away', () => {
  it('says once what has become of a place, however often it has changed hands', () => {
    expect(said([line(9, 'lost', 'shore.1'), line(5, 'front', 'shore.1')])).toEqual(['Gull Stair was lost, and is ours again.']);
    expect(said([line(9, 'front', 'shore.2'), line(5, 'lost', 'shore.2')])).toEqual(['Red Meadow was taken, and is lost again.']);
    expect(said([line(9, 'lost', 'shore.1'), line(8, 'front', 'shore.1'), line(2, 'lost', 'shore.1')])).toEqual(['Gull Stair was taken, and is lost again.']);
    expect(said([line(9, 'kept', 'shore.1'), line(5, 'kept', 'shore.1')])).toEqual(['They came for Gull Stair twice. It has held.']);
    expect(said([line(9, 'front', 'shore.1')])).toEqual(['Gull Stair is ours.']);
    expect(said([line(9, 'front', 'shore.1'), line(5, 'kept', 'shore.1')])).toEqual(['Gull Stair is ours, and has held against them.']);
    expect(said([line(9, 'lost', 'shore.1'), line(8, 'front', 'shore.1'), line(5, 'kept', 'shore.1'), line(4, 'kept', 'shore.1')])).toEqual(['Gull Stair was lost, is ours again, and has held twice since.']);
  });
  it('leaves out what was before he went, and what nobody has to know', () => {
    expect(said([line(30, 'lost', 'shore.1'), line(3, 'rolling', 'shore.1'), line(2, 'marching', null)])).toEqual([]);
    expect(whileAway(FRONT_PLAN, [line(24 * 20, 'lost', 'shore.1')], 24 * 30 * HOUR, NOW)).toEqual([]);
  });
  it('is short, keeps what weighs most, and tells it in the order in which it happened', () => {
    const many = [line(20, 'won', null, 'The Far Shore is ours.'), ...Array.from({ length: 9 }, (_, i) => line(19 - i, 'grown', `shore.${i}`, `wall ${i}`)), line(3, 'lost', 'shore.4'), line(2, 'wagonLost'), line(1, 'wagonLost')];
    const l = said(many);
    expect(l).toHaveLength(AWAY.lines); expect(l[0]).toBe('The Far Shore is ours.'); expect(l.at(-1)).toBe('Underbough is lost.');
    expect(said([line(2, 'wagonLost'), line(1, 'wagonLost')])).toEqual(['2 wagons were lost on the road.']);
  });
  it('says who stands before the gate now', () => {
    const w = newWar(FRONT_PLAN, 0, 1); w.nodes['shore.1'].phase = 'front';
    w.convoys.push({ ...({} as (typeof w.convoys)[number]), id: 1, kind: 'warband', ours: false, hostile: true, halted: true, from: 'shore.3', via: ['shore.1'], count: 6 });
    expect(whileAway(FRONT_PLAN, [], HOUR, NOW, w)).toEqual([{ text: '6 of them have lit their fires within sight of Gull Stair, and wait.', node: 'shore.1', ago: 0, bad: true }]);
  });
  it('knows where the front runs', () => {
    const w = newWar(FRONT_PLAN, 0, 1);
    expect(frontRuns(FRONT_PLAN, w)).toBe('The front runs at Threshold.');
    for (const id of ['shore.1', 'shore.2', 'shore.9'] as const) w.nodes[id].phase = 'front';
    expect(frontRuns(FRONT_PLAN, w)).toBe('The front runs at Gull Stair, Red Meadow and Salt Teeth.');
  });
});
describe('what is called out when the head of a place falls', () => {
  it('sends nobody to plant a banner where the whole land falls with its lord', () => {
    const dead = (node: 'shore.2' | 'shore.8'): string => say(FRONT_PLAN, { t: 'captainDead', node })!.text;
    expect(dead('shore.2')).toBe('The captain of Red Meadow is dead. Plant the banner before they find another.');
    expect(dead('shore.8')).toBe('The lord of The High Seat is dead.');
    expect(say(FRONT_PLAN, { t: 'captainOut', node: 'shore.8' })!.text).toBe('Their lord has come out at The High Seat.');
  });
});

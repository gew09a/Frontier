import { describe, expect, it } from 'vitest';
import { WAR, idsOf, whyNotPlant, type NodeId, type War } from '@frontier/shared/frontline';
import { HOUR, MIN, game, play, said, type Game } from './frontCrowd.ts';
import { FIELD } from './frontField.ts';
import { changeOf, warFrom } from '../src/world/frontline/war/save.ts';
import { advance, deed } from '@frontier/shared/frontline';

const clear = (g: Game, id: NodeId): void => { g.war.nodes[id].camps.forEach((c, camp) => { for (let i = 0; i < c.men; i++) g.do({ t: 'camp', node: id, camp }); }); };

describe('a node', () => {
  it('goes from theirs to ours: camps, captain, banner, three waves, wagons, tents', () => {
    const g = game(), n = (): War['nodes'][NodeId] => g.war.nodes['field.1'];
    g.pass(MIN);
    expect(whyNotPlant(FIELD, g.war, 'field.1')).toMatch(/camps/);
    clear(g, 'field.1');
    expect(n().weak).toBe(1); expect(n().captain).toBe('out'); expect(said(g, 'campFell')).toHaveLength(2);
    g.do({ t: 'captain', node: 'field.1' });
    expect(n().phase).toBe('contested'); expect(whyNotPlant(FIELD, g.war, 'field.1')).toBeNull();
    g.do({ t: 'plant', node: 'field.1' });
    const from = g.war.now, theirs = g.war.budget['field.3']! + g.war.budget['field.4']!;
    // Somebody is there and does his work: one of them in eight seconds.
    while (n().phase === 'contested' && g.war.now - from < 10 * MIN) { g.pass(1000, { online: 1, near: { 'field.1': 1 }, acted: { 'field.1': { foes: Math.min(3, Math.ceil(n().contest!.left)), friends: 1 } } }); if ((g.war.now - from) % 8000 === 0 && (n().contest?.left ?? 0) >= 1) g.do({ t: 'foe', node: 'field.1' }); }
    expect(n().phase).toBe('staging'); expect(said(g, 'wave')).toHaveLength(3); expect((g.war.now - from) / MIN).toBeGreaterThan(1); expect((g.war.now - from) / MIN).toBeLessThan(5);
    // Whoever came for the banner is missing elsewhere.
    expect(g.war.budget['field.2']! + g.war.budget['field.3']! + g.war.budget['field.4']!).toBeLessThan(theirs + WAR.troops.most[1]);
    expect(n().loading).toMatchObject({ from: 'field.0', convoy: null });
    const loaded = g.war.now; g.pass(MIN);
    // Twelve pieces of timber, and most of the waiting is over.
    g.do({ t: 'give', node: 'field.0', good: 'timber', n: 12 });
    g.pass(45_000);
    expect(said(g, 'rolling')).toHaveLength(1); expect(g.war.now - loaded).toBeLessThan(WAR.loading.ms[1] / 2.5);
    const c = g.war.convoys.find((o) => o.kind === 'pioneers')!; expect(c.length).toBeGreaterThan(350); expect(c.at).toBeGreaterThan(0);
    g.pass(9 * MIN);
    if (said(g, 'wagonLost').length === 0) { expect(n().phase).toBe('front'); expect(n().growth).toBe(1); expect(said(g, 'front')).toHaveLength(1); }
    g.pass(30 * MIN);
    expect(n().plots.shrine).toBe(1); expect(n().plots.board).toBe(1); expect(n().garrison).toBeGreaterThan(2);
  });

  it('is theirs again when nobody holds the banner, and they are the weaker for it', () => {
    const g = game(); g.pass(MIN); clear(g, 'field.2'); g.do({ t: 'captain', node: 'field.2' }); g.do({ t: 'plant', node: 'field.2' });
    g.pass(5 * MIN, { online: 1 });
    expect(g.war.nodes['field.2'].phase).toBe('enemy'); expect(said(g, 'bannerDown')).toHaveLength(1); expect(g.war.nodes['field.2'].weak).toBeGreaterThan(0.3); expect(g.war.nodes['field.2'].captain).toBe('hidden');
  });

  it('cannot be had where no wagon would come, and a captain nobody buries is replaced', () => {
    const g = game(); g.pass(MIN); clear(g, 'field.4'); g.do({ t: 'captain', node: 'field.4' });
    expect(whyNotPlant(FIELD, g.war, 'field.4')).toMatch(/wagon/);
    g.pass(11 * MIN); expect(g.war.nodes['field.4'].phase).toBe('enemy');
    // Camps fill again when they are left alone, out of what is there.
    g.pass(3 * HOUR, { online: 0 }, 5000); expect(g.war.nodes['field.4'].weak).toBeLessThan(0.05);
  });

  it('calms down when the war has moved on, and wakes up when it comes back', () => {
    const g = game(); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    g.pass(4 * MIN); expect(g.war.nodes['field.0'].phase).toBe('pacified'); expect(g.war.nodes['field.1'].phase).toBe('front');
    g.do({ t: 'phase', node: 'field.1', to: 'enemy' }); g.pass(5000); expect(g.war.nodes['field.0'].phase).toBe('front');
  });

  it('is taken back by those who really marched there, or not', () => {
    const g = game(3); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    const before = idsOf(FIELD).reduce((m, id) => m + (g.war.budget[id] ?? 0), 0);
    g.do({ t: 'attack', to: 'field.1', men: 12 });
    const c = g.war.convoys.find((o) => o.hostile)!; expect(c.count).toBe(12); expect(before - idsOf(FIELD).reduce((m, id) => m + (g.war.budget[id] ?? 0), 0)).toBe(12);
    g.pass(MIN); expect(g.war.nodes['field.1'].phase).toBe('front');
    g.pass(13 * MIN); expect(said(g, 'planted')).toHaveLength(1); expect(g.war.nodes['field.1'].phase).toBe('enemy'); expect(said(g, 'lost')).toHaveLength(1);
    // Four of them are not enough for people behind a palisade.
    const h = game(3); h.do({ t: 'phase', node: 'field.1', to: 'front' }); h.war.nodes['field.1'].plots = { board: 1, shrine: 1, palisade: 1, barracks: 1 }; h.pass(6 * MIN); h.do({ t: 'attack', to: 'field.1', men: 4 }); h.pass(15 * MIN);
    expect(said(h, 'held')).toHaveLength(1); expect(h.war.nodes['field.1'].phase).toBe('front');
  });
});

describe('what is saved', () => {
  it('is the whole war: after a night on paper it goes on as if nothing had been', () => {
    const g = game(5); for (const id of ['field.1', 'field.2'] as const) g.do({ t: 'phase', node: id, to: 'front' });
    g.do({ t: 'phase', node: 'field.4', to: 'staging' }); g.pass(9 * MIN, { online: 2 }); g.do({ t: 'attack', to: 'field.1', men: 7 }); g.pass(MIN, { online: 2 });
    const c = JSON.parse(JSON.stringify(changeOf(g.war, null, []))) as ReturnType<typeof changeOf>, back = warFrom(FIELD, { lands: c.lands, budget: c.budget, now: c.now, next: c.next, nodes: c.nodes!, convoys: [...c.convoys!], more: c.more! });
    expect(Number.isInteger(c.next)).toBe(true); expect(Object.keys(c.nodes!)).toHaveLength(9);
    expect({ ...back, online: 2 }).toEqual(g.war);
    // Only what is different the next time.
    const later = advance(FIELD, g.war, { now: g.war.now + 1000, online: 2 }).war, one = deed(FIELD, later, { t: 'camp', node: 'field.8', camp: 0 }).war;
    expect(Object.keys(changeOf(one, later, []).nodes!)).toContain('field.8'); expect(changeOf(later, later, []).nodes).toEqual({});
  });
  it('takes an older or a broken row for a first morning, and loads for once more what has got lost on the road', () => {
    const g = game(6); g.do({ t: 'phase', node: 'field.1', to: 'staging' }); g.pass(6 * MIN, { online: 1 });
    expect(g.war.nodes['field.1'].loading?.convoy).not.toBeNull();
    const c = changeOf(g.war, null, []), back = warFrom(FIELD, { lands: {}, budget: {}, now: c.now, next: c.next, nodes: { 'field.1': c.nodes!['field.1']! }, convoys: [], more: {} });
    expect(back.nodes['field.1'].loading).toBeNull(); expect(back.nodes['field.5'].phase).toBe('enemy'); expect(back.budget['field.8']).toBe(WAR.troops.most[4]);
    expect(advance(FIELD, back, { now: back.now + 60_000, online: 1 }).war.nodes['field.1'].loading).not.toBeNull();
  });
});

describe('a week of it', () => {
  it('without anybody stays what it was', () => {
    const g = play(0, [0, 0], 7, 1);
    expect(g.ours.every((n) => n === 1)).toBe(true); expect(said(g, 'lost')).toEqual([]); expect(g.war.convoys.filter((c) => c.hostile).length).toBeLessThanOrEqual(WAR.attack.waiting);
    expect(g.war.budget['field.8']).toBe(WAR.troops.most[4]);
  });
  for (const [people, hours, least, most] of [[1, [19, 21], 2, 8], [6, [19, 22], 3, 9], [20, [18, 23], 3, 9]] as const) it(`with ${people} of them neither falls asleep nor falls over`, () => {
    for (const seed of [1, 2, 3]) {
      const g = play(people, hours, 7, seed), won = g.war.lands.field!.wonAt, evening = (d: number): number => g.ours[Math.min(g.ours.length - 1, d * 24 + 23)]!, played = won === null ? Infinity : Math.floor(won / HOUR / 24) * (hours[1] - hours[0]) + ((won / HOUR) % 24) - hours[0];
      expect(evening(0)).toBeGreaterThanOrEqual(3); expect(evening(6)).toBeGreaterThanOrEqual(least); expect(evening(6)).toBeLessThanOrEqual(most);
      // One alone does not win a war, six need two or three evenings, twenty at least two. And something comes for them on the way.
      expect(played).toBeGreaterThan(people === 1 ? 1000 : hours[1] - hours[0]); expect(won === null ? 0 : won / HOUR / 24).toBeLessThan(people === 1 ? 1 : 4); expect(said(g, 'marching').length + said(g, 'ambush').length + said(g, 'bannerDown').length).toBeGreaterThan(1);
      // Nothing is lost at night.
      for (const n of said(g, 'lost')) { const c = (n.at / HOUR) % 24; expect(c >= hours[0] && c <= hours[1] + 0.01).toBe(true); }
    }
  }, 60_000);
});

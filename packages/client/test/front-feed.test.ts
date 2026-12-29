import { afterEach, describe, expect, it } from 'vitest';
import { cellKey, cellOf } from '@frontier/shared';
import { FRONT_PLAN, layout, type NodeId, type NodeState } from '@frontier/shared/frontline';
import { structureFeed } from '../src/render/env/continent/feed.ts';
import { showFront, type FrontFeed } from '../src/render/frontline/feed.ts';

const enemy: NodeState = { phase: 'enemy', since: 0, until: null, weak: 0, captain: 'out', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {} }, ours: NodeState = { ...enemy, phase: 'front', captain: 'dead', growth: 1 };
let feed: FrontFeed | null = null, stop = (): void => {};
afterEach(() => { stop(); feed?.dispose(); feed = null; });

describe('nodes in the picture', () => {
  const setUp = (): { state: Map<NodeId, NodeState>; asked: Set<number>; middle(id: NodeId): number } => {
    const state = new Map<NodeId, NodeState>(FRONT_PLAN.nodes.map((n) => [n.id, enemy])), asked = new Set<number>(); feed = showFront(FRONT_PLAN, (id) => ({ state: state.get(id)! }));
    // As the scenery does it: whatever cell is told to look again, the trodden ground of the whole land is asked for as well.
    stop = structureFeed.watch((c) => { if (c) asked.add(cellKey(c.cx, c.cz)); structureFeed.yards(); });
    return { state, asked, middle: (id) => { const b = FRONT_PLAN.nodes.find((n) => n.id === id)!.banner; return cellKey(cellOf(b.x), cellOf(b.z)); } };
  };
  it('draws both again when two change at once', () => { const { state, asked, middle } = setUp(); state.set('shore.4', ours); state.set('shore.5', ours); feed!.changed(); expect([asked.has(middle('shore.4')), asked.has(middle('shore.5'))]).toEqual([true, true]); });
  it('draws one again although somebody has asked for its ground in between', () => { const { state, asked, middle } = setUp(); state.set('shore.1', ours); structureFeed.yards(); const b = FRONT_PLAN.nodes[1]!.banner; for (const s of structureFeed.all()) s.clears?.(cellOf(b.x), cellOf(b.z)); feed!.changed('shore.1'); expect(asked.has(middle('shore.1'))).toBe(true); });
  it('leaves everything alone when nothing one could see has changed', () => { const { state, asked } = setUp(); state.set('shore.1', { ...enemy, alert: 60, garrison: 7 }); feed!.changed(); expect(asked.size).toBe(0); });
  it('hands out what the layout says', () => { const { state } = setUp(); state.set('shore.1', ours); feed!.changed('shore.1'); const b = FRONT_PLAN.nodes[1]!.banner, there = [...structureFeed.all()].flatMap((s) => s.structures(cellOf(b.x), cellOf(b.z))).filter((q) => /banner/.test(q.kind)); expect(there.map((q) => q.kind)).toEqual(layout(FRONT_PLAN.nodes[1]!, ours).structures.filter((q) => /banner/.test(q.kind) && cellOf(q.x) === cellOf(b.x) && cellOf(q.z) === cellOf(b.z)).map((q) => q.kind)); });
  it('lays out the land we have a foot in, and of the others only what somebody comes near to', () => {
    const state = new Map<NodeId, NodeState>(FRONT_PLAN.nodes.map((n) => [n.id, n.ring === 0 ? ours : enemy])); feed = showFront(FRONT_PLAN, (id) => ({ state: state.get(id)! }));
    const [first, second] = FRONT_PLAN.lands as [(typeof FRONT_PLAN.lands)[number], (typeof FRONT_PLAN.lands)[number]], near = (land: typeof first): number => structureFeed.yards().filter((y) => land.nodes.some((n) => Math.hypot(n.x - y.x, n.z - y.z) < n.r + 60)).length;
    expect(near(first)).toBeGreaterThan(20); expect(near(second)).toBe(0);
    const was = structureFeed.trodden, b = second.nodes[1]!.banner; for (const s of structureFeed.all()) s.structures(cellOf(b.x), cellOf(b.z));
    expect(structureFeed.trodden).toBe(was + 1); expect(near(second)).toBeGreaterThan(3);
  }, 30_000);
  it('does without a place while that is being laid out, and shows it whole as soon as it is', () => {
    const [, second] = FRONT_PLAN.lands as [(typeof FRONT_PLAN.lands)[number], (typeof FRONT_PLAN.lands)[number]], n = second.nodes[1]!, asked = new Set<number>(); let waits = true; feed = showFront(FRONT_PLAN, () => ({ state: enemy }), (id) => waits && id === n.id);
    const cell = [cellOf(n.banner.x), cellOf(n.banner.z)] as const, there = (): number => [...structureFeed.all()].flatMap((q) => q.structures(...cell)).length; stop = structureFeed.watch((c) => { if (c) asked.add(cellKey(c.cx, c.cz)); });
    expect(there()).toBe(0); feed.changed(n.id); expect(asked.size).toBe(0);
    waits = false; feed.changed(n.id); expect(asked.has(cellKey(...cell))).toBe(true); expect(there()).toBeGreaterThan(0);
  });
});

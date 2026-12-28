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
  it('draws both again when two change at once', () => { const { state, asked, middle } = setUp(); state.set('n4', ours); state.set('n5', ours); feed!.changed(); expect([asked.has(middle('n4')), asked.has(middle('n5'))]).toEqual([true, true]); });
  it('draws one again although somebody has asked for its ground in between', () => { const { state, asked, middle } = setUp(); state.set('n1', ours); structureFeed.yards(); const b = FRONT_PLAN.nodes[1]!.banner; for (const s of structureFeed.all()) s.clears?.(cellOf(b.x), cellOf(b.z)); feed!.changed('n1'); expect(asked.has(middle('n1'))).toBe(true); });
  it('leaves everything alone when nothing one could see has changed', () => { const { state, asked } = setUp(); state.set('n1', { ...enemy, alert: 60, garrison: 7 }); feed!.changed(); expect(asked.size).toBe(0); });
  it('hands out what the layout says', () => { const { state } = setUp(); state.set('n1', ours); feed!.changed('n1'); const b = FRONT_PLAN.nodes[1]!.banner, there = [...structureFeed.all()].flatMap((s) => s.structures(cellOf(b.x), cellOf(b.z))).filter((q) => /banner/.test(q.kind)); expect(there.map((q) => q.kind)).toEqual(layout(FRONT_PLAN.nodes[1]!, ours).structures.filter((q) => /banner/.test(q.kind) && cellOf(q.x) === cellOf(b.x) && cellOf(q.z) === cellOf(b.z)).map((q) => q.kind)); });
});

import { LAID, LAID_SPOTS, LAID_WAYS } from './laid.ts';
import type { FrontPlan, Good, NodeDef, NodeId, PlotDef, PlotKind, Spot } from './types.ts';

/** The nine nodes of the Far Shore and the roads between them, as the first drawing of the land has laid them. */
type Said = Pick<NodeDef, 'id' | 'name' | 'blurb' | 'ring' | 'good'> & { mark: string };
const SAID: Readonly<Record<keyof typeof LAID, Said>> = {
  threshold: { id: 'n0', name: 'Threshold', ring: 0, good: 'salt', mark: 'portal', blurb: 'The last of one world, camped on the first of another.' },
  gullstair: { id: 'n1', name: 'Gull Stair', ring: 1, good: 'stone', mark: 'beacon', blurb: 'They watch the sea from here. They were watching the wrong thing.' },
  redmeadow: { id: 'n2', name: 'Red Meadow', ring: 1, good: 'hides', mark: 'gate', blurb: 'Pasture, tents, and a great many teeth. Some of them belong to the cattle.' },
  bellows: { id: 'n3', name: 'The Bellows', ring: 2, good: 'iron', mark: 'chimneys', blurb: 'Every spear on this shore was red here first.' },
  underbough: { id: 'n4', name: 'Underbough', ring: 2, good: 'timber', mark: 'tree', blurb: 'It is always evening down here. They like it so.' },
  longbridge: { id: 'n5', name: 'Longbridge', ring: 2, good: 'grain', mark: 'bridge', blurb: 'Whoever has the bridge has both ends of it.' },
  windgate: { id: 'n6', name: 'Windgate', ring: 3, good: 'horn', mark: 'pass', blurb: 'The wind comes through it all year. So do they.' },
  coldlantern: { id: 'n7', name: 'Cold Lantern', ring: 3, good: 'herbs', mark: 'lamp', blurb: 'A light that warms nobody, and that nobody has managed to put out.' },
  highseat: { id: 'n8', name: 'The High Seat', ring: 4, good: 'iron', mark: 'seat', blurb: 'Here somebody decides. We should like a word.' },
};
const KINDS: readonly PlotKind[] = ['palisade', 'barracks', 'workshop', 'shrine', 'board'];
const spot = (p: readonly number[]): Spot => ({ x: p[0]!, z: p[1]!, yaw: p[2] ?? 0 });
const entries = Object.entries(LAID) as unknown as [keyof typeof LAID, { x: number; z: number; r: number; yaw: number; captain: number[]; yard: number[]; plots: number[][]; camps: number[][] }][];
const nodes: readonly NodeDef[] = entries.map(([k, l]): NodeDef => {
  const { mark, ...said } = SAID[k];
  return { ...said, good: said.good satisfies Good, x: l.x, z: l.z, r: l.r + 160, banner: { x: l.x, z: l.z, yaw: l.yaw }, captain: spot(l.captain), camps: l.camps.map((c) => ({ ...spot(c), r: 18 })), yard: spot(l.yard), plots: l.plots.map((p, i): PlotDef => ({ ...spot(p), kind: KINDS[i]!, w: 12, d: 10 })), landmark: { ...spot(l.captain), kind: mark } };
});
const idOf = (k: keyof typeof LAID): NodeId => SAID[k].id;
const home = nodes[0]!;
export const FRONT_PLAN: FrontPlan = {
  nodes,
  ways: LAID_WAYS.map((w) => ({ a: idOf(w.a), b: idOf(w.b), points: w.points })),
  wilds: Object.entries(LAID_SPOTS).map(([id, [x, z]]) => ({ id, kind: id.startsWith('ruin') ? 'ruin' as const : 'den' as const, near: 'n4' as const, x, z, yaw: 0, r: 16 })),
  start: { x: home.x + 8, z: home.z + 6, yaw: home.banner.yaw }, portal: { x: home.x - 34, z: home.z + 4, yaw: home.banner.yaw },
};

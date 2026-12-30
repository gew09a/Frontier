import { cellOf, FOOTPRINTS, type Structure, type StructureKind } from '@frontier/shared';
import { structureFeed } from '../render/env/continent/feed.ts';

/**
 * Models set down on the land for a look, as a layout would have them, whether or not any layout does: ?mode=continent&world=frontline&x=&z=&yaw=
 * &set=old_wall:-10:20,old_gate:0:20:0:1,… each kind:right:ahead[:turned, degrees][:which of its looks][:size]. Metres to the right of where one stands and before it; it looks at whoever
 * looks at it. (To see the same one turned otherwise in the same place, open the page anew: the land goes by kind, look and place.) Trees make way for `&bare=30` metres round the middle of them all.
 */
let now: Structure[] = [], bare = { x: 0, z: 0, r: 0 }, was: string | null = null, fed = false;
export function placeSet(s: URLSearchParams, at: { x: number; z: number; yaw: number }): void {
  const want = s.get('set'), key = want && `${want} ${at.x} ${at.z} ${at.yaw} ${s.get('bare') ?? ''}`; if (key === was) return; was = key;
  if (fed && bare.r) structureFeed.invalidateAround(bare.x, bare.z, bare.r + 60);
  const c = Math.cos(at.yaw), n = Math.sin(at.yaw);
  now = (want ?? '').split(',').filter(Boolean).flatMap((w): Structure[] => { const [kind = '', right = '0', ahead = '20', turn = '0', look = '0', size = '1'] = w.split(':'), u = -Number(right), v = Number(ahead); if (!(kind in FOOTPRINTS)) { console.warn(`no such kind: ${kind}`); return []; } return [{ kind: kind as StructureKind, x: at.x + u * c + v * n, z: at.z - u * n + v * c, yaw: at.yaw + Math.PI + (Number(turn) * Math.PI) / 180, s: Number(size), seed: Number(look) }]; });
  const m = now.length || 1; bare = { x: now.reduce((a, q) => a + q.x, 0) / m, z: now.reduce((a, q) => a + q.z, 0) / m, r: now.length ? Number(s.get('bare') ?? 30) : 0 };
  if (!fed) { fed = true; structureFeed.add({ id: 'preview set', structures: (cx, cz) => now.filter((q) => cellOf(q.x) === cx && cellOf(q.z) === cz), clears: () => (bare.r ? [bare] : []) }); }
  if (bare.r) structureFeed.invalidateAround(bare.x, bare.z, bare.r + 60);
}

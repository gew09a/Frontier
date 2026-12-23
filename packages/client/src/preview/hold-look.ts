import { ENEMIES, HOLDS, REGIONS, contRoadDistance, holdLayout, regionAt, siteById, type HoldPlace } from '@frontier/shared';
import { showHolds, type WarFeed } from '../render/env/continent/war/feed.ts';

/**
 * One hold on the real land: ?mode=continent&hold=fort,host,3&at=<site>[&right=0&ahead=50] stands so many metres
 * right of and before its middle, looking at it. &men=0 leaves the soldiers out. &seed=2 is another one of its kind.
 */
let feed: WarFeed | null = null, shown = '', here: { def: HoldPlace; owner: 'host' | 'free'; strength: number } | null = null;
const R: Readonly<Record<string, number>> = { watch: 18, camp: 28, toll: 20, works: 32, fort: 34, stronghold: 66, kiln: 260 };
export function placeHold(s: URLSearchParams): { view(s: URLSearchParams): { x: number; z: number; yaw: number }; men(): { unit: string; x: number; z: number; yaw: number }[] } | null {
  // &holds=all: every hold there is, as on the first day; &holds=free: as on the last.
  const every = s.get('holds'); if (every) { if (shown !== every) { feed?.dispose(); feed = showHolds(HOLDS, () => ({ owner: every === 'free' ? 'free' : 'host', strength: 3 })); shown = every; } here = null; return null; }
  const want = s.get('hold'); if (!want) { feed?.dispose(); feed = null; shown = ''; here = null; return null; }
  const [kind = 'fort', owner = 'host', strength = '3'] = want.split(','), site = s.get('at') ? siteById(s.get('at')!) : undefined, x = Number(s.get('x') ?? site?.x ?? 0), z = Number(s.get('z') ?? site?.z ?? 0), key = `${want}|${x}|${z}|${s.get('seed')}|${s.get('turn')}`;
  if (key !== shown) {
    let yaw = 0, near = 1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, d = contRoadDistance(x + Math.sin(a) * 40, z + Math.cos(a) * 40); if (d < near - 0.5) { near = d; yaw = a; } }
    if (s.has('turn')) yaw = (Number(s.get('turn')) * Math.PI) / 180;
    const region = regionAt(x, z) ?? 'hollowdown', def: HoldPlace = { id: `look:${kind}:${s.get('seed') ?? 1}`, region, kind: kind as HoldPlace['kind'], x, z, yaw, r: Number(s.get('r') ?? R[kind] ?? 30), level: Number(s.get('level') ?? Math.round((REGIONS[region].levels[0] + REGIONS[region].levels[1]) / 2)), ...(s.has('trade') ? { trade: s.get('trade') as NonNullable<HoldPlace['trade']> } : {}) };
    here = { def, owner: owner as 'host', strength: Number(strength) }; feed?.dispose(); feed = showHolds([def], () => ({ owner: here!.owner, strength: here!.strength })); shown = key;
  }
  const { def } = here!;
  return {
    view(q) { const c = Math.cos(def.yaw), n = Math.sin(def.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? def.r + 16); return { x: def.x + c * right + n * ahead, z: def.z - n * right + c * ahead, yaw: def.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men: () => { const l = holdLayout(def, here!.owner, here!.strength); return [...l.spawns.map((m, i) => { const e = ENEMIES[m.enemy]; return { unit: `${e.body ?? e.id}${e.tint ? `!${e.tint[0].slice(1)}!${e.tint[1]}!${e.scale}` : ''}`, x: m.x, z: m.z, yaw: def.yaw + Math.sin(i * 2.7) * 1.2 }; }), ...l.people.map((m) => ({ unit: m.look, x: m.x, z: m.z, yaw: m.yaw }))]; },
  };
}

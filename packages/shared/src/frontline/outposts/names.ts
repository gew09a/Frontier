import { nodeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { isKey } from './mesh/keys.ts';
import { netOf, siteNo } from './net.ts';
import type { Lie, SiteId } from './types.ts';

/** What people call an outpost: by what it sits on, and from which side of which place. Read off the map, so the compass is always right; `north` is towards -z. */
const AT: Readonly<Record<Lie, string>> = { bridge: 'at the bridge', crossing: 'at the crossroads', pass: 'in the pass', bend: 'at the bend of the road', road: 'on the road', rise: 'on the hill', rim: 'on the ridge', wood: 'at the edge of the woods', open: 'in the open country' };
const WINDS = ['south', 'southeast', 'east', 'northeast', 'north', 'northwest', 'west', 'southwest'] as const;
/** `the outpost on the hill north of Greenfield`. */
export function siteName(plan: FrontPlan, id: SiteId): string {
  const net = netOf(plan), s = net.sites[siteNo(net, id)], p = s?.post; if (!s) return 'the outpost'; if (!p) return nodeOf(plan, s.id as NodeId).name.replace(/^The /, 'the ');
  const what = isKey(net, siteNo(net, id)) ? 'camp' : 'outpost', at = p.of && nodeOf(plan, p.of); if (!at) return `the ${what} ${AT[p.lie]}`;
  const dx = s.x - at.x, dz = s.z - at.z, ax = Math.abs(dx), az = Math.abs(dz), k = ax > az * 2.4 ? (dx > 0 ? 2 : 6) : az > ax * 2.4 ? (dz > 0 ? 0 : 4) : dz > 0 ? (dx > 0 ? 1 : 7) : dx > 0 ? 3 : 5;
  return `the ${what} ${AT[p.lie]} ${WINDS[k]} of ${at.name.replace(/^The /, 'the ')}`;
}

import { FINDS, FIND_LIST, findsOf, regionAt, type FindDevCommand, type FindId } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { setOut, type Zone } from '../../sim/zone.ts';
import { NO_FINDS, isKnown, mark, tellFinds } from './log.ts';

/** Dev: to a find, or all of a country on the map. */
export function findCommand(zone: Zone, p: PlayerEntity, c: FindDevCommand): string {
  if (c.k === 'find') {
    const d = (o: { x: number; z: number }): number => Math.hypot(o.x - p.move.x, o.z - p.move.z), region = regionAt(p.move.x, p.move.z);
    const f = FINDS[c.id as FindId] ?? [...FIND_LIST].filter((o) => (o.kind === c.id || `${o.region}:${o.kind}` === c.id || o.id === `find:${c.id}`) && !(p.finds[o.id] ?? 0) && (c.id.includes(':') || !region || o.region === region || !FIND_LIST.some((q) => q.region === region))).sort((a, b) => d(a) - d(b))[0];
    if (!f) return `No find called ${c.id}.`;
    // Somebody who fishes has the water before them.
    const a = f.yaw + 0.35 + (f.kind === 'fishing' ? Math.PI : 0);
    setOut(zone, { player: p, to: 'continent', at: { x: f.x + Math.sin(a) * 4.4, z: f.z + Math.cos(a) * 4.4, yaw: a + Math.PI } });
    return `${f.name} (${f.id})`;
  }
  if (c.do === 'forget') { p.finds = NO_FINDS; p.outbox.push(tellFinds(p)); return 'You have never been anywhere.'; }
  const region = regionAt(p.move.x, p.move.z), all = region ? findsOf(region).filter((f) => !isKnown(p.finds, f.id)) : [];
  for (const f of all) mark(p, f.id, 0);
  return `${all.length} finds marked.`;
}

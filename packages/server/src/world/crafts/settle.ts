import { CONTINENT } from '@frontier/shared';
import { CRAFT_NODES, GATHER, GATHER_MS, nodeName, nodesInCell, valeStations, type CraftNode, type Station } from '@frontier/shared/crafts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addLife } from '../../sim/regions.ts';
import { addEntity, type Zone } from '../../sim/zone.ts';
import { grownFor } from './gather.ts';

/** Puts what one presses F on where materials lie and where trades are worked. There is nothing to see of it: the client draws the vein, and the anvil stands in the smithy. */
const nodeFigure = (zone: Zone, n: CraftNode): NpcEntity => createNpc(zone.nextId(), 'node', nodeName(n), null, n.x, n.z, n.yaw, zone.collision, { craft: { node: n } });
const stationFigure = (zone: Zone, s: Station): NpcEntity => createNpc(zone.nextId(), 'station', s.name, null, s.x, s.z, s.yaw, zone.collision, { craft: { station: s } });

export function settleCrafts(zone: Zone): void {
  if (zone.vale) {
    for (const n of CRAFT_NODES) if (n.zone === 'briarvale') addEntity(zone, nodeFigure(zone, n));
    for (const s of valeStations()) addEntity(zone, stationFigure(zone, s));
  } else if (zone.life && zone.def.id === CONTINENT.id) addLife(zone, {
    id: 'crafts',
    cell(cx, cz) { const here = nodesInCell('continent', cx, cz); return here.length ? { figures: here.map((n) => ({ key: n.id, make: (z: Zone) => nodeFigure(z, n) })) } : null; },
  });
}

type Meta = Record<string, string | number | boolean | null>;
/** Two for each: grown, and taken. The same object every time, because snapshots compare by reference. */
const metas = new Map<string, { on: Meta; off: Meta }>(), stations = new Map<string, Meta>();
export function craftMeta(p: PlayerEntity, e: NpcEntity): Meta {
  const { node, station } = e.craft!;
  if (station) { let m = stations.get(station.id); if (!m) stations.set(station.id, m = { use: 'craft', usable: true, ms: 0, quest: null, mark: null, prompt: station.verb, station: station.trade, ghost: true }); return m; }
  let m = metas.get(node!.id);
  if (!m) { const all: Meta = { quest: null, mark: null, node: node!.id, ghost: true }; metas.set(node!.id, m = { on: { ...all, use: 'gather', usable: true, ms: GATHER_MS, prompt: GATHER[node!.material.family].verb }, off: { ...all, use: null, usable: false, ms: 0 } }); }
  return grownFor(p, node!) ? m.on : m.off;
}

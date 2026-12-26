import { knowCaves } from '../sim/ai/caveWay.ts';
import { CAVES, CELL_M, PEOPLE, THINGS, isUnder, liesBelow, livesBelow, type EnemyId, type PersonId, type ThingId } from '@frontier/shared';
import { createNpc } from '../sim/entities.ts';
import { addLife, type CellFigure, type CellLife, type LifeSource } from '../sim/regions.ts';
import type { Zone } from '../sim/zone.ts';

/** Who and what lives in the caves (shared/caves), cell by cell like everybody else. Their places lie on the sheet of the cave. */
const cells = new Map<string, { spawns: NonNullable<CellLife['spawns']>[number][]; figures: CellFigure[] }>();
const cellOf = (x: number, z: number) => { const k = `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`; let c = cells.get(k); if (!c) cells.set(k, c = { spawns: [], figures: [] }); return c; };
/** Once, and not before the land is there: whoever is asked where somebody stands works out the plan of his whole region, and before that it would be one for a land nobody ever sees. */
function fill(): void {
  if (cells.size > 0) return;
  for (const [i, s] of livesBelow.entries()) cellOf(s.x, s.z).spawns.push({ key: `${s.enemy} ${i}`, enemy: s.enemy as EnemyId, x: s.x, z: s.z, roam: s.roam, level: s.level, ...(s.mild ? { mild: true } : {}) });
  for (const { life } of CAVES) for (const { id } of life?.people ?? []) { const d = PEOPLE[id as PersonId]; cellOf(d.x, d.z).figures.push({ key: id, make: (z) => createNpc(z.nextId(), 'person', d.name, null, d.x, d.z, d.yaw, z.collision, { person: d }) }); }
  for (const [i, t] of liesBelow.entries()) { const d = THINGS[t.id as ThingId]; cellOf(t.x, t.z).figures.push({ key: `${t.id} ${i}`, make: (z) => createNpc(z.nextId(), 'thing', d.name, null, t.x, t.z, t.yaw ?? 0, z.collision, { thing: d }) }); }
}
const BELOW: LifeSource = { id: 'caves', below: true, cell: (cx, cz) => cells.get(`${cx},${cz}`) ?? null, owns: (x) => isUnder(x) };
export function openCaves(zone: Zone): void { if (zone.life && zone.underland) { fill(); addLife(zone, BELOW); knowCaves(zone); } }

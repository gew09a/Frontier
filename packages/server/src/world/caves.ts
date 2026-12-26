import { CAVES, CELL_M, PEOPLE, THINGS, isUnder, onSheet, type EnemyId, type PersonId, type ThingId } from '@frontier/shared';
import { createNpc } from '../sim/entities.ts';
import { addLife, type CellFigure, type CellLife, type LifeSource } from '../sim/regions.ts';
import type { Zone } from '../sim/zone.ts';

/** Who and what lives in the caves (shared/caves), cell by cell like everybody else. Their places lie on the sheet of the cave. */
const cells = new Map<string, { spawns: NonNullable<CellLife['spawns']>[number][]; figures: CellFigure[] }>();
const cellOf = (x: number, z: number) => { const k = `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`; let c = cells.get(k); if (!c) cells.set(k, c = { spawns: [], figures: [] }); return c; };
for (const { id, sheet, zone, life } of CAVES) {
  if (!life || zone !== 'continent') continue;
  for (const [i, s] of life.spawns.entries()) { const x = onSheet(s.x, sheet); cellOf(x, s.z).spawns.push({ key: `${id} ${i}`, enemy: s.enemy as EnemyId, x, z: s.z, roam: s.roam, level: s.level, ...(s.mild ? { mild: true } : {}) }); }
  for (const p of life.people ?? []) { const x = onSheet(p.x, sheet), d = PEOPLE[p.id as PersonId]; cellOf(x, p.z).figures.push({ key: p.id, make: (z) => createNpc(z.nextId(), 'person', d.name, null, x, p.z, p.yaw ?? 0, z.collision, { person: d }) }); }
  for (const [i, t] of (life.things ?? []).entries()) { const x = onSheet(t.x, sheet), d = THINGS[t.id as ThingId]; cellOf(x, t.z).figures.push({ key: `${t.id} ${i}`, make: (z) => createNpc(z.nextId(), 'thing', d.name, null, x, t.z, t.yaw ?? 0, z.collision, { thing: d }) }); }
}
const BELOW: LifeSource = { id: 'caves', below: true, cell: (cx, cz) => cells.get(`${cx},${cz}`) ?? null, owns: (x) => isUnder(x) };
export function openCaves(zone: Zone): void { if (zone.life && zone.underland) addLife(zone, BELOW); }

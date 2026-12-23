import { COMPANY, CONTINENT, ENEMIES, FIND_KINDS, FIND_LIST, RARE_MS, findsIn, findsNear, foeFor, outOf, standOf, type FindDef } from '@frontier/shared';
import { createNpc, isAloft, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addLife, type CellFigure, type CellSpawn, type LifeSource } from '../../sim/regions.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import type { Zone } from '../../sim/zone.ts';
import { creditFindsNear, find, guardsOf, usable } from './meet.ts';
import { runFights } from './fights.ts';
import { isDoneWith, stateOf } from './log.ts';

/** Puts people, beasts and the things one presses F on where the finds are, cell by cell, and notices who comes by. */

const FAR = 18;
/** Guards come back after so long; nobody has to wait for them, a chest is opened once. */
const GUARD_MS = 6 * 60_000;
/** Round everybody who only wants to be left alone. */
const CALM_M = 8;

const figure = (key: string, make: CellFigure['make']): CellFigure => ({ key, make });
const LIFE: LifeSource = {
  id: 'finds',
  cell(cx, cz, zone) {
    const here = findsIn(cx, cz);
    if (here.length === 0) return null;
    const w = zone.collision, figures: CellFigure[] = [], spawns: CellSpawn[] = [];
    for (const f of here) {
      const at = standOf(f), who = f.text.who;
      if (f.kind === 'beast') {
        const foe = f.text.foe ?? foeFor(f, '@beast', 0), p = outOf(f, 0.5, 2);
        spawns.push({ key: f.id, enemy: foe, x: p.x, z: p.z, roam: 6, level: Math.max(f.level, ENEMIES[foe].level), respawnMs: RARE_MS });
        continue;
      }
      figures.push(figure(f.id, (z) => createNpc(z.nextId(), 'find', who?.name ?? f.name, null, at.x, at.z, f.yaw, w, { find: f, ...(who ? { body: who.look } : {}) })));
      (COMPANY[f.kind] ?? []).forEach(([x, z, look], i) => { const p = outOf(f, x, z); if (f.kind !== 'captive') figures.push(figure(`${f.id} ${i}`, (n) => createNpc(n.nextId(), 'villager', COMPANY_NAMES[f.kind] ?? 'Somebody', null, p.x, p.z, f.yaw + Math.PI * (i + 0.5), w, { body: look }))); });
      guardsOf(f).forEach((enemy, i) => { const p = outOf(f, i % 2 ? 3 : -3, 2.6 + i * 0.7); spawns.push({ key: `${f.id} ${i}`, enemy, x: p.x, z: p.z, roam: 2, level: f.level, respawnMs: GUARD_MS }); });
    }
    return { figures, spawns };
  },
};
const COMPANY_NAMES: Readonly<Record<string, string>> = { quarrel: 'The Other One', hunt: 'The Other Hunter' };

export function settleFinds(zone: Zone): void {
  if (!zone.life || zone.def.id !== CONTINENT.id) return;
  zone.finds = { fights: [] };
  zone.safe = [...zone.safe, ...FIND_LIST.filter((f) => FIND_KINDS[f.kind].calm).map((f): SafeCircle => ({ node: null, x: f.x, z: f.z, r: CALM_M, town: false }))];
  addLife(zone, LIFE);
}

/** Zone system: whoever comes close enough has found it. */
export function runFinds(zone: Zone): void {
  if (!zone.finds || zone.players.size === 0) return;
  runFights(zone);
  for (const p of zone.players.values()) {
    if ((zone.tick + p.id) % 5 !== 0 || p.state === 'dead' || isAloft(p)) continue;
    for (const f of findsNear(p.move.x, p.move.z, FAR)) if ((stateOf(p.finds, f.id) ?? 0) < 1 && Math.hypot(f.x - p.move.x, f.z - p.move.z) <= FIND_KINDS[f.kind].near) find(zone, p, f);
    if ((zone.tick + p.id) % 10 === 0) creditFindsNear(p);
  }
}

// ── What this viewer sees ───────────────────────────────────────────────────────
type Meta = Record<string, string | number | boolean | null>;
/** Two for each: with something to do, and without. The same object every time, because snapshots compare by reference. */
const metas = new WeakMap<FindDef, { on: Meta; off: Meta }>();
export function findMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Meta {
  const f = e.find!, k = FIND_KINDS[f.kind];
  let m = metas.get(f);
  if (!m) {
    const all: Meta = { quest: null, mark: null, find: f.id, ...(f.text.who ? { title: f.text.who.title } : { ghost: true }) };
    metas.set(f, m = { on: { ...all, use: 'find', usable: true, ms: k.ms, prompt: f.text.who && k.ms === 0 ? `Talk to ${f.text.who.name}` : k.verb }, off: { ...all, use: null, usable: false, ms: 0 } });
  }
  return usable(zone, p, f) ? m.on : m.off;
}
export { isDoneWith };

import { CELL_M, type EnemyId } from '@frontier/shared';
import { HAUNTS, builtOf, foeOf, frontNow, handSolids, inHaunt, isGone, strengthFor, theirPlaces, thingsOfTheirs, type Haunt } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { stir, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { goesHome, tendRetreat } from '../war/retreat.ts';
import { warIn } from '../war/state.ts';

/** Whoever is at work on the grounds nobody fights a war over (shared/src/frontline/haunts). Whoever clears one of them has it for himself for a while: a big one takes longer than the two and a half minutes of Briarvale (the owner, 31 December). */
const BACK_MS = 8 * 60_000, EAR_M = 9;
/** Somebody who lives in a place of theirs: it is given up as soon as our line has come to it (shared haunts/theirs.ts), and then nobody is asked for here any more. */
export interface PlaceSpawn extends CellSpawn { of: string }
const SPAWNS: readonly PlaceSpawn[] = HAUNTS.flatMap((h, i) => h.foes.flatMap((f, k) => f.at.map((at, n): PlaceSpawn => {
  const p = inHaunt(h, at), to = f.by && f.by.reduce((a, b) => (Math.hypot(b[0] - at[0], b[1] - at[1]) < Math.hypot(a[0] - at[0], a[1] - at[1]) ? b : a)), look = to ? inHaunt(h, to) : { x: p.x + 1, z: p.z };
  return { of: h.id, key: `haunt.${h.id}.${k}.${n}`, enemy: foeOf(n === f.at.length - 1 ? f.last ?? f.enemy : f.enemy) as EnemyId, x: p.x, z: p.z, roam: f.doing ? 1 : f.roam ?? 3, level: strengthFor(h.power + (f.more ?? 0)), respawnMs: f.backMs ?? BACK_MS, ear: EAR_M, ...(f.doing ? { habit: { doing: f.doing, x: look.x, z: look.z } } : {}), ...({ camp: 800_000 + i * 1000 + k * 20 + (f.pair ? 0 : n) }) };
})));
export const inCell = (all: readonly PlaceSpawn[], cx: number, cz: number): { spawns: PlaceSpawn[] } | null => { const spawns = all.filter((s) => Math.floor(s.x / CELL_M) === cx && Math.floor(s.z / CELL_M) === cz && !isGone(frontNow(), s.of)); return spawns.length ? { spawns } : null; };
export const haunts: LifeSource = { id: 'haunts', cell: (cx, cz) => inCell(SPAWNS, cx, cz) };

const given = new WeakMap<Zone, Set<string>>(), HEARD_M = 260;
const build = (zone: Zone, h: Haunt): void => { if (zone.land && !h.dead) { const b = builtOf(thingsOfTheirs(h)); buildOn(zone, `haunt:${h.id}`, isGone(frontNow(), h.id) ? null : { ...b, colliders: [...b.colliders, ...handSolids(h.id)] }); } };
/** Their tents, and what one can set one's hand to. */
export function buildHaunts(zone: Zone): void { given.set(zone, new Set(frontNow().gone)); for (const h of HAUNTS) build(zone, h); }
/** Once a second: where our line has come to, they strike their tents and go. */
export function giveGround(zone: Zone): void {
  const f = warIn(zone), done = given.get(zone); if (!f || !done) return; tendRetreat(f);
  for (const id of frontNow().gone ?? []) {
    if (done.has(id)) continue; done.add(id); const q = theirPlaces().find((o) => o.id === id); if (!q) continue;
    for (const s of zone.slots) if ((s.spawn as Partial<PlaceSpawn>).of === id && s.entityId !== null) { const e = zone.enemies.get(s.entityId); if (e && e.state !== 'dead') { goesHome(f, e); s.entityId = null; } }
    stir(zone, q.x, q.z, q.r + 20); const h = HAUNTS.find((o) => o.id === id); if (!h) continue; build(zone, h);
    for (const p of zone.players.values()) if (Math.hypot(p.move.x - h.x, p.move.z - h.z) < HEARD_M) p.outbox.push({ t: 'notice', kind: 'zone', text: `Our line has reached ${h.name}. The Vhar are leaving.` });
  }
}

import { randomUUID } from 'node:crypto';
import { CELL_M, basesFor, isUnder, onSheet, regionAt, rollItem, type EnemyId, type ItemInstance, type Rng, type Underland } from '@frontier/shared';
import { DELVE, FOR_SO_MANY, TOP_STRENGTH, WILD_KINDS, delveById, dwellerId, frontMaterial, lastId, rarityAt, stepFor, strengthFor, theDelves, type Delve } from '@frontier/shared/frontline';
import type { Family } from '@frontier/shared/crafts';
import { knowCave } from '../../../sim/ai/caveWay.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { addLife, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { setCrafts } from '../../crafts/state.ts';
import { did } from '../gear/did.ts';

/** Who lives in the caves over here (shared/src/frontline/wild/caves.ts, delves.ts), and what lies at the end of them. Open to whoever comes in; made for one, two or three. */
interface DelveSpawn extends CellSpawn { delve: string; last?: true }
const delveSpawn = (s: object | null | undefined): DelveSpawn | null => (s && 'delve' in s ? (s as DelveSpawn) : null);
type Spot = { x: number; z: number; r: number };
/** How many of the small ones lie in a heap, for one, two and three. */
const HEAP = [3, 5, 6] as const;
/** On ground where there is room for him: as near to the wished spot as the rock lets him, towards the middle of the room. */
function roomAt(u: Underland, x: number, z: number, at: Spot): { x: number; z: number } {
  for (let k = 0; k <= 8; k++) { const f = 1 - k / 8, px = onSheet(at.x + (x - at.x) * f, 1), pz = at.z + (z - at.z) * f; if (u.open(px, pz) && !u.rock(px, pz) && [0, 1, 2, 3].every((q) => !u.rock(px + Math.sin(q * 1.571) * 0.8, pz + Math.cos(q * 1.571) * 0.8))) return { x: px, z: pz }; }
  return { x: onSheet(at.x, 1), z: at.z };
}
function spawnsOf(d: Delve, u: Underland): DelveSpawn[] {
  const { rooms } = d.plan, p = d.people, level = Math.round(strengthFor(d.power) * 10) / 10, out: DelveSpawn[] = [], small = WILD_KINDS.find((k) => k.id === d.kind.small)!.enemy as EnemyId, own = dwellerId(d.nature) as EnemyId;
  let group = 0;
  const put = (tag: string, enemy: EnemyId, n: number, at: Spot, o: { off?: number; turn?: number; roam?: number; apart?: number; more?: number; respawnMs?: number; last?: true } = {}): void => {
    const camp = 3_000_000 + (theDelves().indexOf(d) * 40 + group++), a0 = (o.turn ?? group * 1.9), cx = at.x + Math.sin(a0) * (o.off ?? 0) * at.r, cz = at.z + Math.cos(a0) * (o.off ?? 0) * at.r;
    for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, r = n > 1 ? (o.apart ?? 1.5) * Math.sqrt(i + 0.3) : 0; const here = roomAt(u, cx + Math.sin(a) * r, cz + Math.cos(a) * r, at); out.push({ key: `${d.def.id}.${tag}.${i}`, delve: d.def.id, enemy, x: here.x, z: here.z, roam: o.roam ?? 2, level: level + (o.more ?? 0), respawnMs: o.respawnMs ?? DELVE.backMs, ...({ camp }), ...(o.last ? { last: true } : {}) }); }
  };
  put('heap', small, HEAP[p - 1]!, rooms.way[0]!);
  put('first', own, p, rooms.first, { off: 0.45 }); put('first_heap', small, HEAP[p - 1]!, rooms.first, { off: 0.7, turn: 5 });
  rooms.way.slice(1).forEach((q, i) => { if (i % 2 === 0) put(`way${i}`, own, Math.max(1, p - 1), q, { roam: 1.5 }); });
  put('second', own, p, rooms.second, { off: 0.5, turn: 0.4 }); put('second_heap', small, HEAP[p - 1]! + 1, rooms.second, { off: 0.7, turn: 3.6 });
  // A blind passage, and somebody in it who has something on him.
  const back = WILD_KINDS.filter((k) => k.way === 'back' && k.in.includes(d.nature)).at(-1); put('side', (back?.enemy as EnemyId | undefined) ?? own, 1, rooms.side, { roam: 1.5, more: 0.4 });
  if (p > 1) put('guard', own, p - 1, rooms.heart, { off: 0.75, turn: 2.2 });
  put('last', lastId(d.nature, p) as EnemyId, 1, rooms.heart, { roam: 1, more: 0.5, respawnMs: DELVE.lastBackMs, last: true });
  return out;
}
let filled: { of: readonly Delve[]; cells: Map<string, DelveSpawn[]> } | null = null;
function cells(u: Underland): Map<string, DelveSpawn[]> {
  const of = theDelves(); if (filled?.of === of) return filled.cells;
  const out = new Map<string, DelveSpawn[]>(); for (const d of of) for (const s of spawnsOf(d, u)) { const k = `${Math.floor(s.x / CELL_M)},${Math.floor(s.z / CELL_M)}`, l = out.get(k); if (l) l.push(s); else out.set(k, [s]); }
  filled = { of, cells: out }; return out;
}
export function settleDelves(zone: Zone): void {
  if (!zone.life || !zone.underland) return;
  addLife(zone, { id: 'front-caves', below: true, cell: (cx, cz) => { const spawns = cells(zone.underland!).get(`${cx},${cz}`); return spawns ? { spawns } : null; }, owns: (x) => isUnder(x) });
  warm.set(zone, 0);
}
/** The ways through a cave are a tenth of a second's work: one after the other in the first half minute, and not when the first of its beasts runs after somebody. */
const warm = new WeakMap<Zone, number>(), WARM_TICKS = 60;
/** Kept with the person (`taken` of the crafts, as with a vein he has emptied): when the hoard is there for him again. */
const hoardKey = (id: string): string => `cave:${id}`;
const againIn = (p: PlayerEntity, id: string): number => (p.crafts.taken[hoardKey(id)] ?? 0) - Date.now();

// ── Coming in ───────────────────────────────────────────────────────────────────

const inside = new WeakMap<PlayerEntity, string>(), hoursOf = (ms: number): string => { const h = ms / 3_600_000; return h < 1 ? 'within the hour' : `in ${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'}`; };
export function runDelves(zone: Zone): void {
  const n = warm.get(zone); if (n !== undefined && zone.players.size > 0 && zone.tick % WARM_TICKS === 11) { const { caves } = zone.underland!; if (n < caves.length) { knowCave(zone, caves[n]!); warm.set(zone, n + 1); } else warm.delete(zone); }
  if (zone.tick % 20 !== 9 || !zone.underland) return;
  for (const p of zone.players.values()) {
    const id = isUnder(p.move.x) ? zone.underland.caveAt(p.move.x, p.move.z)?.def.id : undefined, was = inside.get(p); if (id === was) continue;
    if (id === undefined) { inside.delete(p); continue; }
    inside.set(p, id); const d = delveById(id); if (!d) continue;
    const left = againIn(p, id);
    p.outbox.push({ t: 'notice', kind: 'zone', text: `${d.kind.name}: ${FOR_SO_MANY[d.people]}. ${left > 0 ? `You have had what lay in there. There is more ${hoursOf(left)}.` : d.kind.blurb}` });
  }
}

// ── What lies there ─────────────────────────────────────────────────────────────

const WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' };
/** For one, two and three: of the best stuff of all, of the cave's own, and how often a finished thing. */
const HOARD = { best: [1, 2, 3], own: [4, 6, 8], thing: [0.22, 0.32, 0.42] } as const, SCRAPS = 0.3;
/** Null: he is not from a cave. */
export function delveSpoils(e: EnemyEntity, p: PlayerEntity, rng: Rng): { items: ItemInstance[]; goods: Record<string, number> } | null {
  const s = delveSpawn(e.slot?.spawn), d = s && delveById(s.delve); if (!s || !d || !e.def.id.startsWith('front:cave_')) return null;
  const country = regionAt(d.def.wild.x, d.def.wild.z), step = stepFor(e.level), goods: Record<string, number> = {}, give = (id: string, n: number): void => { goods[id] = (goods[id] ?? 0) + n; };
  if (!s.last) { if (rng() < SCRAPS / Math.sqrt(Math.max(1, e.credit.size))) give(frontMaterial(rng() < 0.6 ? d.kind.hoard : WEARS[p.classId], step, country).id, 1); if (rng() < 0.2) give('beast_bone', 1); return { items: [], goods }; }
  if (againIn(p, d.def.id) > 0) { give(frontMaterial(d.kind.hoard, step, country).id, 1 + Math.floor(rng() * 2)); return { items: [], goods }; }
  setCrafts(p, { ...p.crafts, taken: { ...p.crafts.taken, [hoardKey(d.def.id)]: Date.now() + DELVE.againMs } });
  const i = d.people - 1; give(frontMaterial(WEARS[p.classId], 3, country).id, HOARD.best[i]!); give(frontMaterial(d.kind.hoard, step, country).id, HOARD.own[i]! + Math.floor(rng() * 3));
  const items: ItemInstance[] = [];
  if (rng() < HOARD.thing[i]!) { const ilvl = Math.min(TOP_STRENGTH, Math.round(e.level + rng() * 0.8)), all = basesFor(p.classId); items.push(rollItem(all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!.id, ilvl, rarityAt(ilvl), rng, randomUUID(), { classId: p.classId })); }
  return { items, goods };
}
/** Whoever sat at the end has fallen: a cave done, for everybody who had a part in it and had not had what lies there already. */
export function delveFell(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const s = delveSpawn(e.slot?.spawn); if (!s?.last) return;
  for (const p of earners) { const left = againIn(p, s.delve); if (left <= 0 || left > DELVE.againMs - 5000) did(zone, p, 'cave', s.delve); }
}
/** Dev: before the nearest one, or before that number. */
export function delveAt(i: number): { x: number; z: number; yaw: number; name: string } | null { const d = theDelves()[i]; if (!d) return null; const m = d.plan.mouths[0]!; return { x: m.x - Math.sin(m.yaw) * 7, z: m.z - Math.cos(m.yaw) * 7, yaw: m.yaw, name: `${d.kind.name}, ${FOR_SO_MANY[d.people]}, ${d.power}` }; }
export const heartOf = (i: number): { x: number; z: number } | null => { const d = theDelves()[i]; return d ? { x: onSheet(d.plan.rooms.second.x, 1), z: d.plan.rooms.second.z } : null; };

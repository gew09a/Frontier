import { BOOKS, FINDS, FIND_LIST, findCoins, findGear, findsOf, outOf, planOf, throwOnce, waystoneAt, waystoneSites, type FindDef, type FindEffect, type ItemInstance } from '@frontier/shared';
import { randomUUID } from 'node:crypto';
import { applyAura } from '../../sim/combat/auras.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { emitAt, setOut, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { sendFoes } from './fights.ts';
import { isKnown, mark } from './log.ts';

/** What came of it, all together: one message, one change of the purse. */
export interface Got { coins: number; goods: Record<string, number>; items: ItemInstance[]; told: number; lines: string[] }
export const nothing = (): Got => ({ coins: 0, goods: {}, items: [], told: 0, lines: [] });

/** Works through a list of outcomes. Goods, coins and gear are only counted here; `handOver` puts them into the bag. */
export function work(zone: Zone, p: PlayerEntity, f: FindDef, gives: readonly FindEffect[], got: Got): void {
  for (const e of gives) switch (e.t) {
    case 'coins': got.coins += Math.round(findCoins(f, e.share) * (0.85 + zone.rng() * 0.3)); break;
    case 'goods': { const id = e.good === '@bees' ? f.yields?.good : e.good; if (id) got.goods[id] = (got.goods[id] ?? 0) + (e.n ?? 1); break; }
    case 'gear': { const g = findGear(f, e, p.classId); if (g) got.items.push({ ...g, uid: randomUUID() }); break; }
    case 'aura': applyAura(zone, p, e.aura, snapshotAttacker(p), zone.now); break;
    case 'heal': p.hp = p.stats.maxHp; break;
    case 'hurt': { const amt = Math.min(Math.round(p.stats.maxHp * e.share), Math.max(0, Math.ceil(p.hp) - 1)); if (amt > 0 && !p.god) { p.hp -= amt; emitAt(zone, { e: 'dmg', src: p.id, dst: p.id, abil: null, amt, crit: false, school: 'nature', kind: 'direct' }, p.move.x, p.move.z); } break; }
    case 'foes': sendFoes(zone, p, f, e); break;
    case 'reveal': got.told += reveal(p, f, e.n, e.within); break;
    case 'lift': { const at = roofNear(f, p); if (at) setOut(zone, { player: p, to: 'continent', at }); break; }
    case 'across': { const to = f.link && FINDS[f.link]; if (to) setOut(zone, { player: p, to: 'continent', at: { ...outOf(to, 0, 3), yaw: to.yaw } }); break; }
    case 'luck': { let roll = zone.rng() * e.of.reduce((n, o) => n + o.w, 0); const o = e.of.find((x) => (roll -= x.w) <= 0) ?? e.of[0]!; if (o.says) got.lines.push(o.says); work(zone, p, f, o.gives, got); break; }
    case 'dice': {
      const t = throwOnce(zone.rng), mine = t.mine[0] + t.mine[1], theirs = t.theirs[0] + t.theirs[1];
      if (t.won) got.coins += e.stake * 2;
      got.lines.push(`You throw ${t.mine[0]} and ${t.mine[1]}, that is ${mine}. Across the table it is ${t.theirs[0]} and ${t.theirs[1]}, ${theirs}. ${t.won ? 'Yours.' : mine === theirs ? 'A draw, and a draw is not yours.' : 'Not yours.'}`);
      break;
    }
  }
}
export function handOver(zone: Zone, p: PlayerEntity, got: Got): void {
  const plenty = Object.keys(got.goods).length > 0;
  if (!got.coins && !plenty && !got.items.length) return;
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, ...got.items] }, got.coins, got.goods);
  if (got.coins > 0 || plenty || got.items.length) emitAt(zone, { e: 'loot', items: got.items, ...(got.coins > 0 ? { coins: got.coins } : {}), ...(plenty ? { goods: got.goods } : {}), from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

/** The nearest ones nobody has told me of yet. */
function reveal(p: PlayerEntity, f: FindDef, n: number, within: number): number {
  const d = (o: FindDef): number => Math.hypot(o.x - f.x, o.z - f.z), near = (within > 1500 ? FIND_LIST : findsOf(f.region)).filter((o) => o.id !== f.id && !isKnown(p.finds, o.id) && d(o) <= within).sort((a, b) => d(a) - d(b)).slice(0, n);
  for (const o of near) mark(p, o.id, 0);
  return near.length;
}

/** Somewhere with a roof, that is not where we are. */
function roofNear(f: FindDef, p: PlayerEntity): { x: number; z: number; yaw: number } | null {
  const plan = BOOKS.some((b) => b.id === f.region) ? planOf(f.region) : null;
  const doors = plan ? [...plan.places.values()].flatMap((h) => (h.hub ? [h.hub.wake] : [])) : waystoneSites().filter((s) => s.region === f.region).map((s) => { const w = waystoneAt(s); return { x: w.x + Math.sin(w.yaw) * 3, z: w.z + Math.cos(w.yaw) * 3, yaw: w.yaw }; });
  const d = (o: { x: number; z: number }): number => Math.hypot(o.x - p.move.x, o.z - p.move.z);
  const [best] = doors.filter((o) => d(o) > 90).sort((a, b) => d(a) - d(b));
  return best ? { x: best.x, z: best.z, yaw: best.yaw } : null;
}

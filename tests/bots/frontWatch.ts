import { backingOf, frontOf, layNow, metresLeft, outpostNet, siteName, type Band, type OutpostId, type SiteId } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { frontIn, outpostSpawn, warOf } from '../../packages/server/src/world/frontline/outposts/state.ts';
import { holderOf } from '../../packages/server/src/world/frontline/outposts/yards.ts';
import type { FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import type { Arena } from './arena.ts';
import { far, live, type Group } from './frontGroup.ts';

/**
 * Who looks on while bots play the front (frontCampaign.ts): once a second what the rules count is held against what stands there in flesh, and whoever of theirs cannot do what he is about is
 * written down: stuck, never hurt, standing by while his own are killed beside him. And who sets out against us, and whether he ever arrives on foot.
 */
export interface Watch { look(): void; readonly lines: string[]; say(t: string): void; /** Of those who stood by, the most at once, and seconds in all. */ readonly idle: { most: number; seconds: number }; /** Attacks on the spots looked after: men, minutes on the road, came on foot before our eyes. */ readonly came: { why: string; men: number; to: string; at: number; seen: boolean; end: string }[]; min(): number; /** Somebody of them is still on the road. */ onTheWay(): boolean }
const NEAR_M = 105, COUNT_S = 12, STUCK_S = 14, HURT_S = 45;
export function createWatch(a: Arena, f: FrontWar, parties: readonly Group[], about: (id: OutpostId) => boolean, trace: boolean): Watch {
  const { zone } = a, t0 = a.now, net = outpostNet(f.plan), lines: string[] = [], w0 = f.war.now; let at = 0;
  const min = (): number => (a.now - t0) / 60_000, say = (t: string): void => { const warMin = (f.war.now - w0) / 60_000, line = `${min().toFixed(1)}${warMin > min() * 1.3 + 1 ? ` (war ${warMin.toFixed(0)})` : ''} ${t}`; lines.push(line); if (trace) console.log(`   ${line}`); };
  const off = new Map<string, { since: number; told: boolean }>(), still = new Map<number, { x: number; z: number; s: number; hp: number; hurt: number; told: boolean }>(), bands = new Map<number, { b: Band; i: number; seen: boolean; men: Set<number> }>(), sides = new Map<OutpostId, string>(), shut = new Set<string>();
  const w: Watch = { lines, say, idle: { most: 0, seconds: 0 }, came: [], min, onTheWay: () => bands.size > 0, look() {
    if (a.now < at) return; at = a.now + 1000; const o = frontIn(zone)!, war = warOf(f), leads = parties.flatMap((g) => g.lead()?.p.move ?? []); if (!leads.length) return; const off_to = (q: { x: number; z: number }): number => Math.min(...leads.map((m) => far(m, q))), all = [...zone.enemies.values()], odd = (key: string, is: boolean, what: () => string, after = COUNT_S): void => { if (!is) { off.delete(key); return; } const q = off.get(key) ?? { since: a.now, told: false }; off.set(key, q); if (!q.told && a.now - q.since > after * 1000) { q.told = true; say(`ODD ${what()}`); } };
    for (const c of o.camps.values()) {
      if (off_to(c.d) > NEAR_M) continue; const p = war.posts[c.d.id]!, sits = all.filter((e) => live(e) && outpostSpawn(e.slot?.spawn)?.outpost === c.d.id).length, foes = [...c.foes].filter((id) => live(zone.enemies.get(id))).length, counted = holderOf(c) === 'theirs' ? Math.ceil(p.men - 1e-6) : 0, left = p.fight ? Math.ceil(p.fight.left - 1e-6) : 0;
      if (off_to(c.d) < 70) odd(`men ${c.d.id}`, sits !== counted, () => `${c.d.id}: ${counted} counted, ${sits} in flesh, seated ${c.men.filter(Boolean).length}, ${Math.round(off_to(c.d))} m off`); odd(`foes ${c.d.id}`, foes !== left, () => `${c.d.id}: ${left} counted against it, ${foes} in flesh`);
    }
    for (const [id, p] of Object.entries(war.posts)) odd(`held ${id}`, p.held?.by === 'ours' && about(id as OutpostId), () => `${id}: held for ten minutes and nobody of ours has come: ${JSON.stringify(p)}, on the way ${JSON.stringify(war.bands.filter((b) => b.side === 'ours' && b.via.at(-1) === id))}`, 600);
    // Whoever is after one of us and neither moves nor strikes; whoever is struck at and never hurt.
    const on = parties.flatMap((g) => g.on()); for (const e of all) {
      if (!live(e) || off_to(e.move) > 60 || !e.threat.entries.size) { still.delete(e.id); continue; } const q = still.get(e.id) ?? { x: e.move.x, z: e.move.z, s: 0, hp: e.hp, hurt: 0, told: false }; still.set(e.id, q);
      const target = e.target === null ? undefined : zone.players.get(e.target), off_ = target ? far(target.move, e.move) : 0, moved = Math.hypot(q.x - e.move.x, q.z - e.move.z) > 0.5; if (moved || e.casting || e.stand || off_ < 4) { q.s = 0; q.x = e.move.x; q.z = e.move.z; } else q.s++; if (e.hp < q.hp - 1) { q.hp = e.hp; q.hurt = 0; } else if (on.includes(e)) q.hurt++;
      if (!q.told && (q.s > STUCK_S || q.hurt > HURT_S)) { q.told = true; say(`ODD ${e.def.id} ${q.s > STUCK_S ? `stands still, ${Math.round(off_)} m from whom he is after` : 'is not hurt by anybody'}, ${e.state}, at ${Math.round(e.move.x)},${Math.round(e.move.z)}, ${outpostSpawn(e.slot?.spawn)?.outpost ?? f.foes.get(e.id)?.t ?? 'wild'}`); }
    }
    // Of the same post, close by, and they sit on.
    const hit = new Set(on.map((e) => outpostSpawn(e.slot?.spawn)?.outpost).filter(Boolean)), by = on.length ? all.filter((e): e is EnemyEntity => live(e) && !e.threat.entries.size && e.state === 'idle' && hit.has(outpostSpawn(e.slot?.spawn)?.outpost) && on.some((q) => far(q.move, e.move) < 22)).length : 0; if (by) { w.idle.most = Math.max(w.idle.most, by); w.idle.seconds++; }
    // Who sets out against us.
    for (const b of war.bands) { const q = bands.get(b.id), to = b.via.at(-1) as OutpostId; if (b.side !== 'theirs' || b.job !== 'take') continue; if (!q) { if (!about(to)) continue; w.came.push({ why: b.why ?? '?', men: Math.round(b.men), to, at: min(), seen: false, end: 'on the road' }); bands.set(b.id, { b, i: w.came.length - 1, seen: false, men: new Set() }); say(`${Math.round(b.men)} set out (${b.why}) from ${siteName(f.plan, b.home)} for ${siteName(f.plan, to)} (${to}), ${Math.round(metresLeft(f.plan, b))} m`); continue; } q.b = b; for (const id of o.columns.get(b.id)?.men.keys() ?? []) q.men.add(id); if (!q.seen && o.columns.has(b.id)) { q.seen = true; w.came[q.i]!.seen = true; } }
    for (const [id, q] of bands) if (!war.bands.some((b) => b.id === id)) { bands.delete(id); const to = q.b.via.at(-1) as OutpostId, p = war.posts[to]!, left = metresLeft(f.plan, q.b); w.came[q.i]!.end = p.fight ? `there, ${Math.ceil(p.fight.left)} at ${to}${p.by === "ours" ? `, ${p.men.toFixed(1)} of ours, stage ${p.built.toFixed(1)}` : ""}` : q.men.size && ![...q.men].some((id) => live(zone.enemies.get(id))) ? `killed on the road ${Math.round(left)} m short of it` : left < 60 ? `came to ${to}, no fight` : `gone ${Math.round(left)} m short of it`; say(`those ${w.came[q.i]!.men}: ${w.came[q.i]!.end}${q.seen ? ', on foot' : ', nobody has seen them walk'}`); }
    // Whose what is.
    const l = layNow(frontOf(f.plan, f.war)!), { shut: closed } = backingOf(net, war, l);
    for (const s of net.sites) { if (!s.post || !about(s.post.id)) continue; const p = war.posts[s.post.id]!, is = p.held ? `held by ${p.held.by}` : p.by ?? 'nobody', was = sides.get(s.post.id); if (was !== undefined && was !== is) say(`${s.post.id}: ${was} -> ${is}${p.by === 'ours' ? `, ${Math.ceil(p.men)} of ours there` : ''}`); sides.set(s.post.id, is); }
    for (const n of f.plan.nodes) if (closed.has(n.id) !== shut.has(n.id)) { if (closed.has(n.id)) shut.add(n.id); else shut.delete(n.id); say(`${n.name} ${closed.has(n.id) ? 'IS SHUT IN' : 'is open again'}, stores ${Math.round(100 * (war.food?.[n.id] ?? 1))}%`); }
  } };
  return w;
}
export const nameOf = (f: FrontWar, id: SiteId): string => siteName(f.plan, id);

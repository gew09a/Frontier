import { mkdirSync, writeFileSync } from 'node:fs';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { FRONT_PLAN as plan, homeOf, newWar } from '@frontier/shared/frontline';
import * as F from '../../packages/shared/src/frontline/outposts/index.ts';

/**
 * An evening at the front by numbers alone: who takes which outpost when is told, everything else follows from the rules (shared/src/frontline/outposts). Says how it goes, and writes what
 * front_maps.py draws. The outposts have other names on another land: `python3 scripts/frontline/front_maps.py names` shows them.
 *   WORLD=frontline OUT=/tmp/front SNAPS=0,62,85 UNTIL=150 PARTY='[{"n":5,"from":2,"path":["o209","o169","@60","o206"]}]' npx tsx scripts/frontline/front-evening.ts
 * `n` people set out from the portal after `from` minutes and take one after the other; "@60": they wait until then. LOG=1 what changes hands, LOG=2 who sets out as well. SEED, ALARM (0 to 3).
 * Taken for granted: people walk 6 m/s, a fight takes one of them 22 s for each of theirs who sits there, 20 s for each who comes.
 */
installRealLand(); const net = F.outpostNet(plan), MIN = 60_000, w = newWar(plan, 0, 1), whole = { ...w.budget }, home = homeOf(plan).id;
const side = (id: string): 'ours' | 'theirs' => (id === home ? 'ours' : 'theirs');
const p: F.Places = { side: side as F.Places['side'], men: (id) => side(id) === 'ours' ? w.nodes[id].garrison : w.budget[id]!, spare: (id) => side(id) === 'ours' ? w.nodes[id].garrison - 9 : w.budget[id]! - whole[id]! * 0.62, move: (id, n) => { if (side(id) === 'ours') w.nodes[id].garrison += n; else w.budget[id]! += n; } };
let o = F.beginOutposts(plan, p, 0); const dice = { dice: Number(process.env.SEED ?? 7) }, news: F.OutpostNews[] = []; let alarm = Number(process.env.ALARM ?? 0);
const name = (id: string): string => { const s = net.sites[F.siteNo(net, id)]!; return s.post ? id : plan.nodes.find((n) => n.id === id)!.name; };
const lay = (): F.Lay => F.layOf(net, o, p, 0);
const stats = (): string => { const l = lay(), side = (s: string): string => { const ids = net.sites.flatMap((q, i) => (q.post && l.side[i] === s ? [i] : [])), fr = ids.filter((i) => l.front[i]), men = ids.reduce((m, i) => m + F.outpostAt(net, o, i)!.men, 0), by = [0, 1, 2, 3, 4].map((k) => fr.filter((i) => Math.floor(F.outpostAt(net, o, i)!.built + 0.01) === k).length); return `${s} ${ids.length}, front ${fr.length} [${by}], men ${men.toFixed(0)}`; }; const wag = o.bands.filter((b) => b.job === 'haul'); return `${side('theirs')} | ${side('ours')} | wagons ${wag.length} (${wag.reduce((a, b) => a + b.load, 0).toFixed(0)}) stock ${o.stock[home]!.toFixed(0)} | road ${o.bands.length} (${o.bands.reduce((a, b) => a + b.men, 0)}) garrison ${w.nodes[home].garrison.toFixed(0)}`; };
// The players: a list of outposts one after the other, how many people, and since when.
interface Group { n: number; at: string; path: string[]; doing: number; from: number }
const groups: Group[] = (JSON.parse(process.env.PARTY ?? '[]') as Pick<Group, 'n' | 'from' | 'path'>[]).map((g) => ({ ...g, at: home, doing: 0 })); const snaps: unknown[] = [], when = (process.env.SNAPS ?? '').split(',').filter(Boolean).map(Number), until = Number(process.env.UNTIL ?? 120);
const snap = (t: number): void => { const l = lay(); snaps.push({ t: t / MIN, sites: net.sites.map((s, i) => { const v = F.outpostAt(net, o, i); return { side: l.side[i], front: l.front[i], men: v?.men ?? 0, built: v?.built ?? 0, fight: v?.fight ? 1 : 0, held: v?.held?.by ?? null, stuff: v?.stuff ?? 0, trace: v?.trace?.was ?? 0, strip: v && !l.front[i] && v.built > 0.05 && v.men >= 1 && !F.wantOf(net, o, l, i, alarm, t).stage ? 1 : 0, bar: s.post ? F.barricadeOf(s.post) : null, deep: l.deep[i] }; }), bands: o.bands.map((b) => { const way = [b.from, ...b.via], pts: (readonly [number, number])[] = []; for (let i = 1; i < way.length; i++) { const k = F.linkNo(net, `${way[i - 1]}|${way[i]}`), r = k >= 0 ? k : F.linkNo(net, `${way[i]}|${way[i - 1]}`), q = F.footway(plan, r).points; pts.push(...(k >= 0 ? q : [...q].reverse())); } return { side: b.side, job: b.job, men: b.men, load: b.load, left: F.etaMs(plan, b) / MIN, at: b.at, pts }; }), players: groups.map((g) => ({ n: g.n, at: g.at })) }); };
const ms = 5000;
for (let t = 0; t <= until * MIN; t += ms) {
  if (when.includes(t / MIN)) snap(t);
  if (t % (10 * MIN) === 0) console.log(`${t / MIN} min: alarm ${alarm.toFixed(2)} ${stats()}`);
  const near: Record<string, number> = {}; for (const g of groups) if (t >= g.from * MIN) near[g.at] = (near[g.at] ?? 0) + g.n;
  const a: F.OutpostsAround = { now: t, online: 3, alarm: Math.floor(alarm), dice, near, news }, before = news.length;
  w.nodes[home].garrison = Math.min(30, w.nodes[home].garrison + ms / (5 * MIN));
  F.tendOutposts(plan, o, p, ms, a);
  for (const g of groups) {
    if (t < g.from * MIN) continue; const i = F.siteNo(net, g.at), v = F.outpostAt(net, o, i); g.doing += ms;
    if (v?.fight) { F.outpostDeed(plan, o, p, { t: 'foe', id: g.at as F.OutpostId, n: (ms / 1000 / 16) * g.n * 0.8 }, a); continue; }
    if (v?.held?.by === 'ours') continue; if (g.path[0]?.startsWith('@')) { if (t >= Number(g.path[0].slice(1)) * MIN) { g.path.shift(); g.doing = 1e9; } else continue; } if (!g.path.length) continue; const next = g.path[0]!, k = F.siteNo(net, next), q = F.outpostAt(net, o, k)!, s = net.sites[k]!, c = net.sites[i]!, walk = (Math.hypot(s.x - c.x, s.z - c.z) / 6) * 1000 + 45_000;
    if (g.doing < walk) continue;
    if (q.by === 'theirs' && q.men >= 0.5) { F.outpostDeed(plan, o, p, { t: 'fell', id: next as F.OutpostId, n: Math.min(q.men, (ms / 1000 / 22) * g.n) }, a); g.doing = walk; continue; }
    if (g.doing < walk + 60_000) continue; F.outpostDeed(plan, o, p, { t: "raise", id: next as F.OutpostId }, a); alarm += 0.05; g.at = next; g.path.shift(); g.doing = 0;
  }
  for (const n of news.slice(before)) if (process.env.LOG && (n.t !== 'bandOut' || process.env.LOG === '2')) console.log(`   ${(t / MIN).toFixed(1)} ${n.t === 'bandOut' ? `${n.side} ${n.job} ${n.men} (${n.load.toFixed(1)}) ${name(n.from)} > ${name(n.to)}` : JSON.stringify(n)}`);
}
const out = process.env.OUT;
if (out) {
  const f = F.fieldOf(plan); mkdirSync(out, { recursive: true }); writeFileSync(`${out}/snaps.json`, JSON.stringify(snaps)); writeFileSync(`${out}/owner.bin`, new Uint8Array(net.owner.buffer));
  writeFileSync(`${out}/net.json`, JSON.stringify({ field: { n: f.n, x0: f.x0, z0: f.z0 }, sites: net.sites.map((s) => ({ id: s.id, name: plan.nodes.find((n) => n.id === s.id)?.name, x: s.x, z: s.z, room: s.room, lie: s.post?.lie, worth: s.post?.worth })), links: net.links.map((l, i) => ({ a: l.a, b: l.b, way: F.footway(plan, i).points })) }));
}
process.exit(0);

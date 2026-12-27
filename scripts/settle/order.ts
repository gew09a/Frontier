import { BOOKS, FINDS, PEOPLE, PLACES, PLAYER_SPEED, bookOf, holdDef, onFoot, planOf, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Do the places of a country lie in the order of their levels, along the way people take? npx tsx scripts/settle/order.ts [country ...] [--all]. Writes nothing.
 * First the places by level: how far on foot from the settlement next to it, from the place before it, and which weaker or stronger ones lie right beside it. Then the
 * errands whose stretches are long on foot (`--all`: every one). Measured with feet and walls (realm/foot.ts), without the sea, without baskets and without waystones.
 */
installRealLand();
const LONG = 110, args = process.argv.slice(2), all = args.includes('--all'), named = args.filter((a) => !a.startsWith('-')) as RegionId[], secs = (m: number): string => (m === Infinity ? 'no way' : `${Math.round(m / PLAYER_SPEED)} s`);
type Spot = { x: number; z: number };
for (const b of BOOKS) {
  if (named.length && !named.includes(b.id)) continue;
  const plan = planOf(b.id)!, foot = onFoot(b.id), short = (id: string): string => id.split(':').slice(1).join(':'), known = new Map<string, (x: number, z: number) => number>();
  const walk = (a: Spot): ((x: number, z: number) => number) => { const k = `${Math.round(a.x)} ${Math.round(a.z)}`; let w = known.get(k); if (!w) { if (known.size > 40) known.delete(known.keys().next().value!); known.set(k, w = foot.walk(a)); } return w; };
  /** Of a round place the edge will do. */
  const between = (a: Spot & { r?: number }, c: Spot & { r?: number }): number => Math.max(0, walk(a)(c.x, c.z) - 0.7 * ((a.r ?? 0) + (c.r ?? 0)));
  const hubs = [...plan.places.values()].filter((p) => p.hub), places = [...plan.places.values()].filter((p) => !p.hub).map((p) => ({ name: short(p.row.id), low: p.row.levels?.[0] ?? 0, high: p.row.levels?.[1] ?? 0, x: p.outline.x, z: p.outline.z, r: p.outline.r })).sort((p, q) => p.low + p.high - q.low - q.high || (p.name < q.name ? -1 : 1));
  console.log(`${b.def.name}: ${places.length} places by level`);
  places.forEach((p, i) => {
    const home = hubs.map((h) => ({ n: short(h.row.id), m: between({ ...h.hub!.square, r: h.outline.r }, p) })).sort((c, d) => c.m - d.m)[0], prior = places.slice(Math.max(0, i - 4), i).map((o) => ({ n: o.name, m: between(o, p) })).sort((c, d) => c.m - d.m)[0];
    const odd = places.filter((o) => o !== p && Math.abs(o.low + o.high - p.low - p.high) > 5 && between(o, p) < 60).map((o) => `${o.name} ${o.low}-${o.high}`);
    console.log(`  ${`${p.low}-${p.high}`.padEnd(6)} ${p.name.padEnd(16)} ${String(Math.round(p.x)).padStart(6)}, ${String(Math.round(p.z)).padStart(6)}  from ${home?.n} ${secs(home?.m ?? Infinity)}${prior ? `, from ${prior.n} ${secs(prior.m)}` : ''}${odd.length ? `   BESIDE ${odd.join(', ')}` : ''}`);
  });
  const rows: { m: number; text: string }[] = [];
  for (const t of bookOf(b.id)!.tales) {
    let from: Spot & { r?: number } = PEOPLE[t.giver], at = short(t.giver);
    const to = [...t.goals.map((g): [string, (Spot & { r?: number }) | undefined] => {
      const hold = 'hold' in g ? holdDef(String(g.hold)) : undefined, place = 'area' in g ? g.area : g.t === 'escort' ? g.to : null;
      if (hold) return [hold.id, hold]; if (g.t === 'find') return [String(g.id), FINDS[g.id]]; if (place) return [short(place), PLACES[place]]; if (g.t === 'talk' && g.who) return [short(g.who), PEOPLE[g.who]]; return ['', undefined];
    }), [short(typeof t.ender === 'string' ? t.ender : t.ender.warrior), PEOPLE[typeof t.ender === 'string' ? t.ender : t.ender.warrior]] as [string, Spot | undefined]];
    const parts: string[] = []; let worst = 0, sum = 0;
    for (const [n, q] of to) { if (!q) continue; const m = between(from, q); if (m / PLAYER_SPEED > LONG) parts.push(`${at} > ${n} ${secs(m)} (${Math.round(Math.hypot(q.x - from.x, q.z - from.z) / PLAYER_SPEED)} s straight)`); worst = Math.max(worst, m); if (m < Infinity) sum += m; from = q; at = n; }
    if (all || worst / PLAYER_SPEED > LONG) rows.push({ m: worst, text: `  ${String(t.level).padEnd(3)} ${t.name}: ${secs(sum)} in all${parts.length ? `; ${parts.join('; ')}` : ''}` });
  }
  console.log(`${b.def.name}: ${rows.length} of ${b.tales.length} errands with a stretch over ${LONG} s`); for (const r of rows.sort((p, q) => q.m - p.m).slice(0, all ? 999 : 25)) console.log(r.text);
}

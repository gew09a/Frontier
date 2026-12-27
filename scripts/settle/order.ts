import { BOOKS, FINDS, PEOPLE, PLACES, PLAYER_SPEED, bookOf, contHeight, holdDef, onFoot, planOf, regionAt, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * Do the places of a country lie in the order of their levels, along the way people take? npx tsx scripts/settle/order.ts [country ...] [--all]. Writes nothing.
 * First the places by level: how far on foot from the settlement next to it, from the place before it, and which weaker or stronger ones lie right beside it. Then the
 * errands whose stretches are long on foot (`--all`: every one); LEFT stands before those where a wall is to blame, with the spot where a pass would help most. Measured with feet and walls (realm/foot.ts), without the sea, without baskets and without waystones.
 */
installRealLand();
const LONG = 110, /** A stretch that wants a pass: so many seconds, and so many times the straight line. */ TOO_LONG = 180, AROUND = 2.5, /** Whoever is sent further than that as the crow flies is on a journey, and it is his errand that is long, not the wall. */ NEXT_DOOR = 110, args = process.argv.slice(2), all = args.includes('--all'), named = args.filter((a) => !a.startsWith('-')) as RegionId[], secs = (m: number): string => (m === Infinity ? 'no way' : `${Math.round(m / PLAYER_SPEED)} s`);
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
  const rows: { m: number; text: string }[] = [], walls = new Map<string, string>();
  /** Where the least digging would bring two places together: a spot one gets to quickly from here, one from there, near each other, and no steeper than a way up. */
  const pass = (a: Spot, c: Spot): string => {
    const G = 8, wa = walk(a), wc = walk(c), near = (o: Spot, w: (x: number, z: number) => number): { x: number; z: number; m: number; y: number }[] => { const l = []; for (let x = Math.round((o.x - 400) / G) * G; x < o.x + 400; x += G) for (let z = Math.round((o.z - 400) / G) * G; z < o.z + 400; z += G) { const m = w(x, z); if (m < 420) l.push({ x, z, m, y: contHeight(x, z) }); } return l; };
    const from = near(a, wa), to = near(c, wc); let best = Infinity, says = 'no spot for a pass within 150 m';
    for (const p of from) for (const q of to) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 150 || d < 8 || Math.abs(p.y - q.y) > 0.5 * d) continue; const cost = p.m + q.m + 3 * d; if (cost < best) { best = cost; says = `a pass from ${p.x}, ${p.z} (${Math.round(p.y)} m high) to ${q.x}, ${q.z} (${Math.round(q.y)} m), ${Math.round(d)} m long, would make it ${Math.round((p.m + q.m + d) / PLAYER_SPEED)} s`; } }
    return says;
  };
  for (const t of bookOf(b.id)!.tales) {
    let from: Spot & { r?: number } = PEOPLE[t.giver], at = short(t.giver);
    const to = [...t.goals.map((g): [string, (Spot & { r?: number }) | undefined] => {
      const hold = 'hold' in g ? holdDef(String(g.hold)) : undefined, place = 'area' in g ? g.area : g.t === 'escort' ? g.to : null;
      if (hold) return [hold.id, hold]; if (g.t === 'find') return [String(g.id), FINDS[g.id]]; if (place) return [short(place), PLACES[place]]; if (g.t === 'talk' && g.who) return [short(g.who), PEOPLE[g.who]]; return ['', undefined];
    }), [short(typeof t.ender === 'string' ? t.ender : t.ender.warrior), PEOPLE[typeof t.ender === 'string' ? t.ender : t.ender.warrior]] as [string, Spot | undefined]];
    const parts: string[] = []; let worst = 0, sum = 0;
    for (const [n, q] of to) { if (!q) continue; const m = between(from, q); if (m / PLAYER_SPEED > LONG) parts.push(`${at} > ${n} ${secs(m)} (${Math.round(Math.hypot(q.x - from.x, q.z - from.z) / PLAYER_SPEED)} s straight)`); worst = Math.max(worst, m); { const line = Math.hypot(q.x - from.x, q.z - from.z), two = [at, n].sort().join(' and '); if (m / PLAYER_SPEED > TOO_LONG && m > AROUND * line && line / PLAYER_SPEED < NEXT_DOOR && !walls.has(two) && regionAt(q.x, q.z) === b.id && regionAt(from.x, from.z) === b.id) walls.set(two, `LEFT ${b.id}: between ${two} it is ${secs(m)} on foot for ${Math.round(line / PLAYER_SPEED)} s straight; ${pass(from, q)}`); } if (m < Infinity) sum += m; from = q; at = n; }
    if (all || worst / PLAYER_SPEED > LONG) rows.push({ m: worst, text: `  ${String(t.level).padEnd(3)} ${t.name}: ${secs(sum)} in all${parts.length ? `; ${parts.join('; ')}` : ''}` });
  }
  console.log(`${b.def.name}: ${rows.length} of ${b.tales.length} errands with a stretch over ${LONG} s`); for (const r of rows.sort((p, q) => q.m - p.m).slice(0, all ? 999 : 25)) console.log(r.text);
  for (const w of walls.values()) console.log(w);
}

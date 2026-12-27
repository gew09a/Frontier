/**
 * Lays the finds out over the land and writes the table: `npx tsx scripts/finds/lay.ts [region ...]`.
 * The rule: always the spot from which most ground gets a reason that has none yet; what stands there is the kind
 * the country has too few of and that belongs on such ground. What was laid before stays where it is, with its number,
 * unless something has come too close; so the ids in people's saved games stay true. `--fresh` begins from nothing,
 * `--prune` takes away what has become superfluous since. `--keep`, for when the land has changed (scripts/settle.ts): whatever passes the
 * test stays exactly as it is (`--look a,b`: in these countries nobody else is even looked for), what does not goes to the nearest spot that suits it, and nothing is added while nine tenths have a reason (`--no-more`: nothing beyond what the test wants).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { BOOKS, FIND_KINDS, FIND_KIND_IDS, HOLDS, LORE, NUMBERED, SHAPED, findsOf, REGION_IDS, SPOTS, biomeAt, contHeight, contRoadDistance, contSites, contSlope, edgeAt, groundFits as fits, heartOf, hashString, planOf, regionAt, sitsWell, unevenness, walkFrom, waterAt, wildLevelAt, type FindDef, type FindKind, type FindKindId, type RegionId, type Site, type SpotRow, type Want } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { afoot, counts, faultOf, reachOf, thereAlready, type Round } from './ground.ts';

installRealLand();
const args = process.argv.slice(2), fresh = args.includes('--fresh'), keep = args.includes('--keep'), look = new Set(keep && args.includes('--look') ? args[args.indexOf('--look') + 1]!.split(',') : []), away = new Set(args.includes('--away') ? args[args.indexOf('--away') + 1]!.split(',') : []), named = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '--look' && args[i - 1] !== '--away') as RegionId[], todo = named.length || look.size ? [...named, ...look] as RegionId[] : REGION_IDS;
/** Metres between two points that want a reason, between two spots that are tried, and how far a reason reaches. ASK is fine because the best spot is chosen by it: with 30 m the winners were those that caught many points, not much ground, and a country was three hundredths emptier than it said. */
const ASK = 16, TRY = 17, REACH = 100;
/** Enough of the country, and what a further find has to be worth, in points of ASK squared: half a hectare. */
const ENOUGH = 0.912, STILL_ENOUGH = 0.906, /** Below this the test complains (finds.test.ts, on another grid). */ LEAST = 0.902, WORTH = 5000 / (ASK * ASK);
/** What there may be more of than was meant, where a country is larger than its ideas. */
const FILLERS: readonly FindKindId[] = ['herb', 'ore', 'fishing', 'fruit', 'view', 'hollow', 'wagon', 'den'];
/** Metres between any two finds. */
const APART = 78, OFF_AREA = 60;
/** `--prune`: what has less ground to itself than this may go, in points. */
const SPARE = 14000 / (ASK * ASK);
/** Points nobody can walk to that are worth a line, and how long one may be, in metres. */
const POCKET = 4000 / (ASK * ASK), LINE = 190;
const SITE_ROOM: Readonly<Record<Site['kind'], number>> = { capital: 80, town: 66, village: 60, harbour: 60, camp: 26, ruin: 26, landmark: 6, dungeon: 62, gate: 46, waystone: 24, bridge: 26, founding: 100 };
const luck = (...k: (string | number)[]): number => (hashString(k.join(' ')) % 100_003) / 100_003;
const holds = HOLDS;
const tenth = (n: number): number => Math.round(n * 10) / 10;

/** Metres that are missing to the nearest thing this must keep away from; positive: too close. */
function keepOut(region: RegionId): (x: number, z: number) => boolean {
  const near = BOOKS.map((b) => planOf(b.id)!).filter(Boolean), places = near.flatMap((p) => /* where the author's own things stand; the ground a place has grown over since has room for both */ [...p.places.values()].map((q) => heartOf(q.outline))), rounds: Round[] = [];
  for (const s of contSites()) rounds.push({ x: s.x, z: s.z, r: (s.kind === 'founding' ? 40 : s.r) + SITE_ROOM[s.kind] });
  for (const p of near) { for (const s of p.safe) rounds.push({ x: s.x, z: s.z, r: s.r + (s.town ? 52 : 34) }); for (const t of p.things) rounds.push({ x: t.x, z: t.z, r: 34 }); for (const s of p.spawns) rounds.push({ x: s.x, z: s.z, r: 30 }); for (const s of p.structures) rounds.push({ x: s.x, z: s.z, r: 22 }); }
  for (const h of holds) rounds.push({ x: h.x, z: h.z, r: h.r + 60 });
  const mine = rounds.filter((o) => { for (let a = 0; a < 8; a++) if (regionAt(o.x + Math.sin(a * 0.785) * (o.r + 60), o.z + Math.cos(a * 0.785) * (o.r + 60)) === region) return true; return regionAt(o.x, o.z) === region; });
  const grid = new Map<string, Round[]>(), G = 128;
  for (const o of mine) for (let i = Math.floor((o.x - o.r) / G); i <= Math.floor((o.x + o.r) / G); i++) for (let k = Math.floor((o.z - o.r) / G); k <= Math.floor((o.z + o.r) / G); k++) { const key = `${i},${k}`, l = grid.get(key); if (l) l.push(o); else grid.set(key, [o]); }
  return (x, z) => {
    for (const o of grid.get(`${Math.floor(x / G)},${Math.floor(z / G)}`) ?? []) if ((o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r) return true;
    for (const p of places) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < p.r * 2 + OFF_AREA && d < edgeAt(p, Math.atan2(dx, dz)) + OFF_AREA) return true; }
    return false;
  };
}

/** Countries people have already walked through: nothing is taken away there. */
const KNOWN: ReadonlySet<RegionId> = new Set(REGION_IDS);
const numbers: Partial<Record<RegionId, Partial<Record<FindKindId, number>>>> = { ...NUMBERED };
interface Spot { x: number; z: number; gain: number; stamp: number; seen: Map<string, number>; road: number; biome: string }
function lay(region: RegionId): { rows: SpotRow[]; have: number; covered: number; points: number } {
  // A country whose own land has not changed: is there one who has got a new neighbour over the border? If not, nothing is asked further.
  if (look.has(region)) { const list = findsOf(region), reach = reachOf(region, SPOTS[region]!).any, on = (f: FindDef): boolean => list.some((o) => o !== f && o.link !== f.id && Math.hypot(o.x - f.x, o.z - f.z) < 60); if (!list.some((f) => f.kind !== 'heart' && (faultOf(f, reach) || on(f)))) return { rows: [...SPOTS[region]!], have: list.length, covered: 1, points: 1 }; }
  const points: { x: number; z: number; done: boolean }[] = [], index = new Map<number, number[]>(), key = (i: number, k: number): number => (i + 512) * 1024 + k + 512, G = 64;
  for (let x = -5090; x < 5120; x += ASK) for (let z = -5090; z < 5120; z += ASK) if (counts(x, z, region)) { const c = key(Math.floor(x / G), Math.floor(z / G)), l = index.get(c); if (l) l.push(points.length); else index.set(c, [points.length]); points.push({ x, z, done: false }); }
  const within = (x: number, z: number, r: number): number[] => { const out: number[] = []; for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let k = Math.floor((z - r) / G); k <= Math.floor((z + r) / G); k++) for (const p of index.get(key(i, k)) ?? []) { const q = points[p]!; if ((q.x - x) ** 2 + (q.z - z) ** 2 < r * r) out.push(p); } return out; };
  let covered = 0;
  const cover = (x: number, z: number, r: number): void => { for (const i of within(x, z, r)) if (!points[i]!.done) { points[i]!.done = true; covered++; } };
  for (const o of thereAlready(region, true)) cover(o.x, o.z, o.r + REACH);
  for (const h of holds) if (h.region === region) cover(h.x, h.z, h.r + REACH);
  const km2 = points.length * ASK * ASK / 1e6, most = (k: FindKind): number => Math.max(k.least, Math.min(k.most, Math.round(k.per5 * Math.min(1.15, km2 / 5))));
  /** A set has as many parts as somebody has written for it, whatever the size of the country. */
  const parts = (k: FindKindId): number | undefined => LORE[region]?.sets.find((s) => s.kind === k)?.parts.length;
  const target = new Map(FIND_KIND_IDS.map((k) => [k, parts(k) ?? most(FIND_KINDS[k])])), least = (k: FindKindId): number => parts(k) ?? FIND_KINDS[k].least;
  const old = fresh ? [] : SPOTS[region] ?? [], next = new Map<FindKindId, number>(fresh ? [] : (Object.entries(NUMBERED[region] ?? {}) as [FindKindId, number][])), shut = keepOut(region), rows: SpotRow[] = [];
  /** Where feet were sent and did not get to well (scripts/settle/judge.ts): nothing lies there any more, nor a hundred and fifty metres round it: whoever creeps away from such a spot by forty metres a round is still behind the same wall. */
  const hard = SPOTS[region]?.filter((r) => away.has(`${region}:${r[0]}_${r[1]}`)) ?? [];
  const far = (x: number, z: number, d: number, k?: FindKindId): boolean => hard.every((r) => (r[2] - x) ** 2 + (r[3] - z) ** 2 > 22500) && rows.every((r) => (k !== undefined && r[0] !== k) || (r[2] - x) ** 2 + (r[3] - z) ** 2 > d * d);
  const count = (k: FindKindId): number => rows.reduce((n, r) => n + (r[0] === k ? 1 : 0), 0);
  for (const r of old) if (r[0] !== 'heart') next.set(r[0], Math.max(next.get(r[0]) ?? 0, r[1]));
  /** Does it stand on the ground there, with all its corners? */
  const sits = (k: FindKindId, n: number, x: number, z: number, yaw: number): boolean => sitsWell({ id: `find:${region}:${k}_${n}`, kind: k, region, n, x, z, yaw, level: 1, name: '', text: { name: '' } } as FindDef);
  /** Which basket hangs on the line of which. One without its other end is only a basket, and what lay beyond it is out of reach. */
  const hung = old.filter((r) => r[0] === 'rope' && (keep || (!shut(r[2], r[3]) && sits('rope', r[1], r[2], r[3], r[4])))), whole = hung.filter((r) => hung.some((o) => o[1] === r[6])), tied = new Map<number, number>(whole.map((r) => [r[1], r[6]!]));
  const feet = (keep ? afoot : reachOf)(region, whole), reach = feet.any, before0 = new Map<string, FindDef>(findsOf(region).map((f) => [`${f.kind}_${f.n}`, f] as const)), why = new Map<string, string>();
  /** Nothing is wrong with it, as the test sees it. */
  const stood = reachOf(region, whole).any, sound = (k: FindKindId, n: number): boolean => { const f = before0.get(`${k}_${n}`), bad = away.has(`${region}:${k}_${n}`) ? 'feet hardly get there' : f ? faultOf(f, stood) : 'unknown'; if (bad) why.set(`${k}_${n}`, bad); return !bad; };
  const wantedBy = errands();
  /** What the next of a kind will be called. Pages and carved stones are parts of a set: a number that has become free is missing there. */
  const numberFor = (k: FindKindId): number => { if (k !== 'page' && k !== 'stone') return (next.get(k) ?? 0) + 1; for (let n = 1; ; n++) if (!rows.some((r) => r[0] === k && r[1] === n)) return n; };
  /** How deep it is where the float lies, 0 on land and in fire. */
  const wetAt = (x: number, z: number, yaw: number): number => { const w = waterAt(x + Math.sin(yaw) * 2.9, z + Math.cos(yaw) * 2.9); return w && w.kind !== 'lava' ? w.depth : 0; };
  /** The nearest bank from which a line reaches the water, not far above it, looking out: for fishing. */
  const bankAt = (x: number, z: number, apart = 64): { x: number; z: number; yaw: number } | null => {
    let best: { x: number; z: number; yaw: number } | null = null, least = Infinity;
    for (let r = 0; r <= 44 && r < least; r += 2) for (let i = 0; i < (r ? 24 : 1); i++) {
      const cx = tenth(x + Math.sin(i * 0.2618) * r), cz = tenth(z + Math.cos(i * 0.2618) * r);
      if (waterAt(cx, cz) || regionAt(cx, cz) !== region || contSlope(cx, cz, 2) > 1 || shut(cx, cz) || !reach(cx, cz, 3) || (apart && !far(cx, cz, apart))) continue;
      for (let a = 0; a < 16; a++) { const yaw = a * 0.3927, w = waterAt(cx + Math.sin(yaw) * 2.9, cz + Math.cos(yaw) * 2.9); if (!w || w.kind === 'lava' || w.depth < 0.2) continue; const cost = r + 14 * Math.max(0, contHeight(cx, cz) - w.level - 0.5) - Math.min(w.depth, 1.5); if (cost < least) { least = cost; best = { x: cx, z: cz, yaw: Math.round(yaw * 100) / 100 }; } }
    }
    return best;
  };
  const put = (k: FindKindId, x: number, z: number, n?: number, yaw?: number, level?: number): boolean => {
    // One that lies well stays: a better bank can always be found, and then it would wander from run to run.
    if (k === 'fishing' && !(yaw !== undefined && !waterAt(x, z) && wetAt(x, z, yaw) >= 0.2)) { const b = bankAt(x, z); if (!b) return false; ({ x, z, yaw } = b); }
    const num = n ?? numberFor(k);
    next.set(k, Math.max(next.get(k) ?? 0, num));
    rows.push([k, num, tenth(x), tenth(z), yaw ?? frontOf(k, x, z), level ?? wildLevelAt(region, x, z)]);
    cover(x, z, REACH);
    return true;
  };
  // What there is to do in the middle of a place stands where the place has it, and keeps the number it has in the book.
  const deeds = (LORE[region]?.texts.heart ?? []).flatMap((t, i): SpotRow[] => { const h = planOf(region)?.hearts.find((o) => o.area === `${region}:${t.place}`); if (!h) { if (!keep || old.some((r) => r[0] === 'heart' && r[1] === i + 1)) console.log(`  ${region}: nothing to put "${t.name}" on in ${t.place}`); return []; } return [['heart', i + 1, h.x, h.z, h.yaw, planOf(region)!.places.get(h.area)!.row.levels?.[0] ?? wildLevelAt(region, h.x, h.z)]]; });
  // Named ones first: whoever stands on top of another gives way.
  if (keep) { for (const [k, n, x, z, yaw, level] of [...old.filter((r) => r[0] !== 'heart')].sort((a, b) => Number(wantedBy.has(`${b[0]}_${b[1]}`)) - Number(wantedBy.has(`${a[0]}_${a[1]}`)))) if ((k !== 'rope' || tied.has(n)) && (k === 'rope' || far(x, z, 60)) && sound(k, n)) put(k, x, z, n, yaw, SHAPED.includes(region) ? undefined : level); }
  else for (const [k, n, x, z, yaw] of [...old.filter((r) => r[0] !== 'heart')].sort((a, b) => Number(wantedBy.has(`${b[0]}_${b[1]}`)) - Number(wantedBy.has(`${a[0]}_${a[1]}`)))) if (FIND_KINDS[k] && (k !== 'rope' || tied.has(n)) && !shut(x, z) && (k === 'rope' || far(x, z, 60)) && n <= (parts(k) ?? Infinity) && (k === 'raft' || (reach(x, z, 4) && regionAt(x, z) === region)) && sits(k, n, x, z, yaw)) put(k, x, z, n, yaw);

  prune();
  // New land may have cut a large piece off: then it gets its line although nothing else is added.
  const opened: ((x: number, z: number, within: number) => boolean)[] = [];
  if (!keep || covered / points.length < LEAST) lines();
  // ── Where one could put something ──
  const spots: Spot[] = [], bins = new Map<number, Spot[]>();
  for (let x = -5080; x < 5090; x += TRY) for (let z = -5080; z < 5090; z += TRY) {
    // As the table will have it, or a spot on the very edge of something is thrown out by the next run and comes back with another number.
    const px = tenth(x + (luck(region, x, z) - 0.5) * 9), pz = tenth(z + (luck(region, z, x, 1) - 0.5) * 9);
    if (regionAt(px, pz) !== region || waterAt(px, pz) || contSlope(px, pz, 3) > 0.5 || contRoadDistance(px, pz) < 2 || shut(px, pz) || !reach(px, pz, 2)) continue;
    const s: Spot = { x: px, z: pz, gain: Infinity, stamp: -1, seen: new Map(), road: contRoadDistance(px, pz), biome: biomeAt(px, pz) }, c = key(Math.floor(px / G), Math.floor(pz / G)), l = bins.get(c);
    spots.push(s); if (l) l.push(s); else bins.set(c, [s]);
  }
  /** Those a quest sends people to: they keep their number whatever happens, and if they cannot stay, they move a little. */
  function errands(): Set<string> { const out = new Set<string>(), book = BOOKS.find((b) => b.id === region); for (const t of Object.values(book?.tales ?? {})) for (const g of t.goals) if (g.t === 'find') { const [, r, name] = g.id.split(':'); if (r === region && name) out.add(name); } return out; }
  /** Those nobody is sent to make way for one that a quest names: at most two of them, and none that belongs to a set or a pair. */
  function roomFor(k: FindKindId, n: number, from: readonly Spot[]): Spot | undefined {
    const stays = (r: SpotRow): boolean => r[0] === 'page' || r[0] === 'stone' || r[0] === 'rope' || r[0] === 'chart' || r[0] === 'cache' || wantedBy.has(`${r[0]}_${r[1]}`) || count(r[0]) <= least(r[0]), inWay = (s: Spot): SpotRow[] => rows.filter((r) => (r[2] - s.x) ** 2 + (r[3] - s.z) ** 2 <= APART * APART);
    for (const s of from) {
      const off = inWay(s);
      if (off.length > 2 || off.some(stays) || !(fit(FIND_KINDS[k], s, 0.3) > 0) || !sits(k, n, s.x, s.z, frontOf(k, s.x, s.z))) continue;
      for (const r of off) rows.splice(rows.indexOf(r), 1);
      recount();
      console.log(`  ${region}: ${off.map((r) => `${r[0]}_${r[1]}`).join(' and ')} made way for ${k}_${n}`);
      return s;
    }
    return undefined;
  }
  /** Who has a reason, counted anew. */
  function recount(): void {
    for (const q of points) q.done = false;
    covered = 0;
    for (const o of thereAlready(region, true)) cover(o.x, o.z, o.r + REACH);
    for (const h of holds) if (h.region === region) cover(h.x, h.z, h.r + REACH);
    for (const r of rows) cover(r[2], r[3], REACH);
    for (const s of spots) s.stamp = -1;
  }
  /** Still water one can stand in, nearest to where the raft lay. */
  function afloat(x0: number, z0: number): { x: number; z: number } | null {
    for (let d = 0; d < 1800; d += 9) for (let i = 0, m = Math.max(1, Math.round(d / 6)); i < m; i++) { const x = tenth(x0 + Math.sin((i / m) * Math.PI * 2) * d), z = tenth(z0 + Math.cos((i / m) * Math.PI * 2) * d), w = waterAt(x, z); if (w && w.kind !== 'lava' && w.depth > 0.35 && w.depth < 0.95 && Math.hypot(w.flowX, w.flowZ) < 1.2 && regionAt(x, z) === region && !shut(x, z) && far(x, z, APART) && reach(x, z, 20)) return { x, z }; }
    return null;
  }
  /** A basket is worth its line: both ends go together, to the nearest two spots with the chasm still between them, or both are taken in. */
  function rehang(): void {
    const drop = (n: number): void => { const i = rows.findIndex((r) => r[0] === 'rope' && r[1] === n); if (i >= 0) rows.splice(i, 1); }, there = (n: number): boolean => rows.some((r) => r[0] === 'rope' && r[1] === n);
    const good = (x: number, z: number): boolean => regionAt(x, z) === region && !waterAt(x, z) && contSlope(x, z, 3) <= 0.45 && contRoadDistance(x, z) > 2 && !shut(x, z) && far(x, z, 60) && reach(x, z, 2);
    interface End { x: number; z: number; d: number }
    const ends = (o: SpotRow, most: number, step: number): End[] => { const out: End[] = []; for (let d = 0; d <= most; d += step) for (let i = 0, m = Math.max(1, Math.round((d * 6.283) / (step * 1.8))); i < m; i++) { const x = tenth(o[2] + Math.sin((i / m) * 6.283) * d), z = tenth(o[3] + Math.cos((i / m) * 6.283) * d); if (good(x, z)) out.push({ x, z, d }); } return out; };
    for (const [n, m] of [...tied].filter(([a, b]) => a < b)) {
      if (there(n) && there(m)) continue; drop(n); drop(m);
      const a = whole.find((r) => r[1] === n)!, b = whole.find((r) => r[1] === m)!, A = before0.get(`rope_${n}`)!, B = before0.get(`rope_${m}`)!; let best: readonly [End, End] | null = null, least = Infinity;
      for (const [most, step] of [[110, 5], [420, 11]] as const) {
        if (best) break; const to = ends(b, most, step);
        for (const p of ends(a, most, step)) for (const q of to) {
          const l = Math.hypot(p.x - q.x, p.z - q.z), cost = p.d + q.d + Math.abs(l - Math.hypot(a[2] - b[2], a[3] - b[3])) * 0.5; if (cost >= least || l < 18 || l > LINE) continue;
          let low = Infinity; for (let i = 1; i < 12; i++) low = Math.min(low, contHeight(p.x + ((q.x - p.x) * i) / 12, p.z + ((q.z - p.z) * i) / 12)); if (low > Math.min(contHeight(p.x, p.z), contHeight(q.x, q.z)) - 9) continue;
          if (faultOf({ ...A, x: p.x, z: p.z, yaw: turned(p.x - q.x, p.z - q.z) }, reach) || faultOf({ ...B, x: q.x, z: q.z, yaw: turned(q.x - p.x, q.z - p.z) }, reach)) continue;
          best = [p, q]; least = cost;
        }
      }
      if (!best) { console.log(`  ${region}: no chasm any more for the line from rope_${n} to rope_${m}, and nowhere to go`); tied.delete(n); tied.delete(m); continue; }
      const [p, q] = best; put('rope', p.x, p.z, n, turned(p.x - q.x, p.z - q.z)); put('rope', q.x, q.z, m, turned(q.x - p.x, q.z - p.z));
      console.log(`  ${region}: the line from rope_${n} to rope_${m} moved ${Math.round(p.d)} and ${Math.round(q.d)} m`);
    }
  }
  function rehouse(): void {
    if (keep) rehang();
    // Where people have been already nothing goes at all: what has to make room moves aside and keeps its number.
    const known = KNOWN.has(region) ? old.filter((r) => r[0] !== 'rope' && r[0] !== 'heart').map((r) => `${r[0]}_${r[1]}`) : [];
    for (const name of new Set([...wantedBy, ...known])) {
      const [k, n] = name.split('_') as [FindKindId, string], was = old.find((r) => r[0] === k && r[1] === Number(n));
      if (!FIND_KINDS[k] || rows.some((r) => r[0] === k && r[1] === Number(n))) continue;
      if (was && k === 'raft') { const p = afloat(was[2], was[3]); if (p) { put('raft', p.x, p.z, Number(n)); console.log(`  ${region}: ${name} drifted ${Math.round(Math.hypot(p.x - was[2], p.z - was[3]))} m`); } else console.log(`  ${region}: no water for ${name}`); continue; }
      if (!was || k === 'raft' || k === 'rope') { console.log(`  ${region}: a quest names ${name}, and there is none`); continue; }
      // Near where it was counts for more than how well it suits: the quest has said where to look.
      let to: Spot | undefined;
      // A few steps aside, if that is all it takes: asked with the test's own questions, and with the front it has.
      const self = before0.get(name);
      if (keep && self) for (let d = 3; d <= 90 && !to; d += 3) for (let i = 0, m = Math.round((d * 6.283) / 5); i < m && !to; i++) {
        const x = tenth(was[2] + Math.sin((i / m) * 6.283) * d), z = tenth(was[3] + Math.cos((i / m) * 6.283) * d), s: Spot = { x, z, gain: 0, stamp: -1, seen: new Map(), road: contRoadDistance(x, z), biome: biomeAt(x, z) };
        if (!waterAt(x, z) && contSlope(x, z, 3) < 0.5 && s.road >= 2 && (k !== 'fishing' || wetAt(x, z, was[4]) >= 0.2) && far(x, z, 64) && reach(x, z, 2) && fit(FIND_KINDS[k], s, 0.3) > 0 && !faultOf({ ...self, x, z, yaw: FIND_KINDS[k].road ? frontOf(k, x, z) : was[4] }, reach)) to = s;
      }
      if (to && self && !FIND_KINDS[k].road && put(k, to.x, to.z, Number(n), was[4])) { console.log(`  ${region}: ${name} moved ${Math.round(Math.hypot(to.x - was[2], to.z - was[3]))} m (${why.get(name) ?? 'beside another'})`); continue; }
      if (keep) for (const [r, closer] of [[300, 1], [300, 0.5]] as const) if (!to) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, APART) && fit(FIND_KINDS[k], s, closer) > 0 && Math.abs(wildLevelAt(region, s.x, s.z) - was[5]) <= 1 && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      // Then plainer ground in the same neighbourhood, rather than the perfect spot three valleys on: whoever has it in his book looks for it there.
      if (keep) for (const [r, apart] of [[300, 72], [420, 64], [650, 62]] as const) if (!to) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, apart) && plain(FIND_KINDS[k], s) && Math.abs(wildLevelAt(region, s.x, s.z) - was[5]) <= 1 && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      for (const [r, closer] of [[150, 1], [150, 0.3]] as const) if (!to) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, APART) && fit(FIND_KINDS[k], s, closer) > 0 && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      if (!to && !KNOWN.has(region)) to = roomFor(k, Number(n), [...around(was[2], was[3], 260)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])));
      for (const [r, closer] of [[420, 1], [420, 0.3], [900, 0.6], [1600, 0.3]] as const) if (!to) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, APART) && fit(FIND_KINDS[k], s, closer) > 0 && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      // Rather a little closer to its neighbours than gone: whoever has it in the book finds it again.
      for (const [r, apart] of [[900, 68], [1800, 62], [3200, 62]] as const) if (!to && KNOWN.has(region)) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, apart) && fit(FIND_KINDS[k], s, 0.3) > 0 && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      if (keep) for (const r of [1600, 4000]) if (!to) to = [...around(was[2], was[3], r)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).find((s) => far(s.x, s.z, 62) && plain(FIND_KINDS[k], s) && sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z)));
      // Who fishes needs a bank, and that is looked for by itself.
      if (keep && self && k === 'fishing') {
        const bank = [...around(was[2], was[3], 3000)].sort((a, b) => Math.hypot(a.x - was[2], a.z - was[3]) - Math.hypot(b.x - was[2], b.z - was[3])).filter(hasBank).map((s) => bankAt(s.x, s.z)).find((b) => b !== null && !faultOf({ ...self, ...b }, reach));
        if (bank && put(k, bank.x, bank.z, Number(n), bank.yaw)) { console.log(`  ${region}: ${name} moved ${Math.round(Math.hypot(bank.x - was[2], bank.z - was[3]))} m (${why.get(name) ?? 'beside another'})`); continue; }
        to = undefined;
      }
      // And before it is lost: any spot at all that the test would let pass, the nearest first; a wagon may have strayed from its road.
      if (keep && self) for (let d = 90; d <= 3000 && !to; d += 14) for (let i = 0, m = Math.round((d * 6.283) / 24); i < m && !to; i++) {
        const x = tenth(was[2] + Math.sin((i / m) * 6.283) * d), z = tenth(was[3] + Math.cos((i / m) * 6.283) * d); if (regionAt(x, z) !== region || waterAt(x, z) || contSlope(x, z, 3) > 0.5 || !far(x, z, 61)) continue;
        const s: Spot = { x, z, gain: 0, stamp: -1, seen: new Map(), road: contRoadDistance(x, z), biome: biomeAt(x, z) }; if (s.road >= 1 && plain(FIND_KINDS[k], s, true) && reach(x, z, 2) && !faultOf({ ...self, x, z, yaw: frontOf(k, x, z) }, reach)) to = s;
      }
      if (args.includes('--why')) { const n0 = { spots: 0, near: 0, unfit: 0, hangs: 0 }; for (const s of around(was[2], was[3], 300)) { n0.spots++; if (!far(s.x, s.z, APART)) n0.near++; else if (!(fit(FIND_KINDS[k], s, 0.3) > 0)) n0.unfit++; else if (!sits(k, Number(n), s.x, s.z, frontOf(k, s.x, s.z))) n0.hangs++; } console.log(`  ${name} within 300 m of ${was[2]} ${was[3]}: ${JSON.stringify(n0)}`); }
      if (!to && self && args.includes('--why')) { const c: Record<string, number> = {}; for (let d = 0; d <= 3000; d += 14) for (let i = 0, m = Math.max(1, Math.round((d * 6.283) / 24)); i < m; i++) { const x = tenth(was[2] + Math.sin((i / m) * 6.283) * d), z = tenth(was[3] + Math.cos((i / m) * 6.283) * d), K = FIND_KINDS[k]; if (regionAt(x, z) !== region) continue; const s: Spot = { x, z, gain: 0, stamp: -1, seen: new Map(), road: contRoadDistance(x, z), biome: biomeAt(x, z) }; const w = waterAt(x, z) ? 'water' : contSlope(x, z, 3) > 0.5 ? 'steep' : K.road && (s.road < K.road[0] * 0.6 || s.road > K.road[1] * 2 + 8) ? 'road' : !far(x, z, 61) ? 'near another' : !far(x, z, K.apart * 0.35, k) ? 'its like' : !plain(K, s) ? 'rough' : !reach(x, z, 2) ? 'reach' : (faultOf({ ...self, x, z, yaw: frontOf(k, x, z) }, reach) ?? 'fine').replace(/[\d.-]+/g, '#'); c[w] = (c[w] ?? 0) + 1; } console.log(`  ${name}: ${JSON.stringify(c)}`); }
      if (to && put(k, to.x, to.z, Number(n))) { console.log(`  ${region}: ${name} moved ${Math.round(Math.hypot(to.x - was[2], to.z - was[3]))} m${why.has(name) ? ` (${why.get(name)})` : ''}${wantedBy.has(name) ? ', a quest names it' : keep ? '' : ', to make room'}`); } else console.log(`  ${region}: ${name}${wantedBy.has(name) ? ', which a quest names,' : ''} has nowhere to go`);
    }
  }
  /**
   * `--prune`: when places have come to a country, much of what was laid into its empty ground stands beside something
   * else. Whatever the country is not emptier without goes, as long as enough of its kind are left and no quest names it.
   */
  function prune(): void {
    if (!args.includes('--prune') || KNOWN.has(region)) return;
    const by = points.map(() => 0), mine = new Map(rows.map((r) => [r, within(r[2], r[3], REACH)] as const)), from = rows.length;
    for (const l of mine.values()) for (const i of l) by[i]!++;
    // What only finds reach: everything else is covered by places and holds and is not counted down.
    const fixed = new Set<number>(); for (const o of thereAlready(region, true)) for (const i of within(o.x, o.z, o.r + REACH)) fixed.add(i); for (const h of holds) if (h.region === region) for (const i of within(h.x, h.z, h.r + REACH)) fixed.add(i);
    const alone = (r: SpotRow): number => mine.get(r)!.reduce((n, i) => n + (by[i] === 1 && !fixed.has(i) ? 1 : 0), 0);
    for (;;) {
      let last: SpotRow | null = null, worth = SPARE;
      for (const r of rows) { const k = r[0]; if (k === 'page' || k === 'stone' || k === 'rope' || k === 'chart' || k === 'cache' || wantedBy.has(`${k}_${r[1]}`) || count(k) <= Math.max(FIND_KINDS[k].least, Math.ceil(most(FIND_KINDS[k]) * 0.6))) continue; const a = alone(r); if (a < worth) { worth = a; last = r; } }
      if (!last || (covered - worth) / points.length < ENOUGH) break;
      for (const i of mine.get(last)!) if (--by[i]! === 0 && !fixed.has(i)) { points[i]!.done = false; covered--; }
      mine.delete(last); rows.splice(rows.indexOf(last), 1);
    }
    console.log(`  ${region}: ${from - rows.length} taken away`);
  }
  /**
   * Where the land has a hole in it, or a table: ground one can drop on to and never leave. If it is worth it, two
   * baskets on one line, one in there and one at the nearest place one can walk to.
   */
  function lines(): void {
    const lost = points.filter((p) => !reach(p.x, p.z, 8)), good = (x: number, z: number): boolean => regionAt(x, z) === region && !waterAt(x, z) && contSlope(x, z, 3) <= 0.45 && contRoadDistance(x, z) > 2 && !shut(x, z);
    const tried = new Set<(typeof points)[number]>();
    for (const p of lost) {
      if (p.done || tried.has(p) || reach(p.x, p.z, 8)) continue;
      const pocket = walkFrom(region, p), mine = lost.filter((q) => pocket(q.x, q.z, 8));
      for (const q of mine) tried.add(q);
      if (mine.filter((q) => !q.done).length < POCKET) continue;
      const num = numberFor('rope');
      let best: [number, number, number, number] | null = null, d = LINE;
      for (const q of mine) for (let i = 0; i < 9; i++) {
        const ax = tenth(q.x + ((i % 3) - 1) * 10), az = tenth(q.z + (Math.floor(i / 3) - 1) * 10);
        if (!good(ax, az) || !pocket(ax, az, 2) || !far(ax, az, 60)) continue;
        for (let r = 24; r < d; r += 8) for (let a = 0; a < 24; a++) { const bx = tenth(ax + Math.sin(a * 0.2618) * r), bz = tenth(az + Math.cos(a * 0.2618) * r); if (r < d && reach(bx, bz, 2) && good(bx, bz) && far(bx, bz, 60) && sits('rope', num, ax, az, turned(ax - bx, az - bz)) && sits('rope', num + 1, bx, bz, turned(bx - ax, bz - az))) { best = [ax, az, bx, bz]; d = r; } }
      }
      if (!best) { console.log(`  ${region}: no line to ${mine.length} points round ${p.x} ${p.z}`); continue; }
      const [ax, az, bx, bz] = best, a = num;
      put('rope', ax, az, a, turned(ax - bx, az - bz)); put('rope', bx, bz, a + 1, turned(bx - ax, bz - az));
      tied.set(a, a + 1); tied.set(a + 1, a); feet.open(ax, az); opened.push(pocket);
    }
  }
  const around = (x: number, z: number, r: number): Spot[] => { const out: Spot[] = []; for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let k = Math.floor((z - r) / G); k <= Math.floor((z + r) / G); k++) for (const s of bins.get(key(i, k)) ?? []) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) out.push(s); return out; };
  const gainOf = (s: Spot): number => { if (s.stamp !== covered) { s.gain = within(s.x, s.z, REACH).reduce((n, i) => n + (points[i]!.done ? 0 : 1), 0); s.stamp = covered; } return s.gain; };
  const wish = (s: Spot, w: Want): number => { let v = s.seen.get(w); if (v === undefined) s.seen.set(w, v = fits(w, s.x, s.z)); return v; };
  const rough = (s: Spot, r: number): number => { const w = `r${r}`; let v = s.seen.get(w); if (v === undefined) s.seen.set(w, v = unevenness(s.x, s.z, r)); return v; };
  /** How well this kind belongs here, 0: not at all. `closer` below 1: the last resort, nearer to its like and on rougher ground (what hangs in the air is refused all the same). */
  const fit = (k: FindKind, s: Spot, closer = 1): number => {
    if (k.id === 'raft' || (k.in && !k.in.includes(s.biome as never)) || k.not?.includes(s.biome as never)) return 0;
    if (k.road && (s.road < k.road[0] || s.road > k.road[1])) return 0;
    if (!far(s.x, s.z, k.apart * closer, k.id)) return 0;
    if (rough(s, k.room) > (0.8 + k.room * 0.26) * (closer < 1 ? 1.3 : 1)) return 0;
    let sum = 1, all = 1;
    for (const [i, w] of (k.want ?? []).entries()) { const v = wish(s, w), share = 1.4 / (i + 1); if (v < 0.3 && w !== 'flat' && w !== 'open') return 0; sum += v * share; all += share; }
    return (sum / all) * (0.9 + luck(region, k.id, Math.round(s.x), Math.round(s.z)) * 0.2);
  };
  /** Not what it would wish for, but nothing against it either: a country it lives in, about as far from a road, and level enough. */
  const plain = (k: FindKind, s: Spot, strayed = false): boolean => k.id !== 'raft' && (k.id !== 'fishing' || hasBank(s)) && !(k.in && !k.in.includes(s.biome as never)) && !k.not?.includes(s.biome as never) && !(k.road && (s.road < k.road[0] * 0.6 || s.road > k.road[1] * (strayed ? 8 : 2) + 8)) && far(s.x, s.z, k.apart * 0.35, k.id) && rough(s, k.room) <= (0.8 + k.room * 0.26) * 1.3;
  const hasBank = (s: Spot): boolean => { let v = s.seen.get('bank'); if (v === undefined) s.seen.set('bank', v = bankAt(s.x, s.z, 0) ? 1 : 0); return v === 1; };
  const stands = (k: FindKindId, s: Spot): boolean => { const n = numberFor(k), w = `on ${k} ${n}`; let v = s.seen.get(w); if (v === undefined) s.seen.set(w, v = (k !== 'fishing' || hasBank(s)) && sits(k, n, s.x, s.z, frontOf(k, s.x, s.z)) ? 1 : 0); return v === 1; };
  const place = (want: readonly FindKindId[], from: readonly Spot[], best: number, closer = 1): boolean => {
    let top = 0, pick: Spot | null = null, of: FindKindId | null = null;
    for (const s of from) {
      if (!far(s.x, s.z, APART)) continue;
      const g = best > 0 ? gainOf(s) / best : 1;
      if (g < 0.62) continue;
      for (const id of want) {
        const goal = target.get(id)!, have = count(id), need = (goal - have) / goal + (have < least(id) ? 0.6 : 0), f = fit(FIND_KINDS[id], s, closer) * need * g * g;
        if (f > top && stands(id, s)) { top = f; pick = s; of = id; }
      }
    }
    if (!pick || !of) return false;
    // The bank it wanted has been taken meanwhile: something else, then.
    if (!put(of, pick.x, pick.z)) { pick.seen.set(`on ${of} ${numberFor(of)}`, 0); return place(want, from, best, closer); }
    return true;
  };

  rehouse();
  /** Kept: only as many of a kind as there were, and no more laid out while enough of the country has a reason. */
  const had = (k: FindKindId): number => old.reduce((n, r) => n + (r[0] === k ? 1 : 0), 0), enough = keep && covered / points.length >= (args.includes('--no-more') ? LEAST : STILL_ENOUGH);
  if (keep) target.set('raft', Math.min(target.get('raft')!, had('raft')));
  // Rafts lie in the water, so they are looked for by themselves.
  for (let i = 0, tries = [...spots].sort((a, b) => luck('raft', a.x, a.z) - luck('raft', b.x, b.z)); i < tries.length && count('raft') < target.get('raft')!; i++) {
    const s = tries[i]!; if (wish(s, 'shore') < 1) continue;
    for (let a = 0; a < 12; a++) { const x = s.x + Math.sin(a * 0.52) * 15, z = s.z + Math.cos(a * 0.52) * 15, w = waterAt(x, z); if (w && w.kind !== 'lava' && w.depth > 0.35 && w.depth < 0.95 && Math.hypot(w.flowX, w.flowZ) < 1.2 && !shut(x, z) && far(x, z, 200) && far(x, z, FIND_KINDS.raft.apart, 'raft')) { put('raft', x, z); break; } }
  }
  const wanted = (): FindKindId[] => FIND_KIND_IDS.filter((k) => k !== 'raft' && k !== 'rope' && count(k) < target.get(k)!);
  const stuck = new Set<Spot>();
  let before = -1;
  // A basket to where nothing is, is no reason to get into it: ground that has just got its line gets what belongs there as well.
  if (keep && opened.length) for (const s of spots.filter((q) => opened.some((o) => o(q.x, q.z, 4))).sort((a, b) => gainOf(b) - gainOf(a) || a.x - b.x || a.z - b.z)) { if (gainOf(s) < WORTH * 1.5 || !far(s.x, s.z, APART)) continue; for (const k of FILLERS) target.set(k, Math.max(target.get(k)!, count(k) + 1)); if (!place(wanted(), around(s.x, s.z, 46), gainOf(s))) place(FILLERS, around(s.x, s.z, 46), gainOf(s), 0.6); for (const k of FILLERS) target.set(k, Math.max(most(FIND_KINDS[k]), count(k))); }
  for (let guard = 0; !enough && guard < 1500 && covered / points.length < ENOUGH; guard++) {
    let best: Spot | null = null;
    for (const s of spots) if (!stuck.has(s) && (s.stamp === -1 || !best || s.gain > best.gain) && far(s.x, s.z, APART) && (!best || gainOf(s) > best.gain)) best = s;
    // Given up earlier, but much has been put down since: once more, until a round brings nothing. Otherwise the next run would do it.
    if (!best || best.gain < WORTH) { if (!stuck.size || rows.length === before) break; stuck.clear(); before = rows.length; continue; }
    if (place(wanted(), around(best.x, best.z, 46), best.gain)) continue;
    // The country needs more than was meant for it, or what it still wants does not belong here: more of what grows, lies about and can be looked at.
    for (const k of FILLERS) target.set(k, Math.max(target.get(k)!, count(k) + 1));
    if (!place(FILLERS, around(best.x, best.z, 46), best.gain) && !place(FILLERS, around(best.x, best.z, 46), best.gain, 0.6)) stuck.add(best);
    for (const k of FILLERS) target.set(k, Math.max(most(FIND_KINDS[k]), count(k)));
  }
  if (args.includes('--why')) for (const s of stuck) console.log(`  stuck: ${Math.round(s.x)} ${Math.round(s.z)} would give ${gainOf(s)} points, ${s.biome}, road ${Math.round(s.road)}, unevenness ${unevenness(s.x, s.z, 1.5).toFixed(2)} and ${unevenness(s.x, s.z, 3).toFixed(2)}; near it ${around(s.x, s.z, 46).filter((o) => far(o.x, o.z, APART)).length} free; ${FILLERS.map((k) => `${k} ${fit(FIND_KINDS[k], s, 0.6).toFixed(1)}${sits(k, 999, s.x, s.z, 0) ? '' : ' hangs'}`).join(', ')}`);
  if (args.includes('--why')) {
    const left = points.filter((p) => !p.done), none = left.filter((p) => !around(p.x, p.z, REACH).length), open = left.filter((p) => around(p.x, p.z, REACH).some((s) => far(s.x, s.z, APART)));
    const why = { nobody: 0, water: 0, steep: 0, road: 0, shut: 0, reach: 0 };
    for (const p of none) { const n = { water: 0, steep: 0, road: 0, shut: 0, reach: 0 }; for (let a = 0; a < 40; a++) { const d = 95 * Math.sqrt(a / 40), x = p.x + Math.sin(a * 2.4) * d, z = p.z + Math.cos(a * 2.4) * d; if (waterAt(x, z)) n.water++; else if (contSlope(x, z, 3) > 0.5) n.steep++; else if (shut(x, z)) n.shut++; else if (!reach(x, z, 2)) n.reach++; } const m = Object.entries(n).sort((a, b) => b[1] - a[1])[0]!; if (m[1]) why[m[0] as 'water']++; else why.nobody++; }
    console.log(`  ${left.length} of ${points.length} points without: ${none.length} have no spot (${JSON.stringify(why)}), ${open.length} have a spot nobody used, ${stuck.size} stuck`);
  }
  // What every country has to have, wherever there is room left for it.
  target.set('cache', Math.max(count('cache'), count('chart'), keep ? 0 : FIND_KINDS.cache.least)); target.set('chart', target.get('cache')!);
  for (const k of FIND_KIND_IDS) while (k !== 'raft' && k !== 'rope' && count(k) < (k === 'cache' || k === 'chart' ? target.get(k)! : keep ? Math.min(had(k), least(k)) : least(k))) if (!place([k], spots, 0)) {
    // Better one apple tree fewer than a country without its pedlar.
    const n = numberFor(k), to = least(k) > 0 && !KNOWN.has(region) ? roomFor(k, n, spots) : undefined;
    if (to && put(k, to.x, to.z)) continue;
    if (least(k) > 0) console.log(`  ${region}: no room for ${k} ${count(k) + 1}`);
    break;
  }
  link(rows, keep ? old : []);
  rows.push(...deeds);
  for (const [i, r] of rows.entries()) if (r[0] === 'rope') rows[i] = [r[0], r[1], r[2], r[3], r[4], r[5], tied.get(r[1])!];
  numbers[region] = Object.fromEntries([...next].filter(([k]) => k !== 'page' && k !== 'stone').sort(([a], [b]) => (a < b ? -1 : 1)));
  return { rows: rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])), have: rows.length, covered, points: points.length };
}

const turned = (dx: number, dz: number): number => Math.round(((Math.atan2(dx, dz) + 2 * Math.PI) % (2 * Math.PI)) * 100) / 100;
/** Carts look down the road, everything else the way its number says. */
function frontOf(k: FindKindId, x: number, z: number): number {
  if (!FIND_KINDS[k].road) return Math.round(luck(k, Math.round(x), Math.round(z)) * 628) / 100;
  let a = 0, d = Infinity;
  for (let i = 0; i < 24; i++) { const t = i * Math.PI / 12, r = contRoadDistance(x + Math.sin(t) * 5, z + Math.cos(t) * 5); if (r < d) { d = r; a = t; } }
  return Math.round(a * 100) / 100;
}
/** Every scrap of map leads to a cache some way off, and to one of its own. */
function link(rows: SpotRow[], old: readonly SpotRow[] = []): void {
  // Whoever has a map in his bag shall not find another hole at the end of it.
  const one = (k: FindKindId, n: number | undefined): number => rows.findIndex((r) => r[0] === k && r[1] === n), held = new Set<SpotRow>();
  for (const c of old) if (c[0] === 'chart') { const i = one('chart', c[1]), j = one('cache', c[6]); if (i >= 0 && j >= 0) for (const [p, q] of [[i, j], [j, i]] as const) { const r = rows[p]!; rows[p] = [r[0], r[1], r[2], r[3], r[4], r[5], rows[q]![1]]; held.add(rows[p]!); } }
  const charts = rows.filter((r) => r[0] === 'chart' && !held.has(r)), caches = new Set(rows.filter((r) => r[0] === 'cache' && !held.has(r)));
  for (const c of charts) {
    const best = [...caches].sort((a, b) => Math.abs(Math.hypot(a[2] - c[2], a[3] - c[3]) - 420) - Math.abs(Math.hypot(b[2] - c[2], b[3] - c[3]) - 420))[0];
    if (!best) break;
    caches.delete(best);
    for (const [me, other] of [[c, best], [best, c]] as const) { const i = rows.indexOf(me); rows[i] = [me[0], me[1], me[2], me[3], me[4], me[5], other[1]]; }
  }
}

const out: Partial<Record<RegionId, readonly SpotRow[]>> = { ...SPOTS };
for (const region of todo) {
  const from = performance.now(), r = lay(region);
  out[region] = r.rows;
  const kinds = new Map<string, number>();
  for (const [k] of r.rows) kinds.set(k, (kinds.get(k) ?? 0) + 1);
  console.log(`${region.padEnd(12)} ${String(r.have).padStart(3)} finds, ${(100 * r.covered / r.points).toFixed(1)} % within ${REACH} m, ${Math.round(performance.now() - from)} ms  ${FIND_KIND_IDS.filter((k) => !kinds.has(k) && k !== 'heart').length ? `without ${FIND_KIND_IDS.filter((k) => !kinds.has(k)).join(', ')}` : ''}`);
}
const file = new URL('../../packages/shared/src/finds/spots.ts', import.meta.url), head = readFileSync(file, 'utf8').split('export const SPOTS')[0]!;
writeFileSync(file, `${head}export const SPOTS: Partial<Record<RegionId, readonly SpotRow[]>> = {\n${REGION_IDS.filter((id) => out[id]?.length).map((id) => `  ${id}: [\n${chunks(out[id]!.map((r) => JSON.stringify(r).replaceAll('"', "'")), 6).map((l) => `    ${l.join(', ')},`).join('\n')}\n  ],`).join('\n')}\n};\n/** The highest number each kind has ever had in a country. A find that has gone never gives its number to another: somebody may have been there. */\nexport const NUMBERED: Partial<Record<RegionId, Partial<Record<FindKindId, number>>>> = {\n${REGION_IDS.filter((id) => numbers[id]).map((id) => `  ${id}: { ${Object.entries(numbers[id]!).map(([k, n]) => `${k}: ${n}`).join(', ')} },`).join('\n')}\n};\n`);
console.log(`${Object.values(out).reduce((n, r) => n + r!.length, 0)} in all`);
function chunks<T>(l: readonly T[], n: number): T[][] { const o: T[][] = []; for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n)); return o; }

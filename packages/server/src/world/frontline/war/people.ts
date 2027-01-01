import { CELL_M, hashString, resolveCollisions, type EnemyId } from '@frontier/shared';
import { SOLDIER_BODIES, STREET, officerFor, quartersOf, streetsOf, foeFor, captainOf, landOf, layout, layoutBuilt, layoutKey, levelOf, muster, nextPlot, nodeOf, placeSize, seenOf, sizesOf, squadsOf, wornBy, wornIn, type NodeLayout, type NodeId } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { createNpc } from '../../../sim/entities.ts';
import { stir, type CellFigure, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { bellRings, goesHome } from './bell.ts';
import { freshSoldier } from './soldiers.ts';
import { inSquad, placeIn, squadSpots, type SquadSpot } from './squads.ts';
import { comesFrom, comesIn, giveWay, runForTheGate, stageKey, streetRoster } from './streets.ts';
import { giveRole, luckOf, type FrontWar, type Role, type Site } from './state.ts';

/** What stands at the nodes and who is there, out of the layouts both sides have in common (shared/src/frontline/layouts). */

/** A spawn that knows what it is for (run.ts asks when it has fallen). */
export interface FrontSpawn extends CellSpawn { front: NodeId; /** Number of the outer camp, or the captain's people. */ camp_: number | 'captain'; man: number; captain?: true; /** He holds a quarter, or a stage of a town. */ officer?: true; /** Within, where there are no streets: his quarter. */ quarter?: number; /** Of a picket, and not of the place. */ picket?: string; /** Of a town: the stage he stands in, and how high above the ground; from how far he notices somebody when no ward hangs in the gate (null: as anybody does). */ stage?: 0 | 1 | 2; up?: number; own?: number | null }
export const frontSpawn = (s: object | null | undefined): FrontSpawn | null => (s && 'front' in s ? (s as FrontSpawn) : null);

/** Laid out when somebody comes this near to its edge: some milliseconds each. */
const SEEN_M = 250;
/** Whoever belongs to the captain comes back by himself while he lives; an outer camp fills up by the rules. */
const GUARD_BACK_MS = 9 * 60_000, FOLK_BACK_MS = 40 * 60_000, NEVER_MS = 24 * 3_600_000;

/** Brings one node in line with what the rules say of it: walls first, then who lives there. At most one new place is laid out in a tick. */
export function tendSite(f: FrontWar, s: Site, mayLay: boolean): boolean {
  const { zone, plan } = f, d = nodeOf(plan, s.id), { state, more } = seenOf(s.wire), key = layoutKey(d, state, more);
  let laid = false;
  if (s.built !== key) {
    if (s.layout === null) { if (!mayLay) return false; let near = false; for (const p of zone.players.values()) if (Math.hypot(p.move.x - d.x, p.move.z - d.z) < d.r + SEEN_M) { near = true; break; } if (!near) return false; }
    s.layout = layout(d, state, more); s.built = key; laid = true;
    if (zone.land) buildOn(zone, `front:${s.id}`, layoutBuilt(s.layout));
  }
  if (s.layout === null) return laid;
  roster(f, s);
  const life = `${streetRoster(f, s)}|${s.built}|${s.wire.gar}|${s.wire.cap}|${s.wire.tier}|${s.wire.rdy ?? 0}|${s.roster.map((c) => c.map(Number).join('')).join('.')}|${s.quarters.map((c) => c.map(Number).join('')).join('.')}`;
  if (life !== s.life) { s.life = life; sorted.delete(s); bellRings(f, s); stir(zone, d.x, d.z, reachOf(d.r)); }
  return laid;
}
const reachOf = (r: number): number => r + 60;

/** So many of each camp are alive as the rules say. Who has fallen in a fight is known already; what has changed behind everybody's back is made up for here. */
function roster(f: FrontWar, s: Site): void {
  const { camps } = f.war.nodes[s.id];
  camps.forEach((c, i) => {
    const men = Math.ceil(c.men), fresh = !s.roster[i], list = s.roster[i] ??= [];
    while (list.length < c.full) list.push(false);
    let alive = list.filter(Boolean).length;
    // Whoever leaves is seen to go, if anybody is there to see it; otherwise the last of them has never been.
    if (alive === men + 1 && s.built) { const key = goesHome(f, s, list.flatMap((up, k) => (up ? [`c${i}.${k}`] : [])).reverse()); if (key) { list[Number(key.split('.')[1])] = false; alive--; } }
    // Before a town the last ones run for the gate.
    if (men === 0 && alive > 0 && f.war.nodes[s.id].siege && s.built) runForTheGate(f, s, list.flatMap((up, k) => (up ? [`c${i}.${k}`] : [])));
    for (let k = list.length - 1; k >= 0 && alive > men; k--) if (list[k]) { list[k] = false; alive--; }
    list.length = Math.max(c.full, men, list.lastIndexOf(true) + 1); for (let k = 0; k < list.length && alive < men; k++) if (!list[k]) { list[k] = true; alive++; if (!fresh) comesIn(f, s, `c${i}.${k}`, nodeOf(f.plan, s.id).camps[i], true); }
  });
  s.roster.length = camps.length;
  // Within, quarter by quarter: the first of each is its officer, as long as he lives.
  const { quarters } = f.war.nodes[s.id]; quarters.forEach((c, i) => {
    const men = Math.ceil(c.men), fresh = !s.quarters[i], list = s.quarters[i] ??= [], seen = s.built !== ''; while (list.length < c.full) list.push(false);
    list[0] = c.officer === true && men > 0; let alive = list.filter(Boolean).length; const gone: string[] = [];
    for (let k = list.length - 1; k > 0 && alive > men; k--) if (list[k]) { list[k] = false; alive--; gone.push(quarterKey(i, k)); }
    if (gone.length && seen && men === 0) giveWay(f, s, gone);
    for (let k = 1; k < list.length && alive < men; k++) if (!list[k]) { list[k] = true; alive++; if (!fresh) comesIn(f, s, quarterKey(i, k), quartersOf(nodeOf(f.plan, s.id))[i], false); }
  });
  s.quarters.length = quarters.length;
}
export const quarterKey = (quarter: number, k: number): string => `q${quarter}.${k}`;

/** Where the squads of a camp or a quarter stand: found once, and the same for as long as the place is theirs, whatever burns down round them. */
const spots = new WeakMap<Site, Map<string, readonly SquadSpot[]>>();
function spotsOf(f: FrontWar, s: Site, key: string, c: { x: number; z: number; r: number }, n: number, hollow = 0): readonly SquadSpot[] {
  let m = spots.get(s); if (!m) spots.set(s, m = new Map()); const had = m.get(key); if (had && had.length >= n) return had;
  const d = nodeOf(f.plan, s.id), from = d.camps[0] ?? d.banner, out = squadSpots(f.zone, c, n, from, [...m.entries()].flatMap(([k, l]) => (k === key ? [] : l)), hollow, placeSize(d).squad[1]); m.set(key, out); return out;
}

// ── Cell by cell ────────────────────────────────────────────────────────────────

type Sorted = { spawns: Map<number, FrontSpawn[]>; figures: Map<number, CellFigure[]> };
const sorted = new WeakMap<Site, Sorted>();
const cellKey = (x: number, z: number): number => Math.floor(x / CELL_M + 4096) * 8192 + Math.floor(z / CELL_M + 4096);
const into = <T>(m: Map<number, T[]>, x: number, z: number, v: T): void => { const k = cellKey(x, z), l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

function sort(f: FrontWar, s: Site): Sorted {
  const known = sorted.get(s);
  if (known) return known;
  const out: Sorted = { spawns: new Map(), figures: new Map() }, l = s.layout!, d = nodeOf(f.plan, s.id), { tier } = s.wire, level = levelOf(f.plan, s.id, tier);
  const foe = (key: string, camp: number | 'captain', man: number, role: Parameters<typeof foeFor>[0], x: number, z: number, roam: number, pair = 0, more: Partial<FrontSpawn> = {}): void => {
    const captain = role === 'captain', enemy = (captain ? captainOf(d) : foeFor(role, level, luckOf(`${d.seed}${key}`), { land: landOf(s.id), man, good: d.good })) as EnemyId;
    const comes = more.up === undefined ? comesFrom(f, s, key, { x, z }) : undefined;
    into(out.spawns, x, z, { key, ...(comes ? { comes } : {}), front: s.id, camp_: camp, man, enemy, worn: wornBy(f.plan, landOf(s.id), enemy, tier, s.wire.rdy ?? 0), x, z, level: captain ? levelOf(f.plan, s.id, tier, 'lord') : level, roam, respawnMs: role === 'folk' || role === 'dog' ? FOLK_BACK_MS : camp === 'captain' && !captain ? GUARD_BACK_MS : NEVER_MS, ...more, ...({ camp: pair }), ...(captain ? { captain: true as const } : {}) });
  };
  const size = placeSize(d), theirs = s.wire.phase === 'enemy', seed = hashString(d.seed);
  /**
   * A camp, a quarter or a stage: squads, each of them one pack. Within a place the layout has ground for every squad, with what it is about there (shared layouts/quarters.ts): they
   * sleep, drill and work until somebody has woken them, and some walk a round. Where nobody has drawn any they find room for themselves.
   */
  interface Stands { x: number; z: number; yaw: number; habit?: FrontSpawn['habit']; route?: FrontSpawn['route'] }
  interface Ground { sizes: readonly number[]; at(squad: number, i: number): Stands | null }
  const calm = (s.wire.rdy ?? 0) === 0, ground = (key: string, men: number, led: boolean, c: { x: number; z: number; r: number }, hollow: number): Ground => {
    const drawn = squadsOf(d, key, men, led);
    if (drawn.length) return { sizes: drawn.map((q) => q.men.length), at: (squad, i) => {
      const q = drawn[squad]!, m = q.men[i % q.men.length]!, dx = (m.x - q.x) * 0.7, dz = (m.z - q.z) * 0.7;
      return { x: m.x, z: m.z, yaw: m.yaw, ...(q.way ? { route: q.way.map((p) => ({ x: p.x + dx, z: p.z + dz })) } : m.habit && calm ? { habit: m.habit } : {}) };
    } };
    const sizes = sizesOf(men, size.squad), spots_ = spotsOf(f, s, key, c, sizes.length, hollow);
    return { sizes, at: (squad, i) => { const q = spots_[squad % Math.max(1, spots_.length)]; return q ? { ...placeIn(q, i, sizes[squad]!), yaw: q.yaw } : null; } };
  };
  const squads = (men: readonly boolean[], g: Ground, pack: number, put: (k: number, p: Stands, kind: ReturnType<typeof muster>[number], group: number) => void): void => men.forEach((alive, k) => {
    if (!alive) return; const { squad, at: i } = inSquad(g.sizes, k), p = g.at(squad, i); if (p) put(k, p, muster(tier, g.sizes[squad]!, false)[(i + squad) % g.sizes[squad]!]!, pack + squad);
  });
  const about = (p: Stands): Partial<FrontSpawn> => ({ ...(p.habit ? { habit: p.habit } : {}), ...(p.route ? { route: p.route } : {}) });
  // Of a town: whoever stands in its streets, stage by stage, and who commands there only when all of them are ours.
  const town = streetsOf(d), siege = theirs ? s.wire.street : undefined;
  if (town && siege) s.streets.forEach((men, k) => {
    const st = k as 0 | 1 | 2, o = l.stages[st]; if (st < siege.won || !o) return; const g = ground(`st${k}`, siege.full[k]!, true, { x: o.x, z: o.z, r: 42 }, 2);
    // The first squad one comes to stands at what decides it: behind the barricade and on the decks above it, round the beacon, round the bell (layouts/streets.ts).
    const place = (key: string): number => { const [, corner, at] = key.split('.').map(Number); return at! * 10 + corner!; }, posts = l.foes.filter((q) => q.stage === st).sort((a, b) => place(a.key) - place(b.key)), low = g.sizes.length > 1 ? g.sizes[0]! : 0, most = g.sizes[1] ?? g.sizes[0] ?? 0;
    squads(men.map((up, i) => up && !(i === 0 && siege.boss[k])), g, 2000 + k * 100, (i, p, kind, group) => {
      const o = i >= low && i < low + most ? posts[i - low] : undefined;
      if (o) foe(stageKey(k, i), 'captain', i, o.up !== undefined ? 'shot' : kind, o.x, o.z, o.up !== undefined ? 0 : 1.5, group, { stage: st, ...(o.up !== undefined ? { up: o.up } : {}) }); else foe(stageKey(k, i), 'captain', i, kind, p.x, p.z, 2.5, group, { stage: st, ...about(p) });
    });
    if (siege.boss[k] && men[0]) officer(stageKey(k, 0), g.at(0, 0) ?? { x: o.x, z: o.z, yaw: o.yaw }, k, 2000 + k * 100, { stage: st });
  });
  if (theirs) s.quarters.forEach((men, i) => {
    const q = quartersOf(d)[i]; if (!q) return; const g = ground(q.key, q.men, q.officer, q, 3);
    squads(men.map((up, k) => up && !(k === 0 && q.officer)), g, 1000 + i * 100, (k, p, kind, group) => foe(quarterKey(i, k), 'captain', k, kind, p.x, p.z, 2.5, group, { quarter: i, ...about(p) }));
    if (q.officer && men[0]) officer(quarterKey(i, 0), g.at(0, 0) ?? { x: q.x, z: q.z, yaw: d.captain.yaw }, i, 1000 + i * 100, { quarter: i });
  });
  function officer(key: string, at: SquadSpot, i: number, pack: number, more: Partial<FrontSpawn>): void {
    const enemy = officerFor(seed, i) as EnemyId, { x, z } = at;
    into(out.spawns, x, z, { key, front: s.id, camp_: 'captain', man: 0, enemy, worn: wornBy(f.plan, landOf(s.id), enemy, tier, 2), x, z, level: levelOf(f.plan, s.id, tier), roam: 1.5, respawnMs: NEVER_MS, officer: true, ...more, ...({ camp: pack }) });
  }
  // Who lives there, as long as nobody has woken them; and whoever commands, with two at his side, when nothing is left between him and us.
  for (const q of l.foes) {
    if (q.stage !== undefined || q.camp !== 'captain') continue;
    if (q.steps) { const ready = s.wire.rdy ?? 0; if (q.mild && theirs && ready >= q.steps[0] && ready <= q.steps[1] && !siege?.won) foe(q.key, 'captain', 0, q.role, q.x, q.z, q.roam, 3000 + (q.pair ?? 0), { mild: true, ...(q.habit ? { habit: q.habit } : {}), ...(q.route ? { route: q.route } : {}) }); continue; }
    if (!theirs || s.wire.cap !== 'out' || siege?.down.includes(q.key) || (q.role !== 'captain' && !STREET.say.some((k) => k === q.key))) continue;
    foe(q.key, 'captain', 0, q.role, q.x, q.z, q.roam, 0);
  }
  if (theirs) s.roster.forEach((men, i) => {
    const c = d.camps[i] ?? partAt(l, i); if (!c) return;
    squads(men, ground(`c${i}`, men.length, false, { x: c.x, z: c.z, r: Math.max(20, c.r * 1.9) }, 2.5), i * 100 + 1, (k, p, kind, group) => foe(`c${i}.${k}`, i, k, kind, p.x, p.z, 2.5, group, about(p)));
  });

  // Where their camps were, others move in as soon as the army has gone: what bites, what steals, and in the old stones what will not lie still.
  if (s.wire.phase === 'pacified') d.camps.forEach((c, i) => {
    const kind = AFTER[(i + Math.floor(luckOf(d.seed) * AFTER.length)) % AFTER.length]!;
    kind.forEach((enemy, k) => { const a = k * 2.399963 + i, r = 4 + k * 3.4, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; into(out.spawns, x, z, { key: `calm${i}.${k}`, front: s.id, camp_: 'captain', man: 0, enemy, x, z, level: levelOf(f.plan, s.id, 0) + (d.ring === 0 ? 0 : k % 2), roam: 7, respawnMs: CALM_BACK_MS, ...({ camp: i * 100 + (k >> 1) + 1 }) }); });
  });

  const figure = (key: string, x: number, z: number, yaw: number, name: string, body: string, role: Role, more: (e: ReturnType<typeof createNpc>) => void = () => {}): void => into(out.figures, x, z, {
    key: `${s.id}/${key}`, make: (zone) => { const at = resolveCollisions(zone.collision, x, z, 0.4), e = createNpc(zone.nextId(), role.job === 'soldier' ? 'guard' : 'person', name, null, at.x, at.z, yaw, zone.collision, { body }); more(e); return giveRole(e, role); },
  });
  for (const q of l.people) figure(q.key, q.x, q.z, q.yaw, BEASTS[q.look] ?? nameOfPerson(d.seed, q.key), q.look, { job: q.key === 'yardmaster' ? 'yard' : 'folk', node: s.id, key: q.key }, (e) => { if (q.doing !== 'stand' && q.doing !== 'lie' && q.doing !== 'carry' && q.doing !== 'guard') e.doing = q.doing; });
  l.posts.slice(0, s.wire.gar).forEach((q, i) => figure(`post.${q.key}`, q.x, q.z, q.yaw, nameOfPerson(d.seed, `post.${q.key}`), SOLDIER_BODIES[i % SOLDIER_BODIES.length]!, { job: 'soldier', node: s.id, key: q.key }, (e) => { e.worn = wornIn('crude'); f.soldiers.set(e.id, freshSoldier({ post: { x: e.move.x, z: e.move.z, yaw: q.yaw }, route: q.route ?? null, node: s.id, convoy: null })); }));
  // What one can do something with: the banner of whoever has it, the stores, the shrine. A thing of the layout stands there already; this is only what F finds.
  // The board is somebody one reads (../tales/part.ts).
  for (const q of l.things) if (q.kind === 'banner' || q.kind === 'stores' || q.kind === 'shrine') thing(q.key, q.kind, q.x, q.z, q.yaw); else if (q.kind === 'wagon') thing(q.key, 'stores', q.x, q.z, q.yaw, 'Wagon');
  // Of a town: what decides a stage of it, and who of ours holds those we have.
  if (town && siege) {
    for (const q of l.things) if (q.kind === 'street') { const t = town.things.find((o) => `street.${o.key}` === q.key); if (t) thing(q.key, 'street', q.x, q.z, q.yaw, t.name); }
    const gate = l.things.find((q) => q.key === 'foe-gate.0');
    for (let k = 0; k < siege.won; k++) for (const i of [0, 1]) { const o = l.stages[k]!, was = l.stages[k - 1] ?? gate ?? o, side = i ? 1.6 : -1.6, x = o.x + Math.cos(o.yaw) * side, z = o.z - Math.sin(o.yaw) * side; figure(`holds.${k}.${i}`, x, z, o.yaw, nameOfPerson(d.seed, `holds.${k}.${i}`), SOLDIER_BODIES[(k + i) % SOLDIER_BODIES.length]!, { job: 'soldier', node: s.id, key: `holds.${k}.${i}` }, (e) => { e.worn = wornIn('crude'); f.soldiers.set(e.id, freshSoldier({ post: { x: e.move.x, z: e.move.z, yaw: o.yaw }, node: s.id, convoy: null })); const at = resolveCollisions(f.zone.collision, was.x + side, was.z, 0.4); e.move.x = at.x; e.move.z = at.z; e.move.y = f.zone.collision.height(at.x, at.z); }); }
  }
  // Where somebody could lend a hand: the plot they are at, and the barracks, for whoever has gear to spare.
  const mine = s.wire.phase === 'front' || s.wire.phase === 'pacified', next = mine ? nextPlot(s.wire.plots) : null;
  for (const p of d.plots) if (p.kind === next || (p.kind === 'barracks' && mine && s.wire.plots.barracks === 1)) { const out = Math.min(p.d, 8) / 2 + 0.8; thing(`plot.${p.kind}.${p.kind === next ? 'raw' : 'done'}`, p.kind === next ? 'plot' : 'barracks', p.x + Math.sin(p.yaw) * out, p.z + Math.cos(p.yaw) * out, p.yaw); }
  if (s.wire.phase === 'contested' && !s.wire.keeping && !s.wire.fight?.planted) thing('banner', 'banner', d.banner.x, d.banner.z, d.banner.yaw, 'Banner Ground');
  function thing(key: string, job: keyof typeof NAMES, x: number, z: number, yaw: number, name = NAMES[job](d.name)): void {
    into(out.figures, x, z, { key: `${s.id}/${key}/${s.wire.phase}`, make: (zone) => { const e = createNpc(zone.nextId(), 'thing', name, null, x, z, yaw, zone.collision, { body: 'find' }); e.kind = 'object'; e.wire.k = 'object'; return giveRole(e, { job, node: s.id, key }); } });
  }
  sorted.set(s, out);
  return out;
}
/** What pulls a cart has no surname. */
const BEASTS: Readonly<Record<string, string>> = { front_ox: 'Ox', front_ox_dark: 'Ox', mount_horse_brown: 'Horse', mount_horse_grey: 'Horse' };
/** Who moves in at a former camp. */
const AFTER: readonly (readonly EnemyId[])[] = [['wolf', 'wolf', 'wolf', 'wolf'], ['cutthroat', 'poacher', 'cutthroat', 'poacher', 'cutthroat'], ['boar', 'boar', 'boar', 'bear'], ['skeleton', 'skeleton', 'skeleton', 'wight']] as const;
const CALM_BACK_MS = 4 * 60_000;
const NAMES: Readonly<Record<'banner' | 'stores' | 'shrine' | 'board' | 'plot' | 'barracks' | 'street', (node: string) => string>> = { street: () => '', plot: () => 'Building Ground', barracks: (n) => `Barracks of ${n}`, banner: (n) => `Banner of ${n}`, stores: (n) => `Stores of ${n}`, shrine: () => 'Shrine', board: () => 'War Board' };

/** The middle of a part of their war camp: it is no camp of the plan, so its fire says where it is. */
const partAt = (l: NodeLayout, i: number): { x: number; z: number; yaw: number; r: number } | null => { const q = l.things.find((o) => o.key === `camp.${i}`); return q ? { x: q.x, z: q.z, yaw: q.yaw, r: 11 } : null; };

export const frontLife = (f: FrontWar): LifeSource => ({
  id: 'front',
  cell(cx, cz) {
    const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, key = cellKey(x, z), spawns: CellSpawn[] = [], figures: CellFigure[] = [];
    for (const s of f.sites.values()) {
      if (!s.layout) continue;
      const d = nodeOf(f.plan, s.id);
      if (Math.hypot(d.x - x, d.z - z) > reachOf(d.r) + CELL_M) continue;
      const all = sort(f, s);
      spawns.push(...(all.spawns.get(key) ?? [])); figures.push(...(all.figures.get(key) ?? []));
    }
    return spawns.length + figures.length ? { spawns, figures } : null;
  },
  owns: (x, z) => f.plan.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < n.r + 24 || n.camps.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 16)),
  home: (x, z) => f.plan.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < n.r),
});

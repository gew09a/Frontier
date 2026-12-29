import { waterAt, contSlope, CELL_M, resolveCollisions, type EnemyId } from '@frontier/shared';
import { SOLDIER_BODIES, STREET, isSeat, postOf, stageMen, streetsOf, WAR, campMen, foeFor, captainOf, landOf, layout, layoutBuilt, layoutKey, levelOf, muster, nextPlot, nodeOf, seenOf, wornBy, wornIn, type FrontFoe, type NodeLayout, type NodeId } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { createNpc } from '../../../sim/entities.ts';
import { stir, type CellFigure, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import { nameOfPerson } from '../../settlements/people.ts';
import { bellRings, goesHome } from './bell.ts';
import { freshSoldier } from './soldiers.ts';
import { runForTheGate, stageKey, streetRoster } from './streets.ts';
import { giveRole, luckOf, type FrontWar, type Role, type Site } from './state.ts';

/** What stands at the nodes and who is there, out of the layouts both sides have in common (shared/src/frontline/layouts). */

/** A spawn that knows what it is for (run.ts asks when it has fallen). */
export interface FrontSpawn extends CellSpawn { front: NodeId; /** Number of the outer camp, or the captain's people. */ camp_: number | 'captain'; man: number; captain?: true; /** Of a town: the stage he stands in, and how high above the ground; from how far he notices somebody when no ward hangs in the gate (null: as anybody does). */ stage?: 0 | 1 | 2; up?: number; own?: number | null }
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
  const life = `${streetRoster(f, s)}|${s.built}|${s.wire.gar}|${s.wire.cap}|${s.wire.tier}|${s.wire.rdy ?? 0}|${s.roster.map((c) => c.map(Number).join('')).join('.')}`;
  if (life !== s.life) { s.life = life; sorted.delete(s); bellRings(f, s); stir(zone, d.x, d.z, reachOf(d.r)); }
  return laid;
}
const reachOf = (r: number): number => r + 60;

/** So many of each camp are alive as the rules say. Who has fallen in a fight is known already; what has changed behind everybody's back is made up for here. */
function roster(f: FrontWar, s: Site): void {
  const { camps } = f.war.nodes[s.id];
  camps.forEach((c, i) => {
    const men = Math.ceil(c.men), list = s.roster[i] ??= [];
    while (list.length < c.full) list.push(false);
    let alive = list.filter(Boolean).length;
    // Whoever leaves is seen to go, if anybody is there to see it; otherwise the last of them has never been.
    if (alive === men + 1 && s.built) { const key = goesHome(f, s, list.flatMap((up, k) => (up ? [`c${i}.${k}`] : [])).reverse()); if (key) { list[Number(key.split('.')[1])] = false; alive--; } }
    // Before a town the last ones run for the gate.
    if (men === 0 && alive > 0 && f.war.nodes[s.id].siege && s.built) runForTheGate(f, s, list.flatMap((up, k) => (up ? [`c${i}.${k}`] : [])));
    for (let k = list.length - 1; k >= 0 && alive > men; k--) if (list[k]) { list[k] = false; alive--; }
    list.length = Math.max(c.full, men, list.lastIndexOf(true) + 1); for (let k = 0; k < list.length && alive < men; k++) if (!list[k]) { list[k] = true; alive++; }
  });
  s.roster.length = camps.length;
}

/** As large as for one or two people, also where a hall feeds them (halls/tuning.ts), and no more than that are about, for three find a camp of the same size: then nobody stands beside somebody whom one person cannot take together with him. */
const FEW = 1.36;
/**
 * Deeper in the land a camp for one has a dozen men and more, sixteen metres apart in pairs, and in the open somebody of theirs notices one from eighteen:
 * whoever has to get close, a warrior before all, had three pairs on him within three seconds. In a camp for one a pair minds its own business until
 * somebody is this near, or strikes; a party meets the whole camp, as ever.
 */
const SMALL = 6, EAR_M = 10, WIDE = [19, 17, 15] as const;
/** In a main place three have the say, with two more behind them. To one or two people they do not come all at once: his right hand stays beside him, the others stand to his left and to his right, each two for themselves. */
function apart(f: FrontWar, c: { x: number; z: number; yaw: number }, q: FrontFoe): { x: number; z: number } {
  const n = /^guard\.([1-9])$/.exec(q.key)?.[1]; if (!n) return q;
  const a = c.yaw + (Number(n) % 4 < 2 ? 1.75 : -1.75) - (Number(n) > 3 ? 0.12 : 0), out = farOut(f, c, a, 0), side = Number(n) % 2 ? 1.2 : -1.2;
  return out === 0 ? q : { x: c.x + Math.sin(a) * out + Math.cos(a) * side, z: c.z + Math.cos(a) * out - Math.sin(a) * side };
}
function farOut(f: FrontWar, c: { x: number; z: number }, a: number, near: number): number {
  const world = f.zone.collision, h = world.height(c.x, c.z);
  return WIDE.find((out) => { const x = c.x + Math.sin(a) * out, z = c.z + Math.cos(a) * out, at = resolveCollisions(world, x, z, 0.9); return out > near && Math.abs(world.height(x, z) - h) < 4.5 && contSlope(x, z, 3) < 0.42 && !waterAt(x, z) && Math.hypot(at.x - x, at.z - z) < 0.4; }) ?? near;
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
  const foe = (key: string, camp: number | 'captain', man: number, role: Parameters<typeof foeFor>[0], x: number, z: number, roam: number, pair = 0, more: Partial<CellSpawn> = {}): void => {
    const captain = role === 'captain', enemy = (captain ? captainOf(d) : foeFor(role, level, luckOf(`${d.seed}${key}`))) as EnemyId;
    into(out.spawns, x, z, { key, front: s.id, camp_: camp, man, enemy, worn: wornBy(f.plan, landOf(s.id), enemy, tier, s.wire.rdy ?? 0), x, z, level: captain ? levelOf(f.plan, s.id, tier, 'lord') : level, roam, respawnMs: role === 'folk' || role === 'dog' ? FOLK_BACK_MS : camp === 'captain' && !captain ? GUARD_BACK_MS : NEVER_MS, ...more, ...({ camp: pair }), ...(captain ? { captain: true as const } : {}) });
  };
  const byCamp = new Map<number, FrontFoe[]>(), alone = isSeat(d) && f.war.online <= 2 && (s.roster[0]?.length ?? Infinity) <= Math.round(campMen(d.ring, tier, 2) * FEW);
  // Of a town: whoever stands in its streets, stage by stage, and who commands there only when all of them are ours.
  const town = streetsOf(d), siege = s.wire.phase === 'enemy' ? s.wire.street : undefined, before = siege?.won === 0;
  if (town && siege && ((s.wire.rdy ?? 0) > 0 || siege.won > 0)) s.streets.forEach((men, k) => {
    const st = k as 0 | 1 | 2; if (st < siege.won) return; const full = siege.full[k]!, few = f.war.online <= 2 && full <= Math.round(stageMen(d.ring, st, tier, 2) * 1.2), kinds = few ? town.stages[st].few : town.stages[st].many, places = new Map(l.foes.flatMap((q) => (q.stage === st ? [[q.key, q] as const] : [])));
    men.forEach((alive, i) => { if (!alive) return; const kind = kinds[i % kinds.length]!, post = postOf(i, few); let q = places.get(`st${k}.${post}`); if (q?.up !== undefined && kind !== 'shot') q = places.get(`st${k}.${post.split('.')[0]}.5`); if (!q) return; foe(stageKey(k, i), 'captain', i, kind, q.x, q.z, q.roam, 2000 + k * 200 + (few ? i >> 1 : i >> 2), { ...(few ? { ear: EAR_M } : {}), ...({ stage: st, ...(q.up !== undefined ? { up: q.up } : {}) }) }); });
  });
  for (const q of l.foes) {
    if (q.stage !== undefined) continue;
    if (siege && (q.steps ? !q.mild && !(before && f.war.online > 2 && AT_THE_GATE.test(q.key)) : q.camp === 'captain' && (s.wire.cap !== 'out' || siege.down.includes(q.key) || (f.war.online <= 2 && !STREET.say.some((k) => k === q.key))))) continue;
    if (q.camp !== 'captain') { const m = byCamp.get(q.camp); if (m) m.push(q); else byCamp.set(q.camp, [q]); continue; }
    // The first two nodes are for one person: whoever commands there has no better men about him until the land is awake.
    // The place itself: who lives there and who has marched in, by how awake it is (places/).
    if (q.steps) { const ready = s.wire.rdy ?? 0; if (s.wire.phase === 'enemy' && ready >= q.steps[0] && ready <= q.steps[1]) foe(q.key, 'captain', 0, q.role, q.x, q.z, q.roam, 1000 + (q.pair ?? 0), { ...(q.mild ? { mild: true } : {}), ...(q.habit ? { habit: q.habit } : {}), ...(q.route ? { route: q.route } : {}) }); continue; }
    if (q.from > tier || (d.ring === 1 && tier < 2 && q.key.startsWith('guard.'))) continue;
    if (q.role === 'captain' ? s.wire.cap !== 'out' : s.wire.phase !== 'enemy') continue;
    const by = alone ? apart(f, d.captain, q) : q; foe(q.key, 'captain', 0, q.role, by.x, by.z, q.roam, 0, alone && q.key !== 'guard.0' && q.role !== 'captain' ? { ear: EAR_M } : {});
  }
  // In twos, and out of earshot of each other: two watch the way in, two sit by the fire, the others are about. One careful player takes a camp pair by pair.
  if (s.wire.phase === 'enemy') s.roster.forEach((men, i) => {
    const at = byCamp.get(i) ?? [], c = d.camps[i] ?? partAt(l, i); if (!c) return; const few = f.war.online <= 2 && men.length <= Math.round(campMen(d.ring, tier, 2) * FEW), kinds = muster(tier, men.length, false, few), r = Math.max(10, c.r);
    men.forEach((alive, k) => {
      if (!alive) return;
      const pair = k >> 1, side = k % 2 ? 1.4 : -1.4, a = c.yaw + PAIRS[pair % PAIRS.length]!, out = pair === 1 ? 2.4 : r * (1.18 + 0.12 * Math.floor(pair / PAIRS.length)), x = c.x + Math.sin(a) * out + Math.cos(a) * side, z = c.z + Math.cos(a) * out - Math.sin(a) * side;
      foe(`c${i}.${k}`, i, k, k < 4 && at[k] && tier === 0 ? (k === 1 ? 'shot' : 'foot') : kinds[k]!, x, z, pair === 1 ? 1.5 : 2.5, i * 100 + pair + 1, few && men.length > SMALL ? { ear: EAR_M } : {});
    });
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
  for (const q of l.things) if (q.kind === 'banner' || q.kind === 'stores' || q.kind === 'shrine') thing(q.key, q.kind, q.x, q.z, q.yaw); else if (q.kind === 'wagon') thing(q.key, 'stores', q.x, q.z, q.yaw, 'A Wagon to Be Loaded');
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
/** Of a town: whoever stands before its gates and on the roads, until the first of its streets is ours. One or two have enough with whoever comes out at them while they speak, and at the far end with those who have the say. */
const AT_THE_GATE = /^(watch|gate|round|militia)\./;
/** What pulls a cart has no surname. */
const BEASTS: Readonly<Record<string, string>> = { front_ox: 'Ox', front_ox_dark: 'Ox', mount_horse_brown: 'Horse', mount_horse_grey: 'Horse' };
/** Who moves in at a former camp. */
const AFTER: readonly (readonly EnemyId[])[] = [['wolf', 'wolf', 'wolf', 'wolf'], ['cutthroat', 'poacher', 'cutthroat', 'poacher', 'cutthroat'], ['boar', 'boar', 'boar', 'bear'], ['skeleton', 'skeleton', 'skeleton', 'wight']] as const;
const CALM_BACK_MS = 4 * 60_000;
/** Which way from the fire each pair is, seen from the mouth of the camp. */
const PAIRS = [0, 0, 2.2, -2.2, 1.2, -1.2, Math.PI] as const;
const NAMES: Readonly<Record<'banner' | 'stores' | 'shrine' | 'board' | 'plot' | 'barracks' | 'street', (node: string) => string>> = { street: () => '', plot: () => 'Building Ground', barracks: (n) => `Barracks of ${n}`, banner: (n) => `Banner of ${n}`, stores: (n) => `Stores of ${n}`, shrine: () => 'Shrine of the Crossing', board: () => 'War Board' };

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

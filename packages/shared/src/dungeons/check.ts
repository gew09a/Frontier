import { ENEMIES, ENEMY_ABILITIES } from '../data/enemies.ts';
import { AURAS } from '../data/auras.ts';
import { GOODS, SPOILS } from '../data/goods.ts';
import { UNIQUES } from '../items/uniques.ts';
import { createCollisionWorld, resolveCollisions, type CollisionWorld } from '../world.ts';
import { DUNGEON_CLIMB, DUNGEON_STOREY, gateColliderOf, groundOf } from './index.ts';
import { liftGates, liftMiddle, liftUnder } from './lifts.ts';
import { buildNav, cellAt, navField, wayLength } from './nav.ts';
import { membersFor, postOf, wonBy } from './packs.ts';
import { DUNGEON_MAX_PLAYERS } from './scaling.ts';
import type { Act, DungeonDef, Rule } from './types.ts';

/**
 * Proof-reading for whoever writes a dungeon: everything has a place, everything can be reached, and it
 * can be played from the first step to the last boss. Returns what is wrong, in words. Tests run it over all of them.
 */
export function dungeonWorld(def: DungeonDef, open: ReadonlySet<string>, /** Where its lifts stand, when not where they begin. */ lifted: Readonly<Record<string, string>> = {}): CollisionWorld {
  const g = groundOf(def.id), height = (x: number, z: number): number => { const l = liftUnder(def, x, z), at = l && lifted[l.id]; return at ? l.levels[at]! : g.height(x, z); };
  return createCollisionWorld(g.bounds, [...g.colliders, ...def.gates.filter((d) => !open.has(d.id)).map((d) => gateColliderOf(def.id, d.id))], height, DUNGEON_CLIMB, DUNGEON_STOREY);
}

/** A little below walking pace. */
const TURNS_MOST = 3.2;

export const startsOpen = (def: DungeonDef): string[] => def.gates.filter((g) => g.open).map((g) => g.id);

function* actsOf(list: readonly Act[]): Generator<Act> { for (const a of list) { yield a; if (a.t === 'oneOf') for (const b of a.acts) yield* actsOf(b); if (a.t === 'weigh' && a.even) yield* actsOf(a.even); } }
function* everyAct(def: DungeonDef): Generator<Act> {
  for (const r of def.rules) yield* actsOf(r.do);
  for (const b of def.bosses) for (const p of b.phases) { if (p.enter) yield* actsOf(p.enter); for (const e of p.every ?? []) yield* actsOf(e.do); }
}

export function checkDungeon(def: DungeonDef): string[] {
  const bad: string[] = [], g = groundOf(def.id), say = (s: string): void => { bad.push(s); };
  const ids = (what: string, list: readonly { id: string }[]): Set<string> => { const s = new Set<string>(); for (const { id } of list) { if (s.has(id)) say(`two ${what} are called ${id}`); s.add(id); } return s; };
  const rooms = ids('rooms', def.rooms), gates = ids('gates', def.gates), packs = ids('packs', def.packs), fixtures = ids('fixtures', def.fixtures), bosses = ids('bosses', def.bosses), hazards = ids('hazards', def.hazards), points = ids('checkpoints', def.checkpoints);
  const pools = new Map(def.pools.map((p) => [p.id, p]));

  // ── Places ──
  const whole = dungeonWorld(def, new Set(gates));
  const stands = (what: string, x: number, z: number, r = 0.45): void => {
    if (!g.inside(x, z)) { say(`${what} is outside of the building`); return; }
    const p = resolveCollisions(whole, x, z, r);
    if (Math.hypot(p.x - x, p.z - z) > 0.6) say(`${what} stands in something (${x.toFixed(1)}, ${z.toFixed(1)})`);
  };
  for (const c of def.checkpoints) stands(`checkpoint ${c.id}`, c.x, c.z);
  for (const p of def.packs) {
    if (!rooms.has(p.room)) say(`pack ${p.id} is in unknown room ${p.room}`);
    for (const m of p.members) { if (!Object.hasOwn(ENEMIES, m.enemy)) say(`pack ${p.id}: unknown enemy ${m.enemy}`); }
    for (let n = 1; n <= DUNGEON_MAX_PLAYERS; n++) membersFor(p, n).forEach((m, i, all) => { const at = postOf(p, i, all); stands(`${m.enemy} of pack ${p.id} for ${n}`, at.x, at.z, ENEMIES[m.enemy]?.radius); });
    for (const [x, z] of p.path ?? []) stands(`the path of ${p.id}`, x, z);
    for (const l of p.linked ?? []) if (!packs.has(l)) say(`pack ${p.id} is linked to unknown ${l}`);
  }
  for (const b of def.bosses) {
    if (!rooms.has(b.room)) say(`boss ${b.id} is in unknown room ${b.room}`);
    if (!Object.hasOwn(ENEMIES, b.enemy)) say(`boss ${b.id}: unknown enemy ${b.enemy}`); else stands(`boss ${b.id}`, b.x, b.z, ENEMIES[b.enemy].radius);
    for (const s of b.seals ?? []) if (!gates.has(s)) say(`boss ${b.id} seals unknown gate ${s}`);
    if (!Object.hasOwn(def.loot, b.loot)) say(`boss ${b.id}: unknown loot ${b.loot}`);
    if (b.phases[0]?.below !== 1) say(`boss ${b.id}: the first phase has to begin at 1`);
    for (const p of b.phases) for (const a of p.abilities ?? []) if (!Object.hasOwn(ENEMY_ABILITIES, a)) say(`boss ${b.id}: unknown ability ${a}`);
    for (const m of [...b.crash?.at ?? [], ...b.carries?.to ?? []]) if (!Object.hasOwn(def.marks, m)) say(`boss ${b.id}: unknown mark ${m}`);
    if (b.twin) { if (!Object.hasOwn(ENEMIES, b.twin.enemy)) say(`boss ${b.id}: unknown enemy ${b.twin.enemy}`); else stands(`the other one of ${b.id}`, b.twin.x, b.twin.z, ENEMIES[b.twin.enemy].radius); }
    if (b.carries) { const { abil, aura } = b.carries; if (!Object.hasOwn(AURAS, aura)) say(`boss ${b.id}: unknown aura ${aura}`); if (!Object.hasOwn(ENEMY_ABILITIES, abil)) say(`boss ${b.id}: unknown ability ${abil}`); else if (ENEMY_ABILITIES[abil]!.castMs < 2500 || !ENEMY_ABILITIES[abil]!.interruptible) say(`boss ${b.id} carries people off with ${abil}: whoever is alone has to be able to break it, and to have the time`); }
  }
  for (const [id, l] of Object.entries(def.loot)) { for (const u of l.named ?? []) if (!Object.hasOwn(UNIQUES, u)) say(`loot ${id}: unknown thing ${u}`); for (const [g] of l.goods ?? []) if (!Object.hasOwn(GOODS, g)) say(`loot ${id}: unknown good ${g}`); }
  for (const f of def.fixtures) { if (!g.inside(f.x, f.z)) say(`fixture ${f.id} is outside of the building`); if (f.loot && !Object.hasOwn(def.loot, f.loot)) say(`fixture ${f.id}: unknown loot ${f.loot}`); if (f.kind === 'chest' && !wonBy(f)) say(`chest ${f.id} belongs to no fight: it has to need or wait for one`); if (f.aura && !Object.hasOwn(AURAS, f.aura)) say(`fixture ${f.id}: unknown aura ${f.aura}`); }
  // A floor nobody can walk against is no floor.
  for (const t of def.turns ?? []) { if (!(t.from < t.to)) say(`turning floor ${t.id} has no width`); if (t.mps <= 0 || t.mps > TURNS_MOST) say(`turning floor ${t.id} runs at ${t.mps} m/s, and ${TURNS_MOST} is the most`); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (t.from + t.to) / 2; if (!g.inside(t.x + Math.sin(a) * r, t.z + Math.cos(a) * r)) { say(`turning floor ${t.id} runs through a wall`); break; } } }
  for (const l of def.lifts ?? []) {
    const m = liftMiddle(l), y = l.levels[l.start];
    if (y === undefined) say(`lift ${l.id} starts from unknown ${l.start}`); else if (Math.abs(g.height(m.x, m.z) - y) > 0.05) say(`lift ${l.id} starts at ${y}, and the floor there is at ${g.height(m.x, m.z).toFixed(2)}`);
    for (const [at, all] of Object.entries(l.gates ?? {})) { if (!(at in l.levels)) say(`lift ${l.id} has gates at unknown ${at}`); for (const x of all) if (!gates.has(x)) say(`lift ${l.id} moves unknown gate ${x}`); }
    for (const x of liftGates(l)) { const d = def.gates.find((q) => q.id === x); if (d && !!d.open !== !!l.gates?.[l.start]?.includes(x)) say(`gate ${x} has to begin ${d.open ? 'shut' : 'open'}: lift ${l.id} stands ${l.gates?.[l.start]?.includes(x) ? 'before it' : 'elsewhere'}`); }
  }
  for (const v of def.vents ?? []) { if (!g.inside(v.x, v.z)) say(`vent ${v.id} is outside of the building`); if (v.up < 3 || v.high < 1) say(`vent ${v.id} lifts nobody`); }
  for (const p of def.pans ?? []) { if (!g.inside(p.x, p.z)) say(`pan ${p.id} is outside of the building`); if (p.r === undefined && (p.hx === undefined || p.hz === undefined)) say(`pan ${p.id} has no size`); }
  for (const p of def.props) if (!p.soft && !g.inside(p.x, p.z)) say(`a ${p.kind} stands outside of the building (${p.x}, ${p.z})`);

  // Everybody who can fall in here has pockets that exist.
  const here = new Set([...def.packs.flatMap((p) => p.members.map((m) => m.enemy)), ...def.bosses.flatMap((b) => [b.enemy, ...(b.twin ? [b.twin.enemy] : [])]), ...[...everyAct(def)].flatMap((a) => (a.t === 'summon' ? [a.enemy] : []))]);
  for (const id of here) { const e = ENEMIES[id]; if (e && !Object.hasOwn(SPOILS, e.spoils)) say(`${id} carries unknown spoils ${e.spoils}`); for (const a of e?.abilities ?? []) if (!Object.hasOwn(ENEMY_ABILITIES, a)) say(`${id} uses unknown ability ${a}`); }

  // ── Words that have to mean something ──
  const mark = (m: string, by: string): void => { if (!Object.hasOwn(def.marks, m)) say(`${by}: unknown mark ${m}`); };
  for (const a of everyAct(def)) switch (a.t) {
    case 'gate': if (!gates.has(a.id)) say(`unknown gate ${a.id}`); break;
    case 'water': if (!pools.get(a.pool) || !(a.level in pools.get(a.pool)!.levels)) say(`unknown water ${a.pool}/${a.level}`); break;
    case 'flood': for (const l of [a.warn, a.to, a.back]) if (!pools.get(a.pool) || !(l in pools.get(a.pool)!.levels)) say(`unknown water ${a.pool}/${l}`); if (!Object.hasOwn(ENEMY_ABILITIES, a.abil)) say(`unknown ability ${a.abil}`); break;
    case 'summon': if (!Object.hasOwn(ENEMIES, a.enemy)) say(`unknown enemy ${a.enemy}`); a.at.forEach((m) => mark(m, 'summon')); break;
    case 'cast': case 'warn': if (!Object.hasOwn(ENEMY_ABILITIES, a.abil)) say(`unknown ability ${a.abil}`); if (a.t === 'warn' && a.at !== 'players') a.at.forEach((m) => mark(m, 'warn')); break;
    case 'hazard': for (const r of a.runs) { if (!hazards.has(r.hazard)) say(`unknown hazard ${r.hazard}`); mark(r.at, 'hazard'); if (r.to) mark(r.to, 'hazard'); } break;
    case 'quell': a.at.forEach((m) => mark(m, 'quell')); break;
    case 'go': mark(a.mark, 'go'); break;
    case 'aura': case 'unaura': if (!Object.hasOwn(AURAS, a.aura)) say(`unknown aura ${a.aura}`); break;
    case 'checkpoint': if (!points.has(a.id)) say(`unknown checkpoint ${a.id}`); break;
    case 'pack': if (!packs.has(a.id)) say(`unknown pack ${a.id}`); break;
    case 'turn': if (!def.turns?.some((t) => t.id === a.floor)) say(`unknown turning floor ${a.floor}`); break;
    case 'lift': case 'call': { const l = def.lifts?.find((x) => x.id === a.lift); for (const at of a.t === 'lift' ? [a.to] : [a.here, a.there]) if (!l || !(at in l.levels)) { say(`unknown lift ${a.lift}/${at}`); break; } break; }
    case 'still': if (!Object.hasOwn(ENEMY_ABILITIES, a.abil)) say(`unknown ability ${a.abil}`); else if (ENEMY_ABILITIES[a.abil]!.castMs < 1800) say(`${a.abil} is over before anybody has understood that he has to stand still`); break;
    case 'load': if (!def.pans?.some((p) => p.id === a.pan)) say(`unknown pan ${a.pan}`); break;
    case 'weigh': for (const p of a.pans) if (!def.pans?.some((q) => q.id === p)) say(`unknown pan ${p}`); for (const x of [a.abil, a.lands]) if (!Object.hasOwn(ENEMY_ABILITIES, x)) say(`unknown ability ${x}`); if (Object.hasOwn(ENEMY_ABILITIES, a.lands) && !ENEMY_ABILITIES[a.lands]!.telegraph) say(`${a.lands} lands on a pan and nobody is warned`); break;
    default:
  }
  const events = new Set([...def.bosses.flatMap((b) => ['start', 'reset', 'down'].map((k) => `boss:${b.id}:${k}`)), ...def.fixtures.map((f) => `use:${f.id}`), ...def.packs.map((p) => `pack:${p.id}:down`), ...def.rooms.map((r) => `enter:${r.id}`), ...def.pools.flatMap((p) => Object.keys(p.levels).map((l) => `pool:${p.id}:${l}`)), ...(def.lifts ?? []).flatMap((l) => Object.keys(l.levels).map((k) => `lift:${l.id}:${k}`))]);
  const event = (e: string | undefined, by: string): void => { for (const one of e?.split('+') ?? []) if (!events.has(one) && !one.startsWith('adds:')) say(`${by} waits for ${one}, which never happens`); };
  for (const r of def.rules) event(r.on, 'a rule');
  for (const f of def.fixtures) { event(f.needs, f.id); event(f.waits, f.id); }
  for (const p of def.packs) event(p.waits, p.id);
  for (const b of def.bosses) event(b.waits, b.id);
  if (bad.length > 0) return bad;

  // ── Can it be played? ──
  const seen = playThrough(def);
  for (const r of rooms) if (!seen.rooms.has(r)) say(`nobody ever gets to ${r}`);
  for (const f of fixtures) if (!seen.done.has(`use:${f}`)) say(`${f} cannot be reached or used`);
  for (const b of bosses) if (!seen.done.has(`boss:${b}:down`)) say(`boss ${b} cannot be reached`);
  for (const p of packs) if (!seen.done.has(`pack:${p}:down`)) say(`pack ${p} cannot be reached`);
  return bad;
}

/** Everything that can be got at from the entrance is done, whatever that opens is opened, and so on until nothing new happens. */
export function playThrough(def: DungeonDef): { done: Set<string>; rooms: Set<string>; order: string[] } {
  const g = groundOf(def.id), open = new Set(startsOpen(def)), done = new Set<string>(), rooms = new Set<string>(), order: string[] = [], start = def.checkpoints[0]!;
  const happens = (e: string): void => { if (done.has(e)) return; done.add(e); order.push(e); };
  const has = (e: string | undefined): boolean => !e || e.split('+').every((x) => done.has(x));
  const fired = new Set<Rule>();
  /** Where each lift has been taken to. */
  const been = new Map((def.lifts ?? []).map((l) => [l.id, new Set([l.start])]));
  for (let again = true; again;) {
    again = false;
    const world = dungeonWorld(def, open), nav = buildNav(world, g.inside, 0.62, true), from = cellAt(nav, start.x, start.z), before = done.size;
    // From where one starts to everywhere: the field runs toward a goal, so the links are asked the other way round by going out from the start.
    const reach = flood(nav, from);
    for (const l of def.lifts ?? []) ride(def, l, been.get(l.id)!, open, reach, nav);
    for (const v of def.vents ?? []) if (reach[cellAt(nav, v.x, v.z)]) drift(v, reach, nav, g);
    const can = (x: number, z: number, r: number): boolean => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const i = Math.floor(x + dx - nav.minX), j = Math.floor(z + dz - nav.minZ); if (i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && reach[j * nav.cols + i] && Math.abs(g.height(x + dx, z + dz) - g.height(x, z)) < 2) return true; } return false; };
    for (const f of def.floors) {
      if (rooms.has(f.room)) continue;
      const cx = f.shape.reduce((s, p) => s + p[0], 0) / f.shape.length, cz = f.shape.reduce((s, p) => s + p[1], 0) / f.shape.length;
      // The middle, or somewhere near a corner: another floor may lie on the middle.
      const [x, z] = [[cx, cz], ...f.shape.map(([px, pz]) => [px + (cx - px) * 0.12, pz + (cz - pz) * 0.12])].find(([px, pz]) => g.roomAt(px!, pz!)?.id === f.room && can(px!, pz!, 1)) ?? [];
      if (x !== undefined && z !== undefined) { rooms.add(f.room); happens(`enter:${f.room}`); }
    }
    for (const p of def.packs) if (has(p.waits) && can(p.x, p.z, 1)) happens(`pack:${p.id}:down`);
    for (const f of def.fixtures) if (has(f.waits) && has(f.needs) && can(f.x, f.z, 2)) happens(`use:${f.id}`);
    for (const b of def.bosses) if (has(b.waits) && can(b.x, b.z, 1)) happens(`boss:${b.id}:down`);
    for (const r of def.rules) if (!fired.has(r) && has(r.on)) { fired.add(r); again = true; for (const a of r.do) { if (a.t === 'gate') { if (a.open) open.add(a.id); else open.delete(a.id); } else if (a.t === 'water') happens(`pool:${a.pool}:${a.level}`); else if (a.t === 'lift' || a.t === 'call') { const to = a.t === 'lift' ? a.to : a.there; been.get(a.lift)!.add(to); happens(`lift:${a.lift}:${to}`); } } }
    if (done.size > before) again = true;
  }
  return { done, rooms, order };
}

/** So far one gets from an updraught, steering on the way down. */
const DRIFT_M = 6;
/** Whoever hangs over a vent gets to what is a little lower than that and near, and from there on. Adds to `reach`. */
function drift(v: NonNullable<DungeonDef['vents']>[number], reach: Uint8Array, nav: ReturnType<typeof buildNav>, g: ReturnType<typeof groundOf>): void {
  const top = g.height(v.x, v.z) + v.high - 0.4, seeds: number[] = [];
  for (let dx = -DRIFT_M; dx <= DRIFT_M; dx += 0.5) for (let dz = -DRIFT_M; dz <= DRIFT_M; dz += 0.5) { const x = v.x + dx, z = v.z + dz, k = Math.hypot(dx, dz) <= DRIFT_M && g.inside(x, z) && g.height(x, z) <= top ? cellAt(nav, x, z) : -1; if (k >= 0 && !reach[k]) seeds.push(k); }
  flood(nav, seeds).forEach((on, k) => { if (on) reach[k] = 1; });
}

/** Whoever gets into a lift gets to wherever it goes, and from there on. Adds to `reach`. */
function ride(def: DungeonDef, l: NonNullable<DungeonDef['lifts']>[number], levels: ReadonlySet<string>, open: ReadonlySet<string>, reach: Uint8Array, nav: ReturnType<typeof buildNav>): void {
  const m = liftMiddle(l), at = cellAt(nav, m.x, m.z), inside = groundOf(def.id).inside;
  for (let again = levels.size > 1; again;) {
    again = false;
    for (const level of levels) {
      const here = new Set([...open].filter((g) => !liftGates(l).includes(g)).concat(l.gates?.[level] ?? [])), there = buildNav(dungeonWorld(def, here, { [l.id]: level }), inside, 0.62, true);
      // In at one level, or on from a place one has got to already.
      const seeds = reach[at] ? [at] : [...reach.keys()].filter((k) => reach[k]), seen = seeds.length > 1 ? flood(there, seeds) : flood(there, at);
      if (!seen[at] && seeds.length > 1) continue;
      seen.forEach((v, k) => { if (v && !reach[k]) { reach[k] = 1; again = true; } });
    }
  }
}

function flood(nav: ReturnType<typeof buildNav>, from: number | readonly number[]): Uint8Array {
  const seen = new Uint8Array(nav.cols * nav.rows), DI = [1, 1, 0, -1, -1, -1, 0, 1], DJ = [0, 1, 1, 1, 0, -1, -1, -1];
  const todo = (typeof from === 'number' ? [from] : [...from]).filter((k) => k >= 0);
  for (const k of todo) seen[k] = 1;
  while (todo.length > 0) {
    const k = todo.pop()!, i = k % nav.cols, j = (k - i) / nav.cols;
    for (let d = 0; d < 8; d++) { if (!(nav.links[k]! & (1 << d))) continue; const k2 = (j + DJ[d]!) * nav.cols + i + DI[d]!; if (!seen[k2]) { seen[k2] = 1; todo.push(k2); } }
  }
  return seen;
}

/** Metres on foot from one place to another with these gates open, for tests and tools. */
export function walkingDistance(def: DungeonDef, open: ReadonlySet<string>, ax: number, az: number, bx: number, bz: number): number {
  return wayLength(navField(buildNav(dungeonWorld(def, open), groundOf(def.id).inside), bx, bz, 500), ax, az);
}

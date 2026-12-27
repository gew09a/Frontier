import { ENEMIES, ENEMY_ABILITIES } from '../data/enemies.ts';
import { AURAS } from '../data/auras.ts';
import { GOODS } from '../data/goods.ts';
import { UNIQUES } from '../items/uniques.ts';
import { createCollisionWorld, resolveCollisions, type CollisionWorld } from '../world.ts';
import { gateColliderFor, groundFor, placed, playedOf, rulesOf } from './index.ts';
import { buildNav, cellAt, cellsRound, floodNav, navField, wayLength } from './nav.ts';
import { membersFor, postOf, wonBy } from './packs.ts';
import { DUNGEON_MAX_PLAYERS } from './scaling.ts';
import type { Act, DungeonDef, Pt, Rule } from './types.ts';

/**
 * Proof-reading for whoever writes a dungeon: everything has a place, everything can be reached, and it
 * can be played from the first step to the last boss. Returns what is wrong, in words. Tests run it over all of them.
 */
export function dungeonWorld(def: DungeonDef, open: ReadonlySet<string>): CollisionWorld {
  const g = groundFor(def), { climb, storey, ...rest } = rulesOf(def);
  return createCollisionWorld(g.bounds, [...g.colliders, ...def.gates.filter((d) => !open.has(d.id)).map((d) => gateColliderFor(def, d.id))], g.height, climb, storey, rest);
}

/** A little below walking pace. */
const TURNS_MOST = 3.2;

export const startsOpen = (def: DungeonDef): string[] => def.gates.filter((g) => g.open).map((g) => g.id);

function* actsOf(list: readonly Act[]): Generator<Act> { for (const a of list) { yield a; if (a.t === 'oneOf') for (const b of a.acts) yield* actsOf(b); if (a.t === 'weigh' && a.even) yield* actsOf(a.even); } }
function* everyAct(def: DungeonDef): Generator<Act> {
  for (const r of def.rules) yield* actsOf(r.do);
  for (const b of def.bosses) for (const p of b.phases) { if (p.enter) yield* actsOf(p.enter); for (const e of p.every ?? []) yield* actsOf(e.do); }
}

export function checkDungeon(written: DungeonDef): string[] {
  const def = playedOf(written);
  const bad: string[] = [], g = groundFor(def), say = (s: string): void => { bad.push(s); };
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
  for (const p of def.pans ?? []) { if (!g.inside(p.x, p.z)) say(`pan ${p.id} is outside of the building`); if (p.r === undefined && (p.hx === undefined || p.hz === undefined)) say(`pan ${p.id} has no size`); }
  for (const p of def.props) if (!p.soft && !g.inside(placed(def, p), p.z)) say(`a ${p.kind} stands outside of the building (${p.x}, ${p.z})`);

  // ── Words that have to mean something ──
  const mark = (m: string, by: string): void => { if (!Object.hasOwn(def.marks, m)) say(`${by}: unknown mark ${m}`); };
  for (const a of everyAct(def)) switch (a.t) {
    case 'gate': if (!gates.has(a.id)) say(`unknown gate ${a.id}`); break;
    case 'water': if (!pools.get(a.pool) || !(a.level in pools.get(a.pool)!.levels)) say(`unknown water ${a.pool}/${a.level}`); break;
    case 'flood': for (const l of [a.warn, a.to, a.back]) if (!pools.get(a.pool) || !(l in pools.get(a.pool)!.levels)) say(`unknown water ${a.pool}/${l}`); if (!Object.hasOwn(ENEMY_ABILITIES, a.abil)) say(`unknown ability ${a.abil}`); break;
    case 'summon': if (!Object.hasOwn(ENEMIES, a.enemy)) say(`unknown enemy ${a.enemy}`); a.at.forEach((m) => mark(m, 'summon')); break;
    case 'cast': case 'warn': if (!Object.hasOwn(ENEMY_ABILITIES, a.abil)) say(`unknown ability ${a.abil}`); if (a.t === 'warn' && a.at !== 'players') a.at.forEach((m) => mark(m, 'warn')); break;
    case 'hazard': for (const r of a.runs) { if (!hazards.has(r.hazard)) say(`unknown hazard ${r.hazard}`); mark(r.at, 'hazard'); if (r.to) mark(r.to, 'hazard'); } break;
    case 'go': mark(a.mark, 'go'); break;
    case 'aura': case 'unaura': if (!Object.hasOwn(AURAS, a.aura)) say(`unknown aura ${a.aura}`); break;
    case 'checkpoint': if (!points.has(a.id)) say(`unknown checkpoint ${a.id}`); break;
    case 'pack': if (!packs.has(a.id)) say(`unknown pack ${a.id}`); break;
    case 'turn': if (!def.turns?.some((t) => t.id === a.floor)) say(`unknown turning floor ${a.floor}`); break;
    case 'load': if (!def.pans?.some((p) => p.id === a.pan)) say(`unknown pan ${a.pan}`); break;
    case 'weigh': for (const p of a.pans) if (!def.pans?.some((q) => q.id === p)) say(`unknown pan ${p}`); for (const x of [a.abil, a.lands]) if (!Object.hasOwn(ENEMY_ABILITIES, x)) say(`unknown ability ${x}`); if (Object.hasOwn(ENEMY_ABILITIES, a.lands) && !ENEMY_ABILITIES[a.lands]!.telegraph) say(`${a.lands} lands on a pan and nobody is warned`); break;
    default:
  }
  const events = new Set([...def.bosses.flatMap((b) => ['start', 'reset', 'down'].map((k) => `boss:${b.id}:${k}`)), ...def.fixtures.map((f) => `use:${f.id}`), ...def.packs.map((p) => `pack:${p.id}:down`), ...def.rooms.map((r) => `enter:${r.id}`), ...def.pools.flatMap((p) => Object.keys(p.levels).map((l) => `pool:${p.id}:${l}`))]);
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
export function playThrough(written: DungeonDef): { done: Set<string>; rooms: Set<string>; order: string[] } {
  const def = playedOf(written), g = groundFor(def), open = new Set(startsOpen(def)), done = new Set<string>(), rooms = new Set<string>(), order: string[] = [], start = def.checkpoints[0]!;
  const happens = (e: string): void => { if (done.has(e)) return; done.add(e); order.push(e); };
  const has = (e: string | undefined): boolean => !e || e.split('+').every((x) => done.has(x));
  const fired = new Set<Rule>();
  // The middle, or somewhere near a corner: another floor may lie on the middle.
  const spots = (shape: readonly Pt[], tier?: string): Pt[] => { const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length, cz = shape.reduce((s, p) => s + p[1], 0) / shape.length; return [[cx, cz] as Pt, ...shape.map(([px, pz]): Pt => [px + (cx - px) * 0.12, pz + (cz - pz) * 0.12])].map(([x, z]): Pt => [placed(def, { x, ...(tier ? { tier } : {}) }), z]); };
  const places = [...def.floors.map((f) => ({ room: f.room, at: spots(f.shape, f.tier) })), ...(def.lands ?? []).flatMap((l) => [{ room: l.room, at: spots(l.outline, l.tier) }, ...(l.places ?? []).map((p) => ({ room: p.room, at: spots(p.shape, l.tier) }))])];
  for (let again = true; again;) {
    again = false;
    const world = dungeonWorld(def, open), nav = buildNav(world, g.inside, 0.62, true), from = cellAt(nav, start.x, start.z), before = done.size;
    // From where one starts to everywhere: the field runs toward a goal, so the links are asked the other way round by going out from the start.
    const reach = floodNav(nav, from), can = (x: number, z: number, r: number): boolean => cellsRound(nav, x, z, r).some((k) => reach[k] && Math.abs(nav.y[k]! - g.height(x, z)) < 2);
    for (const f of places) {
      if (rooms.has(f.room) || !f.at.some(([x, z]) => g.roomAt(x, z)?.id === f.room && can(x, z, 1))) continue;
      rooms.add(f.room); happens(`enter:${f.room}`);
    }
    for (const p of def.packs) if (has(p.waits) && can(p.x, p.z, 1)) happens(`pack:${p.id}:down`);
    for (const f of def.fixtures) if (has(f.waits) && has(f.needs) && can(f.x, f.z, 2)) happens(`use:${f.id}`);
    for (const b of def.bosses) if (has(b.waits) && can(b.x, b.z, 1)) happens(`boss:${b.id}:down`);
    for (const r of def.rules) if (!fired.has(r) && has(r.on)) { fired.add(r); again = true; for (const a of r.do) { if (a.t === 'gate') { if (a.open) open.add(a.id); else open.delete(a.id); } else if (a.t === 'water') happens(`pool:${a.pool}:${a.level}`); } }
    if (done.size > before) again = true;
  }
  return { done, rooms, order };
}

/** Metres on foot from one place to another with these gates open, for tests and tools. */
export function walkingDistance(def: DungeonDef, open: ReadonlySet<string>, ax: number, az: number, bx: number, bz: number): number {
  return wayLength(navField(buildNav(dungeonWorld(def, open), groundFor(def).inside), bx, bz, 500), ax, az);
}

import { ENEMIES, ENEMY_ABILITIES } from '../data/enemies.ts';
import { AURAS } from '../data/auras.ts';
import { GOODS } from '../data/goods.ts';
import { UNIQUES } from '../items/uniques.ts';
import { trueDx, trueX } from '../caves/under.ts';
import { createCollisionWorld, resolveCollisions, type CollisionWorld } from '../world.ts';
import { gateColliderFor, groundFor, placed, playedOf, rulesOf } from './index.ts';
import { buildNav, cellAt, cellsRound, floodNav, navField, wayLength } from './nav.ts';
import type { Tier } from './ground.ts';
import { membersFor, postOf, wonBy } from './packs.ts';
import { DUNGEON_MAX_PLAYERS } from './scaling.ts';
import type { Act, ClockPhase, DungeonDef, Pt, Rule } from './types.ts';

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

function* actsOf(list: readonly Act[]): Generator<Act> { for (const a of list) { yield a; if (a.t === 'oneOf') for (const b of a.acts) yield* actsOf(b); if (a.t === 'weigh' && a.even) yield* actsOf(a.even); if (a.t === 'if') { yield* actsOf(a.do); if (a.else) yield* actsOf(a.else); } } }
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
  // ── What the place goes by ──
  const clocks = new Map((def.clocks ?? []).map((c) => [c.id, c])), phases = [...clocks.values()].flatMap((c) => c.phases.map((p) => `${c.id}:${p.id}`)), districts = new Set(def.rooms.flatMap((r) => (r.district ? [r.district] : [])));
  ids('clocks', def.clocks ?? []); ids('senses', def.senses ?? []); ids('lines', def.lines ?? []); ids('lifts', def.lifts ?? []);
  const phase = (w: ClockPhase, by: string): void => { if (!phases.includes(w)) say(`${by} goes by ${w}, and no clock has it`); };
  for (const c of clocks.values()) { /* A name may come again later in the round (set to it, the first one begins), but not twice running: nobody would notice. */ c.phases.forEach((p, i) => { if (c.phases[(i + 1) % c.phases.length]!.id === p.id) say(`two phases of clock ${c.id} that follow each other are called ${p.id}`); }); if (c.phases.length < 2 || c.phases.some((p) => p.ms < 500)) say(`clock ${c.id} needs two phases or more, half a second long at the least`); }
  for (const s of def.senses ?? []) {
    for (const p of s.packs ?? []) if (!packs.has(p)) say(`sense ${s.id}: unknown pack ${p}`); for (const r of s.rooms ?? []) if (!rooms.has(r)) say(`sense ${s.id}: unknown room ${r}`); for (const d of s.districts ?? []) if (!districts.has(d)) say(`sense ${s.id}: no room is in district ${d}`);
    if (s.during) phase(s.during, `sense ${s.id}`); if (s.near && !packs.has(s.near.pack)) say(`sense ${s.id}: unknown pack ${s.near.pack}`);
  }
  for (const t of def.traps) if (t.during) phase(t.during, `trap ${t.id}`);
  for (const d of def.deeps ?? []) if (d.during) phase(d.during, `deep ${d.id}`);
  for (const w of def.winds ?? []) if (w.during) phase(w.during, `wind ${w.id}`);
  for (const l of def.lifts ?? []) {
    if (!rooms.has(l.room)) say(`lift ${l.id} is in unknown room ${l.room}`); if (!(l.start in l.levels)) say(`lift ${l.id} starts at ${l.start}, which it has not got`);
    if (l.by) { const c = clocks.get(l.by.clock); if (!c) say(`lift ${l.id} goes by unknown clock ${l.by.clock}`); for (const [p, to] of Object.entries(l.by.at)) { if (c && !c.phases.some((q) => q.id === p)) say(`lift ${l.id}: clock ${c.id} has no ${p}`); if (!(to in l.levels)) say(`lift ${l.id} goes to unknown ${to}`); } }
    for (const k of l.loose ?? []) if (!(k in l.levels)) say(`lift ${l.id} is loose at unknown ${k}`); if (l.rise && l.shape.length !== 4) say(`lift ${l.id} leans, and has not four corners`);
    for (const [at, list] of Object.entries(l.gates ?? {})) { if (!(at in l.levels)) say(`lift ${l.id}: gates at unknown ${at}`); for (const g of list) if (!gates.has(g)) say(`lift ${l.id}: unknown gate ${g}`); }
  }
  for (const f of def.folk ?? []) {
    if (f.y !== undefined) { if (!rooms.has(f.room)) say(`${f.id} is in unknown room ${f.room}`); continue; }
    if (!rooms.has(f.room)) say(`${f.id} is in unknown room ${f.room}`); /* On his own floor, or on the ground floor on the way to it. */ const stood = (x: number, z: number): boolean => g.inside(x, z) || g.inside(trueX(x), z); if (!stood(f.x, f.z)) say(`${f.id} is outside of the building`);
    f.round?.line.forEach(([x, z], i) => { if (!stood(x, z)) say(`corner ${i} of the round of ${f.id} is outside of the building`); }); if (f.round?.halts || f.round?.stops?.some((s) => s.until || s.word)) say(`${f.id} is only drawn: he waits for no clock and says no word`);
  }
  for (const h of def.hiding?.by ?? []) if (!def.props.some((p) => p.kind === h)) say(`nobody can hide beside a ${h}: there is none`);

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
    if (p.calls) { for (const l of p.calls.packs) if (!packs.has(l)) say(`pack ${p.id} calls unknown ${l}`); const a = ENEMY_ABILITIES[p.calls.abil]; if (!a) say(`pack ${p.id} calls with unknown ${p.calls.abil}`); else if (!a.interruptible) say(`pack ${p.id}: nobody can break off ${p.calls.abil}`); if ((p.calls.by ?? 0) >= p.members.length) say(`pack ${p.id}: nobody is there to call`); }
    if (typeof p.sleeps === 'string') phase(p.sleeps, `pack ${p.id}`);
    if (p.round) {
      const { line, stops = [], halts } = p.round; if (line.length < 2) { say(`the round of ${p.id} goes nowhere`); continue; }
      line.forEach(([x, z], i) => stands(`corner ${i} of the round of ${p.id}`, x, z));
      if (halts) phase(halts, `the round of ${p.id}`); for (const s of stops) { if (!line[s.at]) say(`the round of ${p.id} stops at corner ${s.at}, which it has not got`); if (s.until) phase(s.until, `the round of ${p.id}`); if (s.until && s.until === halts) say(`the round of ${p.id} waits at ${s.at} for the very time at which it stands still`); }
      if (Math.hypot(trueDx(line[0]![0], p.x), line[0]![1] - p.z) > 6) say(`pack ${p.id} does not stand where its round begins`);
    }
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
  for (const [id, l] of Object.entries(def.loot)) { for (const u of [...l.named ?? [], ...l.sure ?? []]) if (!Object.hasOwn(UNIQUES, u)) say(`loot ${id}: unknown thing ${u}`); for (const [g] of l.goods ?? []) if (!Object.hasOwn(GOODS, g)) say(`loot ${id}: unknown good ${g}`); }
  for (const f of def.fixtures) { if (!g.inside(f.x, f.z)) say(`fixture ${f.id} is outside of the building`); if (f.loot && !Object.hasOwn(def.loot, f.loot)) say(`fixture ${f.id}: unknown loot ${f.loot}`); if (f.kind === 'chest' && !wonBy(f)) say(`chest ${f.id} belongs to no fight: it has to need or wait for one`); if (f.aura && !Object.hasOwn(AURAS, f.aura)) say(`fixture ${f.id}: unknown aura ${f.aura}`); }
  for (const f of def.fixtures) { if (f.leads && !Object.hasOwn(def.marks, f.leads)) say(`fixture ${f.id} leads to unknown mark ${f.leads}`); if (f.rides) { const end = f.rides.line.at(-1)!, to = f.leads ? def.marks[f.leads] : undefined; if (!to) say(`fixture ${f.id} carries people nowhere: it needs \`leads\``); else if (Math.hypot(trueDx(to.x, end[0]), to.z - end[1]) > 2.5) say(`fixture ${f.id} carries people somewhere else than it leads to`); if (f.rides.line.length < 2 || f.rides.seconds <= 0) say(`the way of ${f.id} is none`); } }
  // A floor nobody can walk against is no floor.
  for (const t of def.turns ?? []) { if (!(t.from < t.to)) say(`turning floor ${t.id} has no width`); if (t.mps <= 0 || t.mps > TURNS_MOST) say(`turning floor ${t.id} runs at ${t.mps} m/s, and ${TURNS_MOST} is the most`); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (t.from + t.to) / 2; if (!g.inside(t.x + Math.sin(a) * r, t.z + Math.cos(a) * r)) { say(`turning floor ${t.id} runs through a wall`); break; } } }
  for (const p of def.pans ?? []) { if (!g.inside(p.x, p.z)) say(`pan ${p.id} is outside of the building`); if (p.r === undefined && (p.hx === undefined || p.hz === undefined)) say(`pan ${p.id} has no size`); }
  for (const p of def.props) if (!p.soft && !g.inside(placed(def, p), p.z)) say(`a ${p.kind} stands outside of the building (${p.x}, ${p.z})`);

  // ── Words that have to mean something ──
  const mark = (m: string, by: string): void => { if (!Object.hasOwn(def.marks, m)) say(`${by}: unknown mark ${m}`); };
  for (const a of everyAct(def)) switch (a.t) {
    case 'gate': if (!gates.has(a.id)) say(`unknown gate ${a.id}`); if (a.spares && !def.packs.some((p) => p.id === a.spares)) say(`unknown pack ${a.spares}`); break;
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
    case 'clock': { const c = clocks.get(a.id); if (!c) say(`unknown clock ${a.id}`); else if (a.to && !c.phases.some((p) => p.id === a.to)) say(`clock ${a.id} has no ${a.to}`); break; }
    case 'senses': if (!def.senses?.some((s) => s.id === a.id)) say(`unknown sense ${a.id}`); break;
    case 'send': if (!packs.has(a.pack)) say(`unknown pack ${a.pack}`); mark(a.to, 'send'); break;
    case 'rouse': for (const p of a.packs) if (!packs.has(p) && !bosses.has(p)) say(`unknown pack ${p}`); break;
    case 'face': for (const p of a.packs) if (!packs.has(p)) say(`unknown pack ${p}`); mark(a.mark, 'face'); break;
    case 'say': if (a.by && !packs.has(a.by) && !bosses.has(a.by)) say(`nobody called ${a.by} can say anything`); break;
    case 'voice': mark(a.at, 'voice'); if (a.by && !bosses.has(a.by)) say(`unknown boss ${a.by}`); break;
    case 'peace': if (!bosses.has(a.boss)) say(`unknown boss ${a.boss}`); break;
    case 'gone': case 'follow': if (!packs.has(a.pack)) say(`unknown pack ${a.pack}`); break;
    case 'lift': case 'cord': { const l = def.lifts?.find((q) => q.id === a.lift); if (!l) say(`unknown lift ${a.lift}`); else for (const to of a.t === 'lift' ? [a.to] : [a.here, a.there]) if (!(to in l.levels)) say(`lift ${a.lift} has no ${to}`); break; }
    case 'load': if (!def.pans?.some((p) => p.id === a.pan)) say(`unknown pan ${a.pan}`); break;
    case 'weigh': for (const p of a.pans) if (!def.pans?.some((q) => q.id === p)) say(`unknown pan ${p}`); for (const x of [a.abil, a.lands]) if (!Object.hasOwn(ENEMY_ABILITIES, x)) say(`unknown ability ${x}`); if (Object.hasOwn(ENEMY_ABILITIES, a.lands) && !ENEMY_ABILITIES[a.lands]!.telegraph) say(`${a.lands} lands on a pan and nobody is warned`); break;
    default:
  }
  const events = new Set([...def.bosses.flatMap((b) => ['start', 'reset', 'down'].map((k) => `boss:${b.id}:${k}`)), ...def.fixtures.map((f) => `use:${f.id}`), ...def.packs.map((p) => `pack:${p.id}:down`), ...def.rooms.map((r) => `enter:${r.id}`), ...def.pools.flatMap((p) => Object.keys(p.levels).map((l) => `pool:${p.id}:${l}`))]);
  // Those that come again and again are never remembered.
  const again = new Set([...phases.map((p) => `clock:${p}`), ...(def.lines ?? []).map((l) => `line:${l.id}`), ...def.packs.flatMap((p) => (p.round?.stops ?? []).flatMap((s) => (s.word ? [`round:${p.id}:${s.word}`] : []))), ...def.fixtures.filter((f) => f.rides).map((f) => `ride:${f.id}`), ...(def.lifts ?? []).flatMap((l) => Object.keys(l.levels).map((k) => `lift:${l.id}:${k}`))]);
  for (const b of def.bosses) if ([...everyAct(def)].some((a) => a.t === 'peace' && a.boss === b.id)) events.add(`boss:${b.id}:peace`); for (const a of everyAct(def)) if (a.t === 'gone') events.add(`gone:${a.pack}`); if (def.leaves) events.add('been'); if (def.guise) again.add('guise:off'); for (const b of def.besides ?? []) again.add(`beside:${b.id}`);
  for (const a of everyAct(def)) if (a.t === 'word') events.add(a.word); else if (a.t === 'away') for (const b of def.bosses) if ([...b.phases].some((p) => [...actsOf(p.enter ?? []), ...(p.every ?? []).flatMap((e) => [...actsOf(e.do)])].includes(a))) events.add(`boss:${b.id}:away`);
  for (const a of everyAct(def)) if (a.t === 'if') for (const w of `${a.has ?? ''}+${a.not ?? ''}`.split('+')) if (w && !events.has(w)) say(again.has(w) || /:(start|reset)$/.test(w) ? `an act asks whether ${w} has happened, and that is never remembered` : `an act asks for ${w}, which never happens`);
  const rule = (e: string): void => { for (const one of e.split('+')) if (!again.has(one)) event(one, 'a rule'); };
  const event = (e: string | undefined, by: string): void => { for (const one of e?.split('+') ?? []) if (!events.has(one) && !one.startsWith('adds:')) say(`${by} waits for ${one}, which never happens`); };
  const once = (e: string | undefined, by: string): void => { if (e && !events.has(e)) say(`${by} goes by ${e}, which ${again.has(e) ? 'is never remembered' : 'never happens'}`); };
  for (const d of def.deeps ?? []) { once(d.from, `deep ${d.id}`); once(d.until, `deep ${d.id}`); }
  for (const w of def.winds ?? []) once(w.until, `wind ${w.id}`);
  for (const r of def.rules) rule(r.on);
  for (const f of def.fixtures) { event(f.needs, f.id); event(f.waits, f.id); event(f.until, f.id); event(f.mine, f.id); if (f.during) phase(f.during, `fixture ${f.id}`); if (f.wears && !Object.hasOwn(AURAS, f.wears)) say(`fixture ${f.id}: unknown aura ${f.wears}`); }
  if (def.leaves) event(def.leaves.on, 'what stays'); if (def.guise) { if (!Object.hasOwn(AURAS, def.guise.aura)) say(`unknown aura ${def.guise.aura}`); phase(def.guise.still, 'the guise'); }
  for (const b of def.besides ?? []) { if (!packs.has(b.pack)) say(`beside ${b.id}: unknown pack ${b.pack}`); if (b.during) phase(b.during, `beside ${b.id}`); if (b.wears && !Object.hasOwn(AURAS, b.wears)) say(`beside ${b.id}: unknown aura ${b.wears}`); }
  for (const f of def.folk ?? []) if (f.clock && !clocks.has(f.clock)) say(`${f.id} goes by unknown clock ${f.clock}`);
  for (const p of def.packs) event(p.waits, p.id);
  for (const b of def.bosses) event(b.waits, b.id);
  for (const s of lowPlaces(def)) say(s);
  if (bad.length > 0) return bad;

  // ── Can it be played? ──
  const seen = playThrough(def);
  for (const r of rooms) if (!seen.rooms.has(r)) say(`nobody ever gets to ${r}`);
  for (const f of fixtures) if (!seen.done.has(`use:${f}`)) say(`${f} cannot be reached or used`);
  for (const b of bosses) if (!seen.done.has(`boss:${b}:down`)) say(`boss ${b} cannot be reached`);
  for (const p of packs) if (!seen.done.has(`pack:${p}:down`)) say(`pack ${p} cannot be reached`);
  return bad;
}

/** Under a floor one needs room for a head and an eye behind it. Where two floors meet it is lower, but only for the last few steps. */
const HEADROOM_M = 3, MEETS_M = 6;
function lowPlaces(def: DungeonDef): string[] {
  const { tiers } = groundFor(def); if (tiers.length < 2) return [];
  const low = new Map<string, { n: number; x: number; z: number; gap: number }>();
  tiers.forEach((a, i) => tiers.forEach((b, j) => {
    if (j <= i) return;
    const x0 = Math.floor(Math.max(a.bounds.minX, b.bounds.minX)), x1 = Math.min(a.bounds.maxX, b.bounds.maxX), z0 = Math.floor(Math.max(a.bounds.minZ, b.bounds.minZ)), z1 = Math.min(a.bounds.maxZ, b.bounds.maxZ), tight: [number, number, number][] = [], meet: [number, number][] = [];
    for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) { if (!a.inside(x, z) || !b.inside(x, z)) continue; const gap = Math.abs(a.height(x, z) - b.height(x, z)); if (gap < 0.7) meet.push([x, z]); else if (gap < HEADROOM_M) tight.push([x, z, gap]); }
    // Where a floor begins on the line at which another ends, they share no square metre: the ground beside the line counts as well.
    const joined = (x: number, z: number): boolean => { for (let r = 1; r <= MEETS_M; r++) for (let k = 0; k < 12; k++) { const px = x + Math.sin(k * 0.5236) * r, pz = z + Math.cos(k * 0.5236) * r, ia = a.inside(px, pz), ib = b.inside(px, pz); if (ia !== ib && Math.abs((ia ? a : b).height(px, pz) - (ia ? b : a).height(x, z)) < 1.2 + r * 0.9 && meetsBeside(ia ? a : b, ia ? b : a, px, pz)) return true; } return meet.some(([mx, mz]) => Math.hypot(mx - x, mz - z) < MEETS_M); };
    for (const [x, z, gap] of tight) { if (joined(x, z)) continue; const key = `${a.id} and ${b.id}`, l = low.get(key); if (!l) low.set(key, { n: 1, x, z, gap }); else { l.n++; if (gap < l.gap) Object.assign(l, { x, z, gap }); } }
  }));
  return [...low].filter(([, l]) => l.n > 3).map(([key, l]) => `${key} lie ${l.gap.toFixed(1)} m over one another at ${l.x.toFixed(0)}, ${l.z.toFixed(0)} (${l.n} m2 lower than ${HEADROOM_M} m)`);
}
/** Is there ground of the other one within a step and a half, level with this? */
function meetsBeside(here: Tier, other: Tier, x: number, z: number): boolean { const y = here.height(x, z); for (let k = 0; k < 8; k++) { const px = x + Math.sin(k * 0.7854) * 1.4, pz = z + Math.cos(k * 0.7854) * 1.4; if (other.inside(px, pz) && Math.abs(other.height(px, pz) - y) < 1.5) return true; } return false; }

/** Everything that can be got at from the entrance is done, whatever that opens is opened, and so on until nothing new happens. */
export function playThrough(written: DungeonDef): { done: Set<string>; rooms: Set<string>; order: string[] } {
  const def = playedOf(written), g = groundFor(def), open = new Set(startsOpen(def)), done = new Set<string>(), rooms = new Set<string>(), order: string[] = [], start = def.checkpoints[0]!;
  const happens = (e: string): void => { if (done.has(e)) return; done.add(e); order.push(e); };
  const has = (e: string | undefined): boolean => !e || e.split('+').every((x) => done.has(x) || (late && /^(clock|line|round|ride|lift|beside|guise):/.test(x)));
  const fired = new Set<Rule>();
  /** First what follows from what one does. Only then what comes by the hour, or when somebody walks by: nobody is to need that to get on. */
  let late = false;
  /** Where a rope, a hatch or a basket has set him down: from there he goes on as from the door. */
  const landed = new Set<string>();
  // The middle, or somewhere near a corner: another floor may lie on the middle.
  const spots = (shape: readonly Pt[], tier?: string): Pt[] => { const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length, cz = shape.reduce((s, p) => s + p[1], 0) / shape.length; return [[cx, cz] as Pt, ...shape.map(([px, pz]): Pt => [px + (cx - px) * 0.12, pz + (cz - pz) * 0.12])].map(([x, z]): Pt => [placed(def, { x, ...(tier ? { tier } : {}) }), z]); };
  const places = [...def.floors.map((f) => ({ room: f.room, at: spots(f.shape, f.tier) })), ...(def.lands ?? []).flatMap((l) => [{ room: l.room, at: spots(l.outline, l.tier) }, ...(l.places ?? []).map((p) => ({ room: p.room, at: spots(p.shape, l.tier) }))])];
  for (let again = true; again;) {
    again = false;
    const world = dungeonWorld(def, open), nav = buildNav(world, g.inside, 0.62, true), from = cellAt(nav, start.x, start.z), before = done.size;
    // From where one starts to everywhere: the field runs toward a goal, so the links are asked the other way round by going out from the start.
    const reach = floodNav(nav, from); for (const m of landed) floodNav(nav, cellAt(nav, def.marks[m]!.x, def.marks[m]!.z)).forEach((v, k) => { if (v) reach[k] = 1; });
    const can = (x: number, z: number, r: number): boolean => cellsRound(nav, x, z, r).some((k) => reach[k] && Math.abs(nav.y[k]! - g.height(x, z)) < 2);
    for (const f of places) {
      if (rooms.has(f.room) || !f.at.some(([x, z]) => g.roomAt(x, z)?.id === f.room && can(x, z, 1))) continue;
      rooms.add(f.room); happens(`enter:${f.room}`);
    }
    for (const p of def.packs) if (has(p.waits) && can(p.x, p.z, 1)) happens(`pack:${p.id}:down`);
    for (const f of def.fixtures) if (has(f.waits) && has(f.needs) && can(f.x, f.z, 2)) { happens(`use:${f.id}`); if (f.leads && def.marks[f.leads] && !landed.has(f.leads)) { landed.add(f.leads); again = true; } }
    for (const b of def.bosses) if (has(b.waits) && can(b.x, b.z, 1)) happens(`boss:${b.id}:down`);
    for (const r of def.rules) if (!fired.has(r) && has(r.on)) { fired.add(r); again = true; for (const a of r.do) { if (a.t === 'gate') { if (a.open) open.add(a.id); else open.delete(a.id); } else if (a.t === 'water') happens(`pool:${a.pool}:${a.level}`); }
      // What a rule says or sends away under a condition comes sooner or later as well.
      for (const a of actsOf(r.do)) if (a.t === 'word') happens(a.word); else if (a.t === 'gone') happens(`gone:${a.pack}`); else if (a.t === 'peace') { happens(`boss:${a.boss}:peace`); happens(`boss:${a.boss}:down`); } }
    // Whoever has been here before comes in as well.
    if (written.leaves) happens('been');
    if (done.size > before) again = true;
    if (!again && !late) late = again = true;
  }
  return { done, rooms, order };
}

/** Metres on foot from one place to another with these gates open, for tests and tools. */
export function walkingDistance(def: DungeonDef, open: ReadonlySet<string>, ax: number, az: number, bx: number, bz: number, most = 500): number {
  return wayLength(navField(buildNav(dungeonWorld(def, open), groundFor(def).inside), bx, bz, most), ax, az);
}

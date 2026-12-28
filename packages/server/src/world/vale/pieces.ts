import { TICK_MS, regionAt, type Goods, type ServerMsg } from '@frontier/shared';
import { steerToward } from '../../sim/ai/steering.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { grantXp } from '../../sim/combat/progression.ts';
import { createNpc, type EnemyEntity, type Entity, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../sim/zone.ts';
import { teleportPlayer } from '../../sim/teleport.ts';
import { changePurse } from '../purse.ts';
import { idle, quietAt } from '../wayside/spots.ts';
import { COUNT } from './pieces/count.ts';
import { LANTERNS } from './pieces/lanterns.ts';
import { KETTLE } from './pieces/kettle.ts';
import { MEETINGS } from './pieces/meetings.ts';
import { SERVICE } from './pieces/service.ts';
import { STACK_FIRE } from './pieces/stack.ts';
import { STAMPEDE } from './pieces/stampede.ts';
import { SUPPER } from './pieces/supper.ts';
import { CLIMB, OFF_DUTY } from './pieces/thornkeep.ts';
import { REALM_PIECES } from '../realm/pieces/index.ts';

/**
 * Set pieces: things that happen in the vale, out in the open, to everybody who is there. Nobody accepts
 * them and nothing has to be clicked. Each begins the first time somebody comes by for whom it is meant,
 * and after that every so often for whoever is there. What happens is told by the piece itself; who is part
 * of it, what they read and what they get is told here.
 */
export interface Piece {
  id: string; title: string;
  /** Its middle, and how near one has to be to be part of it. */
  at: { x: number; z: number }; r: number;
  /** Where one sees it best, for whoever has it called (`/event`). */
  stand?: { x: number; z: number };
  /** Whether it is meant for this player, now that they are here. */
  meant(p: PlayerEntity): boolean;
  /** What lives round here holds its breath while it lasts: nobody within so many metres starts anything. */
  hush?: number;
  /** Follows on something else at once; no pause before it. */
  atOnce?: true;
  /** Where a coach arrives: not before somebody has been in this world for so long. Behind the curtain nobody hears the first two lines. */
  settleMs?: number;
  /** For those who know it already: not sooner again than this. */
  everyMs: number;
  /** Somebody who looks for people: whoever has walked about his country for a while with nobody coming up to him is met where he is, and not only there. */
  roams?: true;
  begin(zone: Zone, run: Run): void;
  /** Ten times a second. How it came out, or null while it goes on. */
  tick(zone: Zone, run: Run): 'good' | 'bad' | null;
  /** What everybody reads at the end, and what they get. */
  end: Readonly<Record<'good' | 'bad', string>>;
  pay(p: PlayerEntity, how: 'good' | 'bad'): { xp: number; coins: number; goods?: Goods };
}
export interface Run {
  readonly piece: Piece; readonly began: number;
  readonly crew: Set<number>;
  /** Everybody it has brought along; they go when it is over. */
  readonly cast: Set<number>;
  text: string; done: number; of: number;
  /** Where the story is, and since when: the piece's own. */
  step: number; stepAt: number;
  /** What each of them is about: the piece's own. */
  readonly part: Map<number, string>;
  /** The one spot that matters just now, for the arrow on the board. Left out: the middle of it all. */
  aim?: { x: number; z: number } | null;
  /** When it ended in a way of its own: read instead of what the piece says otherwise. */
  last?: string;
  /** Those who hold their breath, and will not afterwards. */
  readonly hushed: Set<EnemyEntity>;
  /** Who of the crew has walked off, and since when. */
  readonly strayed: Map<number, number>;
}

/** Pieces go on with every so many ticks. */
const PIECE_TICKS = 2;
const PIECES: readonly Piece[] = [STAMPEDE, KETTLE, COUNT, STACK_FIRE, LANTERNS, SERVICE, SUPPER, CLIMB, OFF_DUTY, ...MEETINGS];
/** The vale has its own, and so has the big land (realm/pieces). */
const piecesOf = (zone: Zone): readonly Piece[] => (zone.vale ? PIECES : zone.realm ? REALM_PIECES : []);
/** For whoever wants to see one now: `/event stampede`. */
/** The chat only lets letters through: `oneboot` is found as well as `one_boot`. */
export const pieceNamed = (name: string, zone?: Zone): Piece | undefined => (zone ? piecesOf(zone) : PIECES).find((p) => p.id.slice(6).replaceAll('_', '') === name.replaceAll('_', ''));
export const PIECE_NAMES: readonly string[] = PIECES.map((p) => p.id.slice(6));
/** Between any two, for one and the same player: one wants to breathe. And whoever has seen it gets this share of what it pays. */
const REST_MS = 90_000, AGAIN = 0.35;
/** Nobody walks about for longer than this on his own, as long as there is somebody he has not met. On foot: a rider is not run after. So far ahead of him it has its middle. */
const ALONE_MS = 5.5 * 60_000, ON_FOOT = 8, AHEAD_M = 20;
/** Whoever has just stood among the dead for a good reason gets this long to walk away. */
const GRACE_MS = 25_000;
/** Whoever is so many times too far away for so long has gone, and it goes on without them: no board, no pay, and it is not made harder for their sake. */
const AWAY = 1.5, STRAYS_MS = 8000;

interface Stage { runs: Run[]; last: Map<string, number>; seen: Map<string, Set<string>>; /** Who has been in one of them, to the end or not. */ met: Map<string, Set<string>>; /** For whom something is just over, and when. */ over: Map<number, number>; /** Until when somebody had to do with others: a scene of his own, three waves. */ busy: Map<number, number>; told: WeakMap<Run, string>; /** Since when everybody has been here. */ came: Map<number, number>; /** Who was hushed for something that is over by now, and until when. */ waking: { at: number; who: Set<EnemyEntity> }[] }
const stages = new WeakMap<Zone, Stage>();
const stageOf = (zone: Zone): Stage => { let s = stages.get(zone); if (!s) stages.set(zone, s = { runs: [], last: new Map(), seen: new Map(), met: new Map(), over: new Map(), busy: new Map(), told: new WeakMap(), came: new Map(), waking: [] }); return s; };
export const runningPieces = (zone: Zone): readonly Run[] => stages.get(zone)?.runs ?? [];

const knows = (s: Stage, p: PlayerEntity, id: string): boolean => s.seen.get(p.name)?.has(id) ?? false;
/** Whoever has let it pass once does not get it again after every breath: for him it comes when it comes for everybody. */
const hasMet = (s: Stage, p: PlayerEntity, id: string): boolean => s.met.get(p.name)?.has(id) ?? false;
const here = (piece: Piece, p: PlayerEntity, r = piece.r): boolean => p.state !== 'dead' && Math.hypot(p.move.x - piece.at.x, p.move.z - piece.at.z) <= r;

export function next(zone: Zone, run: Run, text?: string): void { run.step++; run.stepAt = zone.now; if (text !== undefined) run.text = text; }
export const personOf = (zone: Zone, id: string): NpcEntity | undefined => [...zone.npcs.values()].find((e) => e.person?.id === id);
/** Out loud, over their head. */
export function calls(zone: Zone, id: string, text: string): void { const e = personOf(zone, id); if (e) emitAt(zone, { e: 'say', id: e.id, text }, e.move.x, e.move.z); }
export const says = (zone: Zone, e: Entity, text: string): void => emitAt(zone, { e: 'say', id: e.id, text }, e.move.x, e.move.z);
/** Somebody for the occasion, or something that floats: drawn with this body, and nobody one could hit. */
export function extra(zone: Zone, run: Run, body: string, name: string, x: number, z: number, yaw: number, part: string, /** Not on the ground: this high from the first moment. */ y?: number): NpcEntity {
  const e = createNpc(zone.nextId(), 'thing', name, null, x, z, yaw, zone.collision, { body });
  if (y !== undefined) lift(zone, e, y);
  addEntity(zone, e); run.cast.add(e.id); run.part.set(e.id, part);
  return e;
}
export const extrasOf = (zone: Zone, run: Run, part?: string): NpcEntity[] => [...run.cast].map((id) => zone.npcs.get(id)).filter((e): e is NpcEntity => !!e && (part === undefined || run.part.get(e.id) === part));
/** Up there, for everybody to see: whoever counts as standing on the ground is sent without a height, however high he is. */
export function lift(zone: Zone, e: NpcEntity, y: number): void { e.move.y = y; e.move.grounded = y <= zone.collision.height(e.move.x, e.move.z) + 0.01; }
/** One step on, round what is in the way. True when there. Called with every tick of a piece, so for two ticks at once. */
export function stepTo(zone: Zone, e: NpcEntity, to: { x: number; z: number }, pace: number, floats = false): boolean {
  const dx = to.x - e.move.x, dz = to.z - e.move.z, d = Math.hypot(dx, dz), step = (pace * TICK_MS * PIECE_TICKS) / 1000;
  if (d <= Math.max(step, 0.12)) { e.spd = 0; return true; }
  const dir = floats ? { x: dx / d, z: dz / d } : steerToward(zone.collision, e.move.x, e.move.z, to.x, to.z, 0.35, 0);
  if (dir.x === 0 && dir.z === 0) { e.move.x += (dx / d) * step; e.move.z += (dz / d) * step; } else { e.move.x += dir.x * step; e.move.z += dir.z * step; }
  if (!floats) { lift(zone, e, zone.collision.height(e.move.x, e.move.z)); e.move.yaw = Math.atan2(dx, dz); }
  e.spd = pace; zone.grid.update(e);
  return false;
}
export const crewOf = (zone: Zone, run: Run): PlayerEntity[] => [...run.crew].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => !!p && p.state !== 'dead');
/** Along with somebody: beside them on this side (metres, left is less than 0) and so far behind, faster when left behind. */
export function keepBeside(zone: Zone, e: NpcEntity, p: PlayerEntity, side: number, behind: number): void {
  const s = Math.sin(p.move.yaw), c = Math.cos(p.move.yaw), to = { x: p.move.x + c * side - s * behind, z: p.move.z - s * side - c * behind }, off = Math.hypot(to.x - e.move.x, to.z - e.move.z);
  if (off > 0.8) stepTo(zone, e, to, off > 3 ? 7.4 : Math.max(2.4, Math.min(7, p.spd))); else { e.spd = 0; e.move.yaw = p.move.yaw; }
}
/** Falls apart where it stands. */
export function liesDown(run: Run, e: NpcEntity): void { e.state = 'dead'; e.spd = 0; run.part.set(e.id, 'down'); }
export const castOf = (zone: Zone, run: Run): EnemyEntity[] => [...run.cast].map((id) => zone.enemies.get(id)).filter((e): e is EnemyEntity => !!e);

export function runPieces(zone: Zone): void {
  if (zone.tick % PIECE_TICKS !== 0) return;
  const s = stageOf(zone);
  if (zone.tick % 20 === 0) {
    for (const m of [s.came, s.over, s.busy]) for (const id of m.keys()) if (!zone.players.has(id)) m.delete(id);
    for (const id of zone.players.keys()) if (!s.came.has(id)) s.came.set(id, zone.now);
  }
  if (zone.tick % 20 === 0 && zone.players.size > 0) for (const piece of piecesOf(zone)) {
    // Not twice, and not in the middle of something else.
    if (s.runs.some((r) => r.piece.id === piece.id || Math.hypot(r.piece.at.x - piece.at.x, r.piece.at.z - piece.at.z) < r.piece.r + piece.r * 0.5)) continue;
    // Whoever is holding out against three waves cannot be number five in a row as well: it waits until he has his hands free.
    const by = [...zone.players.values()].filter((p) => here(piece, p, piece.r * 0.85) && piece.meant(p) && zone.now - s.came.get(p.id)! >= (piece.settleMs ?? 0) && (piece.atOnce || !zone.realm?.scenes.some((q) => q.goneAt === null && q.crew.has(p.id)))), fresh = by.filter((p) => !hasMet(s, p, piece.id));
    if (by.length > 0 && (fresh.length > 0 ? piece.atOnce || fresh.some((p) => zone.now >= (s.over.get(p.id) ?? -Infinity) + REST_MS) : zone.now >= (s.last.get(piece.id) ?? 0) + piece.everyMs)) startPiece(zone, piece);
  }
  if (zone.tick % 20 === 0) for (const p of zone.players.values()) lookFor(zone, s, p);
  for (const run of s.runs) step(zone, s, run);
  while (s.waking[0] && zone.now >= s.waking[0].at) for (const e of s.waking.shift()!.who) if (!s.runs.some((r) => r.hushed.has(e))) e.mild = false;
  s.runs = s.runs.filter((r) => r.step >= 0);
}

/** One of those who go about looks for somebody who has been on his own for a while: the one who lives nearest, of those he has not met. */
function lookFor(zone: Zone, s: Stage, p: PlayerEntity): void {
  if (zone.realm?.scenes.some((q) => q.goneAt === null && q.crew.has(p.id))) { s.busy.set(p.id, zone.now); return; }
  const { x, z } = p.move, alone = zone.now - Math.max(s.over.get(p.id) ?? 0, s.busy.get(p.id) ?? 0, s.came.get(p.id) ?? zone.now);
  // For a minute he looks for a moment when nothing is about; in a camp of the Host nobody comes and asks the time.
  if (alone < ALONE_MS || p.spd < 1 || p.spd > ON_FOOT || !idle(zone, p) || (alone < ALONE_MS + 60_000 && !quietAt(zone, x, z)) || [...zone.war?.holds.values() ?? []].some((h) => Math.hypot(h.def.x - x, h.def.z - z) < h.def.r + 20)) return;
  const land = zone.realm ? regionAt(x, z) : null, d = (q: Piece): number => Math.hypot(q.at.x - x, q.at.z - z);
  const piece = piecesOf(zone).filter((q) => q.roams && q.meant(p) && !hasMet(s, p, q.id) && !s.runs.some((r) => r.piece.id === q.id) && (!zone.realm || regionAt(q.at.x, q.at.z) === land)).sort((a, b) => d(a) - d(b))[0];
  if (piece) startPiece(zone, { ...piece, at: { x: x + Math.sin(p.move.yaw) * AHEAD_M, z: z + Math.cos(p.move.yaw) * AHEAD_M } });
}

export function startPiece(zone: Zone, piece: Piece): Run {
  const run: Run = { piece, began: zone.now, crew: new Set(), cast: new Set(), text: '', done: 0, of: 0, step: 0, stepAt: zone.now, part: new Map(), hushed: new Set(), strayed: new Map() };
  stageOf(zone).runs.push(run);
  piece.begin(zone, run);
  return run;
}

function step(zone: Zone, s: Stage, run: Run): void {
  const { piece } = run;
  for (const p of zone.players.values()) if (!run.crew.has(p.id) && here(piece, p)) { run.crew.add(p.id); s.told.delete(run); let met = s.met.get(p.name); if (!met) s.met.set(p.name, met = new Set()); met.add(piece.id); }
  for (const id of run.crew) {
    const p = zone.players.get(id);
    // In another world by now, where nobody is to read about it; back again, they are told as if they were new.
    if (!p) { run.crew.delete(id); run.strayed.delete(id); continue; }
    if (p.state === 'dead' || here(piece, p, piece.r * AWAY)) { run.strayed.delete(id); continue; }
    const since = run.strayed.get(id) ?? zone.now;
    if (zone.now - since < STRAYS_MS) run.strayed.set(id, since); else { run.crew.delete(id); run.strayed.delete(id); s.over.set(id, zone.now); p.outbox.push(over(piece)); }
  }
  const left = [...run.crew].some((id) => { const p = zone.players.get(id); return p && here(piece, p, piece.r * AWAY); });
  if (piece.hush && zone.tick % 10 === 0) for (const e of zone.enemies.values()) if ((!e.mild || s.waking.some((w) => w.who.has(e))) && e.slot && e.threat.entries.size === 0 && Math.hypot(e.move.x - piece.at.x, e.move.z - piece.at.z) < piece.hush) { e.mild = true; run.hushed.add(e); }
  const how = piece.tick(zone, run);
  if (how === null && left) { tell(zone, s, run); return; }
  for (const id of run.cast) removeEntity(zone, id);
  if (run.hushed.size > 0) s.waking.push({ at: zone.now + GRACE_MS, who: run.hushed });
  if (how) for (const id of run.crew) { const p = zone.players.get(id); if (p) pay(zone, s, run, p, how); }
  else for (const id of run.crew) zone.players.get(id)?.outbox.push(over(piece));
  s.last.set(piece.id, zone.now); for (const id of run.crew) s.over.set(id, zone.now);
  run.step = -1;
}

const over = (piece: Piece): ServerMsg => ({ t: 'scene', tale: piece.id, text: null });
const message = (run: Run): ServerMsg => ({ t: 'scene', tale: run.piece.id, title: run.piece.title, text: run.text, ...(run.of ? { done: run.done, of: run.of } : {}), at: run.aim ? { x: Math.round(run.aim.x), z: Math.round(run.aim.z), r: 2 } : { x: run.piece.at.x, z: run.piece.at.z, r: run.piece.r } });
/** Their client starts from nothing: whoever is still part of it reads it again. */
export function tellPieces(zone: Zone, p: PlayerEntity): void { for (const run of runningPieces(zone)) if (run.crew.has(p.id)) p.outbox.push(message(run)); }
function tell(zone: Zone, s: Stage, run: Run): void {
  const now = `${run.text}|${run.done}/${run.of}|${run.aim ? `${Math.round(run.aim.x)},${Math.round(run.aim.z)}` : ''}`;
  if (s.told.get(run) === now) return;
  s.told.set(run, now);
  for (const id of run.crew) zone.players.get(id)?.outbox.push(message(run));
}

function pay(zone: Zone, s: Stage, run: Run, p: PlayerEntity, how: 'good' | 'bad'): void {
  const { piece } = run, again = knows(s, p, piece.id), k = again ? AGAIN : 1, { xp, coins, goods } = piece.pay(p, how), purse = Math.round(coins * k), things = again ? undefined : goods;
  let seen = s.seen.get(p.name); if (!seen) s.seen.set(p.name, seen = new Set());
  seen.add(piece.id);
  p.outbox.push({ t: 'scene', tale: piece.id, title: piece.title, text: run.last ?? piece.end[how], end: how });
  p.inv = changePurse(p.inv, purse, things);
  emitAt(zone, { e: 'loot', items: [], coins: purse, ...(things ? { goods: things } : {}), from: 'quest' }, p.move.x, p.move.z, p.id);
  sendInventory(p);
  grantXp(zone, p, Math.round(xp * k), 'objective');
}

/** Dev: this one now, whoever it is meant for, and as if they had never seen it. */
export function tryPiece(zone: Zone, p: PlayerEntity, name?: string): string {
  const names = piecesOf(zone).map((q) => q.id.slice(6)), all = `Events here: ${names.join(', ')}. Say /event ${names[0]}`;
  if (names.length === 0) return 'There are no events here.';
  if (!name) return all;
  const piece = pieceNamed(name, zone);
  if (!piece) return `There is no event "${name}". ${all}`;
  const s = stageOf(zone);
  if (Math.hypot(p.move.x - (piece.stand ?? piece.at).x, p.move.z - (piece.stand ?? piece.at).z) > 30) { const at = piece.stand ?? { x: piece.at.x, z: piece.at.z + 3 }; teleportPlayer(zone, p, at.x, at.z); }
  if (s.runs.some((r) => r.piece === piece)) return `${piece.title}: already going on.`;
  s.seen.get(p.name)?.delete(piece.id); s.met.get(p.name)?.delete(piece.id);
  startPiece(zone, piece);
  return `${piece.title}: it begins.`;
}

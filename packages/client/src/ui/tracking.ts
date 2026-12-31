import { hideOf } from '@frontier/shared/crafts';
import { AT_HOME, ENEMIES, fitsAlways, sheetOf, trueX, byStone, countryOf, FLYING, isMeant, leavesHome, MAX_ACTIVE_TALES, roomTaken, nodeAt, PEOPLE, regionAt, TALES, waystoneAt, zoneOfTale, type EnemyId, type Site, type TaleDef, type WireQuest, type WireTale } from '@frontier/shared';
import type { ClientEntity } from '../contracts.ts';
import { preyDistance } from './logic/prey.ts';
import { goalOf, type Goal } from './logic/quests.ts';
import { goalAbout, isErrand, isOverMyHead, nearestGoal, nextAfter, nextOffer, openPage, waitsForFriends, wantedBy } from './logic/tales.ts';
import { aldermarkGround, valeGround } from './logic/route/grounds.ts';
import { goalFrom, leadBelow } from './logic/route/below.ts';
import { createGuide, type Guide, type Lead } from './logic/route/guide.ts';
import { loadPins, MOST_TRACKED, pin, savePins, settlePins, unpin } from './logic/tracked.ts';
import { WILDER, createAvoid, type Avoid, type Past } from './frontline/avoid.ts';
import { byGate } from './frontline/gates.ts';
import { nextOnTheShore } from './frontline/next.ts';
import type { Ui } from './ui.ts';

/** This close there is no need for an arrow. */
const PREY_M = 12, THING_M = 4;
/** The arrow leads nobody to somebody who is this many levels above him, even if he would count. */
const TOO_STRONG = 4;
/** And anywhere but at the place itself it passes by whoever is this many levels over both me and the quest: somebody sent after wolves of 36 is not led to those of 40 beside the camp. */
const HARDER = 2;
/** Further off than this, somebody nearer may take over, but not more often than this. */
const SURE_M = 24, LOOK_MS = 700;
/** So long after joining the log is still coming in. */
const BASELINE_MS = 4000;
/** How often one of my tasks is asked how far it is. */
const ASK_MS = 300;
/** Of every frame, what goes into looking for the way there: milliseconds at the least and at the most, and as a share of it. A slow machine has fewer frames, and would wait for minutes. */
const WORK_MS = [1.2, 30] as const, WORK_SHARE = 0.08;
/** No arrow points at something that is not there: with no goal at all, one would lead to the middle of the world. */
const NOWHERE: Goal = { x: 0, z: 0, r: Infinity };

/** Something I have promised to do: a quest of the frontier, or a tale of Briarvale or of the continent. */
export type Task = {
  readonly id: string; readonly name: string; readonly ready: boolean;
  /** Enemies and things that count. Empty when it is not about any. */
  readonly foes: ReadonlySet<string>; readonly things: ReadonlySet<string>; readonly hides?: ReadonlySet<string>;
} & ({ readonly kind: 'quest'; readonly q: WireQuest } | { readonly kind: 'tale'; readonly t: WireTale; readonly d: TaleDef; /** Nobody has asked me yet: this is who has the next page. */ readonly asks?: true });

/** Which task the arrows follow. Shared by the compass, the tracker, the plates and the maps. */
export interface Tracking {
  /** What can be done in the country I am in. A new array after every change. */
  readonly tasks: readonly Task[];
  /** Those that wait in another one. No arrow leads there; they are only not forgotten. */
  readonly elsewhere: readonly Task[];
  readonly followed: Task | null;
  /** Those that stand in the corner of the screen: five at most, and whichever I say. */
  readonly pinned: readonly string[];
  /** Up in the corner, or down from it. */
  pin(id: string, on: boolean): void;
  /** The same, while it is a quest of the frontier. */
  readonly quest: WireQuest | null;
  /** Where the arrow for this task points: to its goal, but once there at the nearest enemy or thing that counts (for beginners: the nearest one without friends). */
  aim(task: Task): Goal;
  /** Which way that is: at the next bend of the road or track there, round what is too steep, too deep or too strong for me, and how far it is by that way. For an arrow; `aim` is for a map. */
  lead(task: Task): Lead;
  /** Looks for ways nobody has found yet. Once a frame. */
  update(): void;
  /** The way itself, as far as it is known. */
  way(task: Task): ReturnType<Guide['way']>;
  /** What of theirs lies on that way from here on, in the second world: a post it leads through, or two of them between which it does. */
  past(task: Task): Past | null;
  /** Which of its goals that is: the card says what the arrow goes to, and not the first of four. */
  at(task: Task): number | undefined;
  /** On the continent it can be a long way there. When a waystone spares me most of it, the arrow goes to the stone, and this is the one to ask it for. */
  by(task: Task): Site | null;
  /** This enemy counts for something I am doing. */
  wants(e: ClientEntity): boolean;
  follow(id: string): void;
  giveUp(id: string): void;
  /** Tasks I dropped myself. They leave the log like finished ones, but nobody should congratulate me. */
  readonly gaveUp: ReadonlySet<string>;
}

const NONE: ReadonlySet<string> = new Set();
/** Further than this is not home but a journey. */
const HOME_M = 150;
/** And so far off is a long way: what has just been given waits for what is nearer than HOME_M. */
const LONG_M = 500;
/** One town, from one end to the other. */
const HERE_M = 130;
/** So far into another country one is there, and not only on a road that cuts a corner of it. Looked at every so often. */
const OVER_M = 150, UNDERFOOT_MS = 500;
/** In the middle of a sentence: "In Hollowdown". */
export const countryOfTask = (t: Task): string => (t.kind === 'quest' ? 'the frontier' : countryOf(t.d.region).replace(/^The /, 'the '));
const questTask = (q: WireQuest): Task => ({ kind: 'quest', q, id: q.def.id, name: q.def.name, ready: q.status === 'ready', foes: NONE, things: NONE });
const taleTask = (t: WireTale): Task[] => { const d = TALES[t.id]; return d ? [{ kind: 'tale', t, d, id: t.id, name: d.name, ready: t.status === 'ready', ...wantedBy(t, d) }] : []; };

/** The sign on the compass and on the small map: in the second world whoever asks has the sign there that stands over his head. */
export const signOf = (t: Task): 'offer' | 'ready' | 'goal' => (!AT_HOME && t.kind === 'tale' && t.asks ? 'offer' : t.ready ? 'ready' : 'goal');

/** The way to whoever has the next page: an errand that nobody has given me, so that the arrow does not stop where the work does. */
const pageTask = (d: TaleDef): Task => { const who = PEOPLE[d.giver], id = `next:${d.id}` as TaleDef['id']; return { kind: 'tale', asks: true, id, name: d.name, ready: true, foes: NONE, things: NONE, t: { id, status: 'ready', parts: [0], goals: [{ x: trueX(who.x), under: sheetOf(who.x), z: who.z, r: 4 }] }, d: { ...d, id, ender: d.giver, goals: [{ t: 'talk', label: `See ${who.name}` }] } }; };

/** Nobody asks for this either: the vale is done, and the coach stands there. */
const COACH: TaleDef = { ...TALES['tale:road']!, id: 'tale:coach' as TaleDef['id'], name: 'The Coach to Hollowdown', giver: 'bram' };

const browserStore = (): Storage | null => { try { return window.localStorage; } catch { return null; } };

export function createTracking(ui: Ui): Tracking {
  const { state } = ui.g, store = browserStore();
  let pinned: readonly string[] = [], pinsOf = '', saved: readonly string[] | null = null, since = 0;
  let id: string | null = null;
  let quests = state.quests, tales = state.tales, zone = state.zone, level = state.me?.level ?? 1;
  let tasks: readonly Task[] = [], elsewhere: readonly Task[] = [], followed: Task | null = null, begun = false;
  let known = new Set<string>();
  /** Where the arrow went when the line dropped, and whose arrow it was. */
  let wish: { who: string; id: string } | null = null;
  const gaveUp = new Set<string>();

  /** Over my head, or meant for two while I am alone: it can wait, and no arrow goes there by itself. */
  const isLater = (x: Task): boolean => x.kind === 'tale' && (isOverMyHead(x, level) || waitsForFriends(x, level, !state.party, state.party?.members.length ?? 1));
  /** Who the arrow goes to when nobody has asked me for anything I could do: the next page of the thread, then whoever has something for me, and at the end of Briarvale the coach. */
  const whoNext = (mine: readonly Task[]): TaleDef | null => {
    const me = state.me, vale = zone === 'briarvale', c = state.classId ?? 'warrior';
    if (!me || (!vale && zone !== 'continent')) return null;
    if (!AT_HOME) return nextOnTheShore(tales, c, me.x, me.z, state.party?.members.length ?? 1);
    // The first one of all is Alda, whoever happens to stand half a step nearer.
    if (vale && tales.done.size === 0 && tales.log.length === 0) return TALES['tale:welcome']!;
    const country = vale ? null : regionAt(me.x, me.z), page = vale || country ? openPage(tales, level, country) : null;
    // Nobody is sent to people whose work he could not take on. A page always has room.
    if (roomTaken(tales.log, level) >= MAX_ACTIVE_TALES) return page && fitsAlways(page, tales.log.length) ? page : null;
    const mineNow = mine.filter((x) => x.kind === 'tale' && !isLater(x));
    if (vale && (page || mineNow.length > 0)) return page;
    // Out there one is sent on at the first door already, half a kilometre. First what this town has to do, if all I have is a way to go; then the next page of the country's thread.
    const away = mineNow.every((x) => x.kind === 'tale' && isErrand(x.d) && farTo(x) > HERE_M * 2), here = !vale && away ? nextOffer(tales, level, c, country, me.x, me.z, HERE_M, !state.party) : null;
    // Whoever has the page stands in this very place: then nobody else comes before him. What he himself has beside it he says first.
    const pageHere = page && here?.giver !== page.giver && Math.hypot(trueX(PEOPLE[page.giver].x) - trueX(me.x), PEOPLE[page.giver].z - me.z) <= HERE_M;
    if (here || page || mineNow.length > 0) return pageHere ? page : here ?? page;
    return nextOffer(tales, level, c, country, me.x, me.z, Infinity, !state.party) ?? (vale ? (tales.done.has('tale:road') ? COACH : null) : nextOffer(tales, level, c, 'anywhere', me.x, me.z, Infinity, !state.party));
  };

  /** One for every country that has roads. Made when somebody wants to be led there. */
  const guides = new Map<string, Guide>(), straight: Lead = { x: 0, z: 0, away: 0 }; let last = performance.now(), asked = 0, turn = 0;
  /** In the second world: which places are theirs, for the arrow to lead round them. */
  let avoid: Avoid | null = null;
  const guide = (): Guide | null => {
    let g = guides.get(zone ?? ''); if (g || (zone !== 'continent' && zone !== 'briarvale')) return g ?? null;
    const ground = zone === 'continent' ? aldermarkGround(AT_HOME ? 0 : WILDER) : valeGround(); if (!AT_HOME && zone === 'continent') { avoid = createAvoid(ground); avoid.tell(state.front); }
    guides.set(zone, g = createGuide(ground)); return g;
  };

  const goalsOf = (x: Task): readonly Goal[] => (x.kind === 'tale' ? x.t.goals : [goalOf(x.q)]);
  /** Metres one walks to the nearest place it is about, by road and gate, as soon as that is known; until then as the crow flies. */
  const farTo = (x: Task): number => { const me = state.me, g = me ? nearestGoal(goalsOf(x), me.x, me.z) : null; return me && g ? Math.max(0, (guides.get(zone ?? '')?.far(`far:${x.id}`) ?? Math.hypot(g.x - me.x, g.z - me.z)) - g.r) : Infinity; };

  /** The country the choice was made for, and where I last stood in it. */
  let land: ReturnType<typeof regionAt> = null, lookedAt = 0; const stood = { x: 0, z: 0 };
  const underfoot = (): ReturnType<typeof regionAt> => { const me = state.me; if (!me || zone !== 'continent') return null; const r = regionAt(me.x, me.z); if (r === land) { stood.x = me.x; stood.z = me.z; } return r; };

  const settle = () => {
    quests = state.quests; tales = state.tales; zone = state.zone; level = state.me?.level ?? 1;
    if (state.me && zone === 'continent') { land = regionAt(state.me.x, state.me.z); stood.x = state.me.x; stood.z = state.me.z; } else land = null;
    const q = quests.log.map(questTask), t = tales.log.flatMap(taleTask), all = [...q, ...t], here = (x: Task): boolean => (x.kind === 'quest' ? 'frontier' : zoneOfTale(x.d)) === zone || (x.kind === 'tale' && (zone === 'continent' || zone === 'briarvale') && leavesHome(x.d, x.ready, state.classId ?? 'warrior'));
    const page = whoNext(all.filter(here)), was = tasks.find((x) => x.kind === 'tale' && x.asks);
    tasks = [...all.filter(here), ...(page ? [was && was.id === `next:${page.id}` ? was : pageTask(page)] : [])];
    elsewhere = zone === 'sandbox' ? [] : all.filter((x) => !here(x));
    // Whoever just took a task wants to be shown the way.
    const who = state.me?.name ?? '', can = tasks.filter((x) => !isLater(x)), near = (): string | null => nextAfter((can.length > 0 ? can : tasks).map((x) => ({ id: x.id, ready: x.ready, first: !AT_HOME && x.kind === 'tale' && !!x.d.page, leads: x.ready && x.kind === 'tale' && !x.asks && !!x.d.page && x.d.region !== null, goals: goalsOf(x), x })), state.me?.x ?? 0, state.me?.z ?? 0, (t) => farTo(t.x))?.id ?? null;
    // The next page can wait until what there is to do here has been done.
    const fresh = tasks.filter((x) => !known.has(x.id) && !(x.kind === 'tale' && x.asks)).at(-1), joined = who === pinsOf && performance.now() - since >= BASELINE_MS;
    // What comes in while one is still joining was in the log before: nobody has just been given it.
    // An errand is carried along until one passes there: it does not turn the arrow round in the middle of the way.
    // Nor does anything that is a long way off, as long as there is something to do right here.
    const first = (x: Task): string => (farTo(x) <= LONG_M ? x.id : can.filter((o) => o !== x && farTo(o) <= HOME_M).sort((o, u) => farTo(o) - farTo(u))[0]?.id ?? x.id);
    // And on the continent the page keeps the arrow, whatever else is taken on beside it: the one it goes to, or the one that came in with this.
    const story = can.find((x) => x.kind === 'tale' && !x.asks && x.d.page && x.d.region !== null && (x.id === id || !known.has(x.id)));
    if (fresh && begun && joined && story && story !== fresh) id = story.id; else if (fresh && begun) id = !joined || (fresh.kind === 'tale' && (fresh.d.page || isErrand(fresh.d) || isLater(fresh))) ? near() : first(fresh);
    for (const x of tasks) if (!known.has(x.id)) gaveUp.delete(x.id);
    // Just done, and whoever waits for it is a long way off: first what there is to do here, or one runs home and comes straight back up.
    // Without a line, or before I stand in the world, the log is empty because nobody tells me anything, not because there is nothing in it.
    const told = who !== '' && state.connected !== false;
    if (!told && pinsOf && id) wish = { who: pinsOf, id };
    if (told && wish) { if (wish.who !== who || joined) wish = null; else if (tasks.some((x) => x.id === wish!.id)) { id = wish.id; wish = null; } }
    const mine = tasks.find((x) => x.id === id);
    if (mine?.ready && followed?.id === mine.id && !followed.ready && farTo(mine) > HOME_M) { const other = tasks.find((x) => x.id === near()); if (other && farTo(other) < farTo(mine) / 2) id = other.id; }
    if (!mine) id = near();
    followed = tasks.find((x) => x.id === id) ?? null;
    // Whoever is next stands in no log, so nobody can have taken him down: after an update he is there again, whatever was pinned before.
    const asks = new Set<string>(tasks.filter((x) => x.kind === 'tale' && x.asks).map((x) => x.id)), ids = [...all.map((x) => x.id), ...asks];
    // So nothing is taken down now and nothing kept: what was pinned is read again as soon as I am back.
    if (!told) { pinsOf = ''; pinned = []; known = new Set(ids); begun = true; return; }
    if (who !== pinsOf) { pinsOf = who; saved = loadPins(store, who); pinned = []; known = new Set(); since = performance.now(); }
    // The log comes in pieces after joining, and none of that is new: it goes back to where it was.
    if (performance.now() - since < BASELINE_MS) pinned = settlePins(pinned, ids, ids.filter((x) => !known.has(x) && (asks.has(x) || (saved ? saved.includes(x) : pinned.length < MOST_TRACKED))), id).slice(0, MOST_TRACKED);
    else {
      const next = settlePins(pinned, ids, ids.filter((x) => !known.has(x)), id);
      if (next.join() !== pinned.join()) { pinned = next; savePins(store, who, pinned); }
    }
    known = new Set(ids);
    begun = true;
  };
  /** The log can have changed without its event having come round to me yet. */
  const fresh = () => { if (quests !== state.quests || tales !== state.tales || zone !== state.zone || (state.me && level !== state.me.level)) settle(); };
  settle();
  ui.on('local:quests', settle);
  ui.on('local:tales', settle);
  // Who has something for me hangs on how the war goes.
  ui.on('local:front', (ev) => { if (!ev.nodes) return; settle(); if (avoid?.tell(state.front)) guides.get('continent')?.forget(); });
  // Halls and trouble behind the lines hang on the boards as well.
  ui.on('local:halls', () => settle()); ui.on('local:trouble', () => settle());
  ui.on('local:zone', () => { prey.clear(); settle(); });

  /** Who the arrow points at, per task. Up close it stays on them until they are down, or it would swing about in every camp. */
  const prey = new Map<string, { id: number; at: number }>();
  const near: Goal = { x: 0, z: 0, r: PREY_M };

  const questWants = (q: WireQuest, e: ClientEntity): boolean => { const o = q.def.objective; return o.t === 'kill' && q.status === 'active' && (o.enemy === null || e.def === o.enemy) && nodeAt(e.x, e.z) === q.def.node; };
  const counts = (task: Task, e: ClientEntity | undefined): e is ClientEntity => {
    if (!e) return false;
    if (e.kind === 'object') return task.things.has(e.def) && e.meta.use === 'work';
    if (!e.hostile || e.state === 'dead') return false;
    return task.kind === 'quest' ? questWants(task.q, e) : (task.foes.has(e.def) && isMeant(task.d, e.def as EnemyId, e.level)) || (task.hides?.has(hideOf(ENEMIES[e.def as EnemyId], e.level, AT_HOME ? null : regionAt(e.x, e.z))?.id ?? '') ?? false);
  };
  /** F asks a stone only from close by (game/interaction.ts). */
  const STONE_M = 2.4, stone: Goal = { x: 0, z: 0, r: STONE_M };
  const way = (g: Goal): ReturnType<typeof byStone> => { const me = state.me; return me && !me.sheet && zone === 'continent' && Number.isFinite(g.r) ? byStone(me, g, (id) => state.ways.has(id)) : null; };
  const aim = (task: Task): Goal => { const g = goalFrom(state.me ?? NOWHERE, goalNow(task)), w = way(g); if (!w) return g; const at = waystoneAt(w.from); stone.x = at.x; stone.z = at.z; return stone; };
  const goalNow = (task: Task): Goal => {
    const me = state.me, goal = task.kind === 'quest' ? goalOf(task.q) : nearestGoal(task.t.goals, me?.x ?? 0, me?.z ?? 0) ?? NOWHERE;
    if (task.ready || !me) return goal;
    // In the frontier only the raiders of one place count. What a tale is after counts wherever I meet it.
    if (task.kind === 'quest' && (task.q.def.objective.t !== 'kill' || Math.hypot(goal.x - me.x, goal.z - me.z) > goal.r)) return goal;
    const was = prey.get(task.id), now = performance.now();
    let best = was && state.entities.get(was.id);
    if (!was || !counts(task, best) || (now - was.at > LOOK_MS && Math.hypot(best.x - me.x, best.z - me.z) > SURE_M)) {
      best = undefined;
      let bd = Infinity;
      const there = !(Math.hypot(goal.x - me.x, goal.z - me.z) > goal.r), most = Math.min(me.level + TOO_STRONG, there || task.kind === 'quest' ? Infinity : Math.max(me.level, task.d.level) + HARDER);
      for (const e of state.entities.values()) { if (!counts(task, e) || (e.hostile && e.level >= most)) continue; const d = e.hostile ? preyDistance(e, me, state.entities.values()) : Math.hypot(e.x - me.x, e.z - me.z); if (d < bd) { bd = d; best = e; } }
      if (best) prey.set(task.id, { id: best.id, at: now });
    }
    if (!best) { prey.delete(task.id); return goal; }
    near.x = best.x; near.z = best.z; near.r = best.hostile ? PREY_M : THING_M;
    return near;
  };

  /** Metres from the mouth of the cave on to whoever is meant, by road if that is known. Nothing for what lies down here itself. */
  const beyond = (task: Task, mouth: Goal): number => { const g = goalNow(task), sheet = state.me?.sheet ?? 0; return (g.under ?? 0) === sheet || !Number.isFinite(g.r) ? 0 : guides.get(zone ?? '')?.far(`far:${task.id}`) ?? Math.hypot(g.x - mouth.x, g.z - mouth.z); };
  const lead = (task: Task): Lead => {
    const l = leadOn(task), me = state.me, g = !AT_HOME && me && !me.sheet && me.mode !== FLYING ? byGate(state.front?.nodes, me, aim(task), l) : null; if (!g || !me) return l;
    gated.x = g.x; gated.z = g.z; gated.away = Math.max(l.away, Math.hypot(g.x - me.x, g.z - me.z)); return gated;
  };
  const gated: Lead = { x: 0, z: 0, away: 0 };
  const leadOn = (task: Task): Lead => {
    const g = aim(task), me = state.me, by = me && Number.isFinite(g.r) && g !== near && me.mode !== FLYING ? guide() : null, below = me?.sheet ? leadBelow(me, g) : null; if (below) { below.away += beyond(task, g); return below; } if (by && !me?.sheet) return by.lead(task.id, me!, me!.level, g, performance.now());
    straight.x = g.x; straight.z = g.z; straight.away = me ? Math.hypot(g.x - me.x, g.z - me.z) : 0; return straight;
  };

  return {
    lead,
    update() {
      const now = performance.now(), me = state.me;
      // How far it is to everything I have in hand, one after the other, so that whoever has to choose knows it.
      if (me && now >= asked && tasks.length > 0 && me.mode !== FLYING) { asked = now + ASK_MS; const x = tasks[turn++ % tasks.length]!, g = nearestGoal(goalsOf(x), me.x, me.z); if (g && Number.isFinite(g.r)) guide()?.lead(`far:${x.id}`, me, me.level, g, now, true); }
      // Whoever is next is somebody of the country I stand in: over the border, by foot or by coach, it is somebody else.
      if (me && now - lookedAt >= UNDERFOOT_MS) { lookedAt = now; if (underfoot() !== land && Math.hypot(me.x - stood.x, me.z - stood.z) > OVER_M) settle(); }
      const ms = Math.min(WORK_MS[1], Math.max(WORK_MS[0], (now - last) * WORK_SHARE)); last = now; guides.get(zone ?? '')?.work(ms, now);
    },
    way: (task) => guides.get(zone ?? '')?.way(task.id) ?? null,
    past(task) { const w = avoid && zone === 'continent' && !state.me?.sheet && state.me?.mode !== FLYING ? guides.get(zone)?.way(task.id) : null; return w ? avoid!.past(w.line, w.at) : null; },
    get tasks() { fresh(); return tasks; },
    get elsewhere() { fresh(); return elsewhere; },
    get followed() { fresh(); return followed; },
    get quest() { fresh(); return followed?.kind === 'quest' ? followed.q : null; },
    aim,
    at(task) {
      if (task.kind !== 'tale' || task.ready) return undefined;
      const g = goalNow(task) as Goal & { g?: number }, who = g === near ? state.entities.get(prey.get(task.id)?.id ?? -1) : undefined;
      return who ? goalAbout(task.t, task.d, who.def) : g.g;
    },
    by: (task) => way(goalFrom(state.me ?? NOWHERE, goalNow(task)))?.to ?? null,
    wants(e) { for (let i = 0; i < tasks.length; i++) if (counts(tasks[i]!, e)) return true; return false; },
    get pinned() { fresh(); return pinned; },
    pin(which, on) { pinned = on ? pin(pinned, which, id) : unpin(pinned, which); if (pinsOf) savePins(store, pinsOf, pinned); },
    // Whatever the arrow follows belongs in the corner as well.
    follow(next) { id = next; followed = tasks.find((x) => x.id === id) ?? followed; if (followed?.id === next && !pinned.includes(next)) { pinned = pin(pinned, next, next); if (pinsOf) savePins(store, pinsOf, pinned); } },
    giveUp(which) { gaveUp.add(which); ui.g.intents.quest('abandon', which); },
    gaveUp,
  };
}

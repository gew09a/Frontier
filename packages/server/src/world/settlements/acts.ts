import { coinText, type CivicAct } from '@frontier/shared';
import {
  aThing,
  BUILDINGS, CHARTER_COST, CHARTER_POINTS, COPPER_PER_POINT, HELPER_STANDING, MOST_GIVEN_POINTS, MOST_HELPERS, MOST_TREASURY, SALVAGE, STAGE_DEFS, TOP_TAX, TRACKS, canBuild, canClaim, canFound, canStudy, fitBuildings, incomeOf, sayOf, studyCost, tidyTownName, townNameProblem, upkeepOf,
  DAY_MS, type SettlementState,
} from '@frontier/shared/settlements';
import type { PlayerEntity } from '../../sim/entities.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { bless, ride, standsAt } from './counter.ts';
import { closeBook, openBook } from './book.ts';
import { charterByHold } from '@frontier/shared';
import { ownerIn } from '../war/war.ts';
import { heldByRegion } from './regions.ts';
import { addTown, clockOf, folkOf, forceStage, idOf, note, setFolk, takenNames, tellThere, touch, townHere, unseat } from './towns.ts';
import type { Town, Towns } from './types.ts';
import { dropTask, handIn, takeTask } from './work.ts';

/** What players do with settlements. Every rule is asked here again, whatever the window has shown. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const say = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'info' }); };

/** Takes coins out of somebody's purse; what they buy is stored in the same transaction. */
function pay(w: Towns, p: PlayerEntity, coins: number): boolean {
  if (p.inv.coins < coins) { refuse(p, `That costs ${coinText(coins)}. You have ${coinText(p.inv.coins)}.`); return false; }
  if (coins > 0) { p.inv = changePurse(p.inv, -coins); sendInventory(p); }
  if (p.characterId !== null) w.linked.add(p.characterId);
  return true;
}
/** Which place this character runs, if any. */
export const runsWhich = (w: Towns, id: string): Town | null => { for (const t of w.all.values()) if (t.s.steward?.id === id) return t; return null; };

export function civic(zone: Zone, p: PlayerEntity, act: CivicAct): void {
  const w = zone.towns;
  if (!w) return refuse(p, 'There is nothing like that around here.');
  switch (act.k) {
    case 'look': { const t = w.all.get(act.id); if (t && t.s.stage > 0) openBook(w, p, t, null, 'town'); return; }
    case 'shut': return closeBook(w, p);
    case 'found': return found(w, p, act.name);
    case 'home': return home(w, p, act.id);
    case 'task': {
      if (act.do === 'drop') return dropTask(w, p, act.task);
      const t = standsAt(zone, w, p, 'board');
      if (!t) return refuse(p, 'You have to stand at the notice board.');
      if (act.do === 'take') takeTask(w, p, t, act.task); else handIn(zone, w, p, t, act.task);
      return;
    }
    case 'bless': return bless(zone, w, p);
    case 'ride': return ride(zone, w, p, act.to);
    default: return govern(w, p, act);
  }
}

function found(w: Towns, p: PlayerEntity, wanted: string): void {
  if (p.state === 'dead' || p.self.combat) return refuse(p, 'Not now.');
  const { x, z } = p.move, name = tidyTownName(wanted), problem = townNameProblem(name, takenNames(w));
  if (problem) return refuse(p, problem);
  const ground = canFound(x, z, [...w.all.values()].map((t) => t.s));
  if (!ground.ok) return refuse(p, ground.text);
  const held = heldByRegion(x, z) ?? (w.zone.war ? charterByHold(x, z, ownerIn(w.zone.war)) : null);
  if (held) return refuse(p, held);
  if (!pay(w, p, CHARTER_COST)) return;
  const t = addTown(w, { x, z, yaw: p.move.yaw, name, founder: { id: idOf(p), name: p.name } });
  t.s.xp = CHARTER_POINTS;
  t.deeds.set(idOf(p), { town: t.s.id, characterId: idOf(p), name: p.name, total: 30, day: Math.floor(clockOf(w) / DAY_MS), today: 0 });
  w.dirtyDeeds.set(`${t.s.id}|${idOf(p)}`, t.deeds.get(idOf(p))!);
  forceStage(w, t, 2);
  t.s.xp = CHARTER_POINTS;
  note(w, t, `${p.name} planted a charter here.`);
  w.cry(`${p.name} has founded ${name}.`);
  touch(w, t, p.characterId);
}

/** One home for everybody: there they wake up, and there they sleep best. */
function home(w: Towns, p: PlayerEntity, id: string | null): void {
  const f = folkOf(w, p);
  if (id === null) { if (f.home !== null) { setFolk(w, { ...f, home: null }); say(p, 'You live nowhere in particular now.'); } return; }
  const t = w.all.get(id);
  if (!t || t.s.stage < 3) return refuse(p, 'Nobody can live there yet.');
  if (townHere(w, p.move.x, p.move.z)?.s.id !== id) return refuse(p, 'You have to be there to move in.');
  if (f.home === id) return;
  setFolk(w, { ...f, home: id });
  say(p, `${t.s.name} is your home now. You will wake up here.`);
}

type Governing = Exclude<CivicAct, { k: 'look' | 'shut' | 'found' | 'home' | 'task' | 'bless' | 'ride' }>;
function govern(w: Towns, p: PlayerEntity, act: Governing): void {
  const t = w.all.get(act.id), me = idOf(p);
  if (!t || t.s.stage === 0) return refuse(p, 'There is no such place.');
  const { s } = t, mine = sayOf(s, me);
  if (act.k === 'claim') return claim(w, p, t);
  if (act.k === 'give') return give(w, p, t, act.coins);
  if (mine === null) return refuse(p, `You have no say in ${s.name}.`);
  // Helpers keep things going; what cannot be undone is for the one whose name is on the door.
  const steward = mine === 'steward', only = (): void => refuse(p, 'That is for the steward to decide.');
  switch (act.k) {
    case 'leave': {
      if (steward) return unseat(w, t, `${p.name} has given up the keys of ${s.name}. It runs itself again.`);
      s.helpers = s.helpers.filter((h) => h.id !== me);
      return touch(w, t);
    }
    case 'rename': {
      if (!steward) return only();
      const name = tidyTownName(act.name), problem = townNameProblem(name, takenNames(w, s.id)), old = s.name;
      if (problem) return refuse(p, problem);
      if (name === old) return;
      s.name = name;
      note(w, t, `${old} is called ${name} now.`);
      w.cry(`${old} is called ${name} from today on.`);
      return touch(w, t);
    }
    case 'tax': if (act.pct > TOP_TAX) return refuse(p, `More than ${TOP_TAX} in a hundred, and they come with pitchforks.`); s.tax = act.pct; return touch(w, t);
    case 'build': {
      const r = canBuild(s, act.kind, act.lot);
      if (!r.ok) return refuse(p, r.text);
      const def = BUILDINGS[act.kind], whole = def.minutes * 60_000;
      s.treasury -= def.cost;
      s.works = [...s.works, { kind: def.id, lot: r.lot!, left: whole, whole }];
      note(w, t, `${p.name} has ordered ${aThing(def.name)}.`);
      return touch(w, t);
    }
    case 'mend': {
      const b = s.built.find((q) => q.kind === act.kind), def = BUILDINGS[act.kind], cost = Math.round(def.cost * 0.25), whole = def.minutes * 15_000;
      if (!b?.harmed) return refuse(p, 'There is nothing to mend.');
      if (s.works.some((q) => q.kind === act.kind)) return;
      if (s.treasury < cost) return refuse(p, 'The treasury cannot pay for that.');
      s.treasury -= cost;
      s.works = [...s.works, { kind: b.kind, lot: b.lot, left: whole, whole }];
      return touch(w, t);
    }
    case 'raze': {
      if (!steward) return only();
      const under = s.works.find((q) => q.kind === act.kind), def = BUILDINGS[act.kind];
      if (under) { s.works = s.works.filter((q) => q !== under); s.treasury = Math.min(MOST_TREASURY, s.treasury + (s.built.some((b) => b.kind === act.kind) ? 0 : def.cost)); return touch(w, t); }
      if (!s.built.some((b) => b.kind === act.kind)) return;
      if (s.built.some((b) => BUILDINGS[b.kind].needs === act.kind)) return refuse(p, 'Something else stands on it, so to speak.');
      s.built = s.built.filter((b) => b.kind !== act.kind);
      s.treasury = Math.min(MOST_TREASURY, s.treasury + Math.floor(def.cost * SALVAGE));
      note(w, t, `${p.name} had the ${def.name.toLowerCase()} torn down.`);
      return touch(w, t);
    }
    case 'study': {
      const r = canStudy(s, act.track);
      if (!r.ok) return refuse(p, r.text);
      const whole = studyCost((s.policy[act.track] ?? 0) + 1).minutes * 60_000;
      s.treasury -= r.cost!;
      s.study = { track: act.track, left: whole, whole };
      note(w, t, `The town is making a name for itself in ${TRACKS[act.track].name.toLowerCase()}.`);
      return touch(w, t);
    }
    case 'forget': {
      if (!steward) return only();
      const step = s.policy[act.track] ?? 0;
      if (step === 0) return;
      s.policy = { ...s.policy, [act.track]: step - 1 };
      return touch(w, t);
    }
    case 'helper': return helper(w, p, t, act.name, act.on, steward);
  }
}

function claim(w: Towns, p: PlayerEntity, t: Town): void {
  const { s } = t, id = idOf(p), runs = runsWhich(w, id), r = canClaim(s, { id, standing: t.deeds.get(id)?.total ?? 0, coins: p.inv.coins, runs: runs?.s.name ?? null }, clockOf(w));
  if (!r.ok) return refuse(p, r.text);
  if (townHere(w, p.move.x, p.move.z, 40) !== t) return refuse(p, 'Come and say it to their faces.');
  if (!pay(w, p, r.cost)) return;
  takeOver(w, t, p, r.cost);
}
/** The price goes into the treasury, less what the scribes keep: a steward does not begin with nothing. */
export function takeOver(w: Towns, t: Town, p: PlayerEntity, cost: number): void {
  const { s } = t, now = clockOf(w);
  s.steward = { id: idOf(p), name: p.name, since: now, seenAt: now };
  s.treasury += Math.max(Math.floor(cost * 0.7), upkeepOf(s) * 3 - Math.max(0, incomeOf(s)), BUILDINGS.inn.cost);
  s.owed = 0;
  fitBuildings(s);
  note(w, t, `${p.name} runs ${s.name} now.`);
  w.cry(`${p.name} is steward of ${s.name} from today on.`);
  tellThere(w, t, `${p.name} is steward of ${s.name} from today on.`);
  touch(w, t, p.characterId);
}

function give(w: Towns, p: PlayerEntity, t: Town, coins: number): void {
  const { s } = t, id = idOf(p), day = Math.floor(clockOf(w) / DAY_MS);
  if (!s.steward) return refuse(p, 'There is no treasury. Somebody has to run the place first.');
  if (s.treasury + coins > MOST_TREASURY) return refuse(p, 'The chest is full.');
  if (!pay(w, p, coins)) return;
  s.treasury += coins;
  // A gift is worth something, but nobody buys a good name in an afternoon.
  const deed = t.deeds.get(id) ?? { town: s.id, characterId: id, name: p.name, total: 0, day, today: 0 }, worth = Math.min(MOST_GIVEN_POINTS, coins / COPPER_PER_POINT);
  if (deed.day !== day) { deed.day = day; deed.today = 0; }
  const left = Math.max(0, MOST_GIVEN_POINTS - deed.today), points = Math.min(left, worth);
  deed.today += points; deed.total += points;
  t.deeds.set(id, deed);
  w.dirtyDeeds.set(`${s.id}|${id}`, deed);
  if (coins >= STAGE_DEFS[s.stage]!.upkeep) note(w, t, `${p.name} gave ${coinText(coins)}.`);
  say(p, `${s.name} thanks you.`);
  touch(w, t, p.characterId);
}

function helper(w: Towns, p: PlayerEntity, t: Town, name: string, on: boolean, steward: boolean): void {
  const { s } = t, want = name.toLowerCase();
  if (!steward) return refuse(p, 'That is for the steward to decide.');
  if (!on) { s.helpers = s.helpers.filter((h) => h.name.toLowerCase() !== want); return touch(w, t); }
  if (s.helpers.length >= MOST_HELPERS) return refuse(p, `Two helpers. With three, nobody does anything.`);
  const d = [...t.deeds.values()].find((q) => q.name.toLowerCase() === want);
  if (!d || d.total < HELPER_STANDING) return refuse(p, `${name} has not done enough around here for people to listen.`);
  if (d.characterId === s.steward!.id || s.helpers.some((h) => h.id === d.characterId)) return;
  s.helpers = [...s.helpers, { id: d.characterId, name: d.name }];
  note(w, t, `${d.name} helps to run the place now.`);
  touch(w, t);
}
export type { SettlementState };

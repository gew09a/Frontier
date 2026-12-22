import { xpToNext } from '@frontier/shared';
import { AGAIN_MS, MOST_TASKS, SPOT_M, awayFrom, boardOf, payFactor, type Seat, type TaskProgress, type TownTask } from '@frontier/shared/settlements';
import type { WireTask } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { grantXp } from '../../sim/combat/progression.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { clockOf, folkOf, giveActivity, note, setFolk, townAt } from './towns.ts';
import type { FolkRecord, Town, Towns } from './types.ts';

/** Work from the notice boards: taken, done and paid for. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
/** Experience for one errand: a fair part of a level, a little less than a tale of the same length. */
const xpFor = (t: TownTask, level: number): number => Math.round(xpToNext(Math.min(level, t.level + 3)) * 0.045 * (level > t.level + 6 ? 0.25 : 1));

const boards = new WeakMap<Towns, Map<string, { key: string; list: readonly TownTask[] }>>();
/** What hangs on the board of a place at this hour. */
export function boardAt(w: Towns, t: Town): readonly TownTask[] {
  let all = boards.get(w);
  if (!all) boards.set(w, all = new Map());
  const others = [...w.all.values()].filter((o) => o !== t && o.s.stage >= 2), key = `${Math.floor(clockOf(w) / 14_400_000)}|${t.s.stage}|${t.s.built.map((b) => `${b.kind}${b.shut ? '-' : ''}`).join()}|${others.map((o) => o.s.id).join()}`, old = all.get(t.s.id);
  if (old?.key === key) return old.list;
  const me: Seat = w.seats.get(t.s.id)!, list = boardOf(t.s, clockOf(w), others.map((o) => ({ id: o.s.id, name: o.s.name, x: o.s.x, z: o.s.z, away: awayFrom(me, o.s) })));
  all.set(t.s.id, { key, list });
  return list;
}

const placeOf = (w: Towns, id: string): Town | undefined => w.all.get(id);
export function wireTask(w: Towns, p: PlayerEntity, f: FolkRecord, q: TownTask): WireTask {
  const mine = f.tasks.find((a) => a.task.id === q.id), town = placeOf(w, q.town), pay = Math.round(q.pay * (town ? payFactor(town.s, q.kind) : 1)), base = { task: q, pay, xp: xpFor(q, p.level) };
  if (mine) return { ...base, have: mine.have, state: mine.have >= q.need ? 'ready' : 'active' };
  const again = (f.done[q.id] ?? -Infinity) + AGAIN_MS - clockOf(w);
  return again > 0 ? { ...base, have: 0, state: 'again', wait: Math.ceil(again / 1000) } : { ...base, have: 0, state: 'open' };
}
export const workLog = (w: Towns, p: PlayerEntity): WireTask[] => { const f = folkOf(w, p); return f.tasks.map((a) => wireTask(w, p, f, a.task)); };
export const tellWork = (w: Towns, p: PlayerEntity): void => { p.outbox.push({ t: 'townwork', log: workLog(w, p) }); };

export function takeTask(w: Towns, p: PlayerEntity, t: Town, id: string): void {
  const q = boardAt(w, t).find((a) => a.id === id), f = folkOf(w, p);
  if (!q) return refuse(p, 'Somebody has taken that notice down.');
  if (f.tasks.some((a) => a.task.id === id)) return;
  if (f.tasks.length >= MOST_TASKS) return refuse(p, `Nobody does more than ${MOST_TASKS} things at once, whatever they say.`);
  if ((f.done[id] ?? -Infinity) + AGAIN_MS > clockOf(w)) return refuse(p, 'You have only just done that.');
  setFolk(w, { ...f, tasks: [...f.tasks, { task: q, have: 0 }] });
  tellWork(w, p);
}
export function dropTask(w: Towns, p: PlayerEntity, id: string): void {
  const f = folkOf(w, p);
  if (!f.tasks.some((a) => a.task.id === id)) return;
  setFolk(w, { ...f, tasks: f.tasks.filter((a) => a.task.id !== id) });
  tellWork(w, p);
}
/** At the board it came from, or, for whatever was carried, where it was wanted. */
export function handIn(zone: Zone, w: Towns, p: PlayerEntity, here: Town, id: string): void {
  const f = folkOf(w, p), a = f.tasks.find((q) => q.task.id === id);
  if (!a) return refuse(p, 'You have not taken that on.');
  const { task } = a, giver = placeOf(w, task.town), there = task.kind === 'deliver' ? task.to === here.s.id : task.town === here.s.id;
  if (!there) return refuse(p, task.kind === 'deliver' ? 'That goes somewhere else.' : 'Tell them about it where you took it on.');
  if (task.kind !== 'deliver' && a.have < task.need) return refuse(p, 'It is not done yet.');
  const { pay, xp } = wireTask(w, p, f, task), now = clockOf(w);
  p.inv = changePurse(p.inv, pay);
  sendInventory(p);
  emitAt(zone, { e: 'loot', items: [], coins: pay, from: 'quest' }, p.move.x, p.move.z, p.id);
  grantXp(zone, p, xp, 'quest');
  setFolk(w, { ...f, tasks: f.tasks.filter((q) => q !== a), done: { ...Object.fromEntries(Object.entries(f.done).filter(([, at]) => at + AGAIN_MS > now)), [id]: now } });
  // Coin, and what the town makes of it, belong together.
  if (p.characterId !== null) w.linked.add(p.characterId);
  w.saveSoon = true;
  // Both ends of a road profit from what is carried on it.
  giveActivity(w, p, giver ?? null, task.kind === 'deliver' ? 10 : 18);
  if (task.kind === 'deliver') { giveActivity(w, p, here, 8); if (giver) note(w, here, `${p.name} brought something from ${giver.s.name}.`); }
  tellWork(w, p);
}

function progress(w: Towns, p: PlayerEntity, change: (a: TaskProgress) => number): void {
  const f = folkOf(w, p);
  let any = false;
  const tasks = f.tasks.map((a) => { const have = Math.min(a.task.need, change(a)); if (have === a.have) return a; any = true; return { ...a, have }; });
  if (!any) return;
  setFolk(w, { ...f, tasks });
  tellWork(w, p);
}
/** Anything hostile in the country of the place counts, unless it is far beneath whoever killed it. */
export function creditWork(zone: Zone, p: PlayerEntity, e: EnemyEntity): void {
  const w = zone.towns;
  if (!w || folkOf(w, p).tasks.length === 0) return;
  const where = townAt(w, e.move.x, e.move.z)?.s.id, big = e.def.rank !== 'normal';
  progress(w, p, (a) => (a.have < a.task.need && a.task.town === where && p.level - e.level <= 9 && (a.task.kind === 'cull' || (a.task.kind === 'hunt' && big)) ? a.have + 1 : a.have));
}
/** Zone system, twice a second: whoever is scouting or on patrol has got somewhere. */
export function runScouts(zone: Zone): void {
  const w = zone.towns;
  if (!w || zone.tick % 10 !== 5) return;
  for (const p of zone.players.values()) {
    if (p.state === 'dead' || w.folk.get(p.characterId ?? `~${p.id}`)?.tasks.length === 0) continue;
    progress(w, p, (a) => { const s = a.task.kind === 'scout' || a.task.kind === 'patrol' ? a.task.spots[a.have] : undefined; return s && Math.hypot(p.move.x - s.x, p.move.z - s.z) < SPOT_M ? a.have + 1 : a.have; });
  }
}

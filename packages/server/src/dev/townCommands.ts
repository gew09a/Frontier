import { regionAt, type CivicDevCommand } from '@frontier/shared';
import { DAY_MS, STAGES, TOP_STAGE, awayFrom, nameFor, sayOf, stageDef, type Stage } from '@frontier/shared/settlements';
import type { PlayerEntity } from '../sim/entities.ts';
import { movePlayer, type World } from '../sim/world.ts';
import { takeOver } from '../world/settlements/acts.ts';
import { wakeOf } from '../world/settlements/counter.ts';
import { raiseNow } from '../world/settlements/raise.ts';
import { startRaid } from '../world/settlements/raid.ts';
import { addTown, advance, clockOf, describe, forceStage, giveActivity, idOf, passTime, takenNames, touch, townAt, townHere, vanish } from '../world/settlements/towns.ts';
import type { Town, Towns } from '../world/settlements/types.ts';

/** `/town …`: settlements without the weeks it takes. The caller has checked that dev commands are enabled. */

type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text });

/** The one that is meant: by name, or where one stands, or the nearest. */
function whichTown(w: Towns, p: PlayerEntity, id: string | undefined): Town | null {
  if (id !== undefined) { const want = id.toLowerCase().replace(/[_-]/g, ' '); return w.all.get(id) ?? [...w.all.values()].find((t) => t.s.name.toLowerCase() === want) ?? [...w.all.values()].find((t) => t.s.name.toLowerCase().startsWith(want)) ?? null; }
  const { x, z } = p.move, here = townHere(w, x, z, 60) ?? townAt(w, x, z);
  if (here) return here;
  let best: Town | null = null, d = Infinity;
  for (const t of w.all.values()) { const q = Math.hypot(t.s.x - x, t.s.z - z); if (q < d) { d = q; best = t; } }
  return best;
}

export function runTownCommand(world: World, p: PlayerEntity, cmd: CivicDevCommand): Answer {
  const zone = world.zones.get('continent'), w = zone?.towns;
  if (!zone || !w) return no('There is no continent on this server.');
  const { do: what, n } = cmd;
  if (what === 'found') {
    if (p.zoneId !== 'continent') return no('Go to the continent first.');
    const { x, z } = p.move, name = nameFor(`dev${w.all.size}`, regionAt(x, z) ?? 'hollowdown', takenNames(w)), t = addTown(w, { x, z, yaw: p.move.yaw, name, founder: { id: idOf(p), name: p.name } });
    forceStage(w, t, stageOf(n ?? 2));
    raiseNow(w, t);
    return { ok: true, text: `Founded ${describe(t)}` };
  }
  const t = whichTown(w, p, cmd.id);
  if (!t) return no('There is no such place.');
  switch (what) {
    case 'goto': {
      if (t.s.stage > 0) raiseNow(w, t);
      movePlayer(world, p, 'continent', t.s.stage > 0 ? { ...wakeOf(t), yaw: Math.PI } : { x: t.s.x, z: t.s.z, yaw: t.s.yaw });
      break;
    }
    case 'stage': forceStage(w, t, stageOf(n ?? t.s.stage + 1)); if (p.zoneId === 'continent') raiseNow(w, t); break;
    case 'activity': giveActivity(w, p, t, n ?? 100); break;
    case 'standing': giveStanding(w, p, t, n ?? 500); break;
    case 'treasury': t.s.treasury = Math.max(0, t.s.treasury + (n ?? 100_000)); touch(w, t); break;
    case 'days': passTime(w, t, Math.max(0, Math.min(400, n ?? 1))); break;
    case 'finish': advance(w, t, 1e9); break;
    case 'claim': {
      if (t.s.stage < 3) return no(`${t.s.name} is ${stageDef(t.s.stage).a}. It takes a hamlet.`);
      if (sayOf(t.s, idOf(p)) === 'steward') break;
      giveStanding(w, p, t, 500);
      takeOver(w, t, p, stageDef(t.s.stage).claim);
      break;
    }
    case 'raid': { if (t.s.stage > 0) raiseNow(w, t); const why = startRaid(w, t); if (why) return no(why); break; }
    case 'remove': vanish(w, t); if (p.zoneId === 'continent' && w.all.has(t.s.id)) raiseNow(w, t); return { ok: true, text: `${t.s.name} is gone.` };
  }
  const me = w.seats.get(t.s.id);
  return { ok: true, text: `${describe(t)}${t.s.steward ? `, treasury ${Math.floor(t.s.treasury)}` : ''}${me ? `, ${Math.round(awayFrom(me, { id: '', x: p.move.x, z: p.move.z }))} m away` : ''}` };
}
const stageOf = (n: number): Stage => STAGES[Math.max(0, Math.min(TOP_STAGE, Math.round(n)))]!;

function giveStanding(w: Towns, p: PlayerEntity, t: Town, n: number): void {
  const id = idOf(p), day = Math.floor(clockOf(w) / DAY_MS), d = t.deeds.get(id) ?? { town: t.s.id, characterId: id, name: p.name, total: 0, day, today: 0 };
  d.total = Math.max(0, d.total + n);
  t.deeds.set(id, d);
  w.dirtyDeeds.set(`${t.s.id}|${id}`, d);
  touch(w, t);
}

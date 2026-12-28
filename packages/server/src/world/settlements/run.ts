import type { ServerMsg } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { addLife } from '../../sim/regions.ts';
import type { Zone } from '../../sim/zone.ts';
import type { LivingWorld } from '../living.ts';
import { onActivity } from '../realm/activity.ts';
import type { WorldSnapshot, WorldStore } from '../types.ts';
import { runReaders, tellTowns } from './book.ts';
import { townLife } from './people.ts';
import { raiseTowns } from './raise.ts';
import { runRaids } from './raid.ts';
import { DAY_MS } from '@frontier/shared/settlements';
import { checkStewards, countDeed, createTowns, onExplored, passTime, saveTowns } from './towns.ts';
import type { Towns } from './types.ts';

/** Settlements as a system of the continent: time, walls, news and saving, in this order, at the end of every tick. */

const STEP_MS = 1000, TELL_MS = 1000, SAVE_MS = 5000;

export function settleTowns(zone: Zone, o: { store?: WorldStore | undefined; snapshot?: WorldSnapshot | null | undefined; living: LivingWorld | null; raids: boolean; /** All zones of the server. */ zones?: () => Iterable<Zone> }): Towns {
  const { living, store } = o, snapshot = o.snapshot;
  // Without the frontier there is nobody who sends news to everybody: then those on the continent have to do.
  const tell = (msg: ServerMsg): void => { if (living) living.announcements.push(msg); else for (const p of zone.players.values()) p.outbox.push(msg); };
  const w = createTowns(zone, {
    snapshot: snapshot?.settlements ? { ...snapshot.settlements, clockMs: snapshot.clockMs } : null, clock: living ? () => living.clockMs : null, raids: o.raids, everybody: o.zones ? () => everybodyIn(o.zones!()) : null,
    log: (line) => console.log(`[server] ${line}`),
    ...(store?.saveTowns ? { save: (change, characters) => store.saveTowns!(change, characters) } : {}),
    // A line for everybody. What it looks like for those who are there, their own client knows from the news about the place.
    cry: (text) => tell({ t: 'chat', from: 'Town Crier', text, ch: 'crier' }),
  });
  addLife(zone, townLife(w));
  onActivity((a) => { if (a.zone === zone) countDeed(zone, a.player, a.repeated ? 'task' : 'quest', a); });
  return w;
}

function* everybodyIn(zones: Iterable<Zone>): Iterable<PlayerEntity> { for (const z of zones) yield* z.players.values(); }

/** Player → the tick in which they were last seen here. Whoever was somewhere else in between has missed things, and is told everything. */
const here = new WeakMap<PlayerEntity, number>();
/** A new connection knows nothing. */
export const forgetTowns = (p: PlayerEntity): void => { here.delete(p); };

/** Zone system. */
export function runTowns(zone: Zone): void {
  const w = zone.towns;
  if (!w) return;
  const dt = zone.now - w.lastAt;
  w.lastAt = zone.now;
  w.clockMs += dt;
  for (const p of zone.players.values()) {
    if (here.get(p) !== zone.tick - 1) tellTowns(w, p);
    here.set(p, zone.tick);
  }
  if (zone.now >= w.stepAt) {
    const days = Math.min(60_000, w.stepAt === 0 ? 0 : zone.now - w.stepAt + STEP_MS) / DAY_MS;
    w.stepAt = zone.now + STEP_MS;
    for (const t of [...w.all.values()]) passTime(w, t, days);
    checkStewards(w, new Set([...(w.everybody?.() ?? zone.players.values())].flatMap((p) => p.characterId ?? [])));
    onExplored(w);
    runReaders(w);
    w.tellSoon ||= w.dirty.size > 0;
  }
  runRaids(w);
  raiseTowns(w);
  if (w.tellSoon && zone.now >= w.tellAt) { w.tellAt = zone.now + TELL_MS; w.tellSoon = false; tellTowns(w); }
  if (w.saveSoon || zone.now >= w.saveAt) { w.saveAt = zone.now + SAVE_MS; saveTowns(w); }
}

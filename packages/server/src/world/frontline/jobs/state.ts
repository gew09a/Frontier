import type { HoldJob, JobDef, WalkJob } from '@frontier/shared/frontline';
import { CELL_M } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { stir, type CellFigure, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { advance, findTale, openGoals } from '../../vale/tales.ts';
import type { Soldier } from '../war/state.ts';

/** The jobs of the land while the server runs (shared/src/frontline/jobs): what is open, burnt or lit, who is on the road, who stands by what. Nothing of it is saved: what somebody has done stands in his log. */

/** What an entity is there for. `n`: which of them. */
export type Part = { readonly job: JobDef; readonly n: number; readonly what: 'thing' | 'captive' | 'walker' | 'company' };
const parts = new WeakMap<NpcEntity, Part>();
export const partOf = (e: NpcEntity): Part | undefined => parts.get(e);
export const givePart = (e: NpcEntity, p: Part): NpcEntity => { parts.set(e, p); return e; };

/** Something that stands somewhere, as long as `there` says so; it comes to life with its cell. */
export interface Row { readonly key: string; readonly x: number; readonly z: number; there(zone: Zone): boolean; make(zone: Zone): NpcEntity }
/** Whoever has been let go and runs for it. */
export interface Runner { readonly id: number; readonly x: number; readonly z: number; readonly until: number; side: number }
/** A hold, or somebody on the road. */
export interface Run {
  readonly job: HoldJob | WalkJob;
  /** Everybody who has a part in it, and for which quest. */ readonly crew: Map<number, string>; /** Who of them has been struck down at it: he has done his part, even if he is still on the way back when it is over. */ readonly fell: Set<number>;
  readonly at: { x: number; z: number }; lots: number; readonly foes: Set<number>; /** Of those who have not got here: since when, and how often they have been brought nearer. */ readonly late: Map<number, { since: number; brought: boolean }>; nextAt: number; /** When the last lot came. */ sentAt: number; /** When one of them was last near and on his feet. */ nearAt: number; /** 0 to 1. */ hurt: number;
  text: string; /** Over, and gone at this time. */ goneAt: number | null;
  /** `gone`: metres walked; `soldier`: what he fights with. */ walker: { readonly id: number; readonly soldier: Soldier; readonly company: readonly number[]; gone: number; /** Metres of his way that lie outside our line: only there anybody sets upon him. */ readonly outside: number; moves: boolean; /** Since when he is beside the road and has nobody to fight. */ offAt: number | null } | null;
}
export interface Jobs {
  readonly rows: Map<string, Row[]>; readonly spawns: Map<string, CellSpawn[]>;
  /** Opened, burnt or lit, by key: when it is as it was. */ readonly gone: Map<string, number>; /** Which entity has this key at the moment. */ readonly live: Map<string, number>;
  readonly runners: Runner[]; readonly runs: Map<string, Run>; /** When somebody waits by the road again. */ readonly restUntil: Map<string, number>;
}
const all = new WeakMap<Zone, Jobs>();
export const jobsIn = (zone: Zone): Jobs | undefined => all.get(zone);
export const setJobs = (zone: Zone, j: Jobs): void => { all.set(zone, j); };

export const cellKey = (x: number, z: number): string => `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;
export const figuresAt = (j: Jobs, zone: Zone, key: string): CellFigure[] => (j.rows.get(key) ?? []).filter((r) => r.there(zone)).map((r) => ({ key: r.key, make: (z) => { const e = r.make(z); j.live.set(r.key, e.id); return e; } }));
export const entityOf = (zone: Zone, j: Jobs, key: string): NpcEntity | undefined => { const id = j.live.get(key); return id === undefined ? undefined : zone.npcs.get(id); };
/** Whatever stands there now is not what stood there. */
export const askAgain = (zone: Zone, x: number, z: number): void => stir(zone, x, z, 0);

/** The quest for which somebody wants this done, and how much of it he has. */
export function wants(p: PlayerEntity, job: string): { tale: string; i: number; have: number } | null {
  for (const { tale, i, goal } of openGoals(p, 'war')) if (goal.act === 'job' && goal.job === job) return { tale: tale.id, i, have: findTale(p, tale.id)?.parts[i] ?? 0 };
  return null;
}
export function credit(p: PlayerEntity, job: string): void { const w = wants(p, job); if (w) advance(p, w.tale, w.i); }
export const metresTo = (p: PlayerEntity, o: { x: number; z: number }): number => Math.hypot(p.move.x - o.x, p.move.z - o.z);
export const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
export const tell = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'info' }); };

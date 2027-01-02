import type { EnemyId } from '@frontier/shared';
import type { NodeId, Pt, Tier, Trip } from '@frontier/shared/frontline';
import type { RunOrder } from '../../../sim/ai/runner.ts';
import type { Noise } from '../../../sim/ai/unseen.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { Search } from '../../realm/path.ts';
import type { Post } from './front.ts';
import type { Hunt } from './hunts.ts';
import type { Low } from './sneak.ts';

/** Somebody on his way for help. As long as anybody can see him he is somebody; further off he is so many metres of his way. */
export interface Run {
  readonly n: number; readonly to: Post; way: readonly Pt[]; order: RunOrder | null; /** Entity id while he is there to be seen. */ id: number | null; at: number; movedAt: number;
  /** Whoever he is, for when somebody comes near him again. */ readonly who: { enemy: EnemyId; of: NodeId; tier: Tier; hp: number };
  /** Whom he has seen, by the players' entity ids, and where. */ readonly saw: ReadonlySet<number>; readonly where: Pt; readonly since: number; tries: number; /** He looks for a way round something: from which point of his way on he goes on as before. */ search: { from: number; for: Search } | null;
}
/** Somebody has got through: where we were seen, and what has come of it. */
export interface Alarm { readonly n: number; readonly at: Pt; readonly place: NodeId; readonly people: number; readonly since: number }
export interface Deep { runs: Run[]; alarms: Alarm[]; hunts: Hunt[]; /** Where each of us over there was during the last seconds, the oldest first: what hounds go by. */ trails: Map<number, Pt[]>; count: number; told: string; /** Squads that have made up their minds, and until when that holds. */ minds: Map<number, number>; stepAt: number; /** Who goes crouched, by entity id; and where there is fighting, by who fights. */ low: Map<number, Low>; noises: Map<number, Noise>; /** Who is behind their line, by the character, and what he has gathered there. */ trips: Map<string, Trip> }
const all = new WeakMap<Zone, Deep>();
export const deepIn = (zone: Zone): Deep => { let d = all.get(zone); if (!d) all.set(zone, d = { runs: [], alarms: [], hunts: [], trails: new Map(), count: 0, told: '', minds: new Map(), stepAt: 0, low: new Map(), noises: new Map(), trips: new Map() }); return d; };

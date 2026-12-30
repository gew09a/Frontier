import { TALES } from '@frontier/shared';
import { JOBS, frontNow, handsAt, standOf, trailOf, walkAt, type JobDef } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { setOut, type Zone } from '../../../sim/zone.ts';
import { setTale } from '../../vale/tales.ts';

/** The quest that asks for it: the first one, if there are several. */
const askedIn = (job: string) => Object.values(TALES).find((t) => t.goals.some((g) => g.t === 'war' && g.job === job));
const firstOf = (j: JobDef): { x: number; z: number; yaw: number } => (j.kind === 'free' || j.kind === 'burn' ? handsAt(j)[0]! : j.kind === 'hold' ? j.spot : j.kind === 'walk' ? walkAt(j, 0) : trailOf(j)[0]!);

/** `/job`: which there are. `/job 4`: with the quest that asks for the fourth, and a few steps before it, facing it. */
export function devJob(zone: Zone, p: PlayerEntity, n: number | undefined): string {
  if (n === undefined) return JOBS.map((j, i) => `${i + 1} ${j.id}: ${askedIn(j.id)?.name ?? j.name}`).join('\n');
  const job = JOBS[n - 1], tale = job && askedIn(job.id); if (!job || !tale?.front) return `There are ${JOBS.length} of them.`;
  const { node, open } = tale.front, at = firstOf(job), off = 5;
  if (!open.includes(standOf(frontNow().nodes[node]))) return `Nobody asks for this until the place is ours. Type /node phase front ${node} first.`;
  setTale(p, tale.id, 'active');
  setOut(zone, { player: p, to: zone.def.id, at: { x: at.x + Math.sin(at.yaw) * off, z: at.z + Math.cos(at.yaw) * off, yaw: at.yaw + Math.PI } });
  return tale.name;
}

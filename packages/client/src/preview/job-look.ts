import { ENEMIES, type EnemyId } from '@frontier/shared';
import { HANDLES, HAUNTS, JOBS, foeOf, handsAt, inHaunt, jobOf, lairOf, trailOf, walkAt } from '@frontier/shared/frontline';

/**
 * A job of the second world as one finds it: ?mode=continent&world=frontline&job=<id>[&n=0][&done=<seconds since it was opened, burnt or lit>][&gone=<metres walked>][&right=0&ahead=8&yaw=0][&men=0].
 * The view is relative to the thing with that number (or to whoever walks, or to the tracks) and looks at it. `done=99` is what somebody sees who comes later. Every other thing of the job, and whoever works there, stands about.
 */
interface Unit { unit: string; x: number; z: number; yaw: number; dead?: number; doing?: string }
export function placeJob(s: URLSearchParams): { view(s: URLSearchParams): { x: number; z: number; yaw: number }; men(): Unit[] } | null {
  if (!s.has('job')) return null;
  const list = (s.get('job') || 'mill_hands').split(','), job = jobOf(list[0]!) ?? JOBS[0]!, num = (k: string, d: number): number => Number(s.get(k) ?? d);
  const spots = (id: string): { x: number; z: number; yaw: number }[] => { const j = jobOf(id)!; return j.kind === 'free' || j.kind === 'burn' ? [...handsAt(j)] : j.kind === 'hold' ? [j.spot] : j.kind === 'walk' ? [{ ...walkAt(j, num('gone', 60)) }] : [...trailOf(j)]; };
  const units = (id: string, first: boolean, n: number, done: number | null): Unit[] => {
    const j = jobOf(id)!, at = spots(id);
    if (j.kind === 'walk') { const gone = num('gone', 60), aside = (j.with ?? []).some((w) => w.body.startsWith('front_team')) ? 2.6 : 0; return [{ unit: j.who.look, ...walkAt(j, gone, aside) }, ...(j.with ?? []).map((w) => ({ unit: w.body, ...walkAt(j, gone - w.behind, w.aside) }))].map((u) => ({ ...u })); }
    return at.flatMap((q, i): Unit[] => { const open = first && i === n && done !== null, look = j.kind === 'trail' && j.last && i === at.length - 1 ? j.last : j.look, held = j.kind === 'free' && !open ? [{ unit: j.who[i % j.who.length]!, ...(j.look === 'cage' ? q : { x: q.x + Math.sin(q.yaw) * 0.42, z: q.z + Math.cos(q.yaw) * 0.42, yaw: q.yaw }), doing: j.look === 'cage' ? 'sit' : 'sway' }] : []; return [{ unit: HANDLES[look].body, ...q, ...(open ? { dead: done } : {}) }, ...held]; });
  };
  return {
    view(q) { const p = spots(job.id)[Number(q.get('n') ?? 0)]!, yaw = p.yaw, c = Math.cos(yaw), n = Math.sin(yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 8); return { x: p.x + c * right + n * ahead, z: p.z - n * right + c * ahead, yaw: yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men() {
      const h = job.kind === 'free' || job.kind === 'burn' ? HAUNTS.find((o) => o.id === job.haunt) : undefined, lair = job.kind === 'trail' ? lairOf(job) : null, foe = (enemy: string, x: number, z: number, yaw: number, doing?: string): Unit => ({ unit: ENEMIES[enemy as EnemyId].id, x, z, yaw, ...(doing ? { doing } : {}) });
      return [...list.flatMap((id, i) => units(id, i === 0, num('n', 0), s.has('done') ? num('done', 0) : null)), ...(h?.foes ?? []).flatMap((f, k) => f.at.map((a, i) => { const p = inHaunt(h!, a); return foe(foeOf(i === f.at.length - 1 ? f.last ?? f.enemy : f.enemy), p.x, p.z, (i * 2.1 + k) % 6.28, f.doing); })), ...(lair?.foes ?? []).map((f, i) => foe(f.enemy, f.x, f.z, i * 1.7))];
    },
  };
}

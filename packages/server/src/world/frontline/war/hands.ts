import { WORLD_ABILITIES, type InteractMeta } from '@frontier/shared';
import { DEEDS, isOurs, whyNotPlant } from '@frontier/shared/frontline';
import { grantXp } from '../../../sim/combat/progression.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { ON_DEED, act } from './run.ts';
import { lendHand, roleOf, warIn, type FrontWar, type Role } from './state.ts';

/** What F does in this war: plant a banner, lend a hand where wagons are loaded, hear what somebody thinks of it all. */
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
/** Something is being loaded in this yard. */
const loadsHere = (f: FrontWar, node: Role['node']): boolean => Object.values(f.war.nodes).some((n) => n.loading?.from === node && n.loading.convoy === null);

export function useFrontThing(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): boolean {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return false;
  const work = r.job === 'banner' ? { why: whyNotPlant(f.plan, f.war, r.node), def: WORLD_ABILITIES.use_front_banner } : r.job === 'stores' || r.job === 'yard' ? { why: loadsHere(f, r.node) ? null : 'Nothing is being loaded here just now.', def: WORLD_ABILITIES.use_front_load } : null;
  if (work) {
    if (work.why && r.job !== 'yard') { refuse(p, work.why); return true; }
    if (!work.why) {
      if (p.casting || p.mods.stunned) return true;
      if (p.control.moving) emitAt(zone, { e: 'castStop', src: p.id, abil: work.def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); else startWork(zone, p, work.def, e.id, at);
      return true;
    }
  }
  if (e.kind === 'npc') { if (e.state === 'dead') return true; e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z); const l = LINES[r.job] ?? LINES.folk!; emitAt(zone, { e: 'say', id: e.id, text: l[(e.id + Math.floor(zone.now / 5000)) % l.length]! }, e.move.x, e.move.z, p.id); }
  return true;
}
export function finishFrontWork(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean | null {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return null;
  if (r.job === 'banner') { if (whyNotPlant(f.plan, f.war, r.node) !== null) return false; lendHand(f, r.node, [p]); act(f, { t: 'plant', node: r.node }); return true; }
  if (r.job !== 'stores' && r.job !== 'yard') return null;
  if (!loadsHere(f, r.node)) return false;
  lendHand(f, `yard:${r.node}`, [p]);
  act(f, { t: 'load', node: r.node, n: 1 });
  grantXp(zone, p, DEEDS.load, 'objective');
  for (const tell of ON_DEED) tell(zone, p, 'load', r.node);
  return true;
}
type Meta = Record<string, string | number | boolean | null>;
const metas = new Map<string, Meta>();
export function frontThingMeta(zone: Zone, _p: PlayerEntity, e: NpcEntity): Meta | null {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return null;
  const plant = r.job === 'banner' && whyNotPlant(f.plan, f.war, r.node) === null, load = (r.job === 'stores' || r.job === 'yard') && loadsHere(f, r.node), talk = e.kind === 'npc' && e.state !== 'dead', key = `${r.job}|${plant}|${load}|${talk}|${e.kind}`;
  let m = metas.get(key);
  if (!m) {
    const use: InteractMeta['use'] = plant || load ? 'work' : talk ? 'talk' : null, meta: InteractMeta = { use, usable: use !== null, ms: plant ? WORLD_ABILITIES.use_front_banner.castMs : load ? WORLD_ABILITIES.use_front_load.castMs : 0, quest: null, mark: null, ...(plant ? { prompt: 'Plant the banner' } : load ? { prompt: 'Load the wagons' } : {}), ...(e.kind === 'npc' ? { title: TITLES[r.job] ?? '' } : {}) };
    // What one sees there belongs to the layout; this is only something to press F on.
    metas.set(key, m = { ...meta, ...(e.kind === 'object' && r.job !== 'wagon' ? { ghost: true } : {}) });
  }
  return m;
}
const TITLES: Readonly<Partial<Record<Role['job'], string>>> = { soldier: 'Soldier of the Crossing', yard: 'Yard Master' };
const LINES: Readonly<Partial<Record<Role['job'], readonly string[]>>> = {
  soldier: ['I was a baker. Ask me about bread, I still know about bread.', 'They are taller than us. So were the doors at home, and we got through those.', 'If I fall over, give me half a minute. It is a system.', 'Nobody told me the banner would be this heavy.', 'We do not go back. There is no back. It makes the planning easier.'],
  yard: ['Three wagons, six oxen, and every one of them has an opinion. The wagons too.', 'If it is not tied down, it is a present for them.', 'Lend a hand or stand out of the way. Both help.'],
  folk: ['We had a house. Now we have a crate. It is a good crate.', 'My girl asks when we are going home. I say: look, a new kind of bird.', 'Do not look into it too long. It looks the same from both sides, and one of them is worse.', 'They want it back, of course. I would want it back.', 'I sleep in my boots. Everybody does. You should smell it.'],
};
/** Where somebody of ours wakes up: the nearest place that is not being fought over and has a shrine, else where we came ashore. */
export function wakeAt(zone: Zone, x: number, z: number): { x: number; z: number; yaw: number } | null {
  const f = warIn(zone);
  if (!f) return null;
  let best: { x: number; z: number; yaw: number } | null = null, d = Infinity;
  for (const n of f.plan.nodes) {
    const s = f.war.nodes[n.id], q = Math.hypot(n.x - x, n.z - z);
    if (!isOurs(s) || s.phase === 'contested' || (n.ring > 0 && (s.plots.shrine ?? 0) < 1) || q >= d) continue;
    const p = n.plots.find((o) => o.kind === 'shrine') ?? n.banner; best = { x: p.x + Math.sin(p.yaw) * 5, z: p.z + Math.cos(p.yaw) * 5, yaw: p.yaw }; d = q;
  }
  return best ?? { ...f.plan.start };
}

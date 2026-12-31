import { PEOPLE, TALES, isUnder, type TaleDef } from '@frontier/shared';
import { EXITS, FRONT_PLAN, HALLS, HAUNTS, hallById, homeOf, isStrong, nodeOf, outpostNet, planOfWall, siteNo, troubleSpot, wallWorks, type WildDef } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { sureGround } from '../sim/footing.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { postsOf } from '../world/frontline/outposts/state.ts';
import { troubleIn } from '../world/frontline/incidents/state.ts';
import { warIn, type FrontWar } from '../world/frontline/war/state.ts';
import { goalsOf } from '../world/vale/tales.ts';
import { runDeepCommand } from './deepCommands.ts';
import { runFrontCommand } from './frontCommands.ts';
import { runHallCommand } from './hallCommands.ts';
import { runPostCommand } from './postCommands.ts';
import { runTroubleCommand } from './troubleCommands.ts';

/**
 * `/goto <kind>:<which>` in the second world: to a place, a haunt, a den, the nearest post of theirs, whoever gives a quest. Whoever
 * asks goes there and nothing else happens, so it is allowed wherever going to a place is; what the war is made to do has commands of
 * its own, which only a server for building the game answers (own.ts). Where a chat command already knows the way, it is asked.
 */
type Answer = { ok: boolean; text: string };
interface At { x: number; z: number; yaw: number }
type Spot = At & { name: string };
const no = (text: string): Answer => ({ ok: false, text });
/** So many metres before it, on the side it looks to, and facing it. */
const before = (name: string, o: At, m: number): Spot => ({ name, x: o.x + Math.sin(o.yaw) * m, z: o.z + Math.cos(o.yaw) * m, yaw: o.yaw + Math.PI });
const WILD: Readonly<Record<string, { name: string; m: number }>> = { den: { name: 'A den', m: 24 }, ruin: { name: 'A ruin', m: 26 }, cache: { name: 'An ancient cache', m: 18 }, rift: { name: 'War gate ground', m: 34 } };
const wild = (kind: string, id: string): Spot | null => { const w = FRONT_PLAN.wilds.find((o: WildDef) => o.id === id && o.kind === kind), k = WILD[kind]; return w && k ? before(`${k.name} near ${nodeOf(FRONT_PLAN, w.near).name}`, w, k.m) : null; };

/** What stands where it stands, whatever the war does. */
function fixed(kind: string, id: string, p: PlayerEntity): Spot | null {
  switch (kind) {
    case 'haunt': { const h = HAUNTS.find((o) => o.id === id); return h ? before(h.name, h, h.r + 14) : null; }
    case 'exit': { const e = EXITS.find((o) => o.id === id); return e ? before('The edge of the zone', e, 20) : null; }
    case 'giver': { const t: TaleDef | undefined = TALES[id], who = t && PEOPLE[t.giver]; return who ? before(who.name, who, 3) : null; }
    default: return wild(kind, id);
  }
}
const byName = (text: string): Spot | null => { const plain = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/^the /, ''), want = plain(text), h = HAUNTS.find((o) => plain(o.name).startsWith(want)); return h ? before(h.name, h, h.r + 14) : null; };

/** The `n`th strong point of ours, from the nearest on, or gate in our line: on our side of it. */
function ours(f: FrontWar, p: PlayerEntity, kind: 'strong' | 'gate', n: number): Spot | string {
  const front = f.war.front, far = (q: { x: number; z: number }): number => Math.hypot(q.x - p.move.x, q.z - p.move.z); if (!front) return 'The front does not move on this server.';
  if (kind === 'strong') {
    const d = postsOf(f).filter((q) => front.posts[q.id]!.by === 'ours' && isStrong(front.posts[q.id], q.id)).sort((a, b) => far(a) - far(b))[n], home = homeOf(f.plan);
    return d ? before('Our strong point', { x: d.x, z: d.z, yaw: Math.atan2(home.x - d.x, home.z - d.z) }, 16) : 'We have no such strong point.';
  }
  const net = outpostNet(f.plan), site = (id: string): number => siteNo(net, id), walls = Object.entries(front.line ?? {}).filter(([, w]) => w.ruin === undefined && w.built >= 0.3).flatMap(([id]) => { const w = planOfWall(net, id); return w ? [{ id, far: far({ x: (w.from.x + w.to.x) / 2, z: (w.from.z + w.to.z) / 2 }) }] : []; }).sort((a, b) => a.far - b.far);
  // Laid out from the nearest stretch on, and no more of them than it takes.
  const gates: At[] = []; for (const w of walls) { if (gates.length > n + 2) break; gates.push(...wallWorks(net, site, w.id)?.gates ?? []); }
  const g = gates.sort((a, b) => far(a) - far(b))[n]; return g ? before('A gate in our line', { ...g, yaw: g.yaw + Math.PI }, 9) : 'There is no such gate in our line.';
}

const MOVING = new Set(['place', 'post', 'camp', 'patrol', 'wagon', 'behind', 'wargate', 'strong', 'gate', 'hall', 'inside', 'goal']);
function moving(world: World, p: PlayerEntity, kind: string, id: string): Answer | Spot {
  const zone = zoneOf(world, p), n = /^\d{1,2}$/.test(id) ? Number(id) : 0;
  if (kind === 'hall' || kind === 'inside') return hallById(id) ? runHallCommand(world, p, { k: 'hall', do: kind === 'hall' ? 'goto' : 'in', id }) : no(`Which one? ${HALLS.map((h) => h.id).join(', ')}`);
  const f = warIn(zone); if (!f) return no('Leave this place first.');
  switch (kind) {
    case 'place': return runFrontCommand(world, p, { k: 'node', do: 'goto', id });
    case 'post': return runPostCommand(world, p, { k: 'post', do: 'goto', n });
    case 'camp': case 'patrol': case 'wagon': return runPostCommand(world, p, { k: 'post', do: kind, n });
    case 'behind': return runDeepCommand(world, p, { k: 'deep', do: 'goto', n });
    case 'wargate': {
      const far = (t: Parameters<typeof troubleSpot>[1]): number => { const s = troubleSpot(f.plan, t); return Math.hypot(s.x - p.move.x, s.z - p.move.z); }, t = (troubleIn(zone)?.q.list ?? []).filter((o) => o.kind === 'rift').sort((a, b) => far(a) - far(b))[n];
      return t ? runTroubleCommand(world, p, { k: 'trouble', do: 'goto', id: String(t.id) }) : no('There is no war gate open.');
    }
    case 'goal': { const g = goalsOf(zone, p, id)?.[0]; if (!g) return no('This quest has no single place to go to, or it is not in your log.'); const yaw = Math.atan2(p.move.x - g.x, p.move.z - g.z); return before(TALES[id]!.name, { x: g.x, z: g.z, yaw }, Math.min(30, g.r + 1)); }
    default: { const s = ours(f, p, kind as 'strong' | 'gate', n); return typeof s === 'string' ? no(s) : s; }
  }
}

/** Null: that is no kind of place over here. */
export function goToFront(world: World, p: PlayerEntity, to: string): Answer | null {
  const m = /^([a-z]+)(?::(.+))?$/.exec(to), kind = m?.[1] ?? '', id = m?.[2] ?? '', known = MOVING.has(kind), spot = known ? null : (id ? fixed(kind, id, p) : null) ?? byName(to);
  if (!known && !spot) return id && (kind in WILD || ['haunt', 'exit', 'giver'].includes(kind)) ? no('There is no such place.') : null;
  if (p.state === 'dead') return no('First you have to get up again.');
  const zone = zoneOf(world, p), said = spot ?? moving(world, p, kind, id), go = 'x' in said ? said : null;
  if (go) setOut(zone, { player: p, to: 'continent', at: { x: go.x, z: go.z, yaw: go.yaw } });
  // Onto ground from which one gets on by foot, whoever has worked out the place.
  const d = zone.departures.find((o) => o.player === p), land = world.zones.get('continent');
  if ((go || (said as Answer).ok) && d?.at && d.to === 'continent' && land && !isUnder(d.at.x)) { const g = sureGround(land, d.at.x, d.at.z); if (g) d.at = { ...d.at, ...g }; }
  return go ? { ok: true, text: go.name } : said as Answer;
}

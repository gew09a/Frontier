import { REGIONS, gripOn, gripWord, holdsOf, regionAt, type HoldStrength, type WarDevCommand } from '@frontier/shared';
import { die } from '../sim/combat/death.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { movePlayer, type World } from '../sim/world.ts';
import { holdSpawn, raiseHold } from '../world/war/life.ts';
import { marchNow } from '../world/war/run.ts';
import type { Hold, War } from '../world/war/types.ts';
import { describe, freeHold, loseHold, nearestHold, ownerIn, struck, touch } from '../world/war/war.ts';

/** `/hold …`: the war without the walk. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text });

function whichHold(w: War, p: PlayerEntity, id: string | undefined): Hold | null {
  if (id === undefined) return nearestHold(w, p.move.x, p.move.z);
  const want = id.toLowerCase().replace(/[_-]+/g, ' ').trim(), plain = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/^the /, ''), key = plain(want), all = [...w.holds.values()];
  return w.holds.get(id) ?? all.find((h) => plain(h.def.name) === key) ?? all.find((h) => plain(h.def.name).startsWith(key)) ?? all.find((h) => plain(h.def.name).includes(key)) ?? null;
}

export function runWarCommand(world: World, p: PlayerEntity, cmd: WarDevCommand): Answer {
  const zone = world.zones.get('continent'), w = zone?.war;
  if (!zone || !w) return no('There is no continent on this server.');
  if (cmd.do === 'list') {
    const region = (cmd.id && Object.values(REGIONS).find((r) => r.id === cmd.id || r.name.toLowerCase().includes(cmd.id!.toLowerCase().replace(/[_-]/g, ' ')))?.id) || (p.zoneId === 'continent' ? regionAt(p.move.x, p.move.z) : null) || 'hollowdown', owner = ownerIn(w), grip = gripOn(region, owner);
    return { ok: true, text: `${REGIONS[region].name}: ${Math.round(grip * 100)}% the Host's. ${gripWord(grip)}. ${holdsOf(region).map((h) => { const s = w.holds.get(h.id)!.s; return `${h.name} (${h.kind} ${h.level}, ${s.owner === 'host' ? 'host' : 'free'} ${s.strength})`; }).join(', ')}` };
  }
  const h = whichHold(w, p, cmd.id);
  if (!h) return no('There is no such hold.');
  const { def } = h;
  switch (cmd.do) {
    case 'goto': {
      raiseHold(w, h);
      const d = h.layout?.door ?? { x: def.x + Math.sin(def.yaw) * def.r, z: def.z + Math.cos(def.yaw) * def.r }, dx = d.x - def.x, dz = d.z - def.z, l = Math.hypot(dx, dz) || 1, x = d.x + (dx / l) * 24, z = d.z + (dz / l) * 24;
      movePlayer(world, p, 'continent', { x, z, yaw: Math.atan2(def.x - x, def.z - z) });
      break;
    }
    case 'free': if (!freeHold(w, def.id, p)) return no(`${def.name} is free already.`); break;
    case 'lose': if (!loseHold(w, def.id, (Math.min(3, cmd.n ?? 1)) as HoldStrength)) return no(`${def.name} is the Host's already.`); break;
    case 'march': { const why = marchNow(w, def.id); if (why) return no(why); return { ok: true, text: `They are setting out for ${def.name}.` }; }
    case 'strength': h.s = { ...h.s, strength: Math.max(0, Math.min(3, cmd.n ?? 3)) as HoldStrength }; touch(w, h); break;
    // The captain falls through the front door, and the hold is as weak as it has to be.
    case 'captain': {
      const e = [...zone.enemies.values()].find((o) => o.state !== 'dead' && holdSpawn(o.slot?.spawn)?.hold === def.id && holdSpawn(o.slot?.spawn)?.captain);
      if (e) { e.credit.add(p.id); die(zone, e, p.id); } else struck(w, h, 'captain', [p]);
      h.s = { ...h.s, held: 1 }; touch(w, h);
      break;
    }
  }
  return { ok: true, text: describe(w, h) };
}
